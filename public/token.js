// Public token page: outpix.xyz/t/<id>
(function () {
  var L = window.outpixLogo, M = window.outpixMotion, root = document.getElementById('tpage')
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var toast = function (m) { var t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.tm); toast.tm = setTimeout(function () { t.classList.remove('on') }, 2200) }
  var id = (location.pathname.match(/\/t\/([a-z0-9]{4,16})/i) || [])[1] || (location.search.match(/[?&]id=([a-z0-9]{4,16})/i) || [])[1]
  var HEART = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>'
  var ago = function (t) { var m = Math.max(1, Math.round((Date.now() - t) / 6e4)); return m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago' }
  var PG = null, MINE = false, PERK = {}, VP = null, FRESH = 0
  var DOM = function (u) { return u.replace(/^https:\/\//, '').replace(/\/$/, '') }
  function api(path, o) { return fetch(path, o).then(function (r) { return r.json().catch(function () { return {} }).then(function (d) { if (!r.ok) { var e = new Error(d.error || 'Something went wrong. Try again.'); e.code = d.code; throw e } return d }) }) }
  async function auth() { return { 'content-type': 'application/json', authorization: 'Bearer ' + await window.outpixAuth.getToken() } }
  // holder extras: banner, story, links, contract, video
  function extras() {
    var p = PG, out = document.getElementById('tex'), ban = document.getElementById('tban'); if (!out) return
    ban.innerHTML = p && p.banner ? '<img src="/api/img?banner=1&id=' + esc(ITEM.id) + '&v=' + p.banner + '" alt="' + esc(ITEM.name) + ' banner">' : ''; ban.hidden = !(p && p.banner)
    var links = p ? [p.x && ['X', 'https://x.com/' + p.x, '@' + p.x], p.site && ['Website', p.site, DOM(p.site)], p.tg && ['Telegram', 'https://t.me/' + p.tg, 't.me/' + p.tg]].filter(Boolean) : []
    var has = p && (p.about || links.length || p.ca || p.video)
    out.innerHTML = !has ? '' : '<div class="txg' + (p.video ? ' v' : '') + '">' + (p.video ? '<button class="tvid r-' + p.video.ratio + '" id="tvid" aria-label="Pause or play the video"><canvas></canvas></button>' : '') + '<div class="txi">' + (p.about ? '<p class="tabout">' + esc(p.about).replace(/\n/g, '<br>') + '</p>' : '') +
      (links.length ? '<div class="tlinks">' + links.map(function (l) { return '<a href="' + esc(l[1]) + '" target="_blank" rel="noopener nofollow ugc"><span>' + l[0] + '</span><b>' + esc(l[2]) + '</b></a>' }).join('') + '</div>' : '') +
      (p.ca ? '<div class="tca"><span>Contract given by the creator</span><code>' + esc(p.ca) + '</code><button class="cpy" data-t="ca">Copy</button></div>' : '') +
      '<p class="tsm">Added by the creator. Outpix does not check these links or contracts.</p></div></div>'
    play()
  }
  function eng() { return window.outpixVideo ? Promise.resolve() : new Promise(function (ok, no) { var f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Instrument+Serif&family=Unbounded:wght@600;700&family=Anton&display=swap'; document.head.appendChild(f); var s = document.createElement('script'); s.src = '/video-engine.js'; s.onload = ok; s.onerror = no; document.body.appendChild(s) }) }
  function play() {
    if (VP) { VP(); VP = null } var b = document.getElementById('tvid'); if (!b || !PG.video) return
    eng().then(function () {
      var X = window.outpixVideo, cv = b.querySelector('canvas'), p = Object.assign({ name: ITEM.name, ticker: ITEM.ticker, noMark: true }, PG.video), R = X.RATIOS[p.ratio], k = 640 / Math.min(R[1], R[2]), D = X.total(p), t = 0, last = 0, on = !matchMedia('(prefers-reduced-motion: reduce)').matches, seen = true, dead = false, paint = 0
      cv.width = Math.round(R[1] * k); cv.height = Math.round(R[2] * k); var c = cv.getContext('2d', { alpha: false }); if (!on) t = Math.min(2, D / 2)
      var F = X.FONTS[p.font]; if (document.fonts) document.fonts.load(F.w + ' 40px ' + F.fam).then(function () { paint = 0 }).catch(function () {})
      var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting }); io.observe(b); b.onclick = function () { on = !on }
      VP = function () { dead = true; io.disconnect() }
      ;(function f(n) { if (dead) return; if (seen && (on || !paint)) { if (on && last) t = (t + Math.min(.1, (n - last) / 1000)) % D; X.draw(c, cv.width, cv.height, p, t, { logo: IMG }); paint = 1 } last = n; requestAnimationFrame(f) })(0)
    }).catch(function () { b.remove() })
  }
  // editing, for the creator
  async function owner() {
    var U = window.outpixAuth; if (!ITEM || !U || !U.authenticated) return
    try { var h = await auth(), r = await Promise.all([api('/api/gallery?me=1', { headers: h }), api('/api/credits', { headers: h })]); if (r[0].cid !== ITEM.by) return; MINE = true; PERK = (r[1].holder && r[1].holder.perks) || {}; var b = document.getElementById('tedit'); if (b) b.hidden = false; if (!FRESH) { FRESH = 1; var f = await api('/api/page?id=' + ITEM.id + '&fresh=' + Date.now(), { cache: 'no-store' }); FRESH = 2; if ((f.page && f.page.t) !== (PG && PG.t)) { PG = f.page || null; extras() } } } catch (e) { console.error('owner', e.message) }
  }
  document.addEventListener('outpix:auth', owner)
  function vsVideo() { try { var v = JSON.parse(localStorage.getItem('opx_video_v1') || 'null'); if (!v || !v.scenes) return null; delete v.logo; v.scenes = v.scenes.filter(function (s) { return s.kind !== 'image' }); return v.scenes.length ? v : null } catch (e) { return null } }
  function form() {
    var p = PG || {}, box = document.getElementById('tform'), ban = null, vid = p.video || null
    if (!PERK.page) { box.innerHTML = '<div class="tf"><h3>Page extras for holders</h3><p>Hold 500K $OUTPIX in your linked wallet to add a banner, your story, links and your contract. Hold 2M to add a video too.</p><div class="tbtns"><a class="btn btn-w btn-sm" href="https://ponsfamily.com/launchpad/0xa595bb280e72c0823075f158621be5db0b1b7ba3" target="_blank" rel="noopener">Buy $OUTPIX</a><a class="btn btn-o btn-sm" href="create">Link my wallet</a><button class="btn btn-o btn-sm" data-f="close">Close</button></div></div>'; return }
    var F = function (k, l, ph, max) { return '<label><span>' + l + '</span><input name="' + k + '" maxlength="' + max + '" placeholder="' + ph + '" value="' + esc(p[k] || '') + '"></label>' }
    box.innerHTML = '<form class="tf"><h3>Edit your page</h3><div class="tfb" id="tfb"></div><label><span>Your story, optional</span><textarea name="about" rows="4" maxlength="400" placeholder="What it is and who it is for">' + esc(p.about || '') + '</textarea></label>' + F('x', 'X', '@yourhandle', 60) + F('site', 'Website', 'yoursite.xyz', 200) + F('tg', 'Telegram', 't.me/yourgroup', 60) + F('ca', 'Contract, once it is launched', '0x\u2026', 42) + '<div class="tfv" id="tfv"></div><p class="tferr" id="tferr" role="alert"></p><div class="tbtns"><button class="btn btn-w btn-sm" type="submit">Save page</button><button class="btn btn-o btn-sm" type="button" data-f="close">Cancel</button></div></form><input type="file" id="tfile" accept="image/png,image/jpeg,image/webp" hidden>'
    function bui() { var u = ban === '' ? '' : ban || (p.banner ? '/api/img?banner=1&id=' + ITEM.id + '&v=' + p.banner : ''); document.getElementById('tfb').innerHTML = '<span>Banner, 3:1</span>' + (u ? '<img src="' + u + '" alt="">' : '') + '<div class="tdl"><button type="button" class="cpy" data-f="ban">' + (u ? 'Change banner' : 'Add a banner') + '</button>' + (u ? '<button type="button" class="cpy" data-f="noban">Remove</button>' : '') + '</div>' }
    function vui() { var mine = vsVideo(); document.getElementById('tfv').innerHTML = '<span>Video</span>' + (!PERK.premium ? '<p>Hold 2M $OUTPIX to show a Video Studio video here.</p>' : '<p>' + (vid ? 'A video with ' + vid.scenes.length + (vid.scenes.length === 1 ? ' scene' : ' scenes') + ' is on your page.' : 'Show the video you made in Video Studio on this device.') + '</p><div class="tdl">' + (mine ? '<button type="button" class="cpy" data-f="vid">Use my latest video</button>' : '') + '<a class="cpy" href="video">Open Video Studio</a>' + (vid ? '<button type="button" class="cpy" data-f="novid">Remove</button>' : '') + '</div>') }
    bui(); vui(); var file = document.getElementById('tfile')
    box.onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; var k = b.dataset.f; if (k === 'ban') { file.value = ''; file.click() } if (k === 'noban') { ban = ''; bui() } if (k === 'vid') { vid = vsVideo(); vui(); toast('Video added. Save to show it.') } if (k === 'novid') { vid = null; vui() } if (k === 'close') { box.innerHTML = ''; box.onclick = null } }
    file.onchange = function () { var f = file.files[0]; if (!f) return; if (f.size > 12e6) return toast('That picture is over 12 MB.'); var u = URL.createObjectURL(f), im = new Image(); im.onerror = function () { toast('That picture could not be opened.') }; im.onload = function () { var c = document.createElement('canvas'), g = c.getContext('2d'), q = .86; c.width = 1500; c.height = 500; var s = Math.max(1500 / im.naturalWidth, 500 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, 1500, 500); g.drawImage(im, (1500 - w) / 2, (500 - h) / 2, w, h); do { ban = c.toDataURL('image/jpeg', q); q -= .12 } while (ban.length > 560000 && q > .3); URL.revokeObjectURL(u); bui() }; im.src = u }
    box.querySelector('form').onsubmit = async function (e) {
      e.preventDefault(); var fm = e.target, b = fm.querySelector('[type=submit]'), er = document.getElementById('tferr'), d = { about: fm.about.value, x: fm.x.value, site: fm.site.value, tg: fm.tg.value, ca: fm.ca.value, video: PERK.premium ? vid : null }; if (ban !== null) d.banner = ban
      er.textContent = ''; b.disabled = true; b.textContent = 'Saving\u2026'
      try { var r = await api('/api/page', { method: 'POST', headers: await auth(), body: JSON.stringify({ id: ITEM.id, page: d }) }); PG = r.page; box.innerHTML = ''; box.onclick = null; extras(); toast('Your page is updated.') } catch (x) { er.textContent = x.message; b.disabled = false; b.textContent = 'Save page' }
    }
  }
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
      '<a class="tback" href="gallery">Gallery</a><div class="tban" id="tban" hidden></div>' +
      '<section class="thero"><div class="tart">' + L.art(it) + '</div>' +
      '<div class="tinfo">' + (it.ch ? '<span class="gtag tch">Weekly challenge entry</span>' : '') +
      '<h1>$' + esc(it.ticker) + '</h1><h2>' + esc(it.name) + '</h2><p class="ttag">' + esc(it.tagline) + '</p>' +
      '<div class="tmeta">' + (it.by ? '<a href="gallery?c=' + esc(it.by) + '">by ' + esc(it.byn || 'creator') + '</a>' : '') + '<span>' + esc(st) + ' style</span><span>' + ago(it.t) + '</span><span class="tlk">' + HEART + (it.likes || 0) + '</span></div>' +
      '<p class="tsm" id="tlive">Brand concept made on Outpix. It is not a listed token unless its creator launches it.</p>' +
      '<div class="tbtns"><button class="btn btn-w btn-sm" data-t="share">Share on X</button><a class="btn btn-o btn-sm" href="create?remix=' + esc(it.id) + '">Remix this look</a><a class="btn btn-o btn-sm" href="gallery#g-' + esc(it.id) + '">Like in gallery</a><button class="btn btn-o btn-sm" id="tedit" data-t="edit"' + (MINE ? '' : ' hidden') + '>Edit page</button></div></div></section><div id="tform"></div><section id="tex"></section>' +
      '<section class="tgrid">' +
      '<div class="tbox"><div class="tbh"><span class="lbl">Logo files</span></div><div class="tdl"><a class="cpy" href="/api/og?logo=' + esc(it.id) + '" download="outpix-' + esc(String(it.ticker).toLowerCase()) + '-logo.png">PNG 1024</a>' + (it.img ? '' : '<button class="cpy" data-t="svg">SVG</button>') + '<button class="cpy" data-t="card">X card</button></div><p class="tsm">Free to use for this token. Made on Outpix.</p></div>' +
      '<div class="tbox tmo"><div class="tbh"><span class="lbl">Animated logo</span><span class="tdl"><button class="cpy" data-t="gif">GIF</button><button class="cpy" data-t="mp4">MP4</button></span></div><div class="tmow"><canvas id="tmcv" width="300" height="300"></canvas><div class="chips">' + Object.keys(M.STYLES).map(function (k) { return '<span class="chip' + (k === MS ? ' on' : '') + '" data-ms="' + k + '">' + M.STYLES[k] + '</span>' }).join('') + '</div></div></div>' +
      '</section>' +
      (more.length ? '<section class="tmore"><h3>More from ' + esc(it.byn || 'this creator') + '</h3><div class="tmg">' + more.slice(0, 6).map(function (m) { return '<a href="/t/' + esc(m.id) + '"><span>' + L.art(m) + '</span><b>$' + esc(m.ticker) + '</b></a>' }).join('') + '</div></section>' : '') +
      '<section class="tcta"><b>Launching a token?</b><span>Type one sentence and get the name, logo, copy, video and memes in minutes.</span><a class="btn btn-w btn-sm" href="create">Write your launch</a></section>'
    var im = new Image(); im.onload = function () { IMG = im; mo() }; fetch('/api/page?id=' + it.id, { cache: 'no-cache' }).then(function (r) { return r.json() }).then(function (d) { if (FRESH === 2) return; PG = d.page || null; extras() }).catch(function (e) { console.error('page extras', e) }); owner(); fetch('/api/launch?id=' + it.id).then(function (r) { return r.json() }).then(function (d) { var p = document.getElementById('tlive'); if (p && /^0x[0-9a-f]{40}$/.test(d.token || '')) p.innerHTML = 'Launched on Pons from Outpix by its creator. Contract: <a href="https://ponsfamily.com/launchpad/' + d.token + '" target="_blank" rel="noopener" style="text-decoration:underline;overflow-wrap:anywhere">' + d.token + '</a>' }).catch(function () {}); im.src = it.img ? '/api/img?id=' + it.id : URL.createObjectURL(new Blob([L.svg(it.logo_paths, it.style, it.bg)], { type: 'image/svg+xml' }))
  }
  function mo() { var cv = document.getElementById('tmcv'); if (!cv || !IMG) return; if (stop) stop(); stop = M.preview(cv, IMG, MS) }
  function dl(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove() }, 1500) }
  root.addEventListener('click', function (e) {
    var s = e.target.closest('[data-ms]'); if (s) { MS = s.dataset.ms; root.querySelectorAll('[data-ms]').forEach(function (x) { x.classList.toggle('on', x === s) }); mo(); return }
    var b = e.target.closest('[data-t]'); if (!b || !ITEM) return; var k = b.dataset.t, tk = String(ITEM.ticker).toLowerCase(), old = b.textContent
    if (k === 'share') return share()
    if (k === 'edit') { form(); return document.getElementById('tform').scrollIntoView({ behavior: 'smooth', block: 'start' }) }
    if (k === 'ca') return navigator.clipboard.writeText(PG.ca).then(function () { toast('Contract copied.') })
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
