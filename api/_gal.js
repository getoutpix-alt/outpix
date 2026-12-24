import crypto from 'node:crypto'
import { redis, parse } from './_lib.js'

// Shared gallery loading: entries, creator backfill, profile names/avatars and likes.
export const cidOf = u => crypto.createHash('sha256').update('opx:' + u).digest('hex').slice(0, 10)
export const short = w => w ? w.slice(0, 6) + '\u2026' + w.slice(-4) : ''
export const cleanCid = c => String(c || '').replace(/[^a-f0-9]/g, '').slice(0, 10)

export async function loadItems({ likes = true } = {}) {
  const [list, n] = await redis([['LRANGE', 'opx:gallery', 0, 199], ['GET', 'opx:stats:launches']])
  const items = (list || []).map(parse).filter(Boolean)
  // older entries have no creator yet: look it up from the saved launch
  const missing = items.filter(i => !i.by)
  if (missing.length) {
    const owners = await redis(missing.map(i => ['GET', `opx:item:${i.id}`]))
    const users = owners.map(o => (parse(o) || {}).user || '')
    const wallets = await redis(users.map(u => ['GET', `opx:wallet:${u || '-'}`]))
    missing.forEach((it, k) => { if (users[k]) { it.by = cidOf(users[k]); it.byn = short(wallets[k]) || 'creator-' + it.by.slice(0, 4) } })
  }
  // creators can pick their own name and avatar
  const cids = [...new Set(items.map(i => i.by).filter(Boolean))]
  const profs = {}
  if (cids.length) {
    const [rows] = await redis([['HMGET', 'opx:profiles', ...cids]])
    cids.forEach((c, k) => { const p = parse((rows || [])[k]); if (p) profs[c] = p })
  }
  items.forEach(it => { const p = profs[it.by]; if (p && p.n) it.byn = p.n })
  if (likes && items.length) {
    const [lk] = await redis([['HMGET', 'opx:likes', ...items.map(i => i.id)]])
    items.forEach((it, i) => { it.likes = Number((lk || [])[i]) || 0 })
  }
  return { items, launches: Number(n) || 0, profs }
}

// avatar = the logo entry a creator picked, or their most liked / newest one
export function avatarOf(cid, items, profs) {
  const mine = items.filter(i => i.by === cid)
  const p = profs[cid] || {}
  const a = (p.av && mine.find(i => i.id === p.av)) || mine.slice().sort((a, b) => (b.likes || 0) - (a.likes || 0) || b.t - a.t)[0]
  return a ? { id: a.id, logo_paths: a.logo_paths, style: a.style } : null
}

export function creatorOf(cid, items, profs) {
  const mine = items.filter(i => i.by === cid)
  if (!mine.length && !(profs[cid] && profs[cid].n)) return null
  return {
    id: cid,
    name: (profs[cid] && profs[cid].n) || (mine[0] && mine[0].byn) || 'creator-' + cid.slice(0, 4),
    custom: !!(profs[cid] && profs[cid].n),
    count: mine.length,
    likes: mine.reduce((a, i) => a + (i.likes || 0), 0),
    avatar: avatarOf(cid, items, profs)
  }
}

// weekly board: launches shared in the last 7 days and the likes they got
export function board(items, profs) {
  const since = Date.now() - 7 * 864e5, by = {}
  for (const it of items) {
    if (!it.by || it.t < since) continue
    const b = by[it.by] || (by[it.by] = { id: it.by, launches: 0, likes: 0 })
    b.launches++; b.likes += it.likes || 0
  }
  return Object.values(by)
    .map(b => ({ ...b, score: b.likes * 3 + b.launches, name: (profs[b.id] && profs[b.id].n) || (items.find(i => i.by === b.id) || {}).byn, avatar: avatarOf(b.id, items, profs) }))
    .sort((a, b) => b.score - a.score || b.likes - a.likes)
    .slice(0, 20)
}
