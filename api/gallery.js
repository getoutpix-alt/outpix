import { userFrom, hasRedis, redis, parse, holder } from './_lib.js'
import { cidOf, short, cleanCid, loadItems, creatorOf, board, challenge, badgesOf, weekOf } from './_gal.js'

const RESERVED = /^(outpix|admin|official|support|team|mod|moderator|pons|robinhood|privy|dev|founder)$/i

// GET: public gallery + launch counter. POST {id}: share one of your own results.
// DELETE ?id=...: remove an entry (needs OUTPIX_ADMIN_TOKEN in the x-admin header).
const SHARE_LIMIT = 5
export default async function handler(req, res) {
  if (!hasRedis) return res.status(req.method === 'GET' ? 200 : 503).json(req.method === 'GET' ? { items: [], launches: 0 } : { error: 'Gallery is not available yet.' })

  if (req.method === 'GET') {
    // your own creator id and profile (signed in)
    if (req.query.me) {
      res.setHeader('Cache-Control', 'no-store')
      const user = await userFrom(req)
      if (!user) return res.status(401).json({ error: 'Not signed in.' })
      const cid = cidOf(user)
      const [{ items }, [p, seen]] = await Promise.all([loadItems(), redis([['HGET', 'opx:profiles', cid], ['HGET', 'opx:seen', cid]])])
      const likes = items.filter(i => i.by === cid).reduce((a, i) => a + (i.likes || 0), 0)
      // remember holder status for the creator badge (only once $OUTPIX is live)
      try { const h = await holder(user); if (h.enabled) await redis([['HSET', 'opx:holders', cid, h.balance > 0 ? 1 : 0]]) } catch {}
      return res.status(200).json({ cid, profile: parse(p) || {}, likes, seen: seen == null ? likes : Number(seen) || 0 })
    }
    // browsers always revalidate; Vercel's edge keeps it for 20s
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=20, stale-while-revalidate=60')
    try {
      let { items, launches, profs } = await loadItems()
      if (req.query.id) {
        const one = items.find(i => i.id === String(req.query.id))
        return one ? res.status(200).json({ item: one }) : res.status(404).json({ error: 'Not found.' })
      }
      if (req.query.board) return res.status(200).json({ board: board(items, profs), launches })
      const ch = await challenge(items)
      items.forEach(i => { if (ch.ids.includes(i.id)) i.ch = 1 })
      if (req.query.challenge) { delete ch.ids; return res.status(200).json({ challenge: ch }) }
      if (req.query.sort === 'trending') {
        const now = Date.now(), score = it => (it.likes + 1) / Math.pow((now - it.t) / 36e5 + 2, 1.3)
        items.sort((a, b) => score(b) - score(a))
      } else if (req.query.sort === 'top') items.sort((a, b) => b.likes - a.likes || b.t - a.t)
      if (req.query.creator) {
        const c = cleanCid(req.query.creator)
        const creator = creatorOf(c, items, profs)
        if (creator) creator.badges = await badgesOf(c, items, profs)
        return res.status(200).json({ creator, items: items.filter(i => i.by === c).sort((a, b) => b.t - a.t), launches })
      }
      return res.status(200).json({ items: items.slice(0, 48), launches })
    } catch (e) { console.error('gallery', e.message); return res.status(200).json({ items: [], launches: 0 }) }
  }

  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'PUT') {
    const tok = process.env.OUTPIX_ADMIN_TOKEN
    if (!tok || req.headers['x-admin'] !== tok) return res.status(403).json({ error: 'Forbidden' })
    const b = typeof req.body === 'string' ? parse(req.body || '{}') || {} : (req.body || {})
    const wk = weekOf()
    if (!b.name) { await redis([['DEL', `opx:chtheme:${wk.key}`]]); return res.status(200).json({ reset: true }) }
    await redis([['SET', `opx:chtheme:${wk.key}`, JSON.stringify({ name: b.name, desc: b.desc || '', prompt: b.prompt || '' }), 'EX', 8 * 86400]])
    return res.status(200).json({ ok: true, week: wk.key })
  }
  if (req.method === 'DELETE') {
    const tok = process.env.OUTPIX_ADMIN_TOKEN
    if (!tok || req.headers['x-admin'] !== tok) return res.status(403).json({ error: 'Forbidden' })
    const id = String(req.query.id || '')
    const list = (await redis([['LRANGE', 'opx:gallery', 0, -1]]))[0] || []
    const raw = list.find(s => (parse(s) || {}).id === id)
    if (raw) await redis([['LREM', 'opx:gallery', 0, raw], ['SREM', 'opx:gallery:ids', id]])
    return res.status(200).json({ removed: !!raw })
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect to share.' })
  const body = typeof req.body === 'string' ? parse(req.body || '{}') || {} : (req.body || {})
  // creator profile: display name (unique) and avatar (one of your own shared logos)
  if (body.profile) {
    const cid = cidOf(user), P = body.profile
    const name = String(P.name || '').trim().replace(/\s+/g, ' ')
    if (!/^[A-Za-z0-9][A-Za-z0-9_. -]{1,18}[A-Za-z0-9_]$/.test(name)) return res.status(400).json({ error: 'Use 3 to 20 letters, numbers, spaces, dots, dashes or underscores.' })
    if (RESERVED.test(name.replace(/[ ._-]/g, '')) || /^creator-/i.test(name) || /^0x/i.test(name)) return res.status(400).json({ error: 'That name is reserved, try another.' })
    try {
      const d = new Date().toISOString().slice(0, 10), rk = `opx:profrate:${d}:${user}`
      const [n] = await redis([['INCR', rk], ['EXPIRE', rk, 90000]])
      if (n > 10) return res.status(429).json({ error: 'You can update your profile 10 times a day.' })
      const key = name.toLowerCase().replace(/[ ._-]/g, '')
      const [cur, owner] = await redis([['HGET', 'opx:profiles', cid], ['HGET', 'opx:names', key]])
      if (owner && owner !== cid) return res.status(409).json({ error: 'That name is taken.' })
      const old = parse(cur) || {}
      let av = String(P.avatar || '').replace(/[^a-z0-9]/gi, '').slice(0, 16)
      if (av) {
        const list = (await redis([['LRANGE', 'opx:gallery', 0, 199]]))[0] || []
        const own = list.map(parse).filter(Boolean).find(i => i.id === av)
        if (!own || (own.by && own.by !== cid)) av = ''
        if (own && !own.by) { const [o] = await redis([['GET', `opx:item:${av}`]]); if ((parse(o) || {}).user !== user) av = '' }
      }
      const prof = { n: name, av: av || old.av || '' }
      const cmds = [['HSET', 'opx:profiles', cid, JSON.stringify(prof)], ['HSET', 'opx:names', key, cid]]
      if (old.n) { const ok = old.n.toLowerCase().replace(/[ ._-]/g, ''); if (ok !== key) cmds.push(['HDEL', 'opx:names', ok]) }
      await redis(cmds)
      return res.status(200).json({ ok: true, cid, profile: prof })
    } catch (e) { console.error('profile', e.message); return res.status(500).json({ error: 'Try again.' }) }
  }
  // mark likes as seen (clears the new-likes dot)
  if (body.seen) {
    const cid = cidOf(user), { items } = await loadItems()
    const likes = items.filter(i => i.by === cid).reduce((a, i) => a + (i.likes || 0), 0)
    await redis([['HSET', 'opx:seen', cid, likes]])
    return res.status(200).json({ ok: true, seen: likes })
  }
  // enter one of your own launches (shared this week) into the weekly challenge
  if (body.enter) {
    const eid = String(body.enter).replace(/[^a-z0-9]/gi, '').slice(0, 16), cid = cidOf(user), wk = weekOf()
    try {
      const { items } = await loadItems({ likes: false })
      const it = items.find(i => i.id === eid)
      if (!it || it.by !== cid) return res.status(404).json({ error: 'Only your own shared launches can enter.' })
      if (it.t < wk.start) return res.status(400).json({ error: 'Only launches shared this week can enter.' })
      const ck = `opx:chn:${wk.key}:${cid}`
      const [isIn] = await redis([['SISMEMBER', `opx:ch:${wk.key}`, eid]])
      if (isIn) return res.status(200).json({ ok: true, already: true })
      const [n] = await redis([['INCR', ck], ['EXPIRE', ck, 8 * 86400]])
      if (n > 3) { await redis([['DECR', ck]]); return res.status(429).json({ error: 'You can enter 3 launches per week.' }) }
      await redis([['SADD', `opx:ch:${wk.key}`, eid], ['EXPIRE', `opx:ch:${wk.key}`, 60 * 86400]])
      return res.status(200).json({ ok: true })
    } catch (e) { console.error('enter', e.message); return res.status(500).json({ error: 'Try again.' }) }
  }
  // like / unlike: one per user per entry
  if (body.like) {
    const lid = String(body.like).replace(/[^a-z0-9]/gi, '').slice(0, 16)
    try {
      const [inGallery] = await redis([['SISMEMBER', 'opx:gallery:ids', lid]])
      if (!inGallery) return res.status(404).json({ error: 'Not found.' })
      const d = new Date().toISOString().slice(0, 10), rk = `opx:likerate:${d}:${user}`
      const [n] = await redis([['INCR', rk], ['EXPIRE', rk, 90000]])
      if (n > 300) return res.status(429).json({ error: 'Slow down a little.' })
      const [added] = await redis([['SADD', `opx:liked:${lid}`, user]])
      if (!added) await redis([['SREM', `opx:liked:${lid}`, user]])
      const [likes] = await redis([['HINCRBY', 'opx:likes', lid, added ? 1 : -1]])
      return res.status(200).json({ liked: !!added, likes: Math.max(0, Number(likes) || 0) })
    } catch (e) { console.error('like', e.message); return res.status(500).json({ error: 'Try again.' }) }
  }
  const id = String(body.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16)
  const style = ['chrome', 'gold', 'green', 'glass', 'neon', 'flat', 'print', 'forest', 'navy', 'outline', 'holo', 'obsidian', 'aura'].includes(body.style) ? body.style : 'chrome'
  const bg = /^(#[0-9a-fA-F]{6}|mesh:[a-z]{3,12})$/.test(body.bg || '') ? body.bg : ''
  if (!id) return res.status(400).json({ error: 'Nothing to share.' })
  try {
    // Only results this user actually generated can be shared, so the gallery never holds typed-in text.
    const [item] = await redis([['GET', `opx:item:${id}`]])
    const it = parse(item)
    if (!it || it.user !== user) return res.status(404).json({ error: 'This launch can no longer be shared.' })
    const d = new Date().toISOString().slice(0, 10), k = `opx:share:${d}:${user}`
    const [isNew, n] = await redis([['SADD', 'opx:gallery:ids', id], ['INCR', k], ['EXPIRE', k, 90000]])
    if (!isNew) { await redis([['DECR', k]]); return res.status(200).json({ ok: true, already: true }) }
    if (n > SHARE_LIMIT) { await redis([['SREM', 'opx:gallery:ids', id], ['DECR', k]]); return res.status(429).json({ error: `You can share ${SHARE_LIMIT} launches per day.` }) }
    const c = it.copy || {}, ni = Math.max(0, Math.min(2, Number(body.name) || 0)), nm = (c.names && (c.names[ni] || c.names[0])) || {}
    const paths = c.logo_paths || []
    const [wal] = await redis([['GET', `opx:wallet:${user}`]])
    const by = cidOf(user)
    const entry = { id, by, byn: short(wal) || 'creator-' + by.slice(0, 4), t: Date.now(), name: String(nm.name || '').slice(0, 40), ticker: String(nm.ticker || '').replace(/^\$/, '').slice(0, 8), tagline: String(c.tagline || '').slice(0, 80), logo_paths: paths, style, ...(bg ? { bg } : {}) }
    // an image logo (AI render or upload) is kept as a small picture next to the entry
    const img = typeof body.image === 'string' ? body.image : ''
    const cmds = []
    if (img && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(img) && img.length < 700000) { entry.img = 1; cmds.push(['SET', `opx:img:${id}`, img]) }
    await redis([...cmds, ['LPUSH', 'opx:gallery', JSON.stringify(entry)], ['LTRIM', 'opx:gallery', 0, 199]])
    return res.status(200).json({ ok: true })
  } catch (e) { console.error('share', e.message); return res.status(500).json({ error: 'Could not share right now, try again.' }) }
}
