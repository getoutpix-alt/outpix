import crypto from 'node:crypto'
// Shared helpers for the Outpix API routes (files starting with _ are not routes).
export const APP_ID = process.env.VITE_PRIVY_APP_ID
let jwks = null, jwksAt = 0
async function getKeys() {
  if (jwks && Date.now() - jwksAt < 3600e3) return jwks
  const r = await fetch(`https://auth.privy.io/api/v1/apps/${APP_ID}/jwks.json`)
  if (!r.ok) throw new Error('jwks')
  jwks = (await r.json()).keys || []; jwksAt = Date.now()
  return jwks
}
const b64 = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
export async function verifyPrivy(token) {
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

export async function userFrom(req) {
  try { return await verifyPrivy((req.headers.authorization || '').replace(/^Bearer\s+/i, '')) } catch { return null }
}
const R_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const R_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
export const hasRedis = !!(R_URL && R_TOKEN)
export async function redis(cmds) {
  const r = await fetch(`${R_URL}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${R_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cmds) })
  if (!r.ok) throw new Error('redis ' + r.status)
  return (await r.json()).map(x => x.result)
}
export const parse = s => { try { return JSON.parse(s) } catch { return null } }

// Daily limits per user, per IP and in total, plus a short cooldown. Counts up front; call refund() on failure.
export function clientIp(req) { return String(req.headers['x-real-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown').trim() }
const memL = new Map()
const memIncr = (k, by) => { const v = (memL.get(k) || 0) + by; memL.set(k, v); return v }
export async function takeLimit(kind, user, ip, lim) {
  const d = new Date().toISOString().slice(0, 10), ks = [`opx:${kind}:u:${d}:${user}`, `opx:${kind}:ip:${d}:${ip}`, `opx:${kind}:g:${d}`], cd = `opx:${kind}:cd:${user}`
  let nu, ni, ng
  if (hasRedis) {
    try {
      if (lim.cooldown) { const [ok] = await redis([['SET', cd, '1', 'EX', lim.cooldown, 'NX']]); if (ok !== 'OK') return { ok: false, error: 'Slow down a little, try again in a few seconds.' } }
      ;[nu, , ni, , ng] = await redis([['INCR', ks[0]], ['EXPIRE', ks[0], 90000], ['INCR', ks[1]], ['EXPIRE', ks[1], 90000], ['INCR', ks[2]], ['EXPIRE', ks[2], 90000]])
    } catch (e) { console.error('limit', e.message); return { ok: false, error: 'Busy right now, try again in a minute.' } }
  } else {
    if (lim.cooldown && Date.now() - (memL.get(cd) || 0) < lim.cooldown * 1000) return { ok: false, error: 'Slow down a little, try again in a few seconds.' }
    memL.set(cd, Date.now()); nu = memIncr(ks[0], 1); ni = memIncr(ks[1], 1); ng = memIncr(ks[2], 1)
  }
  const refund = async () => { if (hasRedis) { try { await redis(ks.map(k => ['DECR', k])) } catch {} } else ks.forEach(k => memIncr(k, -1)) }
  const reason = nu > lim.user ? 'user' : ni > lim.ip ? 'ip' : ng > lim.global ? 'global' : ''
  const over = reason === 'user' ? `Free daily limit reached (${lim.user} per day).` : reason === 'ip' ? 'Free daily limit reached for this network.' : reason === 'global' ? 'Free tier is at full capacity for today.' : ''
  if (over) { await refund(); return { ok: false, error: over, reason } }
  return { ok: true, left: lim.user - nu, refund }
}

// Takes pixel-art wording out of an image prompt. Used for every logo type except Pixel, so a normal logo never comes back as pixel art.
export const noPixel = s => String(s || '').replace(/\b(?:\d+\s?-?\s?bit|\d+\s?[x\u00d7]\s?\d+(?=\s*(?:px|pixel|grid))|pixel(?:ated|ised|ized|led|s)?(?:[\s-](?:art|style|grid|look|work))?|voxels?|sprites?|nft|pfp|profile[\s-]pictures?(?:\s+of)?|8bit|16bit|blocky|low[\s-]res(?:olution)?)\b/gi, ' ').replace(/\s+([,.])/g, '$1').replace(/([,.])(?:\s*[,.])+/g, '$1').replace(/\s{2,}/g, ' ').trim()

// Image service helper: runs a model synchronously and returns the JSON result.
export async function fal(model, input) {
  const r = await fetch(`https://fal.run/${model}`, { method: 'POST', headers: { authorization: `Key ${process.env.FAL_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(input) })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) { console.error('image ai', model, r.status, JSON.stringify(data).slice(0, 300)); throw new Error('fal ' + r.status) }
  return data
}
export const isFalUrl = u => { try { const h = new URL(u).hostname; return /^https:/.test(u) && (h === 'fal.media' || h.endsWith('.fal.media')) } catch { return false } }

/* ---------- credits: free daily -> $OUTPIX holder daily credits -> paid USDG credits ---------- */
export const RPC = 'https://rpc.mainnet.chain.robinhood.com'
export const USDG = '0x5fc5360d0400a0fd4f2af552add042d716f1d168'
export const TREASURY = (process.env.OUTPIX_TREASURY || '0x9C10b907f507cF6738d94E101A7Cd0ce46707fe0').toLowerCase()
export const TOKEN_CA = (process.env.OUTPIX_TOKEN_CA || '').toLowerCase()
export const COSTS = { copy: 1, mascot: 2, stk: 6, meme: 1, vid: 1, voice: 1 }
export const PACKS = [{ usdg: 5, credits: 25 }, { usdg: 20, credits: 120 }, { usdg: 50, credits: 350 }]
export const RATE = 5 // credits per USDG for amounts that don't match a pack
// $OUTPIX packs "tokens:credits,...". Priced a little better than USDG; update the env var when the price moves a lot.
export const TOKEN_PACKS = String(process.env.OUTPIX_TOKEN_PACKS || '1000000:30,4000000:150,10000000:420').split(',').map(x => x.split(':').map(Number)).filter(p => p[0] > 0 && p[1] > 0).map(([tokens, credits]) => ({ tokens, credits }))
export const TOKEN_RATE = Number(process.env.OUTPIX_TOKEN_RATE) || 30 // credits per 1M $OUTPIX for amounts that don't match a pack
// Video Studio limits by holder level: free scripts and AI voices a day, and longest video in seconds
export const VIDEO_PERKS = { none: { scripts: 3, voices: 2, seconds: 60 }, holder: { scripts: 8, voices: 5, seconds: 90 }, premium: { scripts: 15, voices: 10, seconds: 120 } }
const perksFor = (daily, bal) => { const premium = bal >= PREMIUM_MIN, noMark = daily > 0; return { noMark, premium, page: noMark || premium, video: VIDEO_PERKS[premium ? 'premium' : noMark ? 'holder' : 'none'] } }
export const PREMIUM_MIN = Number(process.env.OUTPIX_PREMIUM_MIN) || 2000000 // holder-only finishes unlock here
// "min_tokens:daily_credits,..." e.g. 500000:5 means holding 500K $OUTPIX gives 10 credits every day
export const TIERS = String(process.env.OUTPIX_HOLD_TIERS || '500000:5,2000000:15,10000000:50').split(',').map(x => x.split(':').map(Number)).filter(t => t[0] > 0 && t[1] > 0).sort((a, b) => a[0] - b[0])
const today = () => new Date().toISOString().slice(0, 10)

export async function rpc(method, params) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })
  const d = await r.json()
  if (d.error) throw new Error('rpc ' + (d.error.message || ''))
  return d.result
}
const pad = a => a.toLowerCase().replace(/^0x/, '').padStart(64, '0')
const decCache = {}
export async function decimals(token) {
  if (decCache[token] != null) return decCache[token]
  const r = await rpc('eth_call', [{ to: token, data: '0x313ce567' }, 'latest'])
  return (decCache[token] = parseInt(r, 16))
}
export async function walletOf(user) { if (!hasRedis) return null; const [w] = await redis([['GET', `opx:wallet:${user}`]]); return w || null }

// Holder info for a user: token balance (whole tokens) and daily credits from the tiers. Cached 10 minutes.
export async function holder(user, wallet) {
  wallet = wallet || await walletOf(user)
  if (!TOKEN_CA || !wallet) return { enabled: !!TOKEN_CA, balance: 0, daily: 0, perks: perksFor(0, 0) }
  const ck = `opx:bal:${wallet}`
  let [bal] = await redis([['GET', ck]])
  if (bal == null) {
    try {
      const raw = await rpc('eth_call', [{ to: TOKEN_CA, data: '0x70a08231' + pad(wallet) }, 'latest'])
      const dec = await decimals(TOKEN_CA)
      bal = Number(BigInt(raw || '0x0') / 10n ** BigInt(dec))
      await redis([['SET', ck, String(bal), 'EX', 600]])
    } catch (e) { console.error('holder', e.message); bal = 0 }
  }
  bal = Number(bal) || 0
  let daily = 0; for (const [min, cr] of TIERS) if (bal >= min) daily = cr
  return { enabled: true, balance: bal, daily, perks: perksFor(daily, bal) }
}

// Lua: take `cost` from a paid balance only if it is enough.
const TAKE_PAID = "local v=tonumber(redis.call('GET',KEYS[1]) or '0') if v>=tonumber(ARGV[1]) then return redis.call('DECRBY',KEYS[1],ARGV[1]) else return -1 end"

// Charge one generation. Tries the free daily quota, then holder credits, then paid credits.
// Returns { ok, via, left, refund } or { ok:false, status, error, code }.
export async function charge(kind, user, ip, lim) {
  const free = await takeLimit(kind, user, ip, lim)
  if (free.ok) return { ...free, via: 'free' }
  if (!free.reason || !hasRedis) return { ok: false, status: 429, error: free.error }
  const cost = COSTS[kind] || 1
  try {
    const h = await holder(user)
    if (h.daily > 0) {
      const k = `opx:hold:${today()}:${user}`
      const [used] = await redis([['INCRBY', k, cost], ['EXPIRE', k, 90000]])
      if (used <= h.daily) return { ok: true, via: 'holder', left: h.daily - used, refund: async () => { try { await redis([['DECRBY', k, cost]]) } catch {} } }
      await redis([['DECRBY', k, cost]])
    }
    const pk = `opx:paid:${user}`
    const [v] = await redis([['EVAL', TAKE_PAID, 1, pk, cost]])
    if (v >= 0) return { ok: true, via: 'paid', left: v, refund: async () => { try { await redis([['INCRBY', pk, cost]]) } catch {} } }
  } catch (e) { console.error('charge', e.message); return { ok: false, status: 503, error: 'Busy right now, try again in a minute.' } }
  return { ok: false, status: 402, code: 'no_credits', error: `${free.error} Top up credits with $OUTPIX or USDG to keep going.` }
}

// Public usage stats. Never throws.
export async function track(user, counter) {
  if (!hasRedis) return
  try { await redis([['SADD', 'opx:stats:users', user], ['INCR', `opx:stats:${counter}`]]) } catch (e) { console.error('track', e.message) }
}
