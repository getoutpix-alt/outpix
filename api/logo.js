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
  const STYLE = {
    symbol: 'Crypto token logo, app icon, one bold centered symbol with clean geometric cut-outs, modern flat vector, strong silhouette',
    letter: 'Modern split monogram logo, one large letter built from separate pieces with thin even gaps and flowing curves, premium brand lettermark, app icon',
    mascot: 'Negative-space animal or character head logo, bold symmetric silhouette with eyes nose and markings carved out, confident, flat vector, app icon, centered',
    pixel: 'Retro pixel art avatar, classic NFT profile picture style, chunky 32x32 pixel grid with big visible square pixels, bold 1-pixel black outline around every shape, flat colours with at most two shade steps per colour, head and shoulders portrait facing slightly to the side, simple expressive face, no anti-aliasing, no gradients, no dithering noise, sharp hard pixel edges',
    emblem: 'Round coin badge emblem logo, symbol embossed in the centre, rim detail, app icon, centered',
    '3d': 'Glossy 3D rendered object, soft studio lighting, rounded toy-like forms, octane render, app icon, centered'
  }
  const MAT = ['polished chrome', 'glossy candy plastic', 'brushed gold', 'frosted glass', 'matte clay', 'neon glow', 'iridescent holographic', 'flat white shape on a deep forest green background', 'flat white shape on a deep navy blue background', 'navy screen-printed ink on textured cream paper, slightly worn retro print', 'flat muted teal gradient with a warm sand coloured outline']
  const kind = STYLE[body.kind] ? body.kind : 'symbol'
  const letter = String(body.letter || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 1)
  const mat = MAT[Math.floor(Math.random() * MAT.length)]
  const PXBG = ['solid flat orange background', 'solid flat slate blue background', 'solid flat sky blue background', 'solid flat mint green background', 'solid flat lavender background', 'solid flat yellow background', 'solid flat teal background']
  const look = kind === 'pixel' ? 'limited palette of about 12 colours, ' + PXBG[Math.floor(Math.random() * PXBG.length)] : mat
  const bg = kind === 'pixel' || /background|paper/.test(look) ? '' : 'plain dark background, '
  const lead = kind === 'letter' && letter ? `The letter "${letter}" as a logo, inspired by: ${prompt}` : prompt
  const textRule = kind === 'letter' && letter ? `no other text, only the single letter ${letter}` : 'no text, no letters'
  const lim = await takeLimit('logo', user, clientIp(req), { user: Number(process.env.OUTPIX_LOGO_LIMIT) || 80, ip: 80, global: Number(process.env.OUTPIX_LOGO_DAILY_CAP) || 600, cooldown: 10 })
  if (!lim.ok) return res.status(429).json({ error: lim.error })
  try {
    const d = await fal('fal-ai/flux-2', { prompt: `${lead}. ${STYLE[kind]}, ${look}, one single subject only, no scene, no second object, ${bg}${textRule}, no watermark.`, image_size: { width: 1024, height: 1024 }, num_images: 1, output_format: 'png', enable_safety_checker: true })
    const url = d?.images?.[0]?.url
    if (!url || (d.has_nsfw_concepts && d.has_nsfw_concepts[0])) throw new Error('empty')
    return res.status(200).json({ url, left: lim.left })
  } catch (e) { await lim.refund(); return res.status(502).json({ error: 'Logo render failed.' }) }
}
