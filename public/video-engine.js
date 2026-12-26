// Outpix video engine: draws a scene-based video on a canvas, makes the music and exports an MP4 in the browser.
(function () {
  var SORA = 'Sora, system-ui, sans-serif', MONO = '"Geist Mono", ui-monospace, monospace', TAU = Math.PI * 2
  var FONTS = {
    clean: { name: 'Clean', fam: SORA, w: 700, ls: -.035, lh: 1.1 },
    grotesk: { name: 'Grotesk', fam: '"Bricolage Grotesque", Sora, sans-serif', w: 700, ls: -.035, lh: 1.04 },
    serif: { name: 'Serif', fam: '"Instrument Serif", Georgia, serif', w: 400, ls: -.02, lh: 1.04, k: 1.14 },
    mono: { name: 'Mono', fam: MONO, w: 500, ls: -.04, lh: 1.16, k: .88 },
    wide: { name: 'Wide', fam: 'Unbounded, Sora, sans-serif', w: 700, ls: -.03, lh: 1.16, k: .84 },
    poster: { name: 'Poster', fam: 'Anton, Impact, sans-serif', w: 400, ls: 0, lh: 1.08, k: 1.12, up: true }
  }
  var MOTIONS = { rise: 'Rise', words: 'Word by word', type: 'Typewriter', zoom: 'Zoom in', letters: 'Letters' }
  var RATIOS = { square: ['Square 1:1', 1080, 1080], portrait: ['Portrait 9:16', 1080, 1920], landscape: ['Landscape 16:9', 1920, 1080] }
  var KINDS = { text: 'Text', logo: 'Logo', stat: 'Number', list: 'List', image: 'Picture', count: 'Countdown', end: 'Ending' }

  // ---------- helpers ----------
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)) }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1) }
  function ease(x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 4) }
  function back(x) { x = clamp(x, 0, 1); var c = 1.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
  function rgb(h) { h = String(h || '#ffffff').replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) || 0 }) }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(clamp(v, 0, 255)).toString(16)).slice(-2) }).join('') }
  function mix(a, b, k) { a = rgb(a); b = rgb(b); return hex(a.map(function (v, i) { return v + (b[i] - v) * k })) }
  function rgba(h, a) { return 'rgba(' + rgb(h).join(',') + ',' + a + ')' }
  function lum(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] }
  function hue(h, d) { // rotate a colour around the wheel
    var c = rgb(h).map(function (v) { return v / 255 }), mx = Math.max.apply(0, c), mn = Math.min.apply(0, c), l = (mx + mn) / 2, s = 0, H = 0, D = mx - mn
    if (D) { s = l > .5 ? D / (2 - mx - mn) : D / (mx + mn); H = mx === c[0] ? (c[1] - c[2]) / D + (c[1] < c[2] ? 6 : 0) : mx === c[1] ? (c[2] - c[0]) / D + 2 : (c[0] - c[1]) / D + 4; H /= 6 }
    H = (H + d / 360 + 1) % 1; var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q
    function f(t) { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p }
    return hex([f(H + 1 / 3) * 255, f(H) * 255, f(H - 1 / 3) * 255])
  }
  function onLight(a) { var i = 0; while (lum(a) > .22 && i++ < 14) a = mix(a, '#000000', .12); return a }
  function onDark(a) { var i = 0; while (lum(a) < .24 && i++ < 14) a = mix(a, '#ffffff', .12); return a }
  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }
  function glow(c, x, y, r, col, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.5, rgba(col, a * .32)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2) }
  var cache = {}
  function cached(key, w, h, draw) { if (cache[key]) return cache[key]; var o = document.createElement('canvas'); o.width = w; o.height = h; draw(o.getContext('2d'), w, h); return cache[key] = o }
  function grain(c, W, H, a) {
    var n = cached('grain', 160, 160, function (g) { var d = g.createImageData(160, 160); for (var i = 0; i < d.data.length; i += 4) { var v = rnd(i) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 } g.putImageData(d, 0, 0) })
    c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(n, 'repeat'); c.fillRect(0, 0, W, H); c.restore()
  }
  function dust(c, W, H, t, S, col, n) { for (var i = 0; i < n; i++) { var x = (rnd(i) * W + t * S * (4 + rnd(i + 9) * 10)) % W, y = (rnd(i + 50) * H - t * S * (6 + rnd(i + 3) * 14) + H * 9) % H; c.fillStyle = rgba(col, (.1 + .4 * rnd(i + 7)) * (.6 + .4 * Math.sin(t * 1.5 + i))); c.beginPath(); c.arc(x, y, S * (.9 + rnd(i + 2) * 1.7), 0, TAU); c.fill() } }
  function blobs(c, W, H, t, cols, a) { var M = Math.max(W, H); cols.forEach(function (k, i) { var p = i * 1.9; glow(c, W * (.5 + .42 * Math.cos(t * .28 + p)), H * (.5 + .4 * Math.sin(t * .23 + p * 1.3)), M * (.52 + .07 * Math.sin(t * .4 + i)), k, a) }) }

  // ---------- styles ----------
  var THEMES = {
    midnight: { name: 'Midnight', acc: '#c9d4ff', fg: '#f6f6f8', mu: '#a2a2ac', bg: function (c, W, H, t, a, S) { c.fillStyle = '#060607'; c.fillRect(0, 0, W, H); var M = Math.max(W, H); glow(c, W * (.5 + .2 * Math.sin(t * .3)), H * .2, M * .7, '#ffffff', .12); glow(c, W * (.7 - .2 * Math.sin(t * .22)), H * .95, M * .6, a, .15); dust(c, W, H, t, S, '#ffffff', 60); grain(c, W, H, .07) } },
    chrome: { name: 'Chrome', acc: '#ffffff', fg: '#f6f6f8', mu: '#9a9aa4', shine: true, bg: function (c, W, H, t, a, S) { var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#17171b'); g.addColorStop(.5, '#050506'); g.addColorStop(1, '#131317'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.rotate(-.5); for (var i = 0; i < 5; i++) { var x = ((i * .27 + t * .035) % 1.35 - .67) * Math.max(W, H) * 1.5, w = S * (70 + 90 * rnd(i)), l = c.createLinearGradient(x - w, 0, x + w, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, rgba(i % 2 ? a : '#ffffff', .075)); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(x - w, -W - H, w * 2, 2 * (W + H)) } c.restore(); grain(c, W, H, .07) } },
    aura: { name: 'Aura', acc: '#ff8a5c', fg: '#ffffff', mu: 'rgba(255,255,255,.82)', soft: true, bg: function (c, W, H, t, a) { c.fillStyle = mix(hue(a, -30), '#1a0b2a', .5); c.fillRect(0, 0, W, H); blobs(c, W, H, t, [a, hue(a, -42), hue(a, 30), hue(a, -80)], .85); c.fillStyle = 'rgba(8,4,16,.2)'; c.fillRect(0, 0, W, H); grain(c, W, H, .07) }, hl: function () { return '#fff3d6' } },
    glass: { name: 'Glass', acc: '#6fa8ff', fg: '#ffffff', mu: '#cfd3e2', panel: true, bg: function (c, W, H, t, a) { c.fillStyle = '#07080f'; c.fillRect(0, 0, W, H); blobs(c, W, H, t * 1.2, [a, hue(a, 70), hue(a, -55)], .5); grain(c, W, H, .06) } },
    studio: { name: 'Studio', acc: '#4b5cff', fg: '#0c0c0e', mu: '#5d5d67', light: true, bg: function (c, W, H, t, a, S) { var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e6e6ec'); c.fillStyle = g; c.fillRect(0, 0, W, H); var M = Math.max(W, H); glow(c, W * (.85 + .05 * Math.sin(t * .5)), H * .1, M * .45, a, .24); glow(c, W * .1, H * (.95 + .04 * Math.sin(t * .4)), M * .4, hue(a, 40), .16) } },
    paper: { name: 'Paper', acc: '#c2402f', fg: '#1c2a52', mu: '#55608a', light: true, bg: function (c, W, H, t, a, S) { c.drawImage(cached('paper' + W + 'x' + H, W, H, function (g) { g.fillStyle = '#efdfc2'; g.fillRect(0, 0, W, H); var p = S * 26; for (var y = p / 2; y < H; y += p) for (var x = p / 2; x < W; x += p) { var r = p * .26 * Math.pow(y / H, 1.4); g.fillStyle = 'rgba(28,42,82,.13)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() } grain(g, W, H, .3) }), 0, 0); var m = S * 44; c.strokeStyle = 'rgba(28,42,82,.8)'; c.lineWidth = S * 3; c.strokeRect(m, m, W - 2 * m, H - 2 * m); c.lineWidth = S * 1.2; c.strokeRect(m + S * 12, m + S * 12, W - 2 * m - S * 24, H - 2 * m - S * 24) } },
    terminal: { name: 'Terminal', acc: '#5dff9a', fg: '#e9ffef', mu: '#86b597', font: 'mono', bg: function (c, W, H, t, a, S) { c.fillStyle = '#030806'; c.fillRect(0, 0, W, H); glow(c, W / 2, H / 2, Math.max(W, H) * .65, a, .13); c.font = '500 ' + S * 17 + 'px ' + MONO; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; var cw = S * 54, rh = S * 38; for (var y = 0, r = 0; y < H + rh; y += rh, r++) for (var x = 0, q = 0; x < W; x += cw, q++) { var id = r * 71 + q, k = rnd(id + Math.floor(t * 1.5 + rnd(id) * 9)); if (k > .72) { c.fillStyle = rgba(a, (k - .72) * .5); c.fillText((k * 65536 | 0).toString(16).slice(0, 3), x, y) } } var g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.min(W, H) * .62); g.addColorStop(0, 'rgba(3,8,6,.9)'); g.addColorStop(1, 'rgba(3,8,6,.15)'); c.fillStyle = g; c.fillRect(0, 0, W, H); var sy = (t * .22 % 1.2 - .1) * H, l = c.createLinearGradient(0, sy - S * 90, 0, sy); l.addColorStop(0, rgba(a, 0)); l.addColorStop(1, rgba(a, .045)); c.fillStyle = l; c.fillRect(0, sy - S * 90, W, S * 90) } },
    horizon: { name: 'Horizon', acc: '#ff5fa8', fg: '#ffffff', mu: '#c9bfe0', bg: function (c, W, H, t, a, S) { var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07040f'); g.addColorStop(.62, mix(a, '#0b0618', .8)); g.addColorStop(1, '#05030a'); c.fillStyle = g; c.fillRect(0, 0, W, H); var hy = H * .72; dust(c, W, hy, t * .3, S, '#ffffff', 50); glow(c, W / 2, hy, Math.max(W, H) * .5, a, .42); c.save(); c.beginPath(); c.rect(0, hy, W, H - hy); c.clip(); c.fillStyle = '#05030a'; c.fillRect(0, hy, W, H - hy); glow(c, W / 2, hy, W * .6, a, .3); c.strokeStyle = rgba(a, .5); c.lineWidth = S * 1.6; for (var i = -16; i <= 16; i++) { c.beginPath(); c.moveTo(W / 2 + i * W * .03, hy); c.lineTo(W / 2 + i * W * .24, H); c.stroke() } for (var j = 0; j < 12; j++) { var z = ((j + t * .7) % 12) / 12, y = hy + (H - hy) * z * z; c.globalAlpha = z; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() } c.restore(); c.fillStyle = rgba(a, .9); c.fillRect(0, hy - S, W, S * 2) } },
    // holder styles
    gold: { name: 'Gold', pro: true, acc: '#f1c765', fg: '#fff1cf', mu: '#c9b48a', shine: ['#b98a3c', '#e2b75f', '#fff6d8', '#d9ab54'], bg: function (c, W, H, t, a, S) { var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#171008'); g.addColorStop(.55, '#060403'); g.addColorStop(1, '#1a1209'); c.fillStyle = g; c.fillRect(0, 0, W, H); var M = Math.max(W, H); glow(c, W * (.5 + .25 * Math.sin(t * .3)), H * 1.02, M * .7, a, .3); glow(c, W * .1, H * .05, M * .4, a, .13); c.save(); c.globalCompositeOperation = 'lighter'; for (var i = 0; i < 90; i++) { var z = rnd(i + 5), x = (rnd(i) * W + Math.sin(t * .5 + i) * S * 30), y = (rnd(i + 60) * H - t * S * (10 + 34 * z) + H * 9) % H, r = S * (1 + 3.4 * z * z), tw = .35 + .65 * Math.abs(Math.sin(t * 1.3 + i * 2.1)); glow(c, x, y, r * 5, a, .32 * tw * z); c.fillStyle = 'rgba(255,240,200,' + .8 * tw + ')'; c.beginPath(); c.arc(x, y, r * .55, 0, TAU); c.fill() } c.restore(); grain(c, W, H, .06) } },
    liquid: { name: 'Liquid', pro: true, acc: '#a9c4ff', fg: '#ffffff', mu: '#c3c9d8', soft: true, bg: function (c, W, H, t, a, S) { c.fillStyle = '#050609'; c.fillRect(0, 0, W, H); var N = 9, st = W / 26; for (var i = 0; i < N; i++) { var base = H * (i + .2) / (N - 1.2), am = H * .075, pts = [], x; for (x = -st; x <= W + st * 2.5; x += st) pts.push([x, base + am * Math.sin(x / W * 4.2 + t * .55 + i * .75) + am * .55 * Math.sin(x / W * 8.1 - t * .4 + i * 1.7)]); var g = c.createLinearGradient(0, base - am * 1.5, 0, base + H / N * 1.6); g.addColorStop(0, rgba(mix(a, '#ffffff', .45), .62)); g.addColorStop(.1, rgba(mix(a, '#0a0d18', .62), .97)); g.addColorStop(.55, '#0a0c13'); g.addColorStop(1, '#040507'); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (x = 1; x < pts.length; x++) { var p = pts[x - 1], q = pts[x]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2) } c.lineTo(W + st, H + am); c.lineTo(-st, H + am); c.closePath(); c.fillStyle = g; c.fill(); var l = c.createLinearGradient(0, 0, W, 0), k = (t * .13 + i * .21) % 1; l.addColorStop(0, rgba(a, .06)); l.addColorStop(clamp(k, .02, .98), 'rgba(255,255,255,.8)'); l.addColorStop(1, rgba(a, .06)); c.beginPath(); pts.forEach(function (p, j) { if (!j) return c.moveTo(p[0], p[1]); var o = pts[j - 1]; c.quadraticCurveTo(o[0], o[1], (o[0] + p[0]) / 2, (o[1] + p[1]) / 2) }); c.strokeStyle = l; c.lineWidth = S * 2; c.stroke() } var v = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .5); v.addColorStop(0, 'rgba(4,5,9,.66)'); v.addColorStop(1, 'rgba(4,5,9,.1)'); c.fillStyle = v; c.fillRect(0, 0, W, H) } },
    iris: { name: 'Iris', pro: true, acc: '#b48cff', fg: '#ffffff', mu: '#cfcbe0', soft: true, bg: function (c, W, H, t, a, S) { c.fillStyle = '#06060b'; c.fillRect(0, 0, W, H); var M = Math.max(W, H); c.save(); c.globalCompositeOperation = 'lighter'; c.lineWidth = M * .017; for (var i = 0; i < 54; i++) { var k = i / 53, col = hue(lum(a) > .85 ? '#b48cff' : a, -150 + k * 300), r = M * (.36 + k * .42 + .02 * Math.sin(t * .6 + k * 6)), cx = W * (.5 + .1 * Math.sin(t * .25)) - M * .24, cy = H * .5 + M * (.44 + .03 * Math.cos(t * .3)); c.strokeStyle = rgba(col, .085 + .05 * Math.sin(k * 9 + t)); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); c.beginPath(); c.arc(W - cx, H - cy, r, 0, TAU); c.stroke() } c.restore(); var v = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, M * .42); v.addColorStop(0, 'rgba(6,6,11,.78)'); v.addColorStop(1, 'rgba(6,6,11,0)'); c.fillStyle = v; c.fillRect(0, 0, W, H); dust(c, W, H, t, S, '#ffffff', 40); grain(c, W, H, .05) } },
    bold: { name: 'Bold', acc: '#ffd84d', solid: true, bg: function (c, W, H, t, a, S) { c.fillStyle = a; c.fillRect(0, 0, W, H); var d = lum(a) > .3, M = Math.max(W, H); c.fillStyle = d ? 'rgba(0,0,0,.055)' : 'rgba(255,255,255,.08)'; [[.92, .08, .34], [.04, .96, .42]].forEach(function (p, i) { c.beginPath(); c.arc(W * p[0], H * p[1], M * (p[2] + .02 * Math.sin(t + i * 2)), 0, TAU); c.fill(); c.beginPath(); c.arc(W * p[0], H * p[1], M * (p[2] * .62 + .02 * Math.cos(t + i)), 0, TAU); c.fill() }) } }
  }
  function pal(p) {
    var T = THEMES[p.theme] || THEMES.midnight, a = /^#[0-9a-f]{6}$/i.test(p.accent || '') ? p.accent : T.acc, P = { T: T, acc: a, fg: T.fg, mu: T.mu, light: !!T.light }
    if (T.solid) { P.light = lum(a) > .3; P.fg = P.light ? '#0b0b0d' : '#ffffff'; P.mu = P.light ? 'rgba(11,11,13,.72)' : 'rgba(255,255,255,.8)'; P.hl = P.light ? mix(a, '#000000', .6) : mix(a, '#ffffff', .72) }
    else P.hl = T.hl ? T.hl(a) : T.light ? onLight(a) : onDark(a)
    return P
  }

  // ---------- text ----------
  function parse(str, up) { // "*word*" marks a highlight, line breaks are kept
    var out = [[]], hl = false, w = null
    function push() { if (w && w.s) out[out.length - 1].push(w); w = null }
    String(str || '').split('').forEach(function (ch) {
      if (ch === '*') { hl = !hl; return } if (ch === '\n') { push(); out.push([]); return } if (/\s/.test(ch)) { push(); return }
      if (!w) w = { s: '', hl: hl }; w.s += ch
    }); push()
    if (up) out.forEach(function (l) { l.forEach(function (x) { x.s = x.s.toUpperCase() }) })
    return out.filter(function (l) { return l.length })
  }
  function setFont(c, F, size, w) { c.font = (w || F.w) + ' ' + size + 'px ' + F.fam; if (c.letterSpacing !== undefined) c.letterSpacing = (F.ls * size).toFixed(2) + 'px' }
  function flow(c, paras, maxW) {
    var lines = [], wide = 0
    paras.forEach(function (ws) {
      var cur = [], txt = ''
      ws.forEach(function (w) { var n = txt ? txt + ' ' + w.s : w.s; if (cur.length && c.measureText(n).width > maxW) { lines.push({ ws: cur, txt: txt }); cur = [w]; txt = w.s } else { cur.push(w); txt = n } })
      if (cur.length) lines.push({ ws: cur, txt: txt })
    })
    lines.forEach(function (l) { l.w = c.measureText(l.txt).width; wide = Math.max(wide, l.w) })
    return { lines: lines, wide: wide }
  }
  function fit(c, str, F, size, maxW, maxH, maxL, weight) {
    var ps = parse(str, F.up && !weight); size *= (F.k || 1); if (!ps.length) return null
    for (var i = 0; i < 60; i++) {
      setFont(c, F, size, weight); var r = flow(c, ps, maxW), h = r.lines.length * size * F.lh
      if ((r.wide <= maxW * 1.002 && h <= maxH && r.lines.length <= maxL) || size < 9) break
      size *= .95
    }
    // balance: pull the right edge in while the number of lines stays the same
    var n = r.lines.length; if (n > 1) for (var m = maxW; m > maxW * .45; m *= .96) { var q = flow(c, ps, m); if (q.lines.length > n || q.wide > maxW) break; r = q }
    r.lines.forEach(function (l) { var pre = ''; l.ws.forEach(function (w) { w.x = pre ? c.measureText(pre + ' ').width : 0; pre = pre ? pre + ' ' + w.s : w.s }) })
    return { lines: r.lines, size: size, F: F, weight: weight, lh: size * F.lh, h: n * size * F.lh, w: r.wide }
  }
  function textFill(c, E, x, w, col) {
    if (!E.P.T.shine || col !== E.P.fg) return col
    var g = c.createLinearGradient(0, 0, E.W, E.H * .2), p = (E.t * .16) % 1.5 - .25, m = Array.isArray(E.P.T.shine) ? E.P.T.shine : ['#b4b4be', '#bcbcc6', '#ffffff', '#d2d2da']
    g.addColorStop(0, m[0]); [[-.22, m[1]], [0, m[2]], [.22, m[1]]].forEach(function (s) { var k = p + s[0]; if (k > 0 && k < 1) g.addColorStop(k, s[1]) }); g.addColorStop(1, m[3]); return g
  }
  function put(c, B, x, y, align, lt, E, col, motion) { // x is the anchor, y the top of the block
    if (!B) return; c.save(); setFont(c, B.F, B.size, B.weight); c.textAlign = 'left'; c.textBaseline = 'alphabetic'
    if (E.P.T.soft) { c.shadowColor = 'rgba(10,4,20,.35)'; c.shadowBlur = B.size * .3 }
    var nw = 0, nc = 0, tw = 0, tc = 0; B.lines.forEach(function (l) { tw += l.ws.length; tc += l.txt.length })
    var base = c.globalAlpha, sw = Math.min(.12, 1.1 / tw), sc = Math.min(.045, 1.3 / tc), caret = null
    B.lines.forEach(function (l, li) {
      var lx = align === 'left' ? x : x - l.w / 2, by = y + li * B.lh + B.lh * .5 + B.size * .355, lc = 0
      if (motion === 'rise') { c.save(); c.beginPath(); c.rect(lx - B.size, by - B.size * 1.02, l.w + B.size * 2, B.size * 1.36); c.clip() }
      l.ws.forEach(function (w) {
        var f = textFill(c, E, lx + w.x, l.w, w.hl ? E.P.hl : col), k, i
        c.fillStyle = f
        if (motion === 'type') { var on = clamp(Math.floor(lt / sc) - nc - lc, 0, w.s.length); if (on > 0) { c.globalAlpha = base; c.fillText(w.s.slice(0, on), lx + w.x, by); caret = [lx + w.x + c.measureText(w.s.slice(0, on)).width, by] } }
        else if (motion === 'letters') for (i = 0; i < w.s.length; i++) { k = back(seg(lt, (nc + lc + i) * sc, (nc + lc + i) * sc + .5)); if (k <= 0) continue; c.globalAlpha = base * clamp(k * 1.4, 0, 1); c.fillText(w.s[i], lx + w.x + (i ? c.measureText(w.s.slice(0, i)).width : 0), by + (1 - k) * B.size * .5) }
        else if (motion === 'rise') { k = ease(seg(lt, li * .13, li * .13 + .85)); c.globalAlpha = base * Math.min(1, k * 1.6); c.fillText(w.s, lx + w.x, by + (1 - k) * B.size * 1.15) }
        else {
          k = ease(seg(lt, nw * sw, nw * sw + .65)); c.globalAlpha = base * k
          if (motion === 'zoom') { var z = 1 + (1 - k) * .55, wx = lx + w.x + c.measureText(w.s).width / 2, wy = by - B.size * .33; c.save(); c.translate(wx, wy); c.scale(z, z); c.fillText(w.s, lx + w.x - wx, by - wy); c.restore() }
          else c.fillText(w.s, lx + w.x, by + (1 - k) * B.size * .34)
        }
        lc += w.s.length + 1; nw++
      })
      if (motion === 'rise') c.restore(); nc += l.txt.length + 1
    })
    if (caret && (lt < tc * sc + .1 || Math.floor(lt * 2.2) % 2 === 0) && lt < tc * sc + 1.6) { c.globalAlpha = base; c.fillStyle = E.P.hl; c.fillRect(caret[0] + B.size * .07, caret[1] - B.size * .76, Math.max(2, B.size * .07), B.size * .9) }
    c.restore()
  }

  // ---------- pieces ----------
  function drawLogo(c, E, cx, cy, size, k) {
    if (k <= 0) return; c.save(); c.globalAlpha *= clamp(k * 1.5, 0, 1); c.translate(cx, cy); var s = .6 + .4 * back(k); c.scale(s, s)
    var im = E.A.logo
    if (im) { var iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1, m = Math.max(iw, ih), w = size * iw / m, h = size * ih / m; c.save(); c.shadowColor = E.P.light ? 'rgba(20,20,40,.22)' : 'rgba(0,0,0,.5)'; c.shadowBlur = size * .1; c.shadowOffsetY = size * .04; c.drawImage(im, -w / 2, -h / 2, w, h); c.restore() }
    else { // no logo yet: a simple monogram in the chosen colour
      var g = c.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2), solid = E.P.T.solid, a = solid ? (E.P.light ? '#0b0b0d' : '#ffffff') : E.P.acc; g.addColorStop(0, mix(a, '#ffffff', .25)); g.addColorStop(1, mix(a, '#000000', .25))
      rr(c, -size / 2, -size / 2, size, size, size * .27); c.fillStyle = g; c.fill(); c.fillStyle = lum(a) > .3 ? '#0b0b0d' : '#fff'; c.font = '700 ' + size * .5 + 'px ' + SORA; if (c.letterSpacing !== undefined) c.letterSpacing = '0px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((String(E.p.ticker || E.p.name || 'T').replace(/^\$/, '')[0] || 'T').toUpperCase(), 0, size * .03)
    } c.restore()
  }
  function kicker(c, E, str, x, y, align, lt) {
    if (!str) return; var fs = 29 * E.S; c.save(); c.globalAlpha *= ease(seg(lt, 0, .6)); c.font = '500 ' + fs + 'px ' + MONO; if (c.letterSpacing !== undefined) c.letterSpacing = fs * .14 + 'px'
    c.textBaseline = 'middle'; c.textAlign = 'left'; var s = String(str).toUpperCase(), w = c.measureText(s).width, m = E.bw; while (w > m && fs > 9) { fs *= .94; c.font = '500 ' + fs + 'px ' + MONO; if (c.letterSpacing !== undefined) c.letterSpacing = fs * .14 + 'px'; w = c.measureText(s).width }
    c.fillStyle = E.P.hl; c.fillText(s, align === 'left' ? x : x - w / 2, y); c.restore()
  }
  function pill(c, E, str, x, y, align, k) {
    if (!str || k <= 0) return; var fs = 34 * E.S, s = String(str); c.save(); c.globalAlpha *= k; c.font = '600 ' + fs + 'px ' + SORA; if (c.letterSpacing !== undefined) c.letterSpacing = '0px'
    while (c.measureText(s).width > E.bw - fs * 2.4 && fs > 9) { fs *= .94; c.font = '600 ' + fs + 'px ' + SORA } var w = c.measureText(s).width + fs * 2.3, h = fs * 2.35, x0 = align === 'left' ? x : x - w / 2, bg = E.P.light ? '#0c0c0e' : E.P.T.soft ? '#ffffff' : E.P.hl
    y += (1 - k) * 24 * E.S; rr(c, x0, y, w, h, h / 2); c.fillStyle = bg; c.fill(); c.fillStyle = lum(bg) > .3 ? '#0b0b0d' : '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x0 + w / 2, y + h * .52); c.restore()
  }
  function panel(c, E, x, y, w, h, r, k) { c.save(); c.globalAlpha *= k == null ? 1 : k; rr(c, x, y, w, h, r); c.fillStyle = E.P.light ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.075)'; c.fill(); c.strokeStyle = E.P.light ? 'rgba(12,12,20,.12)' : 'rgba(255,255,255,.17)'; c.lineWidth = 1.6 * E.S; c.stroke(); c.restore() }

  // Each scene stacks its parts, measures them, then draws the stack centred.
  function stack(c, E, parts, lt, box) {
    parts = parts.filter(function (p) { return p && p.h > 0 }); var h = 0; parts.forEach(function (p, i) { h += p.h + (i ? p.gap || 0 : 0) })
    var B = box || { x: E.x, y: 0, h: E.H }, y = B.y + (B.h - h) / 2
    if (E.P.T.panel && !box) { var pd = 62 * E.S, w = 0; parts.forEach(function (p) { w = Math.max(w, p.w || 0) }); w = Math.max(w, E.bw * .5); var px = E.al === 'left' ? E.x - pd : E.x - w / 2 - pd; panel(c, E, px, y - pd, w + pd * 2, h + pd * 2, 46 * E.S, ease(seg(lt, 0, .5))) }
    parts.forEach(function (p, i) { if (i) y += p.gap || 0; p.draw(y, B.x); y += p.h })
  }
  function pText(c, E, str, size, maxH, maxL, col, lt, gap, weight, w) {
    var B = fit(c, str, weight ? { fam: E.F === FONTS.mono ? MONO : SORA, w: weight, ls: -.015, lh: 1.36 } : E.F, size * E.S, w || E.bw, maxH * E.S, maxL, weight)
    return B && { h: B.h, w: B.w, gap: gap * E.S, draw: function (y, x) { put(c, B, x, y, E.al, lt, E, col, weight ? 'words' : E.motion) } }
  }
  function pKick(c, E, s, lt) { return s.kicker ? { h: 34 * E.S, draw: function (y, x) { kicker(c, E, s.kicker, x, y + 17 * E.S, E.al, lt) } } : null }
  function pLogo(c, E, size, lt, gap) { size *= E.S; return { h: size, w: size, gap: (gap || 0) * E.S, draw: function (y, x) { var cx = E.al === 'left' ? x + size / 2 : x, cy = y + size / 2; if (!E.P.light) glow(c, cx, cy, size * 1.15, E.P.T.soft ? '#ffffff' : E.P.acc, .2 * ease(seg(lt, .1, 1.1))); drawLogo(c, E, cx, cy + Math.sin(lt * 1.4) * 5 * E.S, size, seg(lt, .05, .9)) } } }
  var tall = function (E) { return E.H > E.W * 1.2 }
  var DRAW = {
    text: function (c, E, s, lt) { stack(c, E, [pKick(c, E, s, lt), pText(c, E, s.title, tall(E) ? 138 : 128, tall(E) ? 900 : 560, 6, E.P.fg, lt - .1, 34), pText(c, E, s.body, 46, 340, 6, E.P.mu, lt - .55, 38, 500)], lt) },
    logo: function (c, E, s, lt) { stack(c, E, [pLogo(c, E, tall(E) ? 430 : 340, lt), pKick(c, E, s, lt), pText(c, E, s.title, 118, 300, 2, E.P.fg, lt - .45, 60), pText(c, E, s.body, 44, 190, 3, E.P.mu, lt - .85, 22, 500)].map(function (p, i) { if (p && i === 1) p.gap = 56 * E.S; return p }), lt) },
    stat: function (c, E, s, lt) {
      var raw = String(s.title || '0'), m = raw.match(/\d[\d,]*(\.\d+)?/), k = ease(seg(lt, .15, 1.7)), show = raw
      if (m) { var dec = m[1] ? m[1].length - 1 : 0, v = parseFloat(m[0].replace(/,/g, '')) * k; show = raw.replace(m[0], m[0].indexOf(',') > -1 ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)) }
      var B = fit(c, raw, E.F, 270 * E.S, E.bw, 340 * E.S, 1), num = B && { h: B.h, w: B.w, gap: 26 * E.S, draw: function (y, x) { c.save(); c.globalAlpha *= ease(seg(lt, .05, .5)); setFont(c, E.F, B.size); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; var t = show.replace(/\*/g, ''); if (E.F.up) t = t.toUpperCase(); var w = c.measureText(t).width; c.fillStyle = textFill(c, E, 0, 0, E.P.fg); c.fillText(t, E.al === 'left' ? x : x - w / 2, y + B.lh * .5 + B.size * .355); c.restore() } }
      var bar = { h: 7 * E.S, w: 10, gap: 26 * E.S, draw: function (y, x) { var w = 300 * E.S, x0 = E.al === 'left' ? x : x - w / 2; rr(c, x0, y, w, 7 * E.S, 4 * E.S); c.fillStyle = E.P.light ? 'rgba(12,12,20,.12)' : 'rgba(255,255,255,.14)'; c.fill(); if (k > .02) { rr(c, x0, y, w * k, 7 * E.S, 4 * E.S); c.fillStyle = E.P.hl; c.fill() } } }
      stack(c, E, [pKick(c, E, s, lt), num, bar, pText(c, E, s.body, 48, 240, 4, E.P.mu, lt - .5, 40, 500)], lt)
    },
    list: function (c, E, s, lt) {
      var items = String(s.body || '').split('\n').map(function (x) { return x.trim() }).filter(Boolean).slice(0, 6), n = items.length, W = Math.min(E.bw, 980 * E.S), room = (E.H / E.S - 470) / Math.max(1, n), rh = clamp(room, 66, 118) * E.S, g = 16 * E.S, Fl = { fam: E.F === FONTS.mono ? MONO : SORA, w: 600, ls: -.015, lh: 1.2 }
      var rows = { h: n * rh + Math.max(0, n - 1) * g, w: W, gap: 46 * E.S, draw: function (y, x) { items.forEach(function (it, i) { var k = ease(seg(lt, .45 + i * .22, 1.15 + i * .22)); if (k <= 0) return; var x0 = (E.al === 'left' ? x : x - W / 2) + (1 - k) * 60 * E.S, y0 = y + i * (rh + g), B = fit(c, it, Fl, rh * .36, W - rh * 1.35, rh * .86, 2, 600), al = E.al; panel(c, E, x0, y0, W, rh, rh * .3, k); c.save(); c.globalAlpha *= k; c.fillStyle = E.P.hl; c.beginPath(); c.arc(x0 + rh * .52, y0 + rh / 2, rh * .23, 0, TAU); c.fill(); c.strokeStyle = lum(E.P.hl) > .3 ? '#0b0b0d' : '#fff'; c.lineWidth = rh * .05; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0 + rh * .42, y0 + rh * .5); c.lineTo(x0 + rh * .495, y0 + rh * .575); c.lineTo(x0 + rh * .625, y0 + rh * .43); c.stroke(); c.restore(); E.al = 'left'; put(c, B, x0 + rh, y0 + (rh - (B ? B.h : 0)) / 2, 'left', lt - .5 - i * .22, E, E.P.fg, 'words'); E.al = al }) } }
      var pn = E.P.T.panel; stack(c, E, [pKick(c, E, s, lt), pText(c, E, s.title, 88, 220, 2, E.P.fg, lt - .05, 26), n ? rows : null], lt, pn ? { x: E.x, y: 0, h: E.H } : null)
    },
    image: function (c, E, s, lt) {
      var im = E.A.pics && E.A.pics[s.id], wide = E.W > E.H * 1.2, pad = 90 * E.S, has = !!(s.title || s.body), iw = im ? im.naturalWidth || im.width : 4, ih = im ? im.naturalHeight || im.height : 3, bx, k = ease(seg(lt, .05, .9))
      if (wide && has) bx = { x: pad, y: pad, w: E.W * .5 - pad, h: E.H - pad * 2 }; else bx = { x: pad, y: tall(E) ? E.H * .13 : pad, w: E.W - pad * 2, h: has ? E.H * (tall(E) ? .5 : .56) : E.H - pad * 2 - (tall(E) ? E.H * .06 : 0) }
      var r = Math.min(bx.w / iw, bx.h / ih), w = iw * r, h = ih * r, x = bx.x + (bx.w - w) / 2, y = bx.y + (bx.h - h) / 2 + (1 - k) * 50 * E.S, R = 34 * E.S, al = E.al, z = 1 + .05 * lt / s.dur
      c.save(); c.globalAlpha *= k; c.save(); c.shadowColor = E.P.light ? 'rgba(20,20,40,.25)' : 'rgba(0,0,0,.55)'; c.shadowBlur = 60 * E.S; c.shadowOffsetY = 24 * E.S; rr(c, x, y, w, h, R); c.fillStyle = E.P.light ? '#fff' : '#15151a'; c.fill(); c.restore()
      rr(c, x, y, w, h, R); c.clip(); if (im) c.drawImage(im, x + w / 2 - w * z / 2, y + h / 2 - h * z / 2, w * z, h * z); else { glow(c, x + w * .7, y + h * .2, w, E.P.acc, .35); c.fillStyle = E.P.mu; c.font = '500 ' + 30 * E.S + 'px ' + MONO; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Add your picture', x + w / 2, y + h / 2) } c.restore()
      if (!has) return; var bw = E.bw; E.bw = wide ? E.W * .5 - pad * 1.9 : E.W - pad * 2; if (wide) E.al = 'left'
      var ty = bx.y + bx.h, box = wide ? { x: E.W * .5 + pad * .7, y: 0, h: E.H } : { x: E.al === 'left' ? pad : E.W / 2, y: ty + 14 * E.S, h: E.H - ty - (tall(E) ? E.H * .1 : 60 * E.S) }
      stack(c, E, [pKick(c, E, s, lt), pText(c, E, s.title, wide ? 92 : tall(E) ? 96 : 74, wide ? 460 : tall(E) ? 330 : 170, wide ? 5 : 3, E.P.fg, lt - .3, 24), pText(c, E, s.body, 36, wide ? 300 : 170, wide ? 6 : 3, E.P.mu, lt - .7, 22, 500)], lt, box); E.bw = bw; E.al = al
    },
    count: function (c, E, s, lt) {
      var n = clamp(parseInt(s.body, 10) || 3, 1, 10), each = s.dur / n, i = Math.min(n - 1, Math.floor(lt / each)), f = (lt - i * each) / each, r = 235 * E.S, cx = E.W / 2, cy = E.H / 2 + (s.title ? 70 * E.S : 0), al = E.al, x = E.x; E.al = 'center'; E.x = cx
      c.save(); c.lineWidth = 12 * E.S; c.lineCap = 'round'; c.strokeStyle = E.P.light ? 'rgba(12,12,20,.12)' : 'rgba(255,255,255,.13)'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); c.strokeStyle = E.P.hl; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke()
      var z = 1 + .22 * (1 - ease(f * 3)); c.translate(cx, cy); c.scale(z, z); c.globalAlpha *= Math.min(1, f * 8) * (1 - seg(f, .85, 1)); setFont(c, E.F, 270 * E.S * (E.F.k || 1)); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = textFill(c, E, 0, 0, E.P.fg); var q = 270 * E.S * (E.F.k || 1); c.fillText(String(n - i), 0, q * .355); c.restore()
      var B = fit(c, s.title, E.F, 74 * E.S, E.W * .84, 170 * E.S, 2); put(c, B, cx, cy - r - 60 * E.S - (B ? B.h : 0), 'center', lt, E, E.P.fg, E.motion); E.al = al; E.x = x
    },
    end: function (c, E, s, lt) {
      var t = pText(c, E, s.title, 112, tall(E) ? 560 : 360, 4, E.P.fg, lt - .3, 50)
      stack(c, E, [pLogo(c, E, tall(E) ? 230 : 180, lt), pKick(c, E, s, lt), t, s.body ? { h: 80 * E.S, w: 200, gap: 48 * E.S, draw: function (y, x) { pill(c, E, s.body, x, y, E.al, ease(seg(lt, .9, 1.5))) } } : null].map(function (p, i) { if (p && i === 1) p.gap = 40 * E.S; return p }), lt)
    }
  }

  function total(p) { return p.scenes.reduce(function (a, s) { return a + s.dur }, 0) }
  function at(p, t) { var a = 0; for (var i = 0; i < p.scenes.length; i++) { if (t < a + p.scenes[i].dur || i === p.scenes.length - 1) return { i: i, t0: a }; a += p.scenes[i].dur } return { i: 0, t0: 0 } }
  function draw(c, W, H, p, t, A) {
    var S = Math.min(W, H) / 1080, P = pal(p), T = P.T, D = total(p), F = FONTS[p.font] || FONTS[T.font] || FONTS.clean, w = at(p, t), s = p.scenes[w.i], lt = t - w.t0
    var side = W > H * 1.2 ? .11 : .085, E = { W: W, H: H, S: S, P: P, F: F, t: t, p: p, A: A || {}, al: p.align === 'left' ? 'left' : 'center', motion: MOTIONS[p.motion] ? p.motion : 'rise', bw: W * (1 - 2 * side) - (T.panel ? 124 * S : 0) }
    E.x = E.al === 'left' ? W * side + (T.panel ? 62 * S : 0) : W / 2
    c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; T.bg(c, W, H, t, P.acc, S)
    if (s) { var last = w.i === p.scenes.length - 1, o = last ? 0 : seg(lt, s.dur - .32, s.dur); c.save(); c.globalAlpha = 1 - o; if (o) { var z = 1 + o * .035; c.translate(W / 2, H / 2 - o * 26 * S); c.scale(z, z); c.translate(-W / 2, -H / 2) } if (c.letterSpacing !== undefined) c.letterSpacing = '0px'; (DRAW[s.kind] || DRAW.text)(c, E, s, lt); c.restore() }
    if (!p.noMark) { c.save(); c.globalAlpha = .55; c.font = '500 ' + 20 * S + 'px ' + MONO; if (c.letterSpacing !== undefined) c.letterSpacing = '0px'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = P.light ? '#22222a' : '#ffffff'; var mm = p.theme === 'paper' ? 84 : 44; c.fillText('made with outpix.xyz', W - mm * S, H - mm * S); c.restore() }
    var fo = Math.max(1 - seg(t, 0, .22), seg(t, D - .4, D - .02)); if (fo > 0 && !(A && A.still)) { c.fillStyle = 'rgba(0,0,0,' + fo + ')'; c.fillRect(0, 0, W, H) }
    c.restore()
  }

  // ---------- music, made on the spot (no samples, free to use) ----------
  var MUSIC = { none: 'No music', lofi: 'Lo-fi', pulse: 'Pulse', ambient: 'Ambient', bright: 'Bright' }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12) }
  async function music(kind, dur) {
    var OA = window.OfflineAudioContext || window.webkitOfflineAudioContext, sr = 48000; if (!OA || !MUSIC[kind] || kind === 'none') return null
    var a = new OA(2, Math.ceil(dur * sr), sr), out = a.createGain(), cp = a.createDynamicsCompressor(); out.connect(cp); cp.connect(a.destination); out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(.8, Math.min(.4, dur / 4)); out.gain.setValueAtTime(.8, Math.max(.5, dur - 1.6)); out.gain.linearRampToValueAtTime(0, dur)
    var nb = a.createBuffer(1, sr, sr), nd = nb.getChannelData(0); for (var i = 0; i < sr; i++) nd[i] = rnd(i) * 2 - 1
    function note(type, n, t, len, g, cut, att) { if (t >= dur) return; var o = a.createOscillator(), v = a.createGain(), f = a.createBiquadFilter(); o.type = type; o.frequency.value = hz(n); o.detune.value = (rnd(n + t * 10) - .5) * 9; f.type = 'lowpass'; f.frequency.value = cut; att = att || .012; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + att); v.gain.exponentialRampToValueAtTime(.0006, t + Math.max(att + .05, len)); o.connect(f); f.connect(v); v.connect(out); o.start(t); o.stop(t + len + .05) }
    function noise(t, len, g, type, fr) { if (t >= dur) return; var b = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(); b.buffer = nb; f.type = type; f.frequency.value = fr; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0005, t + len); b.connect(f); f.connect(v); v.connect(out); b.start(t, rnd(t * 77) * .5); b.stop(t + len + .02) }
    function kick(t, g) { if (t >= dur) return; var o = a.createOscillator(), v = a.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(v); v.connect(out); o.start(t); o.stop(t + .32) }
    var CH = { lofi: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], pulse: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]], ambient: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]], bright: [[60, 64, 67, 71], [55, 59, 62, 67], [57, 60, 64, 67], [53, 57, 60, 64]] }[kind]
    var bpm = { lofi: 78, pulse: 112, ambient: 60, bright: 102 }[kind], b = 60 / bpm, bar = b * 4
    for (var n = 0, t = 0; t < dur; n++, t += bar) {
      var ch = CH[n % 4], q, e
      if (kind === 'lofi') { ch.forEach(function (k, j) { note('triangle', k, t + j * .018, bar * .95, .13, 1100); note('sine', k + 12, t + j * .018, bar * .5, .035, 2400); note('triangle', k, t + b * 2.5 + j * .012, b * 1.4, .07, 900) }); note('sine', ch[0] - 12, t, b * 1.7, .3, 400); note('sine', ch[0] - 12, t + b * 2.5, b * 1.2, .22, 400); kick(t, .5); kick(t + b * 2.5, .36); [1, 3].forEach(function (x) { noise(t + b * x, .13, .1, 'bandpass', 1900) }); for (e = 0; e < 8; e++) noise(t + b * (e / 2 + (e % 2 ? .07 : 0)), .04, e % 2 ? .022 : .034, 'highpass', 7500); if (n % 2) [2, 1, 3].forEach(function (x, j) { note('sine', ch[x] + 24, t + b * (1 + j * .75), b * 1.2, .05, 3000) }) }
      if (kind === 'pulse') { for (q = 0; q < 16; q++) note('sawtooth', ch[[0, 2, 1, 3, 2, 1, 3, 2][q % 8]] + (q % 8 > 5 ? 12 : 0), t + q * b / 4, b * .3, .05, 700 + 1300 * (.5 + .5 * Math.sin((t + q * b / 4) * .7))); for (q = 0; q < 8; q++) note('sawtooth', ch[0] - 24, t + q * b / 2, b * .42, .15, 330); for (q = 0; q < 4; q++) { kick(t + q * b, .52); noise(t + (q + .5) * b, .05, .045, 'highpass', 8000) } [1, 3].forEach(function (x) { noise(t + b * x, .14, .08, 'bandpass', 1700) }) }
      if (kind === 'ambient') { ch.forEach(function (k, j) { note('triangle', k, t, bar * 1.5, .1, 850, bar * .35); note('sine', k + 12, t + .2, bar * 1.3, .04, 2000, bar * .4) }); note('sine', ch[0] - 12, t, bar * 1.2, .2, 300, .8); [1.5, 2.5, 3.5].forEach(function (x, j) { note('sine', ch[(n + j * 2) % 4] + 24, t + b * x, b * 2.4, .045, 4000) }) }
      if (kind === 'bright') { [0, .75, 1.5, 2.5, 3.25].forEach(function (x, j) { ch.forEach(function (k) { note('triangle', k + 12, t + b * x, b * .55, .062, 2600); note('square', k, t + b * x, b * .3, .014, 1500) }) }); [0, 1.5, 2.5].forEach(function (x) { note('sine', ch[0] - 24 + 12, t + b * x, b * .9, .28, 500) }); kick(t, .5); kick(t + b * 1.5, .3); kick(t + b * 2, .46); [1, 3].forEach(function (x) { noise(t + b * x, .12, .11, 'bandpass', 1500) }); for (e = 0; e < 8; e++) noise(t + b * e / 2, .035, .03, 'highpass', 8500) }
    }
    return await new Promise(function (res, rej) { a.oncomplete = function (ev) { res(ev.renderedBuffer) }; var p = a.startRendering(); if (p && p.then) p.then(res, rej) })
  }

  // Music plus AI voice. V.clips maps a scene id to its spoken line, so a line always starts with its scene. Music dips under the voice.
  async function soundtrack(p, D, V) {
    var m = p.music !== 'none' ? await music(p.music, D).catch(function () { return null }) : null, at = 0, L = []
    p.scenes.forEach(function (s) { var b = V && V.clips && V.clips[s.id]; if (b) L.push({ b: b, t: at + .2, end: at + s.dur + .15 }); at += s.dur })
    if (!L.length) return m
    var OA = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = new OA(2, Math.ceil(D * 48000), 48000), cp = a.createDynamicsCompressor(); cp.connect(a.destination)
    if (m) { var ms = a.createBufferSource(), mg = a.createGain(), g = mg.gain, lo = .26, up = L[0].t >= .5; ms.buffer = m; ms.connect(mg); mg.connect(cp); g.setValueAtTime(up ? 1 : lo, 0); L.forEach(function (x, i) { var e = Math.min(x.t + x.b.duration, x.end, D), n = L[i + 1]; if (up) { g.setValueAtTime(1, Math.max(0, x.t - .35)); g.linearRampToValueAtTime(lo, x.t); up = false } if (!n || n.t - e > .9) { g.setValueAtTime(lo, e); g.linearRampToValueAtTime(1, Math.min(D, e + .45)); up = true } }); ms.start() }
    L.forEach(function (x) { if (x.t >= D) return; var s = a.createBufferSource(), v = a.createGain(), e = Math.min(x.end, D); s.buffer = x.b; s.connect(v); v.connect(cp); v.gain.setValueAtTime(1.15, 0); if (x.t + x.b.duration > e) { v.gain.setValueAtTime(1.15, Math.max(x.t, e - .12)); v.gain.linearRampToValueAtTime(0, e) } s.start(x.t); s.stop(e) })
    return await new Promise(function (res, rej) { a.oncomplete = function (ev) { res(ev.renderedBuffer) }; var q = a.startRendering(); if (q && q.then) q.then(res, rej) })
  }

  // ---------- export ----------
  async function pickVideo(W, H) {
    if (!window.VideoEncoder || !window.VideoFrame) return null
    var list = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42002a']
    for (var i = 0; i < list.length; i++) { var cfg = { codec: list[i], width: W, height: H, bitrate: 9e6, framerate: 30 }; try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg } catch (e) {} } return null
  }
  async function pickAudio() { if (!window.AudioEncoder || !window.AudioData) return null; var cfg = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }; try { return (await AudioEncoder.isConfigSupported(cfg)).supported ? cfg : null } catch (e) { return null } }
  var REC = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'], tick = function () { return new Promise(function (r) { setTimeout(r, 0) }) }
  async function render(p, A, on, stop) { // on(progress), stop() returns true to cancel
    var R = RATIOS[p.ratio] || RATIOS.square, W = R[1], H = R[2], D = total(p), N = Math.round(D * 30), cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d', { alpha: false })
    var buf = await soundtrack(p, D, A.voice), V = await pickVideo(W, H), U = buf ? await pickAudio() : null
    var rt = REC.find(function (x) { return window.MediaRecorder && MediaRecorder.isTypeSupported(x) }), canRec = !!(rt && cv.captureStream)
    if (V && (U || !buf || !canRec || rt.indexOf('mp4') < 0)) {
      var M = window.Mp4Muxer, tg = new M.ArrayBufferTarget(), opt = { target: tg, video: { codec: 'avc', width: W, height: H, frameRate: 30 }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' }; if (U) opt.audio = { codec: 'aac', sampleRate: 48000, numberOfChannels: 2 }
      var mx = new M.Muxer(opt), err = null, ve = new VideoEncoder({ output: function (k, m) { mx.addVideoChunk(k, m) }, error: function (e) { err = e } }); ve.configure(V)
      try {
        for (var i = 0; i < N; i++) { if (stop && stop()) return null; if (err) throw err; draw(c, W, H, p, i / 30, A); var f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / 30), duration: Math.round(1e6 / 30) }); ve.encode(f, { keyFrame: i % 60 === 0 }); f.close(); while (ve.encodeQueueSize > 5) await new Promise(function (r) { setTimeout(r, 4) }); if (i % 3 === 0) { on && on(i / N); await tick() } }
        await ve.flush(); if (err) throw err
        if (U) { var ae = new AudioEncoder({ output: function (k, m) { mx.addAudioChunk(k, m) }, error: function (e) { err = e } }); ae.configure(U); var L = buf.getChannelData(0), Rr = buf.getChannelData(1), step = 4800; for (var o = 0; o < L.length; o += step) { var n = Math.min(step, L.length - o), d = new Float32Array(n * 2); d.set(L.subarray(o, o + n), 0); d.set(Rr.subarray(o, o + n), n); var ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o / 48000 * 1e6), data: d }); ae.encode(ad); ad.close() } await ae.flush(); ae.close(); if (err) throw err }
        mx.finalize(); return { blob: new Blob([tg.buffer], { type: 'video/mp4' }), ext: 'mp4', silent: !!(buf && !U) }
      } finally { try { ve.close() } catch (e) {} }
    }
    if (!canRec) throw new Error('This browser cannot export video. Try Chrome or Safari.')
    // fallback: record in real time
    draw(c, W, H, p, 0, A); var st = cv.captureStream(30), ac = null, src = null
    if (buf) { ac = A.audio || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') await ac.resume(); var dest = ac.createMediaStreamDestination(); src = ac.createBufferSource(); src.buffer = buf; src.connect(dest); dest.stream.getAudioTracks().forEach(function (t) { st.addTrack(t) }) }
    return await new Promise(function (res, rej) {
      var chunks = [], cancel = false, r; try { r = new MediaRecorder(st, { mimeType: rt, videoBitsPerSecond: 9e6 }) } catch (e) { return rej(new Error('Video export failed.')) }
      r.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data) }; r.onerror = function () { rej(new Error('Video export failed.')) }
      r.onstop = function () { try { src && src.stop() } catch (e) {} var m = r.mimeType || rt; res(cancel ? null : { blob: new Blob(chunks, { type: m.split(';')[0] }), ext: m.indexOf('mp4') > -1 ? 'mp4' : 'webm' }) }
      r.start(250); src && src.start(); var t0 = performance.now(); (function f() { var t = (performance.now() - t0) / 1000; if (stop && stop()) { cancel = true; return r.stop() } draw(c, W, H, p, Math.min(t, D - .001), A); on && on(Math.min(1, t / D), true); if (t < D) requestAnimationFrame(f); else setTimeout(function () { r.stop() }, 120) })()
    })
  }
  window.outpixVideo = { draw: draw, total: total, at: at, render: render, music: music, soundtrack: soundtrack, THEMES: THEMES, FONTS: FONTS, MOTIONS: MOTIONS, RATIOS: RATIOS, KINDS: KINDS, MUSIC: MUSIC, clear: function () { cache = {} } }
})()
