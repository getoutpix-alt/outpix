import crypto from 'node:crypto'
import { charge, noPixel, takeLimit, clientIp } from './_lib.js'
import { fitLogo } from './_path.js'

const APP_ID = process.env.VITE_PRIVY_APP_ID
const KEY = process.env.ANTHROPIC_API_KEY
const MODEL = 'claude-sonnet-5-5'
const DAILY_LIMIT = 8

/* ---------- Privy access token check (ES256, verified with Privy's public keys) ---------- */
let jwks = null, jwksAt = 0
async function getKeys() {
  if (jwks && Date.now() - jwksAt < 3600e3) return jwks
  const r = await fetch(`https://auth.privy.io/api/v1/apps/${APP_ID}/jwks.json`)
  if (!r.ok) throw new Error('jwks')
  jwks = (await r.json()).keys || []; jwksAt = Date.now()
  return jwks
}
const b64 = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
async function verifyPrivy(token) {
  const [h, p, s] = (token || '').split('.')
  if (!h || !p || !s) return null
  const header = JSON.parse(b64(h).toString()), payload = JSON.parse(b64(p).toString())
  if (header.alg !== 'ES256') return null
  let key
  if (process.env.PRIVY_VERIFICATION_KEY) key = crypto.createPublicKey(process.env.PRIVY_VERIFICATION_KEY.replace(/\\n/g, '\n'))
  else {
    const keys = await getKeys()
    const jwk = keys.find(k => k.kid === header.kid) || keys[0]
    if (!jwk) return null
    key = crypto.createPublicKey({ key: jwk, format: 'jwk' })
  }
  const ok = crypto.verify('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }, b64(s))
  if (!ok) return null
  const now = Math.floor(Date.now() / 1000)
  if (payload.iss !== 'privy.io' || payload.aud !== APP_ID || (payload.exp && payload.exp < now)) return null
  return payload.sub
}

/* ---------- daily limits: per user, per IP and a global cap ----------
   Stored in Upstash Redis when it is connected (shared across all server instances),
   otherwise kept in memory per instance as a fallback. */
const IP_LIMIT = Number(process.env.OUTPIX_IP_LIMIT) || 20
const GLOBAL_CAP = Number(process.env.OUTPIX_DAILY_CAP) || 300
const GUEST_CAP = Number(process.env.OUTPIX_GUEST_CAP) || 40 // launches a day in total without signing in
const COOLDOWN = 15 // seconds between two generations by the same user
const R_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const R_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
async function redis(cmds) {
  const r = await fetch(`${R_URL}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${R_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cmds) })
  if (!r.ok) throw new Error('redis ' + r.status)
  return (await r.json()).map(x => x.result)
}
const mem = new Map()
const memIncr = (k, by) => { const v = (mem.get(k) || 0) + by; mem.set(k, v); return v }
const day = () => new Date().toISOString().slice(0, 10)
const keys = (user, ip) => { const d = day(); return [`opx:u:${d}:${user}`, `opx:ip:${d}:${ip}`, `opx:g:${d}`] }

// Returns { ok, left, error }. Counts the use up front; refund() gives it back on failure.
async function take(user, ip) {
  const [ku, ki, kg] = keys(user, ip), cd = `opx:cd:${user}`
  let nu, ni, ng
  if (R_URL && R_TOKEN) {
    try {
      const [cool] = await redis([['SET', cd, '1', 'EX', COOLDOWN, 'NX']])
      if (cool !== 'OK') return { ok: false, error: 'Slow down a little, try again in a few seconds.' }
      ;[nu, , ni, , ng] = await redis([['INCR', ku], ['EXPIRE', ku, 90000], ['INCR', ki], ['EXPIRE', ki, 90000], ['INCR', kg], ['EXPIRE', kg, 90000]])
    } catch (e) { console.error('limit store', e.message); return { ok: false, error: 'Launch Copy is busy right now, try again in a minute.' } }
  } else {
    const last = mem.get(cd) || 0
    if (Date.now() - last < COOLDOWN * 1000) return { ok: false, error: 'Slow down a little, try again in a few seconds.' }
    mem.set(cd, Date.now()); nu = memIncr(ku, 1); ni = memIncr(ki, 1); ng = memIncr(kg, 1)
  }
  const over = nu > DAILY_LIMIT ? `Daily limit reached (${DAILY_LIMIT} per day during beta). Come back tomorrow.`
    : ni > IP_LIMIT ? 'Daily limit reached for this network. Come back tomorrow.'
    : ng > GLOBAL_CAP ? 'Launch Copy is at full capacity for today. Come back tomorrow.' : ''
  if (over) { await refund(user, ip); return { ok: false, error: over } }
  return { ok: true, left: DAILY_LIMIT - nu }
}
async function refund(user, ip) {
  const ks = keys(user, ip)
  if (R_URL && R_TOKEN) { try { await redis(ks.map(k => ['DECR', k])) } catch {} }
  else ks.forEach(k => memIncr(k, -1))
}

const TOOL = {
  name: 'launch_copy',
  description: 'Return the full launch copy pack for the token.',
  input_schema: {
    type: 'object',
    properties: {
      names: { type: 'array', minItems: 3, maxItems: 3, description: 'Three names that stay close to what the token idea actually is and does, so a reader instantly connects name and idea. At least two must name the idea directly (its subject, action or product, e.g. for a wallet risk checker: DevScan, RugRadar). At most one may be a playful metaphor, and only one a reader would link to the idea without explanation. Never swap the subject for an unrelated animal or character that the idea did not mention.', items: { type: 'object', properties: { name: { type: 'string' }, ticker: { type: 'string', description: 'Uppercase, 3-6 letters, no $' }, why: { type: 'string', description: 'One short line' } }, required: ['name', 'ticker', 'why'] } },
      tagline: { type: 'string', description: 'Max 8 words' },
      x_bio: { type: 'string', description: 'Max 160 characters' },
      thread: { type: 'array', minItems: 4, maxItems: 5, items: { type: 'string', description: 'One post, max 260 characters' } },
      pons_description: { type: 'string', description: '2-3 sentences for the launchpad listing' },
      mascot_prompt: { type: 'string', description: 'Detailed image prompt for the mascot/logo' },
      logo_image_prompt_b: { type: 'string', description: 'A second short prompt (max 30 words) for an image model: concept B, a clearly different idea and composition from concept A for the same token, exactly one main subject named plainly, no colour or rendering words' },
      logo_image_prompt: { type: 'string', description: 'A short prompt (max 40 words) describing one bold logo symbol for this token, for an image model.' },
      pixel_art: { type: 'object', description: 'Only when the logo brief says concept A is pixel art: a 16x16 pixel-art avatar. Leave it out otherwise.', properties: { palette: { type: 'object', description: 'Map of single lowercase letters to #rrggbb colours, 3 to 7 entries. Use a base colour, one darker shade and one lighter highlight for the main body, plus accessory colours. Never use near-black: the black outline is added automatically.', additionalProperties: { type: 'string' } }, rows: { type: 'array', minItems: 16, maxItems: 16, description: 'Exactly 16 strings of exactly 16 characters, top to bottom. "." is empty background, every other character is a palette letter.', items: { type: 'string' } } }, required: ['palette', 'rows'] },
      logo_plan: { type: 'string', description: 'Fill this in before drawing, max 70 words. Name three different visual ideas for the mark that each come straight from the token idea, pick the one a stranger would link to the idea fastest and that has the most distinctive silhouette, then say how it is built: which basic shapes, on what grid, the gap width (3 to 5 units), the corner radius, and the one smart detail in the negative space.' },
      logo_look: { type: 'object', description: 'The finish and colours that fit the mood of this token.', properties: { finish: { type: 'string', enum: ['aura', 'chrome', 'gold', 'green', 'glass', 'neon', 'flat', 'print', 'forest', 'navy', 'outline'], description: 'aura is a solid black or white mark on a colourful soft gradient: the best pick for modern, friendly, AI, social and consumer ideas, and a good default. Use the others when the idea calls for it: gold for wealth, neon for night or cyber, print for retro, chrome for machines.' }, mesh: { type: 'string', enum: ['sunrise', 'lagoon', 'candy', 'citrus', 'orchid', 'ember', 'nebula'], description: 'Gradient colours: sunrise = blue, peach, pink, lavender; lagoon = aqua, lemon, mint; candy = pink, yellow, violet; citrus = lemon, orange, lime; orchid = violet, blush, ice blue; ember = dark plum, orange, magenta; nebula = dark indigo, purple, cyan' } }, required: ['finish', 'mesh'] },
      logo_paths: { type: 'array', minItems: 1, maxItems: 6, description: 'The token logo as a bold, simple, instantly recognizable filled silhouette of the mascot or symbol, drawn as SVG path data in a 100x100 space (coordinates 0-100). Only filled closed shapes: no strokes and no text (a single monogram letter is fine when the logo brief asks for one). Details such as eyes, mouth or markings are drawn as shapes on top of the body: they are rendered as cut-outs (all paths are combined with fill-rule evenodd), so never draw a detail outside the body. Centered, filling about 75% of the space. Design it like a professional app icon or crypto token logo: one bold, iconic symbol that matches the token (a mascot head, an animal, an object, a monogram), built with smooth curves (C, Q and A commands), not just rectangles. Keep it simple and balanced, symmetric when it suits the subject, with at most three cut-outs (for example eyes, a mouth or a highlight) that are large enough to read at small sizes. Avoid generic diamonds, plain rotated squares, thin lines and random blobs. It is shown as one solid colour, so silhouette and cut-outs carry the design. Follow logo_plan exactly. Craft rules: repeat the same gap width and the same corner radius everywhere, use only angles of 0, 45, 60 and 90 degrees for straight edges, soften outer corners with small Q curves, keep every part at least 6 units thick, let separate pieces never overlap, and make mirrored halves use exactly mirrored coordinates.', items: { type: 'object', properties: { d: { type: 'string', description: 'SVG path d attribute' } }, required: ['d'] } }
    },
    required: ['names', 'tagline', 'x_bio', 'thread', 'pons_description', 'logo_plan', 'logo_look', 'logo_paths', 'logo_image_prompt', 'logo_image_prompt_b', 'mascot_prompt']
  }
}

// The pixel fields are only shown to the writer when Pixel is picked. Otherwise their wording leaks into the image prompts and normal logos come out as pixel art.
// With Surprise me the writer picks the logo types that suit the idea, before planning the mark.
const AUTO_KINDS = ['symbol', 'mascot', 'emblem', '3d']
const KINDS_FIELD = { type: 'object', description: 'Fill this in after the words and before planning the logo: the logo type for concept A and concept B, chosen because it shows this idea best. The two must be different.', properties: { a: { type: 'string', enum: AUTO_KINDS }, b: { type: 'string', enum: AUTO_KINDS } }, required: ['a', 'b'] }
const NO_LETTER = [[' (a single monogram letter is fine when the logo brief asks for one)', ', no letters and no monograms'], [' (a mascot head, an animal, an object, a monogram)', ' (a mascot head, an animal, an object)']]
const toolFor = (pixel, auto, letter) => {
  // the words come first, so people see their names seconds after they press the button; the logo is planned from them
  const { names, tagline, x_bio, thread, pons_description, logo_plan, logo_look, logo_paths, ...rest } = TOOL.input_schema.properties, art = { logo_plan, logo_look, logo_paths, ...rest }
  const p = { names, tagline, x_bio, thread, pons_description, ...(auto ? { logo_kinds: KINDS_FIELD } : {}), ...art }
  if (!letter) p.logo_paths = { ...p.logo_paths, description: NO_LETTER.reduce((s, [a, b]) => s.replace(a, b), p.logo_paths.description) }
  if (pixel) p.logo_image_prompt = { type: 'string', description: 'A short prompt (max 40 words) for an image model. Describe one character portrait for a pixel-art profile picture: who it is (an animal, robot or person tied to the idea), its colours, and one or two accessories from the idea, such as shades, a cap, headphones or a gold chain' }
  else delete p.pixel_art
  return { ...TOOL, eager_input_streaming: true, input_schema: { ...TOOL.input_schema, properties: p, required: auto ? [...TOOL.input_schema.required.slice(0, 5), 'logo_kinds', ...TOOL.input_schema.required.slice(5)] : TOOL.input_schema.required } }
}

// Logo types the creator can pick. With "auto" the writer chooses two that suit the idea.
const LOGO_TYPES = {
  symbol: 'one iconic object from the idea drawn as a single bold flat silhouette, with a few clean geometric cut-outs that define it (think of a revolver cylinder drawn as a scalloped disc with round holes): recognisable at a glance, no outline strokes',
  letter: 'a modern split monogram of the first letter of the ticker: the letter built from chunky pieces with even gaps and softly rounded outer corners, the negative space forming a small deliberate shape that hints at the idea, still readable as the letter at very small sizes',
  mascot: 'a negative-space head of a character or animal from the idea: one bold head silhouette (ears or horns included) where the eyes, nose, mouth and fur markings are carved out as cut-outs, symmetric, confident and calm, not cartoonish',
  pixel: 'a retro pixel-art avatar of a character from the idea (an animal, robot or person), drawn in pixel_art as a 16x16 grid like a classic NFT profile picture: head and shoulders, facing slightly to the side, the body touching the bottom edge, one empty cell of margin on the top, left and right, big readable shapes, shading with one darker shade on the side away from the light and a highlight on top, eyes two cells wide, and one or two accessories from the idea (shades, cap, headphones, gold chain, visor) in their own colours. Draw no outline, it is added automatically. For logo_paths give just a simple filled silhouette of the same head',
  emblem: 'a round badge: a thick circular ring with a simple scene or element from the idea inside it (for example a wave, a horizon, a mountain or a chart line), the inner element flowing to the ring edges',
  '3d': 'a chunky, rounded object with depth: build it from overlapping rounded volumes so it reads as a 3D toy-like form'
}
// Letters and pixel art are only drawn when the creator picks them: an initial says nothing about the idea.
const AUTO_HOW = 'Pick by the idea: mascot when it has an agent, animal or character, symbol when it is about a thing or an action, emblem when it is about a place, a club or a community, 3d when it is a toy, food or product.'
// keep a 16x16 pixel grid only if it is well formed
function cleanPixel(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.rows) || !p.palette) return undefined
  const pal = {}
  for (const [k, v] of Object.entries(p.palette)) if (/^[a-z]$/.test(k) && /^#[0-9a-fA-F]{6}$/.test(String(v))) pal[k] = String(v).toLowerCase()
  if (Object.keys(pal).length < 2) return undefined
  const rows = p.rows.slice(0, 16).map(r => String(r || '').slice(0, 16).padEnd(16, '.').replace(/./g, ch => pal[ch] ? ch : '.'))
  while (rows.length < 16) rows.push('.'.repeat(16))
  const filled = rows.join('').replace(/\./g, '').length
  return filled >= 40 ? { palette: pal, rows } : undefined
}
// silhouette of the pixel art as one path in the 100x100 logo space (for vector cards)
function pixelPath(p) {
  const u = 100 / 18, f = v => +(v.toFixed(2)); let d = ''
  p.rows.forEach((r, y) => { let x = 0; while (x < 16) { if (r[x] === '.') { x++; continue } let e = x; while (e < 16 && r[e] !== '.') e++; d += `M${f((x + 1) * u)} ${f((y + 1) * u)}h${f((e - x) * u)}v${f(u)}h${f(-(e - x) * u)}z`; x = e } })
  return d
}
// a different construction every time, so two tokens with the same first letter never get the same mark
const LETTER_CUTS = [
  'one continuous thick ribbon that folds over itself, with a thin gap where it crosses',
  'two or three large quarter-circles and rounded bars that only touch the letter shape by implication',
  'a solid rounded letter with one object from the idea carved out of it as negative space',
  'parallel thick stripes, all cut at the same slant, that together read as the letter',
  'a stem and a bowl or arm treated as two separate objects from the idea',
  'stacked rounded blocks of different lengths, like a stencil'
]
const VIBES = { degen: 'degen, playful, meme-heavy, lots of energy', clean: 'clean, confident, premium, minimal', funny: 'funny, self-aware, absurd humor', serious: 'serious, utility-focused, trustworthy' }

// Reads the finished parts out of a half-written answer, so the page can show them while the rest is still being written.
export function partial(raw) {
  const S = '"(?:[^"\\\\]|\\\\.)*"', out = {}, js = v => { try { return JSON.parse(v) } catch { return undefined } }
  const at = k => { const m = new RegExp(`"${k}"\\s*:\\s*`).exec(raw); return m ? m.index + m[0].length : -1 }
  const list = (k, item) => { let i = at(k); if (i < 0 || raw[i] !== '[') return; i++; const re = new RegExp(`\\s*,?\\s*(${item})`, 'y'), got = []; for (;;) { re.lastIndex = i; const m = re.exec(raw); if (!m) break; const v = js(m[1]); if (v === undefined) break; got.push(v); i = re.lastIndex } return got }
  const names = list('names', `\\{(?:[^{}"]|${S})*\\}`), thread = list('thread', S)
  if (names && names.length) out.names = names
  if (thread && thread.length) out.thread = thread
  for (const k of ['tagline', 'x_bio', 'pons_description']) { const i = at(k); if (i < 0) continue; const m = new RegExp(S, 'y'); m.lastIndex = i; const r = m.exec(raw), v = r && js(r[0]); if (v) out[k] = v }
  out.step = at('logo_paths') >= 0 ? 'draw' : at('logo_kinds') >= 0 || at('logo_plan') >= 0 ? 'plan' : 'words'
  return out
}
// Reads the text service's event stream. Calls onText with the whole answer so far.
async function readStream(body, onText) {
  const dec = new TextDecoder(); let buf = '', raw = '', text = '', stop = '', err = ''
  for await (const chunk of body) {
    buf += dec.decode(chunk, { stream: true })
    let i; while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1)
      if (!line.startsWith('data:')) continue
      let e; try { e = JSON.parse(line.slice(5)) } catch { continue }
      if (e.type === 'content_block_delta') { if (e.delta.type === 'input_json_delta') { raw += e.delta.partial_json; onText(raw) } else if (e.delta.type === 'text_delta') text += e.delta.text }
      else if (e.type === 'message_delta') stop = (e.delta || {}).stop_reason || stop
      else if (e.type === 'error') err = (e.error || {}).type || 'error'
    }
  }
  if (err) { console.error('text ai stream', err); throw new Error('upstream') }
  let out = null; try { out = raw ? JSON.parse(raw) : null } catch {}
  return { out, text, stop }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!KEY || !APP_ID) return res.status(500).json({ error: 'Server is not configured yet.' })

  let user
  try { user = await verifyPrivy((req.headers.authorization || '').replace(/^Bearer\s+/i, '')) } catch { user = null }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  // a visitor who signs in after the trial keeps that launch
  if (user && body.claim) {
    const gid = String(body.claim).replace(/[^a-f0-9]/g, '').slice(0, 12)
    if (gid.length !== 12 || !(R_URL && R_TOKEN)) return res.status(404).json({ error: 'That trial launch is no longer here.' })
    try {
      const [raw] = await redis([['GETDEL', `opx:guest:${gid}`]])
      if (!raw) return res.status(404).json({ error: 'That trial launch is no longer here.' })
      const g = JSON.parse(raw), item = { id: gid, t: g.t, idea: g.idea, vibe: g.vibe, copy: g.copy }
      await redis([['LPUSH', `opx:h:${user}`, JSON.stringify(item)], ['LTRIM', `opx:h:${user}`, 0, 19], ['SET', `opx:item:${gid}`, JSON.stringify({ user, copy: g.copy }), 'EX', 2592000], ['SADD', 'opx:stats:users', user]])
      return res.status(200).json({ item })
    } catch (e) { console.error('claim', e.message); return res.status(502).json({ error: 'Could not save the trial launch. Try again.' }) }
  }
  const guest = !user && body.guest === true
  if (!user && !guest) return res.status(401).json({ error: 'Please connect to use Launch Copy.' })

  const idea = String(body.idea || '').trim().slice(0, 400)
  const vibe = VIBES[body.vibe] ? body.vibe : 'degen'
  if (idea.length < 3) return res.status(400).json({ error: 'Describe your token idea first.' })
  // optional: the creator's own name and ticker
  const myName = String(body.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40)
  const myTicker = String(body.ticker || '').replace(/^\$/, '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)
  const mine = myName || myTicker
  const logoType = LOGO_TYPES[body.logo] ? body.logo : 'auto'
  const auto = logoType === 'auto'
  let typeA = logoType, typeB = logoType
  const logoBrief = `\nLogo brief: concept A (logo_paths) is ${auto ? 'the type you choose in logo_kinds.a' : LOGO_TYPES[typeA]}${typeA === 'letter' ? ', constructed as ' + LETTER_CUTS[Math.floor(Math.random() * LETTER_CUTS.length)] : ''}. The mark must be original: never recreate or closely resemble the logo of an existing company or project. Concept B is drawn by an image model from logo_image_prompt_b as ${auto ? 'the type you choose in logo_kinds.b' : LOGO_TYPES[typeB] + ', but a clearly different idea and composition from concept A'}.${auto ? ' ' + AUTO_HOW + ' The types are: ' + AUTO_KINDS.map(k => k + ' = ' + LOGO_TYPES[k]).join('; ') + '. Do not draw a letter, an initial or a monogram in either concept, and do not let the silhouette read as one.' : ''} Both must show what the TOKEN IDEA is about, the thing it actually does or is (for an AI agent: the agent itself combined with its subject, e.g. a robot head with a scanning eye for a wallet checker), and fit the name. Never introduce an animal, character or object that neither the idea nor the name is literally about, and never pick a metaphor that needs explaining. One main subject only, no scenes, no extra objects. Do NOT use shields, up arrows, trend lines, candlesticks, bar charts, rockets, generic coins with a dollar sign or circuit patterns unless the name itself is literally about that thing. logo_image_prompt describes concept A for an image model in at most 30 words: exactly one main subject from the idea, named plainly, and its shape, no style words about colour or rendering.`

  const ip = clientIp(req)
  // One launch a day without signing in, per network, with a small total cap. IPv6 counts per /64, because one person owns the whole block.
  const net = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip
  const lim = guest ? await takeLimit('guest', net, net, { user: 1, ip: 1, global: GUEST_CAP, cooldown: 0 }) : await charge('copy', user, ip, { user: Number(process.env.OUTPIX_FREE_COPY) || 2, ip: IP_LIMIT, global: GLOBAL_CAP, cooldown: COOLDOWN })
  if (!lim.ok && guest) return res.status(429).json({ error: lim.reason ? (lim.reason === 'global' ? "Today's free trials are used up. Sign in for 2 free launches a day." : 'Your free trial for today is used. Sign in for 2 free launches a day.') : lim.error, code: lim.reason ? 'guest_used' : undefined })
  if (!lim.ok) return res.status(lim.status).json({ error: lim.error, code: lim.code })
  const left = lim.left, live = body.stream === true
  const line = o => { if (!live || res.writableEnded || res.destroyed) return; if (!res.headersSent) { res.statusCode = 200; res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8'); res.setHeader('X-Accel-Buffering', 'no') } res.write(JSON.stringify(o) + '\n') }
  line({ p: { step: 'words' } })

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8000,
        stream: true,
        thinking: { type: 'between_tools' }, // start writing right away; the logo is planned in logo_plan
        system: 'You are Outpix, a copywriter for memecoin and token launches on Robinhood Chain, launched via the Pons launchpad. Write sharp, original, confident and bullish English copy for crypto Twitter: high energy, community-first, built to make people want to join. Do not add disclaimers such as "not financial advice", "DYOR", "not an investment" or "for entertainment only". Do not promise profits, returns or price targets; sell the story, the meme and the community instead. Keep hashtags out. Always answer by calling the launch_copy tool exactly once, with no other text.',
        tools: [toolFor(typeA === 'pixel', auto, typeA === 'letter')],
        tool_choice: { type: 'auto' },
        messages: [{ role: 'user', content: `Token idea: ${idea}\nVibe: ${VIBES[vibe]}` + logoBrief + (mine ? `\nThe creator already chose${myName ? ` the name "${myName}"` : ''}${myName && myTicker ? ' and' : ''}${myTicker ? ` the ticker $${myTicker}` : ''}. Put it first in names exactly as given${myName ? '' : ' (invent a fitting name for it)'}${myTicker ? '' : ' (invent a fitting ticker for it)'}, with why = a short line on why it works, then add 2 alternative ideas. Use this name and ticker everywhere else: tagline, bio, listing, thread and logo.` : '') }]
      })
    })
    if (!r.ok) { const data = await r.json().catch(() => ({})); console.error('text ai', r.status, data?.error?.type, data?.error?.message); throw new Error('upstream') }
    let seen = '', due = 0
    const got = await readStream(r.body, raw => {
      if (!live || Date.now() < due) return
      due = Date.now() + 250
      const p = partial(raw)
      if (mine && p.names) { const f = p.names[0]; p.names = [{ name: myName || f.name || myTicker, ticker: myTicker || f.ticker, why: f.why, mine: true }, ...p.names.slice(1, 3)] }
      const s = JSON.stringify(p); if (s !== seen) { seen = s; line({ p }) }
    })
    let out = got.out
    if (!out) { const txt = got.text; const m = txt.match(/\{[\s\S]*\}/); if (m) { try { out = JSON.parse(m[0]) } catch {} } }
    if (!out) { console.error('copy empty', got.stop); throw new Error('empty') }
    if (auto) {
      const k = out.logo_kinds || {}
      typeA = AUTO_KINDS.includes(k.a) ? k.a : 'symbol'
      typeB = AUTO_KINDS.includes(k.b) && k.b !== typeA ? k.b : typeA === 'mascot' ? 'symbol' : 'mascot'
    }
    delete out.logo_kinds
    out.logo_kind = typeA
    out.pixel_art = typeA === 'pixel' ? cleanPixel(out.pixel_art) : undefined
    if (out.pixel_art) out.logo_paths = [{ d: pixelPath(out.pixel_art) }]
    out.logo_kind_b = typeB
    if (typeA !== 'pixel') for (const k of ['logo_image_prompt', 'logo_image_prompt_b', 'mascot_prompt']) if (out[k]) out[k] = noPixel(out[k])
    out.logo_alt_paths = []
    if (mine) {
      const names = Array.isArray(out.names) ? out.names : []
      const first = names[0] || {}
      out.names = [{ name: myName || first.name || myTicker, ticker: myTicker || String(first.ticker || '').replace(/^\$/, '').toUpperCase() || 'TOKEN', why: first.why || 'Your pick.', mine: true }, ...names.slice(1, 3)]
    }
    // X bios max out at 160 characters: trim at the last full sentence or word that fits
    if (typeof out.x_bio === 'string' && out.x_bio.length > 160) {
      const cut = out.x_bio.slice(0, 160), dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))
      out.x_bio = dot > 80 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\s]+$/, '')
    }
    const clean = v => (Array.isArray(v) ? v : []).map(x => String((x && x.d) || x || '')).filter(d => d.length > 4 && d.length < 6000 && /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s\-eE]+$/.test(d)).slice(0, 8).map(d => ({ d }))
    out.logo_paths = (Array.isArray(out.logo_paths) ? out.logo_paths : []).map(x => String((x && x.d) || x || '')).filter(d => d.length > 4 && d.length < 6000 && /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s\-eE]+$/.test(d)).slice(0, 8).map(d => ({ d }))
    if (!out.pixel_art) out.logo_paths = fitLogo(out.logo_paths)
    delete out.logo_plan
    const id = crypto.randomBytes(6).toString('hex')
    if (R_URL && R_TOKEN) {
      try {
        if (guest) await redis([['SET', `opx:guest:${id}`, JSON.stringify({ t: Date.now(), idea, vibe, copy: out }), 'EX', 86400], ['INCR', 'opx:stats:launches']])
        else await redis([['LPUSH', `opx:h:${user}`, JSON.stringify({ id, t: Date.now(), idea, vibe, copy: out })], ['LTRIM', `opx:h:${user}`, 0, 19],
          ['SET', `opx:item:${id}`, JSON.stringify({ user, copy: out }), 'EX', 2592000], ['INCR', 'opx:stats:launches'], ['SADD', 'opx:stats:users', user]])
      } catch (e) { console.error('history save', e.message) }
    }
    const done = guest ? { copy: out, left, trial: id } : { copy: out, left, id }
    if (live) { line(done); return res.end() }
    return res.status(200).json(done)
  } catch (e) {
    console.error('copy', e.message); await lim.refund()
    if (res.headersSent) { line({ error: 'Generation failed. No use was counted, try again.' }); return res.end() }
    return res.status(502).json({ error: 'Generation failed. No use was counted, try again.' })
  }
}
