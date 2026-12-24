import { hasRedis } from './_lib.js'
import { loadItems, creatorOf, cleanCid } from './_gal.js'

// Share page for X and other apps: og/twitter tags with a preview card, then sends people to the gallery.
const x = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const SITE = 'https://www.outpix.xyz'
export default async function handler(req, res) {
  let title = 'Outpix \u2014 The onchain AI studio for token launches', desc = 'Type a prompt, get a whole launch. Logos, banners, trailers and memes for Robinhood Chain.'
  let img = SITE + '/og.png', to = '/gallery', url = SITE + '/gallery'
  try {
    if (hasRedis && req.query.id) {
      const id = String(req.query.id).replace(/[^a-z0-9]/gi, '').slice(0, 16)
      const { items } = await loadItems({ likes: false })
      const it = items.find(i => i.id === id)
      if (it) {
        title = `$${it.ticker} \u00b7 ${it.name}`; desc = `${it.tagline} Made with Outpix${it.byn ? ' by ' + it.byn : ''}.`
        img = `${SITE}/api/og?id=${id}`; to = it.by ? `/gallery?c=${it.by}#g-${id}` : `/gallery#g-${id}`; url = `${SITE}/s/${id}`
      }
    } else if (hasRedis && req.query.c) {
      const cid = cleanCid(req.query.c)
      const { items, profs } = await loadItems()
      const c = creatorOf(cid, items, profs)
      if (c) {
        title = `${c.name} on Outpix`; desc = `${c.count} launch${c.count === 1 ? '' : 'es'} and ${c.likes} like${c.likes === 1 ? '' : 's'} on Outpix, the onchain AI studio for token launches.`
        img = `${SITE}/api/og?c=${cid}`; to = `/gallery?c=${cid}`; url = `${SITE}/u/${cid}`
      }
    }
  } catch (e) { console.error('share page', e.message) }
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
  res.setHeader('Vercel-CDN-Cache-Control', 'max-age=300, stale-while-revalidate=3600')
  res.status(200).send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${x(title)}</title><meta name="description" content="${x(desc)}"><link rel="canonical" href="${x(url)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Outpix"><meta property="og:title" content="${x(title)}"><meta property="og:description" content="${x(desc)}"><meta property="og:url" content="${x(url)}">
<meta property="og:image" content="${x(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@getoutpix"><meta name="twitter:title" content="${x(title)}"><meta name="twitter:description" content="${x(desc)}"><meta name="twitter:image" content="${x(img)}">
<meta http-equiv="refresh" content="0;url=${x(to)}"><style>body{background:#09090a;color:#fff;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0}a{color:#fff}</style>
</head><body><a href="${x(to)}">Open on Outpix</a><script>location.replace(${JSON.stringify(to)})</script></body></html>`)
}
