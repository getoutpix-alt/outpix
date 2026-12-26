import { userFrom, charge, clientIp, track, holder, hasRedis } from './_lib.js'

// POST {idea, name, ticker, type}: writes a scene-by-scene script for the Video Studio. The video itself is rendered in the browser.
const KEY = process.env.ANTHROPIC_API_KEY
const MODEL = 'claude-sonnet-5-5'
const KINDS = ['text', 'logo', 'stat', 'list', 'count', 'end']
const THEMES = ['midnight', 'chrome', 'aura', 'glass', 'studio', 'paper', 'terminal', 'horizon', 'bold']
const FONTS = ['clean', 'grotesk', 'serif', 'mono', 'wide', 'poster']
const MOTIONS = ['rise', 'words', 'type', 'zoom', 'letters']
const MUSIC = ['lofi', 'pulse', 'ambient', 'bright']
const TOOL = {
  name: 'video',
  description: 'A short motion-graphics video, scene by scene.',
  input_schema: {
    type: 'object',
    properties: {
      theme: { type: 'string', enum: THEMES, description: 'midnight: soft black, elegant. chrome: black with silver shine. aura: warm moving gradient. glass: frosted panel over colour. studio: clean white product look. paper: retro print. terminal: code and agents. horizon: synthwave grid. bold: one solid bright colour.' },
      accent: { type: 'string', description: 'Accent colour as #rrggbb that suits the subject.' },
      font: { type: 'string', enum: FONTS }, motion: { type: 'string', enum: MOTIONS }, music: { type: 'string', enum: MUSIC },
      scenes: {
        type: 'array', minItems: 3, maxItems: 7,
        items: {
          type: 'object',
          properties: {
            kind: { type: 'string', enum: KINDS, description: 'text: a big line plus an optional smaller one. logo: logo reveal with the name. stat: title is one number taken from the request, body says what it is. list: title plus 2-5 short points in body, one per line. count: countdown, title is the line above it, body is the start number (3 or 5). end: closing line, body is a short button text or website.' },
            kicker: { type: 'string', description: 'Optional tiny label above, max 24 characters.' },
            title: { type: 'string', description: 'Max 60 characters. Wrap one key word in *asterisks* to colour it.' },
            body: { type: 'string', description: 'Max 110 characters. For list: one point per line, max 40 characters each.' },
            voice: { type: 'string', description: 'What a narrator says during this scene: one natural spoken sentence that adds to the screen text instead of repeating it. Max 100 characters. No symbols, no asterisks.' },
            seconds: { type: 'number', description: '2 to 5' }
          },
          required: ['kind', 'title', 'body', 'voice', 'seconds']
        }
      }
    },
    required: ['theme', 'accent', 'font', 'motion', 'music', 'scenes']
  }
}
const clean = (s, n) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f<>]/g, ' ').trim().slice(0, n)
const pick = (v, list) => list.includes(v) ? v : list[0]

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!KEY) return res.status(500).json({ error: 'Script writing is not configured yet.' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect first.' })
  let body; try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}) } catch { return res.status(400).json({ error: 'Bad request.' }) }
  const idea = clean(body.idea, 500), name = clean(body.name, 40), ticker = clean(body.ticker, 12).replace(/^\$/, '').toUpperCase()
  if (idea.length < 5) return res.status(400).json({ error: 'Describe the video first.' })
  let mine = 3; try { if (hasRedis) mine = (await holder(user)).perks.video.scripts } catch (e) { console.error('video perks', e.message) }
  const lim = await charge('vid', user, clientIp(req), { user: mine, ip: 30, global: 400, cooldown: 8 })
  if (!lim.ok) return res.status(lim.status).json({ error: lim.error, code: lim.code })
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODEL, max_tokens: 2200,
        system: 'You are a motion designer and copywriter for product and token launch videos posted on X. Write a tight script with a strong first scene, one idea per scene, and a clear ending. Short plain words, confident, no hype clichés, no emoji, no hashtags. Write in the language of the request. Use only facts, numbers, dates and links that are in the request: never invent statistics, partners, audits, dates, prices or websites. Use a stat scene only if the request contains a number. No price predictions or promises of profit. No real people. Pick a look that suits the subject. Always answer with the video tool.',
        tools: [TOOL], tool_choice: { type: 'auto' },
        messages: [{ role: 'user', content: `Project: ${name || 'not named'}${ticker ? ` ($${ticker})` : ''}\nVideo request: ${idea}` }]
      })
    })
    const data = await r.json()
    if (!r.ok) { console.error('text ai', r.status, data?.error?.message); throw new Error('upstream') }
    const out = (data.content || []).find(c => c.type === 'tool_use')?.input
    const scenes = (Array.isArray(out?.scenes) ? out.scenes : []).filter(s => s && s.title).slice(0, 7).map(s => ({
      kind: pick(s.kind, KINDS), kicker: clean(s.kicker, 30), title: clean(s.title, 90), body: clean(s.body, 260), say: clean(s.voice, 160).replace(/\*/g, ''),
      dur: Math.min(6, Math.max(2, Math.round((Number(s.seconds) || 3) * 2) / 2))
    }))
    if (scenes.length < 2) throw new Error('empty')
    await track(user, 'videos')
    return res.status(200).json({ video: { theme: pick(out.theme, THEMES), accent: /^#[0-9a-f]{6}$/i.test(out.accent || '') ? out.accent : '', font: pick(out.font, FONTS), motion: pick(out.motion, MOTIONS), music: pick(out.music, MUSIC), scenes } })
  } catch (e) {
    await lim.refund()
    console.error('video', e.message)
    return res.status(502).json({ error: 'The script could not be written. Nothing was charged, try again.' })
  }
}
