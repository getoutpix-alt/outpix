import { userFrom, takeLimit, clientIp, fal, noPixel } from './_lib.js'

// Image logo options (concept B and the AI render), shown next to the vector concept.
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
    symbol: 'Crypto token logo, app icon, one bold centered symbol with clean geometric cut-outs, modern flat vector, strong silhouette, built on a geometric grid, even gaps, consistent corner radius, generous margin',
    letter: 'Modern split monogram logo, one large letter built from 3 to 5 chunky separate pieces with angled cuts, softly rounded corners and thin even gaps, optical balance, premium brand lettermark, app icon',
    mascot: 'Negative-space head logo of exactly the character described above and nothing else, bold symmetric silhouette with its facial features carved out as cut-outs, confident, flat vector, app icon, centered',
    pixel: 'Retro pixel art avatar, classic NFT profile picture style, chunky 32x32 pixel grid with big visible square pixels, bold 1-pixel black outline around every shape, flat colours with at most two shade steps per colour, head and shoulders portrait facing slightly to the side, simple expressive face, no anti-aliasing, no gradients, no dithering noise, sharp hard pixel edges',
    emblem: 'Round coin badge emblem logo, symbol embossed in the centre, rim detail, app icon, centered',
    '3d': 'Glossy 3D rendered object, soft studio lighting, rounded toy-like forms, octane render, app icon, centered'
  }
  const MAT = ['polished chrome', 'glossy candy plastic', 'brushed gold', 'frosted glass', 'matte clay', 'neon glow', 'iridescent holographic', 'flat white shape on a deep forest green background', 'flat white shape on a deep navy blue background', 'navy screen-printed ink on textured cream paper, slightly worn retro print', 'flat muted teal gradient with a warm sand coloured outline']
  // soft multi-colour gradient backgrounds, same names as in public/logo-render.js
  const MESH = {
    sunrise: 'sky blue, peach, soft pink and lavender', lagoon: 'aqua, lemon, mint and periwinkle', candy: 'hot pink, butter yellow, violet and baby blue',
    citrus: 'lemon, tangerine, lime and coral', orchid: 'blush, violet, ice blue and orchid pink', ember: 'deep plum, orange, magenta and crimson', nebula: 'indigo, electric purple, midnight blue and cyan'
  }
  const DARK = { ember: 1, nebula: 1 }
  const names = Object.keys(MESH), rnd = a => a[Math.floor(Math.random() * a.length)]
  const mesh = Object.hasOwn(MESH, String(body.mesh)) ? body.mesh : body.mesh === 'any' && Math.random() < .6 ? rnd(names) : ''
  const kind = STYLE[body.kind] ? body.kind : 'symbol'
  const letter = String(body.letter || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 1)
  const mat = mesh ? `${kind === '3d' ? 'glossy saturated object' : `flat solid ${DARK[mesh] ? 'pure white' : 'pure black'} mark, no shading on the mark`}, on a smooth blurred mesh gradient background blending ${MESH[mesh]}, full bleed square canvas, no border` : rnd(MAT)
  const PXBG = ['solid flat orange background', 'solid flat slate blue background', 'solid flat sky blue background', 'solid flat mint green background', 'solid flat lavender background', 'solid flat yellow background', 'solid flat teal background']
  const look = kind === 'pixel' ? 'limited palette of about 12 colours, ' + PXBG[Math.floor(Math.random() * PXBG.length)] : mat
  const bg = kind === 'pixel' || /background|paper/.test(look) ? '' : 'plain dark background, '
  const idea = kind === 'pixel' ? prompt : noPixel(prompt)
  const lead = kind === 'letter' && letter ? `The letter "${letter}" as a logo, inspired by: ${idea}` : idea
  const edge = kind === 'pixel' ? '' : 'smooth continuous curves, crisp clean edges, high resolution, '
  const textRule = kind === 'letter' && letter ? `no other text, only the single letter ${letter}` : 'no text, no letters'
  const lim = await takeLimit('logo', user, clientIp(req), { user: Number(process.env.OUTPIX_LOGO_LIMIT) || 80, ip: 120, global: Number(process.env.OUTPIX_LOGO_DAILY_CAP) || 600, cooldown: 2 })
  if (!lim.ok) return res.status(429).json({ error: lim.error })
  try {
    const d = await fal('fal-ai/flux-2', { prompt: `${lead}. ${STYLE[kind]}, ${look}, ${edge}one single subject only, no scene, no second object, ${bg}${textRule}, no watermark.`, image_size: { width: 1024, height: 1024 }, num_images: 1, output_format: 'png', enable_safety_checker: true })
    const url = d?.images?.[0]?.url
    if (!url || (d.has_nsfw_concepts && d.has_nsfw_concepts[0])) throw new Error('empty')
    return res.status(200).json({ url, left: lim.left })
  } catch (e) { await lim.refund(); return res.status(502).json({ error: 'Logo render failed.' }) }
}
