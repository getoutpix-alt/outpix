(function(){
  // Outpix logo renderer: sanitized path data (viewBox 0 0 100 100) -> SVG string in one of several material styles.
  // soft colour gradients: a base colour with four blurred blobs [colour, x, y, radius] in percent. dark: use a white mark.
  var MESHES = {
    sunrise: { name: 'Sunrise', base: '#ffd9b8', blobs: [['#7fb6ff', 8, 6, 62], ['#ff9d5c', 92, 12, 52], ['#ff9fc4', 30, 96, 62], ['#c4a9ff', 98, 82, 56]] },
    lagoon: { name: 'Lagoon', base: '#b9f3e6', blobs: [['#4fd0ff', 6, 14, 60], ['#fff2a6', 90, 6, 50], ['#5be3a8', 22, 98, 58], ['#7da2ff', 98, 86, 58]] },
    candy: { name: 'Candy', base: '#ffc6e4', blobs: [['#ff77b7', 4, 20, 58], ['#ffe08a', 88, 4, 50], ['#a88bff', 14, 100, 60], ['#7fd9ff', 100, 84, 54]] },
    citrus: { name: 'Citrus', base: '#ffe27a', blobs: [['#fff6b0', 14, 6, 52], ['#ff8a3d', 98, 16, 58], ['#b6ec5a', 6, 98, 56], ['#ff6f7d', 92, 98, 56]] },
    orchid: { name: 'Orchid', base: '#dccbff', blobs: [['#ffd1e8', 10, 6, 54], ['#9b8cff', 96, 14, 58], ['#8fe0ff', 6, 96, 54], ['#ff9bd2', 94, 98, 56]] },
    ember: { name: 'Ember', dark: 1, base: '#5c1236', blobs: [['#ff7a2f', 6, 4, 58], ['#d81f6a', 96, 20, 58], ['#2b0b4a', 10, 100, 60], ['#ff3d4d', 100, 100, 46]] },
    nebula: { name: 'Nebula', dark: 1, base: '#24135e', blobs: [['#5a4bff', 6, 6, 58], ['#c23cff', 98, 12, 52], ['#0b1040', 8, 100, 58], ['#12b5d6', 98, 98, 52]] }
  };
  function meshOf(v) { var m = /^mesh:([a-z]+)$/.exec(v || ''); return m && MESHES.hasOwnProperty(m[1]) ? MESHES[m[1]] : null }
  function meshSVG(M, id) {
    var d = '', r = '<rect width="512" height="512" rx="112" fill="' + M.base + '"/>';
    M.blobs.forEach(function (b, i) {
      d += '<radialGradient id="' + id + 'm' + i + '" gradientUnits="userSpaceOnUse" cx="' + b[1] * 5.12 + '" cy="' + b[2] * 5.12 + '" r="' + b[3] * 5.12 * 1.15 + '"><stop offset="0" stop-color="' + b[0] + '"/><stop offset=".45" stop-color="' + b[0] + '" stop-opacity=".72"/><stop offset="1" stop-color="' + b[0] + '" stop-opacity="0"/></radialGradient>';
      r += '<rect width="512" height="512" rx="112" fill="url(#' + id + 'm' + i + ')"/>';
    });
    return { defs: d, art: r };
  }
  function meshPaint(ctx, size, v) {
    var M = meshOf(v); if (!M) return false; ctx.fillStyle = M.base; ctx.fillRect(0, 0, size, size);
    M.blobs.forEach(function (b) { var X = b[1] / 100 * size, Y = b[2] / 100 * size, g = ctx.createRadialGradient(X, Y, 0, X, Y, b[3] / 100 * size * 1.15); g.addColorStop(0, b[0]); g.addColorStop(.45, b[0] + 'b8'); g.addColorStop(1, b[0] + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, size, size) });
    return true;
  }
  function meshCSS(k) { var M = MESHES[k]; return M.blobs.map(function (b) { return 'radial-gradient(circle at ' + b[1] + '% ' + b[2] + '%,' + b[0] + ',' + b[0] + '00 ' + b[3] + '%)' }).join(',') + ',' + M.base }
  var LOGO_STYLES = {
    aura: { name: 'Aura', bg: ['#ffd9b8', '#ffd9b8', '#ffd9b8'], flat: '#0b0b0c', mesh: 'mesh:sunrise' },
    chrome: { name: 'Chrome', bg: ['#2a2a2f', '#121214', '#070708'], stops: [['0', '#ffffff'], ['.22', '#e4e4ea'], ['.42', '#7d7d86'], ['.5', '#3c3c43'], ['.58', '#d6d6dc'], ['.72', '#fafafa'], ['.88', '#8e8e97'], ['1', '#cfcfd5']], edge: 'rgba(255,255,255,.35)', bevel: 1 },
    gold: { name: 'Gold', bg: ['#2b2314', '#15110a', '#080604'], stops: [['0', '#fff6d5'], ['.2', '#f3cf6b'], ['.42', '#a66d12'], ['.5', '#5c3a06'], ['.6', '#e9b74a'], ['.74', '#fff1bf'], ['.9', '#b07a1c'], ['1', '#f0c860']], edge: 'rgba(255,236,170,.45)', bevel: 1 },
    green: { name: 'Green', bg: ['#0f2a17', '#08150c', '#030805'], stops: [['0', '#eaffef'], ['.25', '#5dff86'], ['.5', '#00c805'], ['.62', '#008a04'], ['.8', '#3be86a'], ['1', '#b8ffca']], edge: 'rgba(200,255,215,.45)', bevel: 1 },
    glass: { name: 'Glass', bg: ['#1d2230', '#0d1018', '#05060a'], stops: [['0', 'rgba(255,255,255,.55)'], ['.45', 'rgba(255,255,255,.14)'], ['1', 'rgba(255,255,255,.32)']], edge: 'rgba(255,255,255,.85)', bevel: 1, edgeW: .7 },
    neon: { name: 'Neon', bg: ['#14141a', '#0a0a0d', '#040405'], neon: '#5dff9a' },
    flat: { name: 'Flat', bg: ['#111113', '#0b0b0c', '#070708'], flat: '#f6f6f8' },
    print: { name: 'Print', bg: ['#f5e9d2', '#efdfc2', '#e4cfab'], ink: '#1c2a52', grain: 1 },
    forest: { name: 'Forest', bg: ['#16392c', '#0f2a1f', '#0a1d15'], ink: '#ffffff', solid: 1 },
    navy: { name: 'Navy', bg: ['#1d3278', '#13235f', '#0c1840'], ink: '#ffffff', solid: 1 },
    outline: { name: 'Outline', bg: ['#174250', '#0f2a33', '#091c22'], line: '#e2c492', fills: ['#8ee3d4', '#3c968b'] },
    // holder-only finishes (2M+ $OUTPIX)
    holo: { name: 'Holo', premium: 1, bg: ['#26203a', '#120f1d', '#07060c'], stops: [['0', '#ffd6f5'], ['.18', '#b8a6ff'], ['.36', '#7fe7ff'], ['.5', '#3a3f78'], ['.62', '#a6ffd9'], ['.78', '#fff3b8'], ['.9', '#ff9ee0'], ['1', '#c8b8ff']], edge: 'rgba(255,240,255,.55)', bevel: 1 },
    obsidian: { name: 'Obsidian', premium: 1, bg: ['#1a1620', '#0b0a0e', '#030304'], stops: [['0', '#8a8494'], ['.2', '#2a2630'], ['.42', '#08070a'], ['.5', '#000000'], ['.6', '#3d3646'], ['.74', '#c9b8ff'], ['.86', '#1b1820'], ['1', '#5a5266']], edge: 'rgba(200,184,255,.55)', bevel: 1 }
  };
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, f = function (c) { return Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)) }; return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')' }
  function isLight(hex) { var n = parseInt(hex.slice(1), 16); return ((n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) > 150 }
  // bgHex (optional, #rrggbb or mesh:<name>) replaces the style's background
  var logoSVG = function (paths, style, bgHex) {
    var S = LOGO_STYLES[style] || LOGO_STYLES.chrome;
    if (/^#[0-9a-fA-F]{6}$/.test(bgHex || '')) { S = Object.assign({}, S, { bg: [shade(bgHex, .22), bgHex, shade(bgHex, -.45)] }); if (S.flat && isLight(bgHex)) S.flat = '#0b0b0c'; if (S.ink) S.ink = isLight(bgHex) ? '#14141a' : (S.grain ? '#f5e9d2' : '#ffffff') }
    var M = meshOf(bgHex) || (S.mesh && !/^#[0-9a-fA-F]{6}$/.test(bgHex || '') ? meshOf(S.mesh) : null);
    if (M) { var mk = M.dark ? '#ffffff' : '#0b0b0c'; S = Object.assign({}, S); if (S.flat) S.flat = mk; if (S.ink) { S.ink = mk; S.grain = 0 } if (!M.dark && (S.neon || S.name === 'Glass')) S = { flat: mk, bg: S.bg } }
    var ok = (paths || []).map(function (p) { return String((p && p.d) || p || '') })
      .filter(function (d) { return d.length > 4 && d.length < 6000 && /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s\-eE]+$/.test(d) }).slice(0, 8);
    var id = 'o' + Math.random().toString(36).slice(2, 8);
    var shapes = ok.length ? '<path fill-rule="evenodd" d="' + ok.join(' ') + '"/>' : '';  // one path: overlapping detail shapes become cut-outs
    var defs = '<radialGradient id="' + id + 'bg" cx="30%" cy="22%" r="95%"><stop offset="0" stop-color="' + S.bg[0] + '"/><stop offset=".55" stop-color="' + S.bg[1] + '"/><stop offset="1" stop-color="' + S.bg[2] + '"/></radialGradient>';
    var g, ms = M ? meshSVG(M, id) : null; if (ms) defs += ms.defs;
    if (S.neon) {
      defs += '<filter id="' + id + 'gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" result="a"/><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
      g = '<g transform="translate(76 76) scale(3.6)" fill="none" stroke="' + S.neon + '" stroke-width="1.6" stroke-linejoin="round" filter="url(#' + id + 'gl)">' + shapes + '</g>' +
        '<g transform="translate(76 76) scale(3.6)" fill="none" stroke="#eafff1" stroke-width=".45" stroke-linejoin="round">' + shapes + '</g>';
    } else if (S.ink) {
      var flt = '';
      if (S.grain) {
        defs += '<filter id="' + id + 'gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1 .35" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.7 0 0 0 1.95" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>' +
          '<filter id="' + id + 'pp"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" seed="2"/><feColorMatrix type="matrix" values="0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .16 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>';
        flt = ' filter="url(#' + id + 'gr)"';
      }
      g = (S.grain ? '<rect width="512" height="512" rx="112" filter="url(#' + id + 'pp)"/>' : '') +
        '<g transform="translate(76 76) scale(3.6)" fill="' + S.ink + '" fill-rule="evenodd"' + flt + '>' + shapes + '</g>';
    } else if (S.line) {
      defs += '<linearGradient id="' + id + 'lf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + S.fills[0] + '"/><stop offset="1" stop-color="' + S.fills[1] + '"/></linearGradient>';
      g = '<g transform="translate(76 76) scale(3.6)" fill="url(#' + id + 'lf)" fill-rule="evenodd" stroke="' + S.line + '" stroke-width="2.4" stroke-linejoin="round">' + shapes + '</g>';
    } else if (S.flat) {
      g = '<g transform="translate(76 76) scale(3.6)" fill="' + S.flat + '" fill-rule="evenodd">' + shapes + '</g>';
    } else {
      defs += '<linearGradient id="' + id + 'ch" gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="18" y2="100">' +
        S.stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>' }).join('') + '</linearGradient>' +
        '<filter id="' + id + 'bv" x="-20%" y="-20%" width="140%" height="140%">' +
        '<feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/>' +
        '<feSpecularLighting in="b" surfaceScale="3.2" specularConstant="1.15" specularExponent="24" lighting-color="#fff" result="s"><fePointLight x="-40" y="-60" z="120"/></feSpecularLighting>' +
        '<feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>' +
        '<feComposite in="SourceGraphic" in2="si" operator="arithmetic" k1="0" k2="1" k3=".85" k4="0" result="lit"/>' +
        '<feGaussianBlur in="SourceAlpha" stdDeviation="3" result="sh"/><feOffset in="sh" dx="0" dy="3.5" result="sho"/>' +
        '<feColorMatrix in="sho" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .75 0" result="shc"/>' +
        '<feMerge><feMergeNode in="shc"/><feMergeNode in="lit"/></feMerge></filter>';
      g = '<g transform="translate(76 76) scale(3.6)" fill="url(#' + id + 'ch)" fill-rule="evenodd" stroke="' + S.edge + '" stroke-width="' + (S.edgeW || .35) + '" filter="url(#' + id + 'bv)">' + shapes + '</g>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs>' + defs + '</defs>' +
      (ms ? ms.art : '<rect width="512" height="512" rx="112" fill="url(#' + id + 'bg)"/>') +
      '<rect x="1.5" y="1.5" width="509" height="509" rx="110" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="3"/>' + g + '</svg>';
  };
  // gallery entries can hold an image logo (AI render, image concept or an upload) instead of vector paths
  function logoArt(it){if(it&&it.img&&it.id)return '<img class="limg" src="/api/img?id='+String(it.id).replace(/[^a-z0-9]/gi,'')+'" alt="" loading="lazy">';return logoSVG((it&&it.logo_paths)||[],(it&&it.style)||'chrome',it&&it.bg)}
  window.outpixLogo={STYLES:LOGO_STYLES,svg:logoSVG,art:logoArt,MESHES:MESHES,meshOf:meshOf,meshSVG:meshSVG,meshPaint:meshPaint,meshCSS:meshCSS};
})();
