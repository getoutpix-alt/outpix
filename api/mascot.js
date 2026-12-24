import crypto from 'node:crypto'
import { charge, track } from './_lib.js'

// Mascot image generation through fal.ai (FLUX.2), behind Privy login and daily limits.
const APP_ID = process.env.VITE_PRIVY_APP_ID
const FAL_KEY = process.env.FAL_KEY
const FAL_MODEL = 'fal-ai/flux-2'
const USER_LIMIT = Number(process.env.OUTPIX_MASCOT_LIMIT) || 3
const IP_LIMIT = Number(process.env.OUTPIX_MASCOT_IP_LIMIT) || 8
const GLOBAL_CAP = Number(process.env.OUTPIX_MASCOT_DAILY_CAP) || 150
const COOLDOWN = 20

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

/* ---------- limits (Upstash Redis, memory fallback) ---------- */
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
const keys = (user, ip) => { const d = day(); return [`opx:m:u:${d}:${user}`, `opx:m:ip:${d}:${ip}`, `opx:m:g:${d}`] }
async function take(user, ip) {
  const [ku, ki, kg] = keys(user, ip), cd = `opx:m:cd:${user}`
  let nu, ni, ng
  if (R_URL && R_TOKEN) {
    try {
      const [cool] = await redis([['SET', cd, '1', 'EX', COOLDOWN, 'NX']])
      if (cool !== 'OK') return { ok: false, error: 'Slow down a little, try again in a few seconds.' }
      ;[nu, , ni, , ng] = await redis([['INCR', ku], ['EXPIRE', ku, 90000], ['INCR', ki], ['EXPIRE', ki, 90000], ['INCR', kg], ['EXPIRE', kg, 90000]])
    } catch (e) { console.error('limit store', e.message); return { ok: false, error: 'Mascot generator is busy right now, try again in a minute.' } }
  } else {
    if (Date.now() - (mem.get(cd) || 0) < COOLDOWN * 1000) return { ok: false, error: 'Slow down a little, try again in a few seconds.' }
    mem.set(cd, Date.now()); nu = memIncr(ku, 1); ni = memIncr(ki, 1); ng = memIncr(kg, 1)
  }
  const over = nu > USER_LIMIT ? `Daily mascot limit reached (${USER_LIMIT} per day during beta). Come back tomorrow.`
    : ni > IP_LIMIT ? 'Daily mascot limit reached for this network. Come back tomorrow.'
    : ng > GLOBAL_CAP ? 'The mascot generator is at full capacity for today. Come back tomorrow.' : ''
  if (over) { await refund(user, ip); return { ok: false, error: over } }
  return { ok: true, left: USER_LIMIT - nu }
}
async function refund(user, ip) {
  const ks = keys(user, ip)
  if (R_URL && R_TOKEN) { try { await redis(ks.map(k => ['DECR', k])) } catch {} }
  else ks.forEach(k => memIncr(k, -1))
}

const STYLE = 'Crypto token mascot character, full body, centered, bold readable silhouette, expressive face, polished 3D render, soft studio lighting, clean dark gradient background, high detail, no text, no letters, no watermark, no logos.'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!FAL_KEY || !APP_ID) return res.status(500).json({ error: 'Mascot generator is not configured yet.' })

  let user
  try { user = await verifyPrivy((req.headers.authorization || '').replace(/^Bearer\s+/i, '')) } catch { user = null }
  if (!user) return res.status(401).json({ error: 'Please connect to generate a mascot.' })

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const prompt = String(body.prompt || '').replace(/\s+/g, ' ').trim().slice(0, 700)
  if (prompt.length < 10) return res.status(400).json({ error: 'Write your launch first, then generate the mascot.' })

  const ip = String(req.headers['x-real-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown').trim()
  const lim = await charge('mascot', user, ip, { user: Number(process.env.OUTPIX_FREE_MASCOT) || 1, ip: IP_LIMIT, global: GLOBAL_CAP, cooldown: COOLDOWN })
  if (!lim.ok) return res.status(lim.status).json({ error: lim.error, code: lim.code })

  try {
    const r = await fetch(`https://fal.run/${FAL_MODEL}`, {
      method: 'POST',
      headers: { authorization: `Key ${FAL_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: `${prompt}\n\n${STYLE}`, image_size: { width: 1024, height: 1024 }, num_images: 1, output_format: 'png', enable_safety_checker: true })
    })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) { console.error('fal', r.status, JSON.stringify(data).slice(0, 300)); throw new Error('upstream') }
    const url = data?.images?.[0]?.url
    if (!url || (data.has_nsfw_concepts && data.has_nsfw_concepts[0])) throw new Error('empty')
    await track(user, 'mascots')
    return res.status(200).json({ url, left: lim.left })
  } catch (e) {
    await lim.refund()
    return res.status(502).json({ error: 'Mascot generation failed. No use was counted, try again.' })
  }
}
