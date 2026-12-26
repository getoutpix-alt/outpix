import { hasRedis, redis, parse, rpc, TOKEN_CA } from './_lib.js'

// GET: every $OUTPIX transfer to the dead address, read from Robinhood Chain. The total is checked against the dead address balance.
const DEAD = '0x000000000000000000000000000000000000dead'
const TEAM = '0x718b23d5a5744df3239ed11628ac4e200280099e' // wallet behind the Outpix burns
const CACHE = 'opx:burns:v1', STATE = 'opx:burns:state'
const toNum = raw => Number(BigInt(raw) / 10n ** 12n) / 1e6
const call = data => rpc('eth_call', [{ to: TOKEN_CA, data }, 'latest'])

const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef', DEAD_TOPIC = '0x' + DEAD.slice(2).padStart(64, '0')
// the first burns, already confirmed onchain; newer ones are found by reading the chain logs from here on
const SEED = { block: 146858648, burns: [
  { tx: '0xa588f9c3d3f24672bed9928386dcf48ca9bc195b54a00c43e02c419525fe6396', amount: 8801603.013939, t: 1798211076000, from: TEAM, i: 5 },
  { tx: '0xa6c3cee52e832b03187427f3ab04f2f2f38534a167b4b4f9e782e50e0c39b133', amount: 1332386.513563, t: 1798216321000, from: TEAM, i: 1 },
  { tx: '0xd64263d908d1fde087529ca58a43540e72ed21d21c2712747c1e8db7435865ab', amount: 1566674.67352, t: 1798263741000, from: TEAM, i: 11 }] }
const hx = n => '0x' + n.toString(16), sum = l => l.reduce((a, b) => a + b.amount, 0)

async function read() {
  const [bal, sup, tip] = await Promise.all([call('0x70a08231' + DEAD.slice(2).padStart(64, '0')), call('0x18160ddd'), rpc('eth_blockNumber', [])])
  const total = toNum(bal), supply = toNum(sup), head = parseInt(tip, 16)
  const saved = hasRedis ? parse((await redis([['GET', STATE]]))[0]) : null, st = saved && saved.block >= SEED.block ? saved : { block: SEED.block, burns: SEED.burns.slice() }
  const have = new Set(st.burns.map(b => b.tx + ':' + b.i))
  // only read logs when the dead address holds more than the burns we know
  if (total - sum(st.burns) > .5) {
    let span = head - st.block
    for (let n = 0; n < 24 && st.block < head; n++) {
      const to = Math.min(head, st.block + span)
      let logs
      try { logs = await rpc('eth_getLogs', [{ address: TOKEN_CA, fromBlock: hx(st.block + 1), toBlock: hx(to), topics: [TRANSFER, null, DEAD_TOPIC] }]) } catch (e) { if (span <= 2000) throw e; span = Math.max(2000, Math.floor(span / 4)); continue }
      for (const l of logs || []) {
        const i = parseInt(l.logIndex, 16); if (have.has(l.transactionHash + ':' + i)) continue
        const b = await rpc('eth_getBlockByNumber', [l.blockNumber, false])
        have.add(l.transactionHash + ':' + i); st.burns.push({ tx: l.transactionHash, amount: toNum(l.data), t: parseInt(b.timestamp, 16) * 1000, from: '0x' + l.topics[1].slice(26).toLowerCase(), i })
      }
      st.block = to; if (total - sum(st.burns) <= .5) break
    }
  }
  const complete = Math.abs(sum(st.burns) - total) < 1
  if (complete) st.block = Math.max(st.block, head - 200)
  if (hasRedis) await redis([['SET', STATE, JSON.stringify(st)]])
  const burns = st.burns.slice().sort((a, b) => a.t - b.t || a.i - b.i).map(({ i, ...b }, k) => ({ ...b, team: b.from === TEAM, n: k + 1 })).reverse()
  return { total, supply, pct: supply ? total / supply * 100 : 0, count: burns.length, burns, complete, at: Date.now() }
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
