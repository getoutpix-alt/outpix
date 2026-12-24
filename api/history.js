import { userFrom, hasRedis, redis, parse } from './_lib.js'

// GET: the signed-in user's last 20 Launch Copy results.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect to see your launches.' })
  if (!hasRedis) return res.status(200).json({ items: [] })
  try {
    const [list, shared] = await redis([['LRANGE', `opx:h:${user}`, 0, 19], ['SMEMBERS', 'opx:gallery:ids']])
    const sh = new Set(shared || [])
    const items = (list || []).map(parse).filter(Boolean).map(x => ({ ...x, shared: sh.has(x.id) }))
    return res.status(200).json({ items })
  } catch (e) { console.error('history', e.message); return res.status(200).json({ items: [] }) }
}
