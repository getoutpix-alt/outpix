import { hasRedis, redis } from './_lib.js'

// GET: public usage numbers for the Explore page.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
  res.setHeader('Vercel-CDN-Cache-Control', 'max-age=30, stale-while-revalidate=120')
  const empty = { creators: 0, launches: 0, logos: 0, mascots: 0, stickers: 0, memes: 0, videos: 0, voices: 0 }
  if (!hasRedis) return res.status(200).json(empty)
  try {
    let [creators, launches, mascots, stickers, memes, videos, voices] = await redis([['SCARD', 'opx:stats:users'], ['GET', 'opx:stats:launches'], ['GET', 'opx:stats:mascots'], ['GET', 'opx:stats:stickers'], ['GET', 'opx:stats:memes'], ['GET', 'opx:stats:videos'], ['GET', 'opx:stats:voices']])
    // one-time backfill: everyone who already has launch history
    if (!Number(creators)) {
      let cursor = '0', users = []
      for (let i = 0; i < 50; i++) {
        const [[next, keys]] = await redis([['SCAN', cursor, 'MATCH', 'opx:h:*', 'COUNT', 500]])
        users.push(...(keys || []).map(k => k.slice(6)))
        cursor = String(next); if (cursor === '0') break
      }
      if (users.length) { await redis([['SADD', 'opx:stats:users', ...users]]); creators = users.length }
    }
    launches = Number(launches) || 0
    return res.status(200).json({ creators: Number(creators) || 0, launches, logos: launches * 3, mascots: Number(mascots) || 0, stickers: (Number(stickers) || 0) * 6, memes: (Number(memes) || 0) * 6, videos: Number(videos) || 0, voices: Number(voices) || 0 })
  } catch (e) { console.error('stats', e.message); return res.status(200).json(empty) }
}
