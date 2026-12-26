import { userFrom, hasRedis, redis, parse } from './_lib.js'

// GET: the signed-in user's last 20 Launch Copy results.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect to see your launches.' })
  if (!hasRedis) return res.status(200).json({ items: [] })
  try {
    const [list, shared, gal] = await redis([['LRANGE', `opx:h:${user}`, 0, 19], ['SMEMBERS', 'opx:gallery:ids'], ['LRANGE', 'opx:gallery', 0, 199]])
    const sh = new Set(shared || [])
    const looks = {}; for (const g of (gal || []).map(parse)) if (g && g.id) looks[g.id] = { style: g.style, bg: g.bg, img: g.img ? 1 : 0 } // the finish it was shared with
    const items = (list || []).map(parse).filter(Boolean).map(x => ({ ...x, shared: sh.has(x.id), look: sh.has(x.id) ? looks[x.id] : undefined }))
    if (items.length) { const live = await redis(items.map(x => ['GET', `opx:live:${x.id}`])); items.forEach((x, i) => { const l = parse(live[i]); if (l) x.live = l.token }) }
    return res.status(200).json({ items })
  } catch (e) { console.error('history', e.message); return res.status(200).json({ items: [] }) }
}
