import { Resvg } from '@resvg/resvg-js'
import { hasRedis } from './_lib.js'
import { loadItems, creatorOf, cleanCid, board, challenge, weekOf, themeOf, withImages } from './_gal.js'
import { itemCard, creatorCard, siteCard, logoOnly, recapCard, FONT_FILES } from './_card.js'

// PNG link-preview card: ?id=<gallery entry> or ?c=<creator id>
export default async function handler(req, res) {
  let svg = null
  try {
    if (hasRedis && req.query.recap) {
      const { items, profs } = await loadItems()
      const wk = weekOf(), last = weekOf(wk.start - 1), ch = await challenge(items)
      const top = board(items, profs, last.start, last.end), winner = ch.last && ch.last.item
      await withImages([winner, ...top.map(t => t.avatar)])
      svg = recapCard({ start: last.start, end: last.end, theme: (await themeOf(last)).name, winner, top, launches: items.filter(i => i.t >= last.start && i.t < last.end).length })
    } else if (hasRedis && req.query.logo) {
      const { items } = await loadItems({ likes: false }); const it = items.find(i => i.id === String(req.query.logo))
      if (it) { await withImages([it]); const png = new Resvg(logoOnly(it), { font: { fontFiles: FONT_FILES, loadSystemFonts: false } }).render().asPng(); res.setHeader('Content-Type', 'image/png'); res.setHeader('Content-Disposition', `inline; filename="outpix-${String(it.ticker).toLowerCase()}-logo.png"`); res.setHeader('Cache-Control', 'public, max-age=86400'); return res.status(200).send(png) }
    } else if (hasRedis && (req.query.id || req.query.c)) {
      const { items, profs } = await loadItems()
      if (req.query.id) { const it = items.find(i => i.id === String(req.query.id)); if (it) { await withImages([it]); svg = itemCard(it) } }
      else { const c = creatorOf(cleanCid(req.query.c), items, profs); if (c) { await withImages([c.avatar]); svg = creatorCard(c) } }
    }
  } catch (e) { console.error('og', e.message) }
  const png = new Resvg(svg || siteCard(), { font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Sora' }, fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  res.setHeader('Content-Type', 'image/png')
  res.setHeader('Cache-Control', 'public, max-age=600')
  res.setHeader('Vercel-CDN-Cache-Control', svg ? (req.query.recap ? 'max-age=600, stale-while-revalidate=3600' : 'max-age=3600, stale-while-revalidate=86400') : 'max-age=60')
  return res.status(200).send(png)
}
