import { Resvg } from '@resvg/resvg-js'
import { hasRedis } from './_lib.js'
import { loadItems, creatorOf, cleanCid } from './_gal.js'
import { itemCard, creatorCard, siteCard, FONT_FILES } from './_card.js'

// PNG link-preview card: ?id=<gallery entry> or ?c=<creator id>
export default async function handler(req, res) {
  let svg = null
  try {
    if (hasRedis && (req.query.id || req.query.c)) {
      const { items, profs } = await loadItems()
      if (req.query.id) { const it = items.find(i => i.id === String(req.query.id)); if (it) svg = itemCard(it) }
      else { const c = creatorOf(cleanCid(req.query.c), items, profs); if (c) svg = creatorCard(c) }
    }
  } catch (e) { console.error('og', e.message) }
  const png = new Resvg(svg || siteCard(), { font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Sora' }, fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  res.setHeader('Content-Type', 'image/png')
  res.setHeader('Cache-Control', 'public, max-age=600')
  res.setHeader('Vercel-CDN-Cache-Control', svg ? 'max-age=3600, stale-while-revalidate=86400' : 'max-age=60')
  return res.status(200).send(png)
}
