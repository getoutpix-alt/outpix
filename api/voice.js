import { userFrom, charge, clientIp, track, holder, hasRedis, redis, fal } from './_lib.js'

// POST {voice, lines:[{id, text}]}: reads each line of a Video Studio script aloud with a stock AI voice.
// GET ?sample=brian: the short line each voice says as a preview.
// One clip per scene comes back, so the browser can place every line exactly on its scene.
const VOICES = { brian: ['Brian', 'am_michael'], george: ['George', 'am_onyx'], liam: ['Liam', 'am_liam'], sarah: ['Sarah', 'af_sarah'], jessica: ['Jessica', 'af_jessica'], matilda: ['Matilda', 'af_heart'] }
// What each voice says when you tap it. Made once, then kept, so listening is free for everyone.
const SAMPLES = {
  brian: "I'm Brian. You voted for AI voice, so here we are.",
  george: "I'm George. Write your script, and I'll read it scene by scene.",
  liam: "I'm Liam. Call me when it's launch day.",
  sarah: "I'm Sarah. When I speak, the music steps back.",
  jessica: "I'm Jessica. Change a line, and I'll say it again.",
  matilda: "I'm Matilda. Now it's your turn. What should we say?"
}
const LINE = 160, TOTAL = 700
const clean = s => String(s || '').replace(/[\u0000-\u001f<>*]/g, ' ').replace(/\$(?=[A-Za-z])/g, '').replace(/\s+/g, ' ').trim()

async function grab(url) {
  const r = await fetch(url)
  if (!r.ok) throw new Error('audio ' + r.status)
  const b = Buffer.from(await r.arrayBuffer())
  if (b.length < 500 || b.length > 3e6) throw new Error('audio size')
  return b.toString('base64')
}
async function sample(req, res) {
  const v = String(req.query?.sample || '')
  if (!Object.hasOwn(SAMPLES, v)) return res.status(404).json({ error: 'No such voice.' })
  if (!hasRedis || !process.env.FAL_KEY) return res.status(503).json({ error: 'Samples are not available right now.' })
  const key = `opx:vsample:1:${v}`
  try {
    let [audio] = await redis([['GET', key]])
    if (!audio) {
      const [lock] = await redis([['SET', key + ':lock', '1', 'EX', 60, 'NX']])
      if (lock !== 'OK') return res.status(503).json({ error: 'This sample is being made. Try again in a minute.' })
      const d = await fal('fal-ai/elevenlabs/tts/turbo-v2.5', { text: SAMPLES[v], voice: VOICES[v][0], stability: .45, similarity_boost: .8 })
      audio = await grab(d.audio.url)
      await redis([['SET', key, audio]])
    }
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800')
    return res.status(200).json({ voice: v, text: SAMPLES[v], audio })
  } catch (e) { console.error('voice sample', e.message); return res.status(502).json({ error: 'The sample could not be loaded.' }) }
}

async function speak(voice, lines, i) {
  const [main, backup] = VOICES[voice], text = lines[i].text
  let d
  try { d = await fal('fal-ai/elevenlabs/tts/turbo-v2.5', { text, voice: main, stability: .45, similarity_boost: .8, previous_text: lines[i - 1]?.text || '', next_text: lines[i + 1]?.text || '' }) }
  catch (e) { console.error('voice main', e.message); d = await fal('fal-ai/kokoro/american-english', { prompt: text, voice: backup }) }
  return { id: lines[i].id, audio: await grab(d.audio.url) }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'GET') return sample(req, res)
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
