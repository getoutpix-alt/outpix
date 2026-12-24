import { userFrom, takeLimit, clientIp, fal } from './_lib.js'

// AI-rendered logo option (fal FLUX.2), shown next to the two vector concepts from Claude.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!process.env.FAL_KEY) return res.status(500).json({ error: 'Logo rendering is not configured yet.' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect first.' })
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const prompt = String(body.prompt || '').replace(/\s+/g, ' ').trim().slice(0, 500)
  if (prompt.length < 10) return res.status(400).json({ error: 'Nothing to draw yet.' })
  const lim = await takeLimit('logo', user, clientIp(req), { user: Number(process.env.OUTPIX_LOGO_LIMIT) || 60, ip: 80, global: Number(process.env.OUTPIX_LOGO_DAILY_CAP) || 300, cooldown: 10 })
  if (!lim.ok) return res.status(429).json({ error: lim.error })
  try {
    const d = await fal('fal-ai/flux-2', { prompt: `${prompt}. Crypto token logo, app icon, one bold centered symbol, clean vector style, smooth shapes, strong silhouette, subtle 3D shading, plain dark background, no text, no letters, no watermark.`, image_size: { width: 1024, height: 1024 }, num_images: 1, output_format: 'png', enable_safety_checker: true })
    const url = d?.images?.[0]?.url
    if (!url || (d.has_nsfw_concepts && d.has_nsfw_concepts[0])) throw new Error('empty')
    return res.status(200).json({ url, left: lim.left })
  } catch (e) { await lim.refund(); return res.status(502).json({ error: 'Logo render failed.' }) }
}
