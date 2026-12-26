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
  // launches that went live on pons are real tokens, everything else is a concept
  if (items.length) { const lv = await redis(items.map(i => ['EXISTS', `opx:live:${i.id}`])); items.forEach((it, i) => { if (Number(lv[i])) it.live = 1; it.status = it.live ? 'live token on pons' : 'concept, not a token' }) }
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
  return a ? { id: a.id, logo_paths: a.logo_paths, style: a.style, bg: a.bg, img: a.img || 0 } : null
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
export function board(items, profs, since = Date.now() - 7 * 864e5, until = Infinity) {
  const by = {}
  for (const it of items) {
    if (!it.by || it.t < since || it.t >= until) continue
    const b = by[it.by] || (by[it.by] = { id: it.by, launches: 0, likes: 0 })
    b.launches++; b.likes += it.likes || 0
  }
  return Object.values(by)
    .map(b => ({ ...b, score: b.likes * 3 + b.launches, name: (profs[b.id] && profs[b.id].n) || (items.find(i => i.by === b.id) || {}).byn, avatar: avatarOf(b.id, items, profs) }))
    .sort((a, b) => b.score - a.score || b.likes - a.likes)
    .slice(0, 20)
}

// ---- weekly challenge ----
// Weeks start Monday 00:00 UTC. The theme rotates by itself; an admin can override it (opx:chtheme:<week>).
export const THEMES = [
  ['AI Agent Week', 'Agents that trade, watch and work while you sleep.', 'an AI agent mascot that never sleeps'],
  ['Stock Bulls', 'Bulls, charts and tokenized stocks on Robinhood Chain.', 'a bull that only buys tokenized stocks'],
  ['Night Traders', 'Owls, moons and the after-hours crowd.', 'a night owl that trades after the bell'],
  ['Robot Week', 'Bots, droids and metal mascots.', 'a friendly trading robot'],
  ['Chart Wizards', 'Candles, lines and magic on the chart.', 'a wizard who reads candlestick charts'],
  ['Dev Watch', 'Tools that keep the dev honest.', 'an eye that watches the dev wallet'],
  ['Earnings Season', 'Reports, beats and big quarters.', 'a bot that reads earnings reports'],
  ['Space Run', 'Rockets, orbits and the trip up.', 'a rocket made of green candles']
]
export function weekOf(ts = Date.now()) {
  const d = new Date(ts), day = (d.getUTCDay() + 6) % 7
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - day * 864e5
  return { key: new Date(start).toISOString().slice(0, 10), start, end: start + 7 * 864e5, n: Math.floor(start / (7 * 864e5)) }
}
export async function themeOf(wk) {
  const [o] = await redis([['GET', `opx:chtheme:${wk.key}`]])
  const p = parse(o)
  if (p && p.name) return { name: String(p.name).slice(0, 40), desc: String(p.desc || '').slice(0, 120), prompt: String(p.prompt || '').slice(0, 120) }
  const t = THEMES[((wk.n % THEMES.length) + THEMES.length) % THEMES.length]
  return { name: t[0], desc: t[1], prompt: t[2] }
}
export async function challenge(items) {
  const wk = weekOf(), last = weekOf(wk.start - 1)
  const [ids, lastIds] = await redis([['SMEMBERS', `opx:ch:${wk.key}`], ['SMEMBERS', `opx:ch:${last.key}`]])
  const pick = set => items.filter(i => (set || []).includes(i.id)).sort((a, b) => (b.likes || 0) - (a.likes || 0) || a.t - b.t)
  const cur = pick(ids), prev = pick(lastIds)
  let winner = prev[0] || null
  // remember last week's winner once the week is over, for the creator badge
  if (winner && winner.by) await redis([['HSETNX', 'opx:winners', last.key, winner.by]])
  return { week: wk.key, ends: wk.end, theme: await themeOf(wk), count: cur.length, top: cur.slice(0, 6), last: winner ? { theme: (await themeOf(last)).name, item: winner } : null, ids: ids || [] }
}

// ---- badges ----
export async function badgesOf(cid, items, profs) {
  const mine = items.filter(i => i.by === cid), likes = mine.reduce((a, i) => a + (i.likes || 0), 0), out = []
  const [wins, hold] = await redis([['HVALS', 'opx:winners'], ['HGET', 'opx:holders', cid]])
  if (mine.length) out.push({ id: 'first', name: 'First launch' })
  if (mine.length >= 5) out.push({ id: 'five', name: '5 launches' })
  if (likes >= 10) out.push({ id: 'liked', name: '10 likes' })
  const rank = board(items, profs).findIndex(b => b.id === cid)
  if (rank > -1 && rank < 3) out.push({ id: 'top3', name: 'Top 3 this week' })
  const w = (wins || []).filter(v => v === cid).length
  if (w) out.push({ id: 'winner', name: w > 1 ? `Challenge winner x${w}` : 'Challenge winner' })
  if (Number(hold) > 0) out.push({ id: 'holder', name: '$OUTPIX holder' })
  return out
}

// image logos for server-rendered cards: attach the stored data URL to entries that have one
export async function withImages(list) {
  const need = list.filter(x => x && x.img && x.id && !x.imgData)
  if (!need.length) return
  const rows = await redis(need.map(x => ['GET', `opx:img:${x.id}`]))
  need.forEach((x, k) => { if (typeof rows[k] === 'string') x.imgData = rows[k] })
}
