// Animated logo: draws a looping motion around any logo image and exports it as GIF or MP4.
(function () {
  var STY = { spin: 'Spin', shine: 'Shine', float: 'Float', pulse: 'Pulse' }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }
  // t is 0..1 over one loop
  function frame(c, img, t, style, S, bg) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = bg || '#000'; c.fillRect(0, 0, S, S)
    var L = S * .72, P = Math.PI * 2
    var g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * .55); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S)
    c.save(); c.translate(S / 2, S / 2)
    if (style === 'spin') {
      var a = t * P, sx = Math.cos(a), lift = Math.sin(t * P * 2) * S * .012
      c.translate(0, lift)
      // floor shadow
      c.save(); c.globalAlpha = .35; c.fillStyle = '#000'; c.beginPath(); c.ellipse(0, L * .58, L * .4 * Math.max(.25, Math.abs(sx)), L * .05, 0, 0, P); c.fill(); c.restore()
      c.scale(Math.max(.02, Math.abs(sx)), 1)
      c.drawImage(img, -L / 2, -L / 2, L, L)
      if (sx < 0) { c.globalAlpha = .18; c.fillStyle = '#000'; rr(c, -L / 2, -L / 2, L, L, L * .22); c.fill(); c.globalAlpha = 1 }
      // edge light as it turns
      var e = 1 - Math.abs(sx); if (e > .05) { c.globalAlpha = e * .35; c.fillStyle = '#fff'; rr(c, -L / 2, -L / 2, L, L, L * .22); c.fill(); c.globalAlpha = 1 }
    } else if (style === 'shine') {
      var b = Math.sin(t * P) * S * .01; c.translate(0, b)
      c.drawImage(img, -L / 2, -L / 2, L, L)
      var p = (t * 1.6 - .3) * L * 2 - L
      c.save(); rr(c, -L / 2, -L / 2, L, L, L * .22); c.clip(); c.rotate(-.5)
      var sg = c.createLinearGradient(p - L * .25, 0, p + L * .25, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = sg; c.fillRect(-L * 2, -L * 2, L * 4, L * 4); c.restore()
    } else if (style === 'pulse') {
      var k = .5 - .5 * Math.cos(t * P)
      for (var i = 0; i < 2; i++) { var q = (t + i * .5) % 1; c.save(); c.globalAlpha = (1 - q) * .45; c.strokeStyle = '#5dff9a'; c.lineWidth = S * .008; var R = L * (.52 + q * .5); rr(c, -R, -R, R * 2, R * 2, R * .44); c.stroke(); c.restore() }
      var s = 1 + k * .06; c.scale(s, s); c.shadowColor = 'rgba(93,255,154,' + (.25 + k * .35) + ')'; c.shadowBlur = S * .06 * (1 + k)
      c.drawImage(img, -L / 2, -L / 2, L, L)
    } else {
      var y = Math.sin(t * P) * S * .035, r = Math.sin(t * P) * .05
      c.save(); c.globalAlpha = .3 - Math.sin(t * P) * .1; c.fillStyle = '#000'; c.beginPath(); c.ellipse(0, L * .6, L * (.36 - Math.sin(t * P) * .04), L * .045, 0, 0, P); c.fill(); c.restore()
      c.translate(0, y); c.rotate(r); c.drawImage(img, -L / 2, -L / 2, L, L)
    }
    c.restore()
  }
  var gifLib = null
  async function gif(img, style, opt) {
    opt = opt || {}; var S = opt.size || 480, N = opt.frames || 48, fps = opt.fps || 24
    gifLib = gifLib || await import('/vendor/gifenc.js')
    var cv = document.createElement('canvas'); cv.width = cv.height = S; var c = cv.getContext('2d', { willReadFrequently: true })
    var enc = gifLib.GIFEncoder(), delay = Math.round(1000 / fps)
    for (var i = 0; i < N; i++) {
      frame(c, img, i / N, style, S, opt.bg)
      var d = c.getImageData(0, 0, S, S).data, pal = gifLib.quantize(d, 256), idx = gifLib.applyPalette(d, pal)
      enc.writeFrame(idx, S, S, { palette: pal, delay: delay })
      if (i % 6 === 5) await new Promise(function (r) { setTimeout(r, 0) })
    }
    enc.finish(); return new Blob([enc.bytes()], { type: 'image/gif' })
  }
  function video(img, style, opt) {
    opt = opt || {}; var S = opt.size || 1080, secs = opt.secs || 3, loops = opt.loops || 2
    return new Promise(function (resolve, reject) {
      var cv = document.createElement('canvas'); cv.width = cv.height = S; var c = cv.getContext('2d')
      if (!cv.captureStream || !window.MediaRecorder) return reject(new Error('Video export is not supported in this browser.'))
      var types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = types.find(function (x) { return MediaRecorder.isTypeSupported(x) }) || ''
      var rec, chunks = []
      try { rec = new MediaRecorder(cv.captureStream(30), type ? { mimeType: type, videoBitsPerSecond: 6e6 } : undefined) } catch (e) { return reject(e) }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data) }
      rec.onstop = function () { var mime = rec.mimeType || type || 'video/webm'; resolve({ blob: new Blob(chunks, { type: mime.split(';')[0] }), ext: mime.indexOf('mp4') > -1 ? 'mp4' : 'webm' }) }
      frame(c, img, 0, style, S, opt.bg); rec.start(200); var t0 = performance.now(), T = secs * loops * 1000
      ;(function f(n) { var e = n - t0; frame(c, img, (e / (secs * 1000)) % 1, style, S, opt.bg); if (e < T) requestAnimationFrame(f); else setTimeout(function () { rec.stop() }, 120) })(t0)
    })
  }
  // live preview on a canvas; returns a stop function
  function preview(cv, img, style) {
    var c = cv.getContext('2d'), S = cv.width, raf, t0 = performance.now()
    ;(function f(n) { frame(c, img, ((n - t0) / 3000) % 1, style, S); raf = requestAnimationFrame(f) })(t0)
    return function () { cancelAnimationFrame(raf) }
  }
  window.outpixMotion = { STYLES: STY, frame: frame, gif: gif, video: video, preview: preview }
})();
