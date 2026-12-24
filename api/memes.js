import { userFrom, charge, clientIp, track } from './_lib.js'

// POST {name, ticker, tagline, idea}: six meme captions for the token, rendered client-side over the mascot or logo.
const KEY = process.env.ANTHROPIC_API_KEY
const MODEL = 'claude-sonnet-5-5'
const FORMATS = ['classic', 'pov', 'nobody', 'versus', 'breaking']
const TOOL = {
  name: 'memes',
  description: 'Six original meme captions for a token community.',
  input_schema: {
    type: 'object',
    properties: {
      memes: {
        type: 'array', minItems: 6, maxItems: 6,
        items: {
          type: 'object',
          properties: {
            format: { type: 'string', enum: FORMATS, description: 'classic: top + bottom text over the image. pov: one caption starting with "POV:". nobody: top is the thing nobody asked for, bottom is what holders do anyway. Prefixes "Nobody:" and "$TICKER holders:" are added for you, so never start top or bottom with them. versus: top describes other people, bottom describes holders of the ticker (short, no labels). breaking: top is a short news headline, bottom a punchy subline.' },
            top: { type: 'string', description: 'Max 70 characters, a complete thought.' },
            bottom: { type: 'string', description: 'Max 70 characters, a complete thought. Empty for pov.' }
          },
          required: ['format', 'top', 'bottom']
        }
      }
    },
    required: ['memes']
  }
}
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!KEY) return res.status(500).json({ error: 'Memes are not configured yet.' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect first.' })
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const name = clean(body.name, 40), ticker = clean(body.ticker, 10).replace(/^\$/, '').toUpperCase(), tagline = clean(body.tagline, 120), idea = clean(body.idea, 400)
  if (!ticker && !name) return res.status(400).json({ error: 'Write a launch first.' })
  const lim = await charge('meme', user, clientIp(req), { user: Number(process.env.OUTPIX_FREE_MEMES) || 2, ip: 10, global: 400, cooldown: 10 })
  if (!lim.ok) return res.status(lim.status).json({ error: lim.error, code: lim.code })
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODEL, max_tokens: 1200,
        system: 'You write original, funny, crypto-native meme captions for a token community on Robinhood Chain (launched on Pons). Punchy, relatable degen humour, short lines, confident and bullish. No profanity, no slurs, no real people, no copyrighted characters or song lyrics, no price predictions or promises of profit. Use at least two different formats and mention the ticker in at least three memes.',
        tools: [TOOL], tool_choice: { type: 'auto' },
        messages: [{ role: 'user', content: `Token: ${name} ($${ticker})\nTagline: ${tagline}\nIdea: ${idea}\nWrite 6 memes.` }]
      })
    })
    const data = await r.json()
    if (!r.ok) { console.error('anthropic', r.status, data?.error?.message); throw new Error('upstream') }
    const out = (data.content || []).find(c => c.type === 'tool_use')?.input
    const memes = (out?.memes || []).filter(m => m && m.top).slice(0, 6).map(m => ({ format: FORMATS.includes(m.format) ? m.format : 'classic', top: clean(m.top, 120), bottom: m.format === 'pov' ? '' : clean(m.bottom, 120) }))
    if (!memes.length) throw new Error('empty')
    await track(user, 'memes')
    return res.status(200).json({ memes })
  } catch (e) {
    await lim.refund()
    console.error('memes', e.message)
    return res.status(502).json({ error: 'Meme generation failed. Nothing was charged, try again.' })
  }
}
