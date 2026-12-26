import { userFrom, hasRedis, redis, parse, holder } from './_lib.js'
import { cidOf } from './_gal.js'

// Holder extras on a public token page: banner, story, links, contract and a Video Studio video.
// GET ?id= is public. POST {id, page} is for the creator of that launch. Extras show only while the creator holds enough $OUTPIX.
const THEMES = ['midnight', 'chrome', 'aura', 'glass', 'studio', 'paper', 'terminal', 'horizon', 'bold', 'gold', 'liquid', 'iris']
const FONTS = ['clean', 'grotesk', 'serif', 'mono', 'wide', 'poster'], MOTIONS = ['rise', 'words', 'type', 'zoom', 'letters']
const KINDS = ['text', 'logo', 'stat', 'list', 'count', 'end'], RATIOS = ['square', 'portrait', 'landscape']
const clean = (s, n) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f<>]/g, ' ').trim().slice(0, n)
const pick = (v, l) => l.includes(v) ? v : l[0]
const idOf = v => String(v || '').replace(/[^a-z0-9]/gi, '').slice(0, 16)

function site(v) { // a plain https link to a normal domain
  v = clean(v, 200); if (!v) return ''
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v
  let u; try { u = new URL(v) } catch { return null }
  const h = u.hostname.toLowerCase()
  if (u.protocol !== 'https:' || u.username || u.password || u.port || h.length > 80 || !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(h) || /(^|\.)xn--/.test(h)) return null
  return 'https://' + h + (u.pathname === '/' ? '' : u.pathname).slice(0, 100)
}
function handle(v, hosts, re) {
  v = clean(v, 120); if (!v) return ''
  v = v.replace(/^https?:\/\//i, '').replace(new RegExp('^(www\\.)?(' + hosts + ')/', 'i'), '').replace(/^@/, '').replace(/[/?#].*$/, '')
  return re.test(v) ? v : null
}
function video(v) {
  if (!v || !Array.isArray(v.scenes)) return null
  const scenes = v.scenes.filter(s => s && KINDS.includes(s.kind)).slice(0, 12).map((s, i) => ({ id: 's' + i, kind: s.kind, kicker: clean(s.kicker, 36), title: clean(s.title, 140), body: clean(s.body, 280), dur: Math.min(10, Math.max(1.5, Number(s.dur) || 3)) }))
  if (!scenes.length) return null
  return { theme: pick(v.theme, THEMES), accent: /^#[0-9a-f]{6}$/i.test(v.accent || '') ? v.accent : '', font: pick(v.font, FONTS), motion: pick(v.motion, MOTIONS), align: v.align === 'left' ? 'left' : 'center', ratio: pick(v.ratio, RATIOS), music: 'none', scenes }
}

export default async function handler(req, res) {
  if (!hasRedis) return res.status(503).json({ error: 'Not available yet.' })
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=10, stale-while-revalidate=20')
    const id = idOf(req.query.id); if (!id) return res.status(400).json({ error: 'Bad request.' })
    try {
      const p = parse((await redis([['GET', `opx:page:${id}`]]))[0])
      if (!p) return res.status(200).json({ page: null })
      const k = (await holder(p.user)).perks
      if (!k.page) return res.status(200).json({ page: null })
      const { user, ...pub } = p
      if (!k.premium) delete pub.video
      return res.status(200).json({ page: pub })
    } catch (e) { console.error('page', e.message); return res.status(200).json({ page: null }) }
  }
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'DELETE') { // moderation
    const tok = process.env.OUTPIX_ADMIN_TOKEN
    if (!tok || req.headers['x-admin'] !== tok) return res.status(403).json({ error: 'Forbidden' })
    const id = idOf(req.query.id); if (!id) return res.status(400).json({ error: 'Bad request.' })
    await redis([['DEL', `opx:page:${id}`], ['DEL', `opx:banner:${id}`]]); return res.status(200).json({ ok: true })
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect first.' })
  const body = typeof req.body === 'string' ? parse(req.body || '{}') || {} : (req.body || {}), id = idOf(body.id), b = body.page || {}
  if (!id) return res.status(400).json({ error: 'Bad request.' })
  try {
    const [inG, list, oldRaw] = await redis([['SISMEMBER', 'opx:gallery:ids', id], ['LRANGE', 'opx:gallery', 0, 199], ['GET', `opx:page:${id}`]])
    const entry = (list || []).map(parse).find(i => i && i.id === id)
    let mine = !!entry && entry.by === cidOf(user)
    if (entry && !entry.by) { const [o] = await redis([['GET', `opx:item:${id}`]]); mine = (parse(o) || {}).user === user }
    if (!inG || !mine) return res.status(403).json({ error: 'Only the creator can edit this page.' })
    const k = (await holder(user)).perks
    if (!k.page) return res.status(402).json({ error: 'Page extras are for $OUTPIX holders. Hold 500K $OUTPIX in your linked wallet.', code: 'hold' })
    const d = new Date().toISOString().slice(0, 10), rk = `opx:pagerate:${d}:${user}`, [n] = await redis([['INCR', rk], ['EXPIRE', rk, 90000]])
    if (n > 30) return res.status(429).json({ error: 'You can update pages 30 times a day.' })
    const x = handle(b.x, 'x\\.com|twitter\\.com', /^[A-Za-z0-9_]{1,15}$/), tg = handle(b.tg, 't\\.me|telegram\\.me', /^[A-Za-z][A-Za-z0-9_]{3,31}$/), web = site(b.site), ca = clean(b.ca, 60)
    if (x === null) return res.status(400).json({ error: 'That X handle does not look right.' })
    if (tg === null) return res.status(400).json({ error: 'That Telegram name does not look right.' })
    if (web === null) return res.status(400).json({ error: 'Use a normal https website address.' })
    if (ca && !/^0x[0-9a-fA-F]{40}$/.test(ca)) return res.status(400).json({ error: 'A contract address starts with 0x and has 42 characters.' })
    const old = parse(oldRaw) || {}, vid = b.video ? video(b.video) : null, cmds = []
    if (b.video && !k.premium) return res.status(402).json({ error: 'A video on your page needs 2M $OUTPIX in your linked wallet.', code: 'hold' })
    if (b.video && !vid) return res.status(400).json({ error: 'That video has no scenes that can be shown here.' })
    const page = { user, x, tg, site: web, ca: ca.toLowerCase(), about: clean(b.about, 400), video: vid, banner: old.banner || 0, t: Date.now() }
    if (b.banner === '') { page.banner = 0; cmds.push(['DEL', `opx:banner:${id}`]) }
    else if (typeof b.banner === 'string') {
      if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.banner) || b.banner.length > 600000) return res.status(400).json({ error: 'That banner is too large. Try another picture.' })
      page.banner = Date.now(); cmds.push(['SET', `opx:banner:${id}`, b.banner])
    }
    await redis([...cmds, ['SET', `opx:page:${id}`, JSON.stringify(page)]])
    const { user: _, ...pub } = page
    return res.status(200).json({ page: pub })
  } catch (e) { console.error('page save', e.message); return res.status(500).json({ error: 'Could not save right now, try again.' }) }
}
