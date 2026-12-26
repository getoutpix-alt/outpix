import { userFrom, charge, clientIp, track, holder, hasRedis, fal } from './_lib.js'

// POST {voice, lines:[{id, text}]}: reads each line of a Video Studio script aloud with a stock AI voice.
// One clip per scene comes back, so the browser can place every line exactly on its scene.
const VOICES = { brian: ['Brian', 'am_michael'], george: ['George', 'am_onyx'], liam: ['Liam', 'am_liam'], sarah: ['Sarah', 'af_sarah'], jessica: ['Jessica', 'af_jessica'], matilda: ['Matilda', 'af_heart'] }
const LINE = 160, TOTAL = 700
const clean = s => String(s || '').replace(/[\u0000-\u001f<>*]/g, ' ').replace(/\$(?=[A-Za-z])/g, '').replace(/\s+/g, ' ').trim()

async function speak(voice, lines, i) {
  const [main, backup] = VOICES[voice], text = lines[i].text
  let d
  try { d = await fal('fal-ai/elevenlabs/tts/turbo-v2.5', { text, voice: main, stability: .45, similarity_boost: .8, previous_text: lines[i - 1]?.text || '', next_text: lines[i + 1]?.text || '' }) }
  catch (e) { console.error('voice main', e.message); d = await fal('fal-ai/kokoro/american-english', { prompt: text, voice: backup }) }
  const r = await fetch(d.audio.url)
  if (!r.ok) throw new Error('audio ' + r.status)
  const b = Buffer.from(await r.arrayBuffer())
  if (b.length < 500 || b.length > 3e6) throw new Error('audio size')
  return { id: lines[i].id, audio: b.toString('base64') }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!process.env.FAL_KEY) return res.status(500).json({ error: 'AI voice is not configured yet.' })
  const user = await userFrom(req)
  if (!user) return res.status(401).json({ error: 'Please connect first.' })
  let body; try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}) } catch { return res.status(400).json({ error: 'Bad request.' }) }
  const voice = Object.hasOwn(VOICES, body.voice) ? body.voice : 'brian'
  const lines = (Array.isArray(body.lines) ? body.lines : []).slice(0, 20).map(l => ({ id: String(l?.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16), text: clean(l?.text) })).filter(l => l.id && l.text)
  if (!lines.length) return res.status(400).json({ error: 'Write at least one line to read.' })
  if (lines.some(l => l.text.length > LINE)) return res.status(400).json({ error: `Keep each line under ${LINE} characters.` })
  if (lines.reduce((a, l) => a + l.text.length, 0) > TOTAL) return res.status(400).json({ error: `Keep the whole script under ${TOTAL} characters.` })
  let mine = 2; try { if (hasRedis) mine = (await holder(user)).perks.video.voices } catch (e) { console.error('voice perks', e.message) }
  const lim = await charge('voice', user, clientIp(req), { user: mine, ip: 20, global: Number(process.env.OUTPIX_VOICE_CAP) || 150, cooldown: 8 })
  if (!lim.ok) return res.status(lim.status).json({ error: lim.error, code: lim.code })
  try {
    const clips = []
    for (let i = 0; i < lines.length; i += 4) clips.push(...await Promise.all(lines.slice(i, i + 4).map((_, k) => speak(voice, lines, i + k))))
    if (clips.reduce((a, c) => a + c.audio.length, 0) > 4.2e6) throw new Error('response size')
    await track(user, 'voices')
    return res.status(200).json({ voice, clips })
  } catch (e) {
    await lim.refund()
    console.error('voice', e.message)
    return res.status(502).json({ error: 'The voice could not be made. Nothing was charged, try again.' })
  }
}
