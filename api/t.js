import { hasRedis } from './_lib.js'
import { loadItems } from './_gal.js'

// /t/<id>: the token page with server-filled title and link-preview tags, so X shows the launch card.
const x = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const SITE = 'https://www.outpix.xyz'
let TPL = null, TPL_AT = 0
async function page(host) {
  if (TPL && Date.now() - TPL_AT < 300000) return TPL
  const r = await fetch(`https://${host || 'www.outpix.xyz'}/token.html`, { headers: { 'x-outpix-internal': '1' } })
  if (!r.ok) throw new Error('template ' + r.status)
  TPL = await r.text(); TPL_AT = Date.now(); return TPL
}
export default async function handler(req, res) {
  const id = String(req.query.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16)
  let html
  try { html = await page(req.headers.host) } catch (e) { console.error('token page', e.message); res.setHeader('Location', '/gallery'); return res.status(302).end() }
  let it = null
  try { if (hasRedis && id) it = (await loadItems({ likes: false })).items.find(i => i.id === id) } catch (e) { console.error('token item', e.message) }
  if (it) {
    const title = `$${it.ticker} \u00b7 ${it.name} \u00b7 Outpix`, desc = `${it.tagline} Made with Outpix${it.byn ? ' by ' + it.byn : ''}.`, url = `${SITE}/t/${id}`, img = `${SITE}/api/og?id=${id}`
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${x(title)}</title>`)
      .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${x(desc)}">`)
      .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`)
      .replace(/<meta (property|name)="(og|twitter):(title|description|url|image)" content="[^"]*">/g, (m, a, b, k) => `<meta ${a}="${b}:${k}" content="${x({ title, description: desc, url, image: img }[k])}">`)
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
  res.setHeader('Vercel-CDN-Cache-Control', 'max-age=120, stale-while-revalidate=600')
  return res.status(it || !id ? 200 : 404).send(html)
}
