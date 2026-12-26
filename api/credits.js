import { createPublicClient, http, defineChain, getAddress, isAddress } from 'viem'
import { userFrom, hasRedis, redis, parse, rpc, decimals, holder, walletOf, USDG, TREASURY, TOKEN_CA, COSTS, PACKS, RATE, TIERS, TOKEN_PACKS, TOKEN_RATE, PREMIUM_MIN } from './_lib.js'

// Credits: GET balance, POST {action:'link'} to link a wallet, POST {action:'claim', tx} to add credits paid in USDG or $OUTPIX.
const chain = defineChain({ id: 4663, name: 'Robinhood Chain', nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: ['https://rpc.mainnet.chain.robinhood.com'] } } })
const client = createPublicClient({ chain, transport: http() })
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const today = () => new Date().toISOString().slice(0, 10)
const linkMessage = (address, user, issued) => `Outpix: link this wallet to my account.\n\nWallet: ${address}\nAccount: ${user}\nIssued: ${issued}`
const free = { copy: Number(process.env.OUTPIX_FREE_COPY) || 2, mascot: Number(process.env.OUTPIX_FREE_MASCOT) || 1, stk: Number(process.env.OUTPIX_FREE_STICKERS) || 1, meme: Number(process.env.OUTPIX_FREE_MEMES) || 2 }

async function status(user) {
  const wallet = await walletOf(user)
  const d = today()
  const [paid, hu, fc, fm, fs, fe] = await redis([['GET', `opx:paid:${user}`], ['GET', `opx:hold:${d}:${user}`], ['GET', `opx:copy:u:${d}:${user}`], ['GET', `opx:mascot:u:${d}:${user}`], ['GET', `opx:stk:u:${d}:${user}`], ['GET', `opx:meme:u:${d}:${user}`]])
  const h = await holder(user, wallet)
  const used = { copy: +fc || 0, mascot: +fm || 0, stk: +fs || 0, meme: +fe || 0 }
  return {
    account: user, wallet, paid: +paid || 0,
    holder: { ...h, used: Math.min(+hu || 0, h.daily), left: Math.max(0, h.daily - (+hu || 0)), token: TOKEN_CA || null, tiers: TIERS.map(([min, credits]) => ({ min, credits })) },
    free: Object.fromEntries(Object.keys(free).map(k => [k, { limit: free[k], left: Math.max(0, free[k] - used[k]) }])),
    costs: COSTS, packs: PACKS, rate: RATE, usdg: USDG, treasury: TREASURY, decimals: await decimals(USDG),
    tokenPacks: TOKEN_CA ? TOKEN_PACKS : [], tokenRate: TOKEN_RATE, tokenDecimals: TOKEN_CA ? await decimals(TOKEN_CA) : 18, premiumMin: PREMIUM_MIN
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!hasRedis) return res.status(500).json({ error: 'Credits are not configured yet.' })
  // public: the holder tier of any wallet, from its $OUTPIX balance on Robinhood Chain, so anyone can check that tiers are real
  if (req.method === 'GET' && req.query.wallet) {
    const a = String(req.query.wallet); if (!isAddress(a)) return res.status(400).json({ error: 'That is not a wallet address.' })
    try { const h = await holder('', a.toLowerCase()); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60'); return res.status(200).json({ wallet: a.toLowerCase(), token: TOKEN_CA, balance: h.balance, creditsPerDay: h.daily, noWatermark: !!h.perks.noMark, premiumStyles: !!h.perks.premium }) } catch (e) { console.error('tier check', e.message); return res.status(502).json({ error: 'The chain could not be read. Try again in a minute.' }) }
  }
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect first.' })
  try {
    if (req.method === 'GET') return res.status(200).json(await status(user))
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
    const body = typeof req.body === 'string' ? parse(req.body) || {} : (req.body || {})

    if (body.action === 'link') {
      const address = String(body.address || ''), issued = Number(body.issued) || 0
      if (!isAddress(address)) return res.status(400).json({ error: 'Invalid wallet address.' })
      if (Math.abs(Date.now() - issued) > 10 * 60e3) return res.status(400).json({ error: 'Signature expired, try again.' })
      const ok = await client.verifyMessage({ address: getAddress(address), message: linkMessage(address, user, issued), signature: body.signature }).catch(() => false)
      if (!ok) return res.status(400).json({ error: 'Signature check failed.' })
      const a = address.toLowerCase()
      const [owner, prev] = await redis([['GET', `opx:walletof:${a}`], ['GET', `opx:wallet:${user}`]])
      if (owner && owner !== user) return res.status(409).json({ error: 'This wallet is already linked to another Outpix account.' })
      const cmds = [['SET', `opx:wallet:${user}`, a], ['SET', `opx:walletof:${a}`, user]]
      if (prev && prev !== a) cmds.push(['DEL', `opx:walletof:${prev}`])
      await redis(cmds)
      return res.status(200).json(await status(user))
    }

    if (body.action === 'claim') {
      const tx = String(body.tx || '').toLowerCase()
      if (!/^0x[0-9a-f]{64}$/.test(tx)) return res.status(400).json({ error: 'Invalid transaction hash.' })
      const wallet = await walletOf(user)
      if (!wallet) return res.status(400).json({ error: 'Link your wallet first.' })
      const [done] = await redis([['GET', `opx:tx:${tx}`]])
      if (done) return res.status(409).json({ error: 'This payment was already added.' })
      const rc = await rpc('eth_getTransactionReceipt', [tx])
      if (!rc) return res.status(202).json({ pending: true })
      if (rc.status !== '0x1') return res.status(400).json({ error: 'That transaction failed onchain.' })
      let raw = 0n, rawT = 0n
      for (const l of rc.logs || []) {
        const addr = l.address.toLowerCase()
        const isT = !!TOKEN_CA && addr === TOKEN_CA
        if ((addr !== USDG && !isT) || l.topics[0] !== TRANSFER) continue
        const from = '0x' + l.topics[1].slice(26), to = '0x' + l.topics[2].slice(26)
        if (from !== wallet || to !== TREASURY) continue
        if (addr === USDG) raw += BigInt(l.data); else rawT += BigInt(l.data)
      }
      if (raw === 0n && rawT === 0n) return res.status(400).json({ error: 'No USDG or $OUTPIX payment from your linked wallet to Outpix in that transaction.' })
      let credits = 0, usdg = 0, tokens = 0
      if (raw > 0n) {
        const dec = await decimals(USDG); usdg = Number(raw) / 10 ** dec
        const pack = [...PACKS].reverse().find(p => Math.abs(usdg - p.usdg) < 1e-6)
        credits += pack ? pack.credits : Math.floor(usdg * RATE)
      }
      if (rawT > 0n) {
        const dec = await decimals(TOKEN_CA); tokens = Number(rawT / 10n ** BigInt(dec))
        const pack = [...TOKEN_PACKS].reverse().find(p => tokens === p.tokens)
        credits += pack ? pack.credits : Math.floor(tokens / 1e6 * TOKEN_RATE)
      }
      if (credits < 1) return res.status(400).json({ error: 'Payment too small for a credit.' })
      const [first] = await redis([['SET', `opx:tx:${tx}`, user, 'NX']])
      if (first !== 'OK') return res.status(409).json({ error: 'This payment was already added.' })
      await redis([['INCRBY', `opx:paid:${user}`, credits], ['LPUSH', `opx:pay:${user}`, JSON.stringify({ tx, usdg, tokens, credits, t: Date.now() })], ['INCRBYFLOAT', 'opx:stats:usdg', String(usdg)], ['INCRBY', 'opx:stats:outpixpaid', tokens]])
      return res.status(200).json({ added: credits, usdg, tokens, ...(await status(user)) })
    }
    return res.status(400).json({ error: 'Unknown action.' })
  } catch (e) {
    console.error('credits', e.message)
    return res.status(500).json({ error: 'Credits are busy right now, try again.' })
  }
}
