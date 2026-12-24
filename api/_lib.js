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
  const over = nu > lim.user ? `Daily limit reached (${lim.user} per day during beta). Come back tomorrow.` : ni > lim.ip ? 'Daily limit reached for this network. Come back tomorrow.' : ng > lim.global ? 'At full capacity for today. Come back tomorrow.' : ''
  if (over) { await refund(); return { ok: false, error: over } }
  return { ok: true, left: lim.user - nu, refund }
}

// fal.ai helper: runs a model synchronously and returns the JSON result.
export async function fal(model, input) {
  const r = await fetch(`https://fal.run/${model}`, { method: 'POST', headers: { authorization: `Key ${process.env.FAL_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(input) })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) { console.error('fal', model, r.status, JSON.stringify(data).slice(0, 300)); throw new Error('fal ' + r.status) }
  return data
}
export const isFalUrl = u => { try { const h = new URL(u).hostname; return /^https:/.test(u) && (h === 'fal.media' || h.endsWith('.fal.media')) } catch { return false } }
