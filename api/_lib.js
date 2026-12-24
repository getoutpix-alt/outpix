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
