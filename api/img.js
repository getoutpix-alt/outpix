import { hasRedis, redis } from './_lib.js'

// Image logos shared to the gallery (AI renders and uploads), stored as small data URLs.
export default async function handler(req, res) {
  const id = String(req.query.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16)
  if (!id || !hasRedis) return res.status(404).end()
  try {
    const [d] = await redis([['GET', `opx:${req.query.banner ? 'banner' : 'img'}:${id}`]])
    const m = typeof d === 'string' && d.match(/^data:(image\/(?:png|jpeg));base64,(.+)$/)
    if (!m) return res.status(404).end()
    res.setHeader('Content-Type', m[1])
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    return res.status(200).send(Buffer.from(m[2], 'base64'))
  } catch (e) { console.error('img', e.message); return res.status(500).end() }
}
