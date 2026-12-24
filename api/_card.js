import fs from 'node:fs'
import path from 'node:path'

// Builds the 1200x630 share card (SVG) that /api/og turns into a PNG for X and other link previews.
let L = null
function logoLib() {
  if (L) return L
  const src = fs.readFileSync(path.join(process.cwd(), 'public', 'logo-render.js'), 'utf8')
  const win = {}
  new Function('window', src)(win)
  return (L = win.outpixLogo)
}
export const FONT_FILES = ['sora-700.ttf', 'sora-600.ttf', 'mono-500.ttf'].map(f => path.join(process.cwd(), 'api', '_fonts', f))

const x = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
// rough Sora widths, enough to wrap and shrink text
const wid = (s, size) => [...String(s)].reduce((a, c) => a + (/[A-Z0-9$]/.test(c) ? .7 : /[ il.,'!|]/.test(c) ? .3 : .56), 0) * size
function wrap(text, size, max, lines) {
  const words = String(text || '').split(/\s+/).filter(Boolean), out = []
  let cur = ''
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w
    if (wid(t, size) <= max || !cur) cur = t
    else { out.push(cur); cur = w; if (out.length === lines) break }
  }
  if (cur && out.length < lines) out.push(cur)
  else if (out.length === lines && words.join(' ') !== out.join(' ')) out[lines - 1] = out[lines - 1].replace(/[\s.,;:!?-]*\S*$/, '') + '\u2026'
  return out
}
function logoAt(paths, style, X, Y, size) {
  const svg = logoLib().svg(paths, style)
  return svg.replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">',
    `<svg x="${X}" y="${Y}" width="${size}" height="${size}" viewBox="0 0 512 512">`)
}
let ICON = null
const mark = () => {
  if (ICON == null) { try { ICON = fs.readFileSync(path.join(process.cwd(), 'public', 'favicon-192.png')).toString('base64') } catch { ICON = '' } }
  return (ICON ? `<image href="data:image/png;base64,${ICON}" x="68" y="548" width="40" height="40"/>` : '') +
    '<text x="118" y="577" font-family="Sora" font-weight="700" font-size="28" fill="#fff">outpix</text>'
}
const frame = inner => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><radialGradient id="glow" cx="18%" cy="40%" r="70%"><stop offset="0" stop-color="#1b2a20"/><stop offset=".5" stop-color="#0e0f10"/><stop offset="1" stop-color="#08080a"/></radialGradient>
<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5dff9a" stop-opacity="0"/><stop offset=".5" stop-color="#5dff9a" stop-opacity=".55"/><stop offset="1" stop-color="#5dff9a" stop-opacity="0"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#glow)"/><rect x="0" y="626" width="1200" height="4" fill="url(#fade)"/>
${inner}${mark()}<text x="1128" y="578" text-anchor="end" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="22" fill="#8a8a93">outpix.xyz</text></svg>`

export function itemCard(it) {
  const tk = '$' + String(it.ticker || '').toUpperCase(), tx = 592, maxW = 536
  const tks = Math.min(104, Math.floor(maxW / (wid(tk, 1) || 1)))
  const nm = wrap(it.name, 40, maxW, 1)[0] || ''
  const tag = wrap(it.tagline, 30, maxW, 3)
  let y = 150
  let t = `<text x="${tx}" y="${y}" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="20" letter-spacing="3" fill="#5dff9a">MADE WITH OUTPIX</text>`
  y += 26 + tks * .86
  t += `<text x="${tx - 4}" y="${y}" font-family="Sora" font-weight="700" font-size="${tks}" fill="#ffffff" letter-spacing="-2">${x(tk)}</text>`
  y += 58
  t += `<text x="${tx}" y="${y}" font-family="Sora" font-weight="600" font-size="40" fill="#d6d6dc">${x(nm)}</text>`
  y += 52
  tag.forEach(l => { t += `<text x="${tx}" y="${y}" font-family="Sora" font-weight="600" font-size="30" fill="#8f8f99">${x(l)}</text>`; y += 42 })
  if (it.byn) t += `<text x="${tx}" y="${Math.max(y + 14, 470)}" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="22" fill="#c9c9d0">by ${x(String(it.byn).slice(0, 24))}</text>`
  return frame(`<rect x="72" y="62" width="440" height="440" rx="98" fill="#000" opacity=".35" transform="translate(0 14)"/>${logoAt(it.logo_paths, it.style, 72, 62, 440)}${t}`)
}

export function creatorCard(c) {
  const tx = 592, maxW = 536, nm = String(c.name || '')
  const ns = Math.min(84, Math.floor(maxW / (wid(nm, 1) || 1)))
  const av = c.avatar ? logoAt(c.avatar.logo_paths, c.avatar.style, 106, 116, 380) : '<rect x="106" y="116" width="380" height="380" rx="190" fill="#16161a"/>'
  let t = `<text x="${tx}" y="190" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="20" letter-spacing="3" fill="#5dff9a">CREATOR ON OUTPIX</text>`
  t += `<text x="${tx - 3}" y="${216 + ns * .86}" font-family="Sora" font-weight="700" font-size="${ns}" fill="#ffffff" letter-spacing="-1.5">${x(nm)}</text>`
  const stat = (v, l, X) => `<text x="${X}" y="420" font-family="Sora" font-weight="700" font-size="54" fill="#ffffff">${v}</text><text x="${X}" y="456" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="18" letter-spacing="2" fill="#8a8a93">${l}</text>`
  t += stat(c.count, c.count === 1 ? 'LAUNCH' : 'LAUNCHES', tx) + stat(c.likes, c.likes === 1 ? 'LIKE' : 'LIKES', tx + 230)
  return frame(`<clipPath id="avc"><circle cx="296" cy="306" r="190"/></clipPath><circle cx="296" cy="320" r="190" fill="#000" opacity=".35"/><g clip-path="url(#avc)"><g transform="translate(296 306) scale(1.18) translate(-296 -306)">${av}</g></g><circle cx="296" cy="306" r="189" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="2"/>${t}`)
}

export function siteCard() {
  return frame(`<text x="72" y="250" font-family="Sora" font-weight="700" font-size="88" fill="#fff" letter-spacing="-2">Type a prompt.</text><text x="72" y="350" font-family="Sora" font-weight="700" font-size="88" fill="#8f8f99" letter-spacing="-2">Get a whole launch.</text>`)
}
