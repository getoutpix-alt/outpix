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
let CLIP = 0
function artAt(o, X, Y, size) {
  if (o && o.imgData) { const id = 'ic' + (CLIP++); return `<clipPath id="${id}"><rect x="${X}" y="${Y}" width="${size}" height="${size}" rx="${size * .22}"/></clipPath><image href="${o.imgData}" x="${X}" y="${Y}" width="${size}" height="${size}" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/>` }
  return logoAt(o.logo_paths, o.style, X, Y, size, o.bg)
}
function logoAt(paths, style, X, Y, size, bg) {
  const svg = logoLib().svg(paths, style, bg)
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
  return frame(`<rect x="72" y="62" width="440" height="440" rx="98" fill="#000" opacity=".35" transform="translate(0 14)"/>${artAt(it, 72, 62, 440)}${t}`)
}

export function creatorCard(c) {
  const tx = 592, maxW = 536, nm = String(c.name || '')
  const ns = Math.min(84, Math.floor(maxW / (wid(nm, 1) || 1)))
  const av = c.avatar ? artAt(c.avatar, 106, 116, 380) : '<rect x="106" y="116" width="380" height="380" rx="190" fill="#16161a"/>'
  let t = `<text x="${tx}" y="190" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="20" letter-spacing="3" fill="#5dff9a">CREATOR ON OUTPIX</text>`
  t += `<text x="${tx - 3}" y="${216 + ns * .86}" font-family="Sora" font-weight="700" font-size="${ns}" fill="#ffffff" letter-spacing="-1.5">${x(nm)}</text>`
  const stat = (v, l, X) => `<text x="${X}" y="420" font-family="Sora" font-weight="700" font-size="54" fill="#ffffff">${v}</text><text x="${X}" y="456" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="18" letter-spacing="2" fill="#8a8a93">${l}</text>`
  t += stat(c.count, c.count === 1 ? 'LAUNCH' : 'LAUNCHES', tx) + stat(c.likes, c.likes === 1 ? 'LIKE' : 'LIKES', tx + 230)
  return frame(`<clipPath id="avc"><circle cx="296" cy="306" r="190"/></clipPath><circle cx="296" cy="320" r="190" fill="#000" opacity=".35"/><g clip-path="url(#avc)"><g transform="translate(296 306) scale(1.18) translate(-296 -306)">${av}</g></g><circle cx="296" cy="306" r="189" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="2"/>${t}`)
}

export function siteCard() {
  return frame(`<text x="72" y="250" font-family="Sora" font-weight="700" font-size="88" fill="#fff" letter-spacing="-2">Type a prompt.</text><text x="72" y="350" font-family="Sora" font-weight="700" font-size="88" fill="#8f8f99" letter-spacing="-2">Get a whole launch.</text>`)
}

export function logoOnly(it) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${artAt(it, 0, 0, 1024)}</svg>`
}

// Weekly recap card for X: last week's challenge winner and top creators.
const hrt = (X, Y, sz) => `<path transform="translate(${X} ${Y}) scale(${sz / 24})" fill="#ff5a7a" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/>`
export function recapCard(r) {
  const fmt = ts => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  let t = `<text x="72" y="104" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="20" letter-spacing="3" fill="#5dff9a">WEEKLY RECAP \u00b7 ${x(fmt(r.start).toUpperCase())} \u2013 ${x(fmt(r.end - 1).toUpperCase())}</text>`
  t += `<text x="72" y="164" font-family="Sora" font-weight="700" font-size="50" fill="#fff" letter-spacing="-1">${x(r.theme || 'This week on Outpix')}</text>`
  // winner
  if (r.winner) {
    const w = r.winner
    t += `<rect x="72" y="206" width="500" height="300" rx="30" fill="#111114" stroke="rgba(243,207,107,.45)" stroke-width="2"/>`
    t += artAt(w, 100, 240, 170)
    t += `<text x="298" y="270" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="17" letter-spacing="2" fill="#f3cf6b">CHALLENGE WINNER</text>`
    const tk = '$' + String(w.ticker || '').toUpperCase(), ts = Math.min(52, Math.floor(250 / (wid(tk, 1) || 1)))
    t += `<text x="296" y="${284 + ts}" font-family="Sora" font-weight="700" font-size="${ts}" fill="#fff">${x(tk)}</text>`
    t += `<text x="298" y="${318 + ts}" font-family="Sora" font-weight="600" font-size="22" fill="#a1a1aa">by ${x(String(w.byn || 'creator').slice(0, 18))}</text>`
    t += hrt(298, 333 + ts, 22) + `<text x="328" y="${352 + ts}" font-family="Sora" font-weight="600" font-size="22" fill="#ff5a7a">${w.likes || 0} like${w.likes === 1 ? '' : 's'}</text>`
    wrap(w.tagline, 22, 440, 2).forEach((l, i) => { t += `<text x="100" y="${452 + i * 30}" font-family="Sora" font-weight="600" font-size="22" fill="#8f8f99">${x(l)}</text>` })
  } else {
    t += `<rect x="72" y="206" width="500" height="300" rx="30" fill="#111114" stroke="rgba(255,255,255,.1)" stroke-width="2"/><text x="322" y="350" text-anchor="middle" font-family="Sora" font-weight="600" font-size="28" fill="#fff">No winner yet</text><text x="322" y="390" text-anchor="middle" font-family="Sora" font-weight="600" font-size="20" fill="#8f8f99">Enter this week's challenge on outpix.xyz</text>`
  }
  // top creators
  t += `<text x="632" y="232" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="17" letter-spacing="2" fill="#8a8a93">TOP CREATORS</text>`
  const rows = (r.top || []).slice(0, 3)
  if (!rows.length) t += `<text x="632" y="300" font-family="Sora" font-weight="600" font-size="24" fill="#8f8f99">The board is open. Climb it this week.</text>`
  rows.forEach((c, i) => {
    const y = 256 + i * 84
    t += `<rect x="632" y="${y}" width="496" height="70" rx="20" fill="#111114" stroke="${i === 0 ? 'rgba(243,207,107,.45)' : 'rgba(255,255,255,.1)'}" stroke-width="2"/>`
    t += `<text x="656" y="${y + 44}" font-family="Geist Mono Medium, Geist Mono" font-weight="500" font-size="22" fill="${i === 0 ? '#f3cf6b' : '#5dff9a'}">${i + 1}</text>`
    if (c.avatar) t += `<clipPath id="ra${i}"><circle cx="712" cy="${y + 35}" r="24"/></clipPath><g clip-path="url(#ra${i})">${artAt(c.avatar, 684, y + 7, 56)}</g>`
    t += `<text x="750" y="${y + 44}" font-family="Sora" font-weight="600" font-size="24" fill="#fff">${x(String(c.name || 'creator').slice(0, 16))}</text>`
    t += hrt(1074 - String(c.likes).length * 14, y + 25, 22) + `<text x="1104" y="${y + 44}" text-anchor="end" font-family="Sora" font-weight="600" font-size="22" fill="#ff5a7a">${c.likes}</text>`
  })
  t += `<text x="632" y="${rows.length ? 256 + rows.length * 84 + 34 : 340}" font-family="Sora" font-weight="600" font-size="20" fill="#8f8f99">${r.launches} launch${r.launches === 1 ? '' : 'es'} shared last week</text>`
  return frame(t)
}
