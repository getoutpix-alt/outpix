import { hasRedis } from './_lib.js'
import { loadItems, creatorOf, cleanCid } from './_gal.js'

// Share page for X and other apps: og/twitter tags with a preview card, then sends people to the gallery.
const x = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const SITE = 'https://www.outpix.xyz'
const weekKey = () => { const d = new Date(), day = (d.getUTCDay() + 6) % 7; return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - day * 864e5).toISOString().slice(0, 10) }
const recapPage = (title, desc, img, url) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${x(title)}</title><meta name="description" content="${x(desc)}"><link rel="canonical" href="${url}"><link rel="icon" href="/favicon.ico">
<meta property="og:type" content="website"><meta property="og:site_name" content="Outpix"><meta property="og:title" content="${x(title)}"><meta property="og:description" content="${x(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@getoutpix"><meta name="twitter:title" content="${x(title)}"><meta name="twitter:description" content="${x(desc)}"><meta name="twitter:image" content="${img}">
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Geist:wght@400;500&family=Geist+Mono:wght@500&display=swap" rel="stylesheet">
<style>body{margin:0;background:#09090a;color:#fff;font-family:Geist,system-ui,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:40px 18px calc(90px + env(safe-area-inset-bottom));box-sizing:border-box}
a{color:inherit}.k{font-family:'Geist Mono',monospace;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#5dff9a}h1{font-family:Sora,sans-serif;font-size:clamp(32px,5vw,52px);letter-spacing:-.02em;margin:10px 0 24px;text-align:center}
img{display:block;width:100%;max-width:1000px;height:auto;aspect-ratio:1200/630;object-fit:contain;border-radius:22px;border:1px solid rgba(255,255,255,.1);box-shadow:0 30px 80px rgba(0,0,0,.6)}.b{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:24px}
.b a{font-family:Sora,sans-serif;font-weight:600;font-size:15px;text-decoration:none;padding:12px 20px;border-radius:12px;border:1px solid rgba(255,255,255,.2)}.b a.w{background:#fff;color:#000;border-color:#fff}p{color:#8a8a93;font-size:14px;margin-top:22px;text-align:center}</style>
</head><body><a href="/" style="text-decoration:none;font-family:Sora,sans-serif;font-weight:700;font-size:22px;margin-bottom:28px">outpix</a><div class="k">Weekly recap</div><h1>Last week on Outpix</h1>
<img src="${img}" alt="Outpix weekly recap" width="1200" height="630"><div class="b"><a class="w" href="https://x.com/intent/post?text=${encodeURIComponent('Last week on @getoutpix')}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener">Post on X</a><a href="${img}" download="outpix-weekly-recap.png">Download image</a><a href="/gallery">Open the gallery</a></div>
<p>Updates every Monday at 00:00 UTC with the new challenge winner and top creators.</p></body></html>`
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
        img = `${SITE}/api/og?id=${id}`; to = `/t/${id}`; url = `${SITE}/s/${id}`
      }
    } else if (hasRedis && req.query.c) {
      const cid = cleanCid(req.query.c)
      const { items, profs } = await loadItems()
      const c = creatorOf(cid, items, profs)
      if (c) {
        title = `${c.name} on Outpix`; desc = `${c.count} launch${c.count === 1 ? '' : 'es'} and ${c.likes} like${c.likes === 1 ? '' : 's'} on Outpix, the onchain AI studio for token launches.`
        img = `${SITE}/api/og?c=${cid}`; to = `/gallery?c=${cid}`; url = `${SITE}/u/${cid}`
      }
    } else if (req.query.recap) {
      title = 'Outpix weekly recap'; desc = 'Last week on Outpix: the challenge winner and the top creators.'; img = `${SITE}/api/og?recap=1&w=${weekKey()}`; url = SITE + '/recap'
      res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate'); res.setHeader('Vercel-CDN-Cache-Control', 'max-age=300')
      return res.status(200).send(recapPage(title, desc, img, url))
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
