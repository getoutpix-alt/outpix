import { hasRedis, redis, parse, rpc, TOKEN_CA } from './_lib.js'

// GET: every $OUTPIX transfer to the dead address, read from Robinhood Chain. The total is checked against the dead address balance.
const DEAD = '0x000000000000000000000000000000000000dead'
const TEAM = '0x718b23d5a5744df3239ed11628ac4e200280099e' // wallet behind the Outpix burns
const CACHE = 'opx:burns:v1'
const toNum = raw => Number(BigInt(raw) / 10n ** 12n) / 1e6
const call = data => rpc('eth_call', [{ to: TOKEN_CA, data }, 'latest'])

async function read() {
  const [bal, sup] = await Promise.all([call('0x70a08231' + DEAD.slice(2).padStart(64, '0')), call('0x18160ddd')])
  const list = []
  let next = null
  for (let i = 0; i < 10; i++) {
    const u = new URL(`https://robinhoodchain.blockscout.com/api/v2/addresses/${DEAD}/token-transfers`)
    u.searchParams.set('type', 'ERC-20'); u.searchParams.set('filter', 'to'); u.searchParams.set('token', TOKEN_CA)
    for (const [k, v] of Object.entries(next || {})) if (v != null) u.searchParams.set(k, String(v))
    const r = await fetch(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
    if (!r.ok) throw new Error('explorer ' + r.status)
    const d = await r.json()
    for (const it of d.items || []) {
      if (String(it.token?.address_hash || it.token?.address || '').toLowerCase() !== TOKEN_CA || String(it.to?.hash).toLowerCase() !== DEAD) continue
      const from = String(it.from?.hash || '').toLowerCase()
      list.push({ tx: it.transaction_hash, amount: toNum(it.total?.value || '0'), t: Date.parse(it.timestamp) || 0, from, team: from === TEAM })
    }
    next = d.next_page_params; if (!next) break
  }
  list.sort((a, b) => a.t - b.t)
  list.forEach((b, i) => { b.n = i + 1 })
  const total = toNum(bal), supply = toNum(sup)
  return { total, supply, pct: supply ? total / supply * 100 : 0, count: list.length, burns: list.reverse(), complete: Math.abs(list.reduce((a, b) => a + b.amount, 0) - total) < 1, at: Date.now() }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  if (!TOKEN_CA) return res.status(503).json({ error: 'Not available yet.' })
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
  try {
    const out = await read()
    if (hasRedis) await redis([['SET', CACHE, JSON.stringify(out)]]).catch(() => {})
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=60, stale-while-revalidate=600')
    return res.status(200).json(out)
  } catch (e) {
    console.error('burns', e.message)
    // the last good reading, with its own time on it
    const old = hasRedis ? parse((await redis([['GET', CACHE]]).catch(() => []))[0]) : null
    if (old) return res.status(200).json({ ...old, stale: true })
    return res.status(502).json({ error: 'The chain could not be read right now. Try again in a minute.' })
  }
}
