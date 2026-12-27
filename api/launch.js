import crypto from 'node:crypto'
import { isAddress } from 'viem'
import { userFrom, hasRedis, redis, parse, clientIp, takeLimit, rpc } from './_lib.js'

// Launches a saved Launch Copy result as a real token through the Pons Launch API (docs.ponsfamily.com/launch-api).
// Pons signs, pays gas and the launch fee. The wallet that owns the API key becomes the creator and receives the creator fees:
//   mode "own"    - the creator's own key, passed along for this one request. It is never stored or logged.
//   mode "outpix" - PONS_API_KEY. Fees start at PONS_WALLET, then the team moves them to the creator's wallet (payout) from /admin.
//                   This server holds no private key, so every move is signed by hand. "Moved" is always read from the chain, never assumed.
const API = 'https://launchapi.ponsfamily.com/v1'
const WALLET = /^0x[0-9a-fA-F]{40}$/.test(process.env.PONS_WALLET || '') ? process.env.PONS_WALLET.toLowerCase() : ''
const KEY = WALLET ? process.env.PONS_API_KEY || '' : '' // without the wallet address the fees could not be tracked, so the option stays closed
const FACTORY = '0x134216de473810945cd63d6c874e7a5c42e64ced' // pons v3 launch factory
const PER_USER = Number(process.env.OUTPIX_PONS_LIMIT) || 1, PER_DAY = Number(process.env.OUTPIX_PONS_DAILY_CAP) || 18 // Pons allows 20 a day per wallet
const PAIRS = { ETH: 'ETH', USDG: '0x5fc5360d0400a0fd4f2af552add042d716f1d168', NVDA: '0xd0601ce157db5bdc3162bbac2a2c8af5320d9eec', TSLA: '0x322f0929c4625ed5bad873c95208d54e1c003b2d', AAPL: '0xaf3d76f1834a1d425780943c99ea8a608f8a93f9', SPY: '0x117cc2133c37b721f49de2a7a74833232b3b4c0c' }
const SAY = {
  unauthorized: 'Pons did not accept this API key. Check it and try again.', name_blocked: 'Pons does not allow this name or ticker. Pick another one.',
  duplicate_launch: 'This name and ticker was just launched. Wait ten minutes or change it.', rate_limited: 'Too many requests to Pons. Try again in a moment.',
  budget_exhausted: "Pons has used up today's free launch budget. Nothing was launched. Try again after 00:00 UTC.", daily_limit_reached: 'This key has reached its launches for today. It resets at 00:00 UTC.',
  sponsor_paused: 'Pons has paused API launches for now. Try again later.', moderation_rejected: 'Pons rejected this logo. Try a different one.',
  gas_too_high: 'Gas was too high, so nothing was launched. Try again.', expired: 'The launch was not sent in time. Nothing was launched, try again.', reverted: 'The launch did not go through. No token was made, try again.',
  idempotency_conflict: 'The details changed. Check the launch again.', economics_changed: 'Pons changed its launch terms. Try again.'
}
// Pons shares one daily launch budget between every wallet. Once it says the budget is gone, say so before people fill in the form.
const noBudget = d => ((d && d.error) || {}).code === 'budget_exhausted'
const markBudget = () => redis([['SET', 'opx:ponsbudget', '1', 'EX', Math.max(60, Math.min(1800, 86400 - Math.floor(Date.now() / 1000) % 86400))]])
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
// The wallet that receives a token's creator fees right now, from the pons factory. Null when the token is not a pons launch.
async function feeTo(token) {
  const r = String(await rpc('eth_call', [{ to: FACTORY, data: '0x3cf28b5a' + token.slice(2).toLowerCase().padStart(64, '0') }, 'latest'])).slice(2)
  if (r.length < 15 * 64 || !/1$/.test(r.slice(14 * 64, 15 * 64))) return null
  return '0x' + r.slice(3 * 64 + 24, 4 * 64)
}
// Checks one launch against the chain and marks it done once the fees have left the Outpix wallet.
async function syncMove(id, live) {
  const to = await feeTo(live.token)
  if (!to) return null
  if (to === live.payout || (live.from && to !== live.from)) { live.moved = Date.now(); await redis([['SET', `opx:live:${id}`, JSON.stringify(live)], ['SREM', 'opx:ponsmoves', id], ['LREM', 'opx:ponsdone', 0, id], ['LPUSH', 'opx:ponsdone', id], ['LTRIM', 'opx:ponsdone', 0, 19]]) }
  else if (!live.from) { live.from = to; await redis([['SET', `opx:live:${id}`, JSON.stringify(live)]]) }
  return to
}
// Saves what pons says about a queued launch. Used by the creator's page and by /admin, so a closed tab never loses a launch.
async function settle(lch, rec, d) {
  const out = { status: String(d.status || '') }, id = rec.id
  if (d.status === 'confirmed' && /^0x[0-9a-fA-F]{40}$/.test(d.token || '')) {
    out.token = d.token.toLowerCase(); out.tx = /^0x[0-9a-fA-F]{64}$/.test(d.tx_hash || '') ? d.tx_hash : ''
    const [first] = await redis([['SET', `opx:live:${id}`, JSON.stringify({ token: out.token, tx: out.tx, name: rec.name, symbol: rec.symbol, mode: rec.mode, payout: rec.payout, t: Date.now() }), 'NX']])
    await redis([...(first === 'OK' && rec.mode === 'outpix' ? [['SADD', 'opx:ponsmoves', id]] : []), ...(first === 'OK' ? [['INCR', 'opx:stats:pons']] : []), ['SREM', 'opx:ponsopen', lch], ['DEL', `opx:ponslock:${id}`]])
  } else if (d.status === 'failed' || d.status === 'expired') {
    out.error = SAY[d.status === 'expired' ? 'expired' : (d.error || {}).code] || said(d)
    const [first] = await redis([['SET', `opx:ponsback:${lch}`, '1', 'EX', 604800, 'NX']])
    if (first === 'OK') await redis([['DEL', `opx:ponslock:${id}`], ['SREM', 'opx:ponsopen', lch], ...(rec.mode === 'outpix' ? [['DECR', `opx:pons:u:${rec.day}:${rec.user}`], ['DECR', `opx:pons:g:${rec.day}`]] : [])]) // nothing was launched: give the use back
  }
  return out
}
const isAdmin = req => { const t = process.env.OUTPIX_ADMIN_TOKEN || '', g = String(req.headers['x-admin'] || ''), h = v => crypto.createHash('sha256').update(v).digest(); return !!t && crypto.timingSafeEqual(h(t), h(g)) }
// /admin: launches made with the Outpix key whose fees still have to reach the creator.
async function board() {
  const [open, lost] = await redis([['SMEMBERS', 'opx:ponsopen'], ['SMEMBERS', 'opx:ponslost']])
  const queued = []
  for (const lch of (open || []).slice(0, 20)) {
    const rec = parse((await redis([['GET', `opx:pons:${lch}`]]))[0]); if (!rec) continue
    try { const p = await pons(`/launches/${lch}`, KEY); if (p.ok) { const s = await settle(lch, rec, p.data); if (s.token || s.error) continue } } catch (e) { console.error('pons board', e.message) }
    queued.push({ name: rec.name, symbol: rec.symbol, payout: rec.payout })
  }
  const [ids, done] = await redis([['SMEMBERS', 'opx:ponsmoves'], ['LRANGE', 'opx:ponsdone', 0, 19]]), waiting = [], moved = []
  const load = async l => l.length ? (await redis(l.map(i => ['GET', `opx:live:${i}`]))).map(parse) : []
  const rows = await load(ids || [])
  await Promise.all(rows.slice(0, 40).map(async (x, i) => { if (!x) return; let to = null; try { to = await syncMove(ids[i], x) } catch (e) { console.error('fee read', e.message) } if (!x.moved) waiting.push({ id: ids[i], name: x.name, symbol: x.symbol, token: x.token, payout: x.payout, t: x.t, now: to }) }))
  const again = (await redis([['LRANGE', 'opx:ponsdone', 0, 19]]))[0] || done || []
  for (const x of await load(again)) if (x) moved.push({ name: x.name, symbol: x.symbol, token: x.token, payout: x.payout, moved: x.moved })
  return { wallet: WALLET, factory: FACTORY, ready: !!KEY, more: Math.max(0, rows.length - 40), queued, lost: (lost || []).map(parse).filter(Boolean), waiting: waiting.sort((a, b) => a.t - b.t), moved }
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
    if (req.query.admin) {
      if (!isAdmin(req)) return res.status(403).json({ error: 'Wrong admin token.' })
      if (!hasRedis) return res.status(503).json({ error: 'Not available yet.' })
      try { return res.status(200).json(await board()) } catch (e) { console.error('pons board', e.message); return res.status(502).json({ error: 'Could not load the launches. Try again.' }) }
    }
    if (req.query.token) { // public: who receives a pons token's creator fees right now
      const t = String(req.query.token); if (!/^0x[0-9a-fA-F]{40}$/.test(t)) return res.status(400).json({ error: 'Bad address.' })
      try { const to = await feeTo(t); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30'); return res.status(200).json({ token: t.toLowerCase(), creatorFeesTo: to }) } catch (e) { console.error('fee read', e.message); return res.status(502).json({ error: 'The chain could not be read right now.' }) }
    }
    const id = idOf(req.query.id)
    if (id) { // public: is this launch live, and at which address
      if (!hasRedis) return res.status(200).json({ token: null })
      try { const t = parse((await redis([['GET', `opx:live:${id}`]]))[0]); if (!t) return res.status(200).json({ token: null })
        const out = { token: t.token, name: t.name, symbol: t.symbol }
        if (t.payout) {
          if (!t.moved) { const [go] = await redis([['SET', `opx:feechk:${id}`, '1', 'EX', 20, 'NX']]); if (go === 'OK') try { await syncMove(id, t) } catch (e) { console.error('fee read', e.message) } }
          out.fees = { to: t.payout.slice(0, 6) + '\u2026' + t.payout.slice(-4), moved: !!t.moved }
        }
        return res.status(200).json(out) } catch { return res.status(200).json({ token: null }) }
    }
    let open = false
    try { const s = await pons('/status'); open = s.ok && !!s.data.accepting_launches } catch (e) { console.error('pons status', e.message) }
    let full = false; if (hasRedis) try { full = !!(await redis([['GET', 'opx:ponsbudget']]))[0] } catch (e) { console.error('budget flag', e.message) }
    return res.status(200).json({ open, full, outpix: !!KEY, wallet: WALLET, pairs: Object.keys(PAIRS), perDay: PER_USER })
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
      Object.assign(out, await settle(lch, rec, d))
      return res.status(200).json(out)
    }

    if (live) return res.status(409).json({ error: 'This launch is already live on Pons.', token: parse(live).token })
    const f = build(b, outpix)
    if (f.error) return res.status(400).json({ error: f.error })
    let payout
    if (outpix) { // where the creator fees go after the move. A typo here would be permanent, so it is checked hard.
      payout = clean(b.payout, 60)
      if (!isAddress(payout)) return res.status(400).json({ error: 'Check your wallet address. It starts with 0x and has 42 characters.' })
      payout = payout.toLowerCase()
      if (payout === WALLET || payout === FACTORY || /^0x0{30}/.test(payout) || /dead$/.test(payout)) return res.status(400).json({ error: 'Use your own wallet address for the creator fees.' })
      let code; try { code = await rpc('eth_getCode', [payout, 'latest']) } catch (e) { console.error('code read', e.message); return res.status(502).json({ error: 'Could not check your wallet on Robinhood Chain. Try again in a moment.' }) }
      if (code && code !== '0x' && !/^0xef0100/i.test(code)) return res.status(400).json({ error: 'That address is a contract, not a wallet. Use your own wallet address.' })
    }

    if (b.action === 'check') { // validates and simulates at Pons, launches nothing
      const lim = await takeLimit('ponscheck', user, clientIp(req), { user: 40, ip: 80, global: 2000, cooldown: 2 })
      if (!lim.ok) return res.status(429).json({ error: lim.error })
      if ((await redis([['GET', 'opx:ponsbudget']]))[0]) return res.status(400).json({ error: SAY.budget_exhausted })
      const p = await pons('/launches/preview', key, f.body)
      if (!p.ok) { if (noBudget(p.data)) await markBudget(); return res.status(400).json({ error: said(p.data) }) }
      return res.status(200).json({ ok: true })
    }
    if (b.action !== 'launch' || b.agree !== true) return res.status(400).json({ error: 'Confirm the launch first.' })

    // the creator types the ticker as the last step, so a stray tap or an old open tab never launches a token
    if (clean(b.confirm, 20).toUpperCase() !== f.body.symbol) return res.status(400).json({ error: `Nothing was launched. Reload the page and type ${f.body.symbol} to confirm.` })

    // one launch per saved result, and a retry of the same details never makes a second token
    const idem = crypto.createHash('sha256').update(JSON.stringify([user, id, b.mode, payout || '', f.body, outpix ? '' : crypto.createHash('sha256').update(key).digest('hex')])).digest('hex').slice(0, 48)
    const [lock, held] = await redis([['SET', `opx:ponslock:${id}`, idem, 'EX', 600, 'NX'], ['GET', `opx:ponslock:${id}`]])
    if (lock !== 'OK' && held !== idem) return res.status(409).json({ error: 'A launch for this token is already on its way. Wait a few minutes.' })
    let lim = null
    if (outpix && lock === 'OK') {
      lim = await takeLimit('pons', user, clientIp(req), { user: PER_USER, ip: 3, global: PER_DAY, cooldown: 0 })
      if (!lim.ok) { await redis([['DEL', `opx:ponslock:${id}`]]); return res.status(429).json({ error: lim.reason === 'global' ? "Today's launches with the Outpix key are used up. Use your own Pons key or come back after 00:00 UTC." : `You can launch ${PER_USER} token a day with the Outpix key. Use your own Pons key for more.` }) }
    }
    // if the answer gets lost on the way back, /admin still knows whose token this might be. Cleared as soon as pons answers.
    const maybe = outpix ? JSON.stringify({ name: f.body.name, symbol: f.body.symbol, payout, idem: idem.slice(0, 12) }) : ''
    if (outpix) await redis([['SADD', 'opx:ponslost', maybe]])
    const p = await pons('/launches', key, f.body, idem)
    if (!p.ok) {
      if (noBudget(p.data)) await markBudget()
      if (p.status < 500 || ((p.data || {}).error || {}).code === 'sponsor_paused') { await redis([['DEL', `opx:ponslock:${id}`], ['SREM', 'opx:ponslost', maybe || '-']]); if (lim) await lim.refund() } // refused before anything was queued
      return res.status(p.status === 429 ? 429 : 400).json({ error: said(p.data) })
    }
    const lch = String(p.data.id || '')
    if (!/^lch_[A-Za-z0-9_-]{4,80}$/.test(lch)) { console.error('pons id shape'); return res.status(502).json({ error: 'Pons took the launch but sent no id. Check your launches on ponsfamily.com before you try again.' }) }
    await redis([['SET', `opx:pons:${lch}`, JSON.stringify({ user, id, mode: b.mode, payout, name: f.body.name, symbol: f.body.symbol, day: new Date().toISOString().slice(0, 10) }), 'EX', outpix ? 7776000 : 604800], ...(outpix ? [['SADD', 'opx:ponsopen', lch], ['SREM', 'opx:ponslost', maybe]] : [])])
    return res.status(200).json({ launch: lch, status: 'queued', wait: Math.min(10000, Math.max(1000, Number(p.data.poll_after_ms) || 2000)) })
  } catch (e) {
    console.error('pons', e.name, String(e.message).replace(/pons_live_\S+/g, '[key]').slice(0, 160))
    return res.status(502).json({ error: 'Pons did not answer. Press the button again: the same details never make two tokens.' })
  }
}
