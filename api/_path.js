// Centres a generated logo in the 100x100 space and scales it to a consistent size,
// so every concept sits like a finished app icon even when the drawing came out small or off-centre.
const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }
function parse(d) {
  const out = [], re = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g
  let m
  while ((m = re.exec(d))) {
    const U = m[1].toUpperCase(), n = ARGS[U]
    if (!n) { out.push([m[1]]); continue }
    // arc flags may be written without separators ("0 01.5.5"), so read them one digit at a time
    const v = []; let s = m[2], i = 0
    while (true) {
      s = s.replace(/^[\s,]+/, ''); if (!s) break
      const flag = U === 'A' && (i % 7 === 3 || i % 7 === 4)
      const t = s.match(flag ? /^[01]/ : /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/)
      if (!t) return null
      v.push(Number(t[0])); s = s.slice(t[0].length); i++
    }
    if (!v.length || v.length % n) return null
    for (let k = 0; k < v.length; k += n) out.push([k && U === 'M' ? (m[1] === 'M' ? 'L' : 'l') : m[1], ...v.slice(k, k + n)])
  }
  return out.length && out[0][0].toUpperCase() === 'M' ? out : null
}
function arcPoints(x0, y0, rx, ry, rot, large, sweep, x, y) {
  rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry || (x0 === x && y0 === y)) return []
  const f = rot * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), dx = (x0 - x) / 2, dy = (y0 - y) / 2
  const a = c * dx + s * dy, b = -s * dx + c * dy, l = a * a / (rx * rx) + b * b / (ry * ry)
  if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l) }
  const den = rx * rx * b * b + ry * ry * a * a
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - den) / den))
  const cx1 = k * rx * b / ry, cy1 = -k * ry * a / rx, cx = c * cx1 - s * cy1 + (x0 + x) / 2, cy = s * cx1 + c * cy1 + (y0 + y) / 2
  const t0 = Math.atan2((b - cy1) / ry, (a - cx1) / rx); let dt = Math.atan2((-b - cy1) / ry, (-a - cx1) / rx) - t0
  if (sweep && dt < 0) dt += 2 * Math.PI; if (!sweep && dt > 0) dt -= 2 * Math.PI
  return Array.from({ length: 24 }, (_, i) => { const t = t0 + dt * (i + 1) / 24; return [cx + rx * Math.cos(t) * c - ry * Math.sin(t) * s, cy + rx * Math.cos(t) * s + ry * Math.sin(t) * c] })
}
function points(segs) {
  const P = []; let x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, prev = ''
  const curve = (p) => { for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; P.push(p.length === 4 ? [0, 1].map(j => u * u * u * p[0][j] + 3 * u * u * t * p[1][j] + 3 * u * t * t * p[2][j] + t * t * t * p[3][j]) : [0, 1].map(j => u * u * p[0][j] + 2 * u * t * p[1][j] + t * t * p[2][j])) } }
  for (const [c, ...v] of segs) {
    const U = c.toUpperCase(), r = c !== U, ox = r ? x : 0, oy = r ? y : 0, a = [x, y]
    if (U === 'Z') { x = sx; y = sy; prev = U; continue }
    if (U === 'H') x = ox + v[0]
    else if (U === 'V') y = oy + v[0]
    else { x = ox + v[v.length - 2]; y = oy + v[v.length - 1] }
    if (U === 'M') { sx = x; sy = y }
    if (U === 'C') { px = ox + v[2]; py = oy + v[3]; curve([a, [ox + v[0], oy + v[1]], [px, py], [x, y]]) }
    else if (U === 'S') { const q = 'CS'.includes(prev) && prev ? [2 * a[0] - px, 2 * a[1] - py] : a; px = ox + v[0]; py = oy + v[1]; curve([a, q, [px, py], [x, y]]) }
    else if (U === 'Q') { px = ox + v[0]; py = oy + v[1]; curve([a, [px, py], [x, y]]) }
    else if (U === 'T') { if ('QT'.includes(prev) && prev) { px = 2 * a[0] - px; py = 2 * a[1] - py } else { px = a[0]; py = a[1] } curve([a, [px, py], [x, y]]) }
    else if (U === 'A') P.push(...arcPoints(a[0], a[1], v[0], v[1], v[2], v[3], v[4], x, y), [x, y])
    else P.push([x, y])
    prev = U
  }
  return P
}
export function fitLogo(paths, size = 80) {
  try {
    const all = (paths || []).map(p => parse(p.d)); if (!all.length || all.some(s => !s)) return paths
    const pts = all.flatMap(points), xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), big = Math.max(x1 - x0, y1 - y0)
    if (!(big > 5) || !(big < 400)) return paths
    const k = size / big, tx = 50 - k * (x0 + x1) / 2, ty = 50 - k * (y0 + y1) / 2, n = v => +v.toFixed(2)
    return all.map(segs => ({
      d: segs.map(([c, ...v], i) => {
        const U = c.toUpperCase(), abs = c === U || i === 0, X = q => n(q * k + (abs ? tx : 0)), Y = q => n(q * k + (abs ? ty : 0))
        if (U === 'Z') return 'Z'
        if (U === 'H') return c + X(v[0])
        if (U === 'V') return c + Y(v[0])
        if (U === 'A') return c + [n(v[0] * k), n(v[1] * k), n(v[2]), v[3], v[4], X(v[5]), Y(v[6])].join(' ')
        return (i === 0 ? 'M' : c) + v.map((q, j) => j % 2 ? Y(q) : X(q)).join(' ')
      }).join('')
    }))
  } catch { return paths }
}
