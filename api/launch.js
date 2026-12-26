import crypto from 'node:crypto'
import { userFrom, hasRedis, redis, parse, clientIp, takeLimit } from './_lib.js'

// Launches a saved Launch Copy result as a real token through the Pons Launch API (docs.ponsfamily.com/launch-api).
// Pons signs, pays gas and the launch fee. The wallet that owns the API key becomes the creator and receives the creator fees:
//   mode "own"    - the creator's own key, passed along for this one request. It is never stored or logged.
//   mode "outpix" - PONS_API_KEY, so creator fees go to the Outpix wallet. The page says so before anyone can launch.
const API = 'https://launchapi.ponsfamily.com/v1'
const KEY = process.env.PONS_API_KEY || ''
const PER_USER = Number(process.env.OUTPIX_PONS_LIMIT) || 1, PER_DAY = Number(process.env.OUTPIX_PONS_DAILY_CAP) || 18 // Pons allows 20 a day per wallet
const PAIRS = { ETH: 'ETH', USDG: '0x5fc5360d0400a0fd4f2af552add042d716f1d168', NVDA: '0xd0601ce157db5bdc3162bbac2a2c8af5320d9eec', TSLA: '0x322f0929c4625ed5bad873c95208d54e1c003b2d', AAPL: '0xaf3d76f1834a1d425780943c99ea8a608f8a93f9', SPY: '0x117cc2133c37b721f49de2a7a74833232b3b4c0c' }
const SAY = {
  unauthorized: 'Pons did not accept this API key. Check it and try again.', name_blocked: 'Pons does not allow this name or ticker. Pick another one.',
  duplicate_launch: 'This name and ticker was just launched. Wait ten minutes or change it.', rate_limited: 'Too many requests to Pons. Try again in a moment.',
  budget_exhausted: "Pons has used up today's free launch budget. It resets at 00:00 UTC.", daily_limit_reached: 'This key has reached its launches for today. It resets at 00:00 UTC.',
  sponsor_paused: 'Pons has paused API launches for now. Try again later.', moderation_rejected: 'Pons rejected this logo. Try a different one.',
  gas_too_high: 'Gas was too high, so nothing was launched. Try again.', expired: 'The launch was not sent in time. Nothing was launched, try again.', reverted: 'The launch did not go through. No token was made, try again.',
  idempotency_conflict: 'The details changed. Check the launch again.', economics_changed: 'Pons changed its launch terms. Try again.'
}
const idOf = v => String(v || '').replace(/[^a-z0-9]/gi, '').slice(0, 16)
const clean = (v, n) => String(v || '').trim().slice(0, n)

async function pons(path, key, body, idem) {
  const headers = { 'user-agent': 'Outpix/1.0 (+https://www.outpix.xyz)', accept: 'application/json' }
  if (key) headers.authorization = `Bearer ${key}`
  if (body) headers['content-type'] = 'application/json'
  if (idem) headers['idempotency-key'] = idem
  const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(28000) })
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }
}
const said = d => { const e = (d && d.error) || {}; return SAY[e.code] || clean(e.message, 200) || 'Pons could not take this launch. Try again.' }

// Turns the form into the exact body Pons expects, or an error for the creator.
function build(b, outpix) {
  const name = clean(b.name, 60).replace(/\s+/g, ' '), symbol = clean(b.symbol, 20).replace(/^\$/, '').toUpperCase()
  if (!/^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/.test(name) || name.length > 32) return { error: 'Use only letters, numbers and single spaces in the name, 32 characters at most.' }
  if (!/^[A-Z0-9]{1,10}$/.test(symbol)) return { error: 'Use only letters and numbers in the ticker, 10 characters at most.' }
  const flat = (name + ' ' + symbol).toLowerCase().replace(/ /g, '')
  if (/outpix/.test(flat)) return { error: 'Names with Outpix are reserved, so nobody mistakes a token for $OUTPIX.' }
  if (outpix && (/^(pons|robinhood|privy)/.test(flat) || /^(PONS|HOOD|USDG|ETH|WETH|BTC)$/.test(symbol))) return { error: 'This name or ticker is reserved. Pick another one.' }
  const image = String(b.image || '')
  if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length < 200) return { error: 'The logo could not be read. Pick it again.' }
  if (image.length > 4000000) return { error: 'That logo file is too large.' }
  if (!Object.hasOwn(PAIRS, b.pair || 'ETH')) return { error: 'Pick a pair from the list.' }
  const socials = {}, s = b.socials || {}
  const tw = clean(s.twitter, 120).replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '')
  if (tw) { if (!/^\w{1,15}$/.test(tw)) return { error: 'Check the X handle.' }; socials.twitter = tw }
  const tg = clean(s.telegram, 120).replace(/^(https?:\/\/)?(www\.)?t\.me\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '')
  if (tg) { if (!/^\w{5,32}$/.test(tg)) return { error: 'Check the Telegram handle.' }; socials.telegram = tg }
  const web = clean(s.website, 200)
  if (web) { let u; try { u = new URL(/^https?:\/\//i.test(web) ? web : 'https://' + web) } catch {} if (!u || u.protocol !== 'https:' || u.username || !/\.[a-z]{2,}$/i.test(u.hostname)) return { error: 'The website must be an https link.' }; socials.website = u.href }
  const body = { name, symbol, image_base64: image, pair_token: PAIRS[b.pair || 'ETH'], creator_tax_bps: 0, buyback_enabled: false }
  if (Object.keys(socials).length) body.socials = socials
  return { body }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'GET') {
    const id = idOf(req.query.id)
    if (id) { // public: is this launch live, and at which address
      if (!hasRedis) return res.status(200).json({ token: null })
      try { const t = parse((await redis([['GET', `opx:live:${id}`]]))[0]); return res.status(200).json(t ? { token: t.token, name: t.name, symbol: t.symbol } : { token: null }) } catch { return res.status(200).json({ token: null }) }
    }
    let open = false
    try { const s = await pons('/status'); open = s.ok && !!s.data.accepting_launches } catch (e) { console.error('pons status', e.message) }
    return res.status(200).json({ open, outpix: !!KEY, wallet: /^0x[0-9a-fA-F]{40}$/.test(process.env.PONS_WALLET || '') ? process.env.PONS_WALLET : '', pairs: Object.keys(PAIRS), perDay: PER_USER })
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!hasRedis) return res.status(503).json({ error: 'Not available yet.' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect first.' })
  const b = typeof req.body === 'string' ? parse(req.body || '{}') || {} : (req.body || {}), id = idOf(b.id), outpix = b.mode === 'outpix'
  if (!outpix && b.mode !== 'own') return res.status(400).json({ error: 'Choose who receives the creator fees.' })
  const key = outpix ? KEY : clean(b.key, 300)
  if (outpix && !key) return res.status(503).json({ error: 'Launching with the Outpix key is not open yet.' })
  if (!/^pons_live_[A-Za-z0-9_-]{8,250}$/.test(key)) { if (outpix) console.error('pons key format'); return res.status(400).json({ error: outpix ? 'Launching with the Outpix key is not available right now.' : 'That does not look like a Pons API key. It starts with pons_live_' }) }

  try {
    const [rawItem, live] = await redis([['GET', `opx:item:${id || '-'}`], ['GET', `opx:live:${id || '-'}`]])
    const item = parse(rawItem)
    if (!item || item.user !== user) return res.status(404).json({ error: 'Open one of your own launches first.' })

    if (b.action === 'poll') {
      const lch = String(b.launch || '')
      if (!/^lch_[A-Za-z0-9_-]{4,80}$/.test(lch)) return res.status(400).json({ error: 'Bad request.' })
      const rec = parse((await redis([['GET', `opx:pons:${lch}`]]))[0])
      if (!rec || rec.user !== user || rec.id !== id) return res.status(404).json({ error: 'Launch not found.' })
      const p = await pons(`/launches/${lch}`, key)
      if (!p.ok) return res.status(p.status === 429 ? 429 : 502).json({ error: said(p.data), retry: true })
      const d = p.data, out = { status: String(d.status || ''), held: !!d.held_for_gas, wait: Math.min(10000, Math.max(1000, Number(d.poll_after_ms) || 2000)) }
      if (d.status === 'confirmed' && /^0x[0-9a-fA-F]{40}$/.test(d.token || '')) {
        out.token = d.token.toLowerCase(); out.tx = /^0x[0-9a-fA-F]{64}$/.test(d.tx_hash || '') ? d.tx_hash : ''
        await redis([['SET', `opx:live:${id}`, JSON.stringify({ token: out.token, tx: out.tx, name: rec.name, symbol: rec.symbol, mode: rec.mode, t: Date.now() })], ['DEL', `opx:ponslock:${id}`]])
        const [first] = await redis([['SET', `opx:ponscount:${lch}`, '1', 'EX', 604800, 'NX']]); if (first === 'OK') await redis([['INCR', 'opx:stats:pons']])
      } else if (d.status === 'failed' || d.status === 'expired') {
        out.error = SAY[d.status === 'expired' ? 'expired' : (d.error || {}).code] || said(d)
        const [first] = await redis([['SET', `opx:ponsback:${lch}`, '1', 'EX', 604800, 'NX']])
        if (first === 'OK') await redis([['DEL', `opx:ponslock:${id}`], ...(rec.mode === 'outpix' ? [['DECR', `opx:pons:u:${rec.day}:${user}`], ['DECR', `opx:pons:g:${rec.day}`]] : [])]) // nothing was launched: give the use back
      }
      return res.status(200).json(out)
    }

    if (live) return res.status(409).json({ error: 'This launch is already live on Pons.', token: parse(live).token })
    const f = build(b, outpix)
    if (f.error) return res.status(400).json({ error: f.error })

    if (b.action === 'check') { // validates and simulates at Pons, launches nothing
      const lim = await takeLimit('ponscheck', user, clientIp(req), { user: 40, ip: 80, global: 2000, cooldown: 2 })
      if (!lim.ok) return res.status(429).json({ error: lim.error })
      const p = await pons('/launches/preview', key, f.body)
      if (!p.ok) return res.status(400).json({ error: said(p.data) })
      return res.status(200).json({ ok: true })
    }
    if (b.action !== 'launch' || b.agree !== true) return res.status(400).json({ error: 'Confirm the launch first.' })

    // one launch per saved result, and a retry of the same details never makes a second token
    const idem = crypto.createHash('sha256').update(JSON.stringify([user, id, b.mode, f.body, outpix ? '' : crypto.createHash('sha256').update(key).digest('hex')])).digest('hex').slice(0, 48)
    const [lock, held] = await redis([['SET', `opx:ponslock:${id}`, idem, 'EX', 600, 'NX'], ['GET', `opx:ponslock:${id}`]])
    if (lock !== 'OK' && held !== idem) return res.status(409).json({ error: 'A launch for this token is already on its way. Wait a few minutes.' })
    let lim = null
    if (outpix && lock === 'OK') {
      lim = await takeLimit('pons', user, clientIp(req), { user: PER_USER, ip: 3, global: PER_DAY, cooldown: 0 })
      if (!lim.ok) { await redis([['DEL', `opx:ponslock:${id}`]]); return res.status(429).json({ error: lim.reason === 'global' ? "Today's launches with the Outpix key are used up. Use your own Pons key or come back after 00:00 UTC." : `You can launch ${PER_USER} token a day with the Outpix key. Use your own Pons key for more.` }) }
    }
    const p = await pons('/launches', key, f.body, idem)
    if (!p.ok) {
      if (p.status < 500) { await redis([['DEL', `opx:ponslock:${id}`]]); if (lim) await lim.refund() } // refused before anything was queued
      return res.status(p.status === 429 ? 429 : 400).json({ error: said(p.data) })
    }
    const lch = String(p.data.id || '')
    if (!/^lch_[A-Za-z0-9_-]{4,80}$/.test(lch)) { console.error('pons id shape'); return res.status(502).json({ error: 'Pons took the launch but sent no id. Check your launches on ponsfamily.com before you try again.' }) }
    await redis([['SET', `opx:pons:${lch}`, JSON.stringify({ user, id, mode: b.mode, name: f.body.name, symbol: f.body.symbol, day: new Date().toISOString().slice(0, 10) }), 'EX', 604800]])
    return res.status(200).json({ launch: lch, status: 'queued', wait: Math.min(10000, Math.max(1000, Number(p.data.poll_after_ms) || 2000)) })
  } catch (e) {
    console.error('pons', e.name, String(e.message).replace(/pons_live_\S+/g, '[key]').slice(0, 160))
    return res.status(502).json({ error: 'Pons did not answer. Press the button again: the same details never make two tokens.' })
  }
}
