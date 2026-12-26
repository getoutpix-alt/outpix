// Public token page: outpix.xyz/t/<id>
(function () {
  var L = window.outpixLogo, M = window.outpixMotion, root = document.getElementById('tpage')
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var toast = function (m) { var t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.tm); toast.tm = setTimeout(function () { t.classList.remove('on') }, 2200) }
  var id = (location.pathname.match(/\/t\/([a-z0-9]{4,16})/i) || [])[1] || (location.search.match(/[?&]id=([a-z0-9]{4,16})/i) || [])[1]
  var HEART = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>'
  var ago = function (t) { var m = Math.max(1, Math.round((Date.now() - t) / 6e4)); return m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago' }
  function fail() { root.innerHTML = '<div class="gempty" style="margin-top:80px"><b>This launch is not in the gallery.</b><span>It may have been removed.</span><a class="btn btn-w btn-sm" href="gallery">Open the gallery</a></div>' }
  if (!id) return fail()
  var ITEM = null, MS = 'spin', stop = null, IMG = null
  function share() {
    var url = location.origin + '/t/' + ITEM.id, text = '$' + ITEM.ticker + ' made with @getoutpix'
    if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.share) return navigator.share({ text: text, url: url }).catch(function () {})
    window.open('https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url), '_blank', 'noopener')
  }
  function render(it, more) {
    ITEM = it; document.title = '$' + it.ticker + ' \u00b7 ' + it.name + ' \u00b7 Outpix'
    var st = (L.STYLES[it.style] || {}).name || it.style
    root.innerHTML =
      '<a class="tback" href="gallery">Gallery</a>' +
      '<section class="thero"><div class="tart">' + L.art(it) + '</div>' +
      '<div class="tinfo">' + (it.ch ? '<span class="gtag tch">Weekly challenge entry</span>' : '') +
      '<h1>$' + esc(it.ticker) + '</h1><h2>' + esc(it.name) + '</h2><p class="ttag">' + esc(it.tagline) + '</p>' +
      '<div class="tmeta">' + (it.by ? '<a href="gallery?c=' + esc(it.by) + '">by ' + esc(it.byn || 'creator') + '</a>' : '') + '<span>' + esc(st) + ' style</span><span>' + ago(it.t) + '</span><span class="tlk">' + HEART + (it.likes || 0) + '</span></div>' +
      '<p class="tsm">Brand concept made on Outpix. It is not a listed token unless its creator launches it.</p>' +
      '<div class="tbtns"><button class="btn btn-w btn-sm" data-t="share">Share on X</button><a class="btn btn-o btn-sm" href="create?remix=' + esc(it.id) + '">Remix this look</a><a class="btn btn-o btn-sm" href="gallery#g-' + esc(it.id) + '">Like in gallery</a></div></div></section>' +
      '<section class="tgrid">' +
      '<div class="tbox"><div class="tbh"><span class="lbl">Logo files</span></div><div class="tdl"><a class="cpy" href="/api/og?logo=' + esc(it.id) + '" download="outpix-' + esc(String(it.ticker).toLowerCase()) + '-logo.png">PNG 1024</a>' + (it.img ? '' : '<button class="cpy" data-t="svg">SVG</button>') + '<button class="cpy" data-t="card">X card</button></div><p class="tsm">Free to use for this token. Made on Outpix.</p></div>' +
      '<div class="tbox tmo"><div class="tbh"><span class="lbl">Animated logo</span><span class="tdl"><button class="cpy" data-t="gif">GIF</button><button class="cpy" data-t="mp4">MP4</button></span></div><div class="tmow"><canvas id="tmcv" width="300" height="300"></canvas><div class="chips">' + Object.keys(M.STYLES).map(function (k) { return '<span class="chip' + (k === MS ? ' on' : '') + '" data-ms="' + k + '">' + M.STYLES[k] + '</span>' }).join('') + '</div></div></div>' +
      '</section>' +
      (more.length ? '<section class="tmore"><h3>More from ' + esc(it.byn || 'this creator') + '</h3><div class="tmg">' + more.slice(0, 6).map(function (m) { return '<a href="/t/' + esc(m.id) + '"><span>' + L.art(m) + '</span><b>$' + esc(m.ticker) + '</b></a>' }).join('') + '</div></section>' : '') +
      '<section class="tcta"><b>Launching a token?</b><span>Type one sentence and get the name, logo, copy, video and memes in minutes.</span><a class="btn btn-w btn-sm" href="create">Write your launch</a></section>'
    var im = new Image(); im.onload = function () { IMG = im; mo() }; im.src = it.img ? '/api/img?id=' + it.id : URL.createObjectURL(new Blob([L.svg(it.logo_paths, it.style, it.bg)], { type: 'image/svg+xml' }))
  }
  function mo() { var cv = document.getElementById('tmcv'); if (!cv || !IMG) return; if (stop) stop(); stop = M.preview(cv, IMG, MS) }
  function dl(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove() }, 1500) }
  root.addEventListener('click', function (e) {
    var s = e.target.closest('[data-ms]'); if (s) { MS = s.dataset.ms; root.querySelectorAll('[data-ms]').forEach(function (x) { x.classList.toggle('on', x === s) }); mo(); return }
    var b = e.target.closest('[data-t]'); if (!b || !ITEM) return; var k = b.dataset.t, tk = String(ITEM.ticker).toLowerCase(), old = b.textContent
    if (k === 'share') return share()
    if (k === 'svg') return dl('outpix-' + tk + '-logo.svg', new Blob([L.svg(ITEM.logo_paths, ITEM.style, ITEM.bg)], { type: 'image/svg+xml' }))
    if (k === 'card') return fetch('/api/og?id=' + ITEM.id).then(function (r) { return r.blob() }).then(function (bl) { dl('outpix-' + tk + '-x-card.png', bl) })
    if (!IMG || b.disabled) return; b.disabled = true
    if (k === 'gif') { b.textContent = 'Making\u2026'; M.gif(IMG, MS).then(function (bl) { dl('outpix-' + tk + '-' + MS + '.gif', bl) }).catch(function () { toast('Could not make the GIF.') }).then(function () { b.disabled = false; b.textContent = old }) }
    if (k === 'mp4') { b.textContent = 'Recording\u2026'; M.video(IMG, MS).then(function (r) { dl('outpix-' + tk + '-' + MS + '.' + r.ext, r.blob); if (r.ext === 'webm') toast('Saved as WebM. Convert it to MP4 before posting on X.') }).catch(function (err) { toast(err.message || 'Video export failed.') }).then(function () { b.disabled = false; b.textContent = old }) }
  })
  fetch('/api/gallery?id=' + id, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null }).then(function (d) {
    if (!d || !d.item) return fail()
    var it = d.item
    if (!it.by) return render(it, [])
    fetch('/api/gallery?creator=' + it.by, { cache: 'no-cache' }).then(function (r) { return r.json() }).then(function (c) { render(it, (c.items || []).filter(function (m) { return m.id !== it.id })) }).catch(function (e) { console.error('token more', e); render(it, []) })
  }).catch(function (e) { console.error('token page', e); fail() })
})();
