import { userFrom, charge, track, clientIp, fal, isFalUrl } from './_lib.js'

// Telegram sticker pack: the user's mascot in six poses (fal FLUX.2 edit), then background removed (BiRefNet).
const POSES = [
  ['GM', 'waving hello with a big warm smile, morning energy'],
  ['LFG', 'jumping with both fists in the air, super hyped'],
  ['WAGMI', 'giving a confident thumbs up and a wink'],
  ['HODL', 'hugging a big glowing coin tightly with determination'],
  ['TICKER', 'proudly pointing at the viewer, heroic pose'],
  ['TO THE MOON', 'riding a small rocket upward, excited']
]
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!process.env.FAL_KEY) return res.status(500).json({ error: 'Stickers are not configured yet.' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect to make stickers.' })
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const src = String(body.mascot_url || '')
  if (!isFalUrl(src)) return res.status(400).json({ error: 'Generate your mascot first, then make stickers.' })
  const lim = await charge('stk', user, clientIp(req), { user: Number(process.env.OUTPIX_FREE_STICKERS) || 1, ip: 5, global: Number(process.env.OUTPIX_STICKER_DAILY_CAP) || 40, cooldown: 30 })
  if (!lim.ok) return res.status(lim.status).json({ error: lim.error, code: lim.code })
  try {
    const out = await Promise.all(POSES.map(async ([label, pose]) => {
      const e = await fal('fal-ai/flux-2/edit', { prompt: `The same character as in the reference image, ${pose}. Full body, centered, cute sticker style with a thick white outline, flat plain white background, no text, no letters.`, image_urls: [src], image_size: { width: 768, height: 768 }, num_images: 1, output_format: 'png', enable_safety_checker: true })
      const u = e?.images?.[0]?.url; if (!u || (e.has_nsfw_concepts && e.has_nsfw_concepts[0])) throw new Error('empty')
      const b = await fal('fal-ai/birefnet/v2', { image_url: u, output_format: 'png' })
      return { label, url: b?.image?.url || u }
    }))
    await track(user, 'stickers')
    return res.status(200).json({ stickers: out, left: lim.left })
  } catch (e) {
    await lim.refund()
    return res.status(502).json({ error: 'Sticker generation failed. No use was counted, try again.' })
  }
}
