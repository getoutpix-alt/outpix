// Video Studio: the editor around video-engine.js
(function () {
  var X = window.outpixVideo, $ = function (s) { return document.querySelector(s) }, cv = $('#cv'), ctx = cv.getContext('2d', { alpha: false }), KEY = 'opx_video_v1'
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  var toastEl = $('#toast'), tt; function toast(m) { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on') }, 2800) }
  var uid = function () { return 's' + Math.random().toString(36).slice(2, 8) }, svg = function (p) { return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>' }
  var IC = { play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8A.8.8 0 0 0 8 5.2z"/></svg>', pause: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>', up: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'), down: svg('<path d="M12 5v14M6 13l6 6 6-6"/>'), copy: svg('<rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>'), del: svg('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7"/>') }
  var LIM = { scripts: 3, voices: 2, seconds: 60 }, PRO = false, MAX = 10, MAXT = 60
  var FIELDS = { // [label for title, placeholder, label for body, placeholder, body rows]
    text: ['Main text', 'Your big line', 'Smaller text, optional', 'One supporting line', 2], logo: ['Name', 'Project name', 'Line under it, optional', 'What it is, in a few words', 1], stat: ['Number', '1,000 or 25%', 'What it means', 'members this week', 1],
    list: ['Title', 'What is new', 'Points, one per line', 'First point\nSecond point', 4], image: ['Title, optional', 'What we see', 'Smaller text, optional', 'One supporting line', 1], count: ['Text above', 'Launching in', 'Count from', '3', 1], end: ['Closing line', 'See you there', 'Button text, optional', 'yoursite.xyz', 1]
  }
  var TPL = {
    announce: ['Announcement', 'midnight', 'grotesk', 'rise', 'lofi', [['logo', '{n}', '', 'Announcement', 2.5], ['text', 'We have *news* for you', 'Something we have been working on is ready.', '', 3], ['text', 'It is *live* today', 'Say what it is in one short line.', '', 3], ['end', 'Try it now', 'yoursite.xyz', '', 3]]],
    feature: ['New feature', 'studio', 'clean', 'words', 'bright', [['text', 'Meet your new *favourite* feature', '', 'New in {n}', 3], ['list', 'What it does', 'Saves you time\nWorks on your phone\nReady for everyone', '', 4], ['image', 'See it in action', 'Add a screenshot here.', '', 3.5], ['end', 'Available now', 'Open {n}', '', 3]]],
    milestone: ['Milestone', 'bold', 'wide', 'zoom', 'pulse', [['text', 'We just hit a *big* one', '', 'Milestone', 2.5], ['stat', '1,000', 'members in the community', '{n}', 3.5], ['text', 'Thank *you* for being here', 'We are only getting started.', '', 3], ['end', '{n}', 'Join us', '', 2.5]]],
    launch: ['Launch countdown', 'horizon', 'grotesk', 'zoom', 'pulse', [['text', 'It is *almost* time', '', '{t}', 2.5], ['count', 'Launching in', '3', '', 3], ['logo', '{n}', 'Now on Robinhood Chain', 'Live', 3], ['end', 'Read the details', 'Contract on our page', '', 2.5]]],
    token: ['Meet the token', 'aura', 'grotesk', 'rise', 'lofi', [['logo', '{t}', '{n}', 'Meet', 3], ['text', 'One line about *why* it exists', 'Keep it simple and true.', '', 3.5], ['list', 'How it works', 'What holders can do\nWhere it runs\nWhat comes next', '', 4], ['end', 'Find us on X', '@yourhandle', '', 3]]],
    roadmap: ['Roadmap', 'glass', 'clean', 'words', 'ambient', [['text', 'What we are *building* next', '', '{n} roadmap', 3], ['list', 'Now', 'First thing\nSecond thing\nThird thing', '', 4], ['list', 'Next', 'First thing\nSecond thing', '', 3.5], ['end', 'Follow along', '@yourhandle', '', 2.5]]],
    message: ['Message or quote', 'paper', 'serif', 'letters', 'ambient', [['text', 'Good things take *time*. We are taking ours.', '', '', 4.5], ['end', '{n}', '', '', 2.5]]],
    dev: ['Dev update', 'terminal', 'mono', 'type', 'lofi', [['text', 'Weekly *dev* update', '', '{n}', 3], ['list', 'Shipped', 'Faster loading\nNew settings page\nBug fixes', '', 4.5], ['text', 'More *next* week', 'Tell us what to build.', '', 3], ['end', 'Read the changelog', 'yoursite.xyz', '', 2.5]]]
  }
  var VOICES = { brian: ['Brian', 'Deep, steady'], george: ['George', 'Warm, British'], liam: ['Liam', 'Young, upbeat'], sarah: ['Sarah', 'Soft, clear'], jessica: ['Jessica', 'Bright, lively'], matilda: ['Matilda', 'Calm, friendly'] }, VO = { clips: {}, said: {}, n: 0, busy: false }
  var SW = ['', '#ffffff', '#5dff9a', '#6fa8ff', '#9b7bff', '#ff5fa8', '#ff8a5c', '#ffd84d', '#38d6d0', '#e5484d']
  var A = { logo: null, pics: {} }, P, T = 0, playing = false, raf = 0, last = 0, hold = null, dirty = true
  function mk(k, title, body, kicker, dur) { return { id: uid(), kind: k, title: title, body: body, kicker: kicker || '', dur: dur || 3 } }
  function fill(s) { return String(s).replace(/\{n\}/g, P.name || 'Your project').replace(/\{t\}/g, P.ticker ? '$' + P.ticker.replace(/^\$/, '') : (P.name || 'Your project')) }
  function useTpl(k) { var t = TPL[k]; P.tpl = k; P.theme = t[1]; P.font = t[2]; P.motion = t[3]; P.music = t[4]; P.accent = ''; P.scenes = t[5].map(function (s) { return mk(s[0], fill(s[1]), fill(s[2]), fill(s[3]), s[4]) }) }
  P = { name: '', ticker: '', logo: '', ratio: 'square', align: 'center', scenes: [] }
  var came = null; try { came = JSON.parse(sessionStorage.getItem('opx_vs') || 'null'); sessionStorage.removeItem('opx_vs') } catch (e) {}
  var old = null; try { old = JSON.parse(localStorage.getItem(KEY) || 'null') } catch (e) {}
  if (came) { P.name = came.name || ''; P.ticker = came.ticker || ''; P.logo = came.logo || ''; useTpl('announce') }
  else if (old && old.scenes && old.scenes.length && X.THEMES[old.theme]) { P = old; P.scenes = old.scenes.filter(function (s) { return X.KINDS[s.kind] && s.dur > 0 }) } else useTpl('announce')
  if (!P.scenes.length) useTpl('announce')
  var svT; function save() { clearTimeout(svT); svT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (e) { try { var q = Object.assign({}, P, { logo: '' }); localStorage.setItem(KEY, JSON.stringify(q)) } catch (x) {} } }, 400) }
  function loadImg(u, cb) { var i = new Image(); i.onload = function () { cb(i) }; i.onerror = function () { cb(null) }; i.src = u }
  function perk() { var k = window.outpixPerks || {}; P.noMark = !!k.noMark; PRO = !!k.premium; LIM = k.video || LIM; MAXT = LIM.seconds; MAX = Math.round(MAXT / 6); $('#aih').textContent = LIM.scripts + ' free scripts a day'; voHint(); $('.panel').classList.toggle('pro', PRO); $('#add').hidden = P.scenes.length >= MAX; dirty = true }

  // ---------- player ----------
  var AC = null, node = null, mbuf = null, mkey = '', D = function () { return X.total(P) }
  var fmt = function (s) { s = Math.max(0, s); return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2) }
  function paint(still) { var R = X.RATIOS[P.ratio]; X.draw(ctx, cv.width, cv.height, P, Math.min(T, D() - .001), Object.assign({ still: still }, A)); $('#seek').value = Math.round(T / D() * 1000); $('#tm').textContent = fmt(T) + ' / ' + fmt(Math.round(D())); mark() }
  function size() { var R = X.RATIOS[P.ratio], k = Math.min(1, (window.innerWidth < 820 ? 720 : 1080) / Math.min(R[1], R[2])); cv.width = Math.round(R[1] * k); cv.height = Math.round(R[2] * k); $('#scr').className = 'scr r-' + P.ratio; X.clear(); dirty = true }
  function loop(n) { if (playing) { T += Math.min(.1, (n - last) / 1000); if (T >= D()) { if (hold) T = hold[0]; else { T = 0; stopSound(); sound() } } if (hold && T >= hold[1]) { T = hold[1] - .001; hold = null; setPlay(false) } paint() } else if (dirty) paint(true); dirty = false; last = n; raf = requestAnimationFrame(loop) }
  function stopSound() { if (node) { try { node.stop() } catch (e) {} node = null } }
  async function sound() {
    var vo = voOn(); if ((P.music === 'none' && !vo) || hold) return; var k = P.music + (vo ? VO.n + P.scenes.map(function (s) { return s.id + s.dur }).join() : D().toFixed(1)); try { if (mkey !== k) { mkey = k; mbuf = null; mbuf = await X.soundtrack(P, D(), VO) } } catch (e) { mbuf = null }
    if (!playing || !mbuf || !AC || mkey !== k) return; stopSound(); node = AC.createBufferSource(); node.buffer = mbuf; node.connect(AC.destination); node.start(0, Math.min(T, mbuf.duration - .05))
  }
  function setPlay(on) { playing = on; if (on) HE.pause(); $('#play').innerHTML = on ? IC.pause : IC.play; $('#play').setAttribute('aria-label', on ? 'Pause' : 'Play'); if (on) { if (T >= D() - .05) T = 0; if (AC && AC.state === 'suspended') AC.resume(); sound() } else { stopSound(); dirty = true } }
  function unlock() { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C() } if (AC && AC.state === 'suspended') AC.resume() }
  $('#play').addEventListener('click', function () { unlock(); hold = null; setPlay(!playing) })
  cv.addEventListener('click', function () { $('#play').click() })
  $('#seek').addEventListener('input', function () { hold = null; if (playing) setPlay(false); T = this.value / 1000 * D(); dirty = true })
  function startOf(i) { return P.scenes.slice(0, i).reduce(function (a, s) { return a + s.dur }, 0) }
  function show(i, move) { var s = P.scenes[i]; if (!s) return; var a = startOf(i); if (playing) setPlay(false); if (move) { T = a; hold = [a, a + Math.min(s.dur - .33, 2.6)]; setPlay(true) } else { hold = null; T = a + Math.max(.1, s.dur - .4); dirty = true } }
  function replay() { mkey = ''; hold = null; stopSound(); T = 0; setPlay(true) }
  function mark() { var i = X.at(P, T).i; document.querySelectorAll('.sc').forEach(function (e, j) { e.classList.toggle('now', i === j) }) }

  // ---------- panels ----------
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab) })
  // on phones the tabs and the download button stay with the preview while you scroll
  var narrow = null; function place() { var n = window.innerWidth <= 980; if (n === narrow) return; narrow = n; if (n) { $('.stage').appendChild($('#tabs')); $('.bar').appendChild($('#exp')); $('#exp').textContent = 'Download'; $('.vshead').appendChild($('#ratio')) } else { $('.panel').prepend($('#tabs')); $('.bar2').append($('#ratio'), $('#exp')); $('#exp').textContent = 'Download MP4' } }
  $('#tabs').addEventListener('click', function () { if (narrow && $('.panel').getBoundingClientRect().top < 0) $('.panel').scrollIntoView() })
  function tab(k) { document.querySelectorAll('#tabs button').forEach(function (x) { x.classList.toggle('on', x.dataset.tab === k) }); document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('on', x.id === 't-' + k) }); if (k === 'style') thumbs(); if (k === 'music') voUI() }
  function chips(id, map, cur, fn) { var el = $(id); el.innerHTML = Object.keys(map).map(function (k) { var v = map[k]; return '<button class="chip' + (k === cur() ? ' on' : '') + '" data-k="' + k + '"' + (v.fam ? ' style=\'font-family:' + v.fam + ';font-weight:' + v.w + '\'' : '') + '>' + (v.name || v) + '</button>' }).join(''); el.onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; unlock(); fn(b.dataset.k); el.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === b) }); save() } }
  function ui() {
    $('#bname').value = P.name; $('#btick').value = P.ticker
    $('#ratio').innerHTML = Object.keys(X.RATIOS).map(function (k) { return '<button data-r="' + k + '" class="' + (k === P.ratio ? 'on' : '') + '" aria-label="' + X.RATIOS[k][0] + '"><i class="b-' + k + '"></i>' + X.RATIOS[k][0].split(' ')[1] + '</button>' }).join('')
    $('#tpls').innerHTML = Object.keys(TPL).map(function (k) { return '<button class="tpl' + (P.tpl === k ? ' on' : '') + '" data-tpl="' + k + '"><canvas width="240" height="150"></canvas><span>' + TPL[k][0] + '</span></button>' }).join('')
    chips('#fonts', X.FONTS, function () { return P.font }, function (k) { P.font = k; show(X.at(P, T).i, true) })
    chips('#motions', X.MOTIONS, function () { return P.motion }, function (k) { P.motion = k; show(X.at(P, T).i, true) })
    chips('#aligns', { center: 'Centre', left: 'Left' }, function () { return P.align || 'center' }, function (k) { P.align = k; dirty = true })
    chips('#musics', X.MUSIC, function () { return P.music }, function (k) { P.music = k; replay() })
    $('#ths').innerHTML = Object.keys(X.THEMES).map(function (k) { return '<button class="th' + (k === P.theme ? ' on' : '') + '" data-th="' + k + '"><canvas width="240" height="150"></canvas><span>' + X.THEMES[k].name + (X.THEMES[k].pro ? '<em>Holder</em>' : '') + '</span></button>' }).join('')
    sws(); logoUI(); list(); voUI(); tplThumbs(); if ($('#t-style').classList.contains('on')) thumbs()
  }
  function mini(el, o, t) { var c = el.getContext('2d', { alpha: false }); X.draw(c, el.width, el.height, Object.assign({ name: P.name, ticker: P.ticker, ratio: 'landscape', align: 'center', noMark: true, motion: 'rise', music: 'none' }, o), t, { still: 1, logo: A.logo }) }
  function tplThumbs() { document.querySelectorAll('.tpl').forEach(function (b) { var t = TPL[b.dataset.tpl], s = t[5].find(function (q) { return b.dataset.tpl === 'milestone' ? q[0] === 'stat' : b.dataset.tpl === 'launch' ? q[0] === 'count' : b.dataset.tpl === 'token' ? q[0] === 'logo' : b.dataset.tpl === 'roadmap' ? q[0] === 'list' : q[0] === 'text' }); mini(b.querySelector('canvas'), { theme: t[1], font: t[2], scenes: [mk(s[0], fill(s[1]), fill(s[2]), '', 9)] }, 4) }) }
  function thumbs() { document.querySelectorAll('.th').forEach(function (b) { mini(b.querySelector('canvas'), { theme: b.dataset.th, font: P.font, accent: P.accent, scenes: [mk('text', 'Your *text*', '', '', 9)] }, 3) }) }
  function sws() { var a = X.THEMES[P.theme].acc; $('#sws').innerHTML = SW.map(function (c, i) { return '<button class="sw' + ((P.accent || '') === c ? ' on' : '') + '" data-c="' + c + '" style="--c:' + (c || a) + '" aria-label="' + (c ? 'Colour ' + c : 'Style colour') + '">' + (c ? '' : 'Auto') + '</button>' }).join('') + '<label class="sw pick' + (P.accent && SW.indexOf(P.accent) < 0 ? ' on' : '') + '" style="--c:' + (P.accent && SW.indexOf(P.accent) < 0 ? P.accent : '#2a2a30') + '">Own<input type="color" id="own" value="' + (P.accent || a) + '" aria-label="Your own colour"></label>' }
  $('#sws').addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (!b) return; P.accent = b.dataset.c; sws(); thumbs(); dirty = true; save() })
  $('#sws').addEventListener('input', function (e) { if (e.target.id !== 'own') return; P.accent = e.target.value; dirty = true; save(); e.target.parentNode.style.setProperty('--c', P.accent) })
  $('#sws').addEventListener('change', function (e) { if (e.target.id === 'own') { sws(); thumbs() } })
  $('#ths').addEventListener('click', function (e) { var b = e.target.closest('[data-th]'); if (!b) return; P.theme = b.dataset.th; $('#pron').hidden = !X.THEMES[P.theme].pro || PRO; document.querySelectorAll('.th').forEach(function (x) { x.classList.toggle('on', x === b) }); sws(); dirty = true; if (!playing) show(X.at(P, T).i); save() })
  $('#ratio').addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (!b) return; P.ratio = b.dataset.r; document.querySelectorAll('#ratio button').forEach(function (x) { x.classList.toggle('on', x === b) }); size(); save() })
  $('#tpls').addEventListener('click', function (e) { var b = e.target.closest('[data-tpl]'); if (!b) return; if (P.edited && !confirm('Replace your current text with this template?')) return; unlock(); useTpl(b.dataset.tpl); P.edited = false; ui(); save(); replay() })
  var bT; function brand() { var on = P.name, ot = P.ticker ? '$' + P.ticker.replace(/^\$/, '') : P.name; P.name = $('#bname').value.trim(); P.ticker = $('#btick').value.trim().replace(/^\$/, ''); if (!P.edited && P.tpl) { var k = [P.theme, P.font, P.motion, P.music, P.accent]; useTpl(P.tpl); P.theme = k[0]; P.font = k[1]; P.motion = k[2]; P.music = k[3]; P.accent = k[4]; list() } dirty = true; save(); clearTimeout(bT); bT = setTimeout(tplThumbs, 350) }
  $('#bname').addEventListener('input', brand); $('#btick').addEventListener('input', brand)
  function logoUI() { $('#blogo').innerHTML = P.logo ? '<img src="' + P.logo + '" alt=""><em>Change</em>' : svg('<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 19h14"/>') + '<em>Logo</em>' }
  function setLogo(u) { P.logo = u; if (!u) { A.logo = null; dirty = true; return } loadImg(u, function (i) { A.logo = i; dirty = true; logoUI(); tplThumbs() }) }

  // ---------- pictures ----------
  var want = null; $('#blogo').addEventListener('click', function () { want = 'logo'; $('#file').value = ''; $('#file').click() })
  $('#file').addEventListener('change', function () {
    var f = this.files[0], w = want; if (!f) return; if (f.size > 12e6) return toast('That picture is over 12 MB.'); var u = URL.createObjectURL(f)
    loadImg(u, function (im) { if (!im) return toast('That picture could not be opened.'); var iw = im.naturalWidth || 1024, ih = im.naturalHeight || 1024, m = w === 'logo' ? 640 : 1600, k = Math.min(f.type === 'image/svg+xml' ? 9 : 1, m / Math.max(iw, ih)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u)
      if (w === 'logo') { setLogo(c.toDataURL('image/png')); save() } else { A.pics[w] = c; var i = P.scenes.findIndex(function (s) { return s.id === w }); list(); show(i) } })
  })

  // ---------- scenes ----------
  function list() {
    $('#scenes').innerHTML = P.scenes.map(function (s, i) {
      var F = FIELDS[s.kind], n = P.scenes.length
      return '<div class="sc" data-i="' + i + '"><div class="sch"><button class="scn" data-a="see" aria-label="Preview scene ' + (i + 1) + '">' + (i + 1) + '</button><select data-f="kind" aria-label="Scene type">' + Object.keys(X.KINDS).map(function (k) { return '<option value="' + k + '"' + (k === s.kind ? ' selected' : '') + '>' + X.KINDS[k] + '</option>' }).join('') + '</select>' +
        '<div class="du"><button data-a="less" aria-label="Shorter">\u2212</button><span>' + s.dur + 's</span><button data-a="more" aria-label="Longer">+</button></div></div>' +
        (s.kind === 'image' ? '<button class="pic" data-a="pic">' + (A.pics[s.id] ? 'Change picture' : 'Add a picture or screenshot') + '</button>' : '') +
        '<label><span>' + F[0] + '</span><textarea data-f="title" rows="1" maxlength="140" placeholder="' + esc(F[1]) + '">' + esc(s.title) + '</textarea></label>' +
        '<label><span>' + F[2] + '</span>' + (s.kind === 'count' ? '<select data-f="body">' + [3, 5, 10].map(function (v) { return '<option' + (String(v) === String(parseInt(s.body, 10) || 3) ? ' selected' : '') + '>' + v + '</option>' }).join('') + '</select>' : '<textarea data-f="body" rows="' + F[4] + '" maxlength="280" placeholder="' + esc(F[3]) + '">' + esc(s.body) + '</textarea>') + '</label>' +
        (s.kind === 'count' ? '' : '<label><span>Small label on top, optional</span><input data-f="kicker" maxlength="36" value="' + esc(s.kicker) + '" placeholder="New"></label>') +
        '<div class="sca"><button data-a="up"' + (i ? '' : ' disabled') + ' aria-label="Move up">' + IC.up + '</button><button data-a="down"' + (i < n - 1 ? '' : ' disabled') + ' aria-label="Move down">' + IC.down + '</button><button data-a="dup" aria-label="Copy scene">' + IC.copy + '</button><button data-a="del"' + (n > 1 ? '' : ' disabled') + ' aria-label="Delete scene">' + IC.del + '</button></div></div>'
    }).join(''); $('#add').hidden = P.scenes.length >= MAX; document.querySelectorAll('#scenes textarea').forEach(grow); mark()
  }
  function grow(t) { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = t.scrollHeight + 2 + 'px' }
  $('#tabs').addEventListener('click', function () { document.querySelectorAll('#scenes textarea').forEach(grow) })
  function idx(e) { var b = e.target.closest('.sc'); return b ? +b.dataset.i : -1 }
  function changed() { P.edited = true; save() }
  $('#scenes').addEventListener('focusin', function (e) { var i = idx(e); if (i > -1 && e.target.dataset.f && (playing || X.at(P, T).i !== i || T - startOf(i) < P.scenes[i].dur - .5)) show(i) })
  $('#scenes').addEventListener('input', function (e) { var i = idx(e), f = e.target.dataset.f; if (i < 0 || !f || f === 'kind') return; P.scenes[i][f] = e.target.value; if (e.target.tagName === 'TEXTAREA') grow(e.target); changed(); dirty = true })
  $('#scenes').addEventListener('change', function (e) { if (e.target.dataset.f !== 'kind') return; var i = idx(e), s = P.scenes[i]; s.kind = e.target.value; if (s.kind === 'count') { s.body = '3'; s.dur = 3 } changed(); list(); show(i) })
  $('#scenes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return; var i = idx(e), s = P.scenes[i], a = b.dataset.a, q = P.scenes
    if (a === 'see') { unlock(); return show(i, true) } if (a === 'pic') { want = s.id; $('#file').value = ''; return $('#file').click() }
    if (a === 'less') s.dur = Math.max(1.5, s.dur - .5); if (a === 'more') { if (D() + .5 > MAXT) return toast('Videos can be up to ' + MAXT + ' seconds.' + (MAXT < 120 ? ' $OUTPIX holders get more.' : '')); s.dur = Math.min(10, s.dur + .5) }
    if (a === 'less' || a === 'more') { b.parentNode.querySelector('span').textContent = s.dur + 's'; changed(); show(i); return }
    if (a === 'up') { q.splice(i, 1); q.splice(--i, 0, s) } if (a === 'down') { q.splice(i, 1); q.splice(++i, 0, s) }
    if (a === 'dup') { if (q.length >= MAX || D() + s.dur > MAXT) return toast('That is the maximum length.'); var n = Object.assign({}, s, { id: uid() }); if (A.pics[s.id]) A.pics[n.id] = A.pics[s.id]; q.splice(++i, 0, n) } if (a === 'del') { q.splice(i, 1); i = Math.min(i, q.length - 1) }
    changed(); list(); show(i)
  })
  $('#add').addEventListener('click', function () { if (D() + 3 > MAXT) return toast('Videos can be up to ' + MAXT + ' seconds.' + (MAXT < 120 ? ' $OUTPIX holders get more.' : '')); var i = P.scenes.length, e = P.scenes[i - 1]; if (e && e.kind === 'end') i--; P.scenes.splice(i, 0, mk('text', 'Your *text* here', '', '', 3)); changed(); list(); show(i); var el = document.querySelectorAll('.sc')[i]; if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }) })

  // ---------- script by AI ----------
  var busy = false; $('#aigo').addEventListener('click', async function () {
    if (busy) return; var idea = $('#aii').value.trim(); if (idea.length < 5) { $('#aii').focus(); return toast('Describe the video first.') }
    var U = window.outpixAuth; if (!U || !U.ready) return toast('Loading login, try again in a second.'); if (!U.authenticated) return U.login()
    if (P.edited && !confirm('Replace your current text with a new script?')) return
    unlock(); busy = true; var b = this, o = b.textContent; b.disabled = true; b.textContent = 'Writing\u2026'
    try {
      var r = await fetch('/api/video', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await U.getToken() }, body: JSON.stringify({ idea: idea, name: P.name, ticker: P.ticker }) }), d = await r.json().catch(function () { return {} })
      if (!r.ok) throw new Error(d.error || 'Something went wrong. Try again.')
      var v = d.video; P.theme = v.theme; P.accent = v.accent; P.font = v.font; P.motion = v.motion; P.music = v.music; P.scenes = v.scenes.map(function (s) { var q = mk(s.kind, s.title, s.body, s.kicker, s.dur); if (s.say) q.say = s.say; return q }); P.tpl = ''; P.edited = true; ui(); save(); replay(); if (window.innerWidth < 980) $('#scr').scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('Script ready. Edit it under Text.')
    } catch (e) { toast(e.message) } busy = false; b.disabled = false; b.textContent = o
  })
  async function perks() { try { var U = window.outpixAuth; if (!U || !U.authenticated) return; var r = await fetch('/api/credits', { headers: { authorization: 'Bearer ' + await U.getToken() } }), d = await r.json(); window.outpixPerks = (d.holder && d.holder.perks) || {}; perk() } catch (e) {} }
  document.addEventListener('outpix:auth', perks); perks()

  // ---------- AI voice ----------
  // VO.clips: scene id -> decoded line. VO.said: scene id -> the words and voice that were recorded, to notice later edits.
  function voOn() { return P.scenes.some(function (s) { return VO.clips[s.id] }) }
  function line(s) { if (s.say != null) return s.say; var a = String(s.title || '').replace(/\*/g, '').trim(), b = s.kind === 'count' ? '' : String(s.body || '').split('\n').map(function (x) { return x.trim() }).filter(Boolean).join(', '); return (a + (a && b ? (s.kind === 'stat' || /[.!?:]$/.test(a) ? ' ' : '. ') : '') + b).slice(0, 160) }
  function voHint() { var n = P.scenes.reduce(function (a, s) { return a + line(s).trim().length }, 0), el = $('#voh'); if (!el) return; el.textContent = n > 700 ? n + ' of 700 characters, please shorten it' : LIM.voices + ' free voices a day'; el.classList.toggle('bad', n > 700) }
  function voStale() { return voOn() && P.scenes.some(function (s) { return (VO.said[s.id] || '') !== (line(s).trim() ? P.voice + '|' + line(s).trim() : '') }) }
  function voState() { var on = voOn(); $('#vok').hidden = !on; $('#vokt').textContent = voStale() ? 'You changed the script or voice. Make the voice again to hear it.' : 'The voice is in your video. Press play to hear it.'; if (!VO.busy) $('#vogo').textContent = on ? 'Make it again' : 'Make the voice'; voHint() }
  function voUI() {
    if (!VOICES[P.voice]) P.voice = 'brian'
    $('#vov').innerHTML = Object.keys(VOICES).map(function (k) { return '<button data-v="' + k + '" aria-pressed="' + (k === P.voice) + '"><b>' + VOICES[k][0] + '</b><span>' + VOICES[k][1] + '</span></button>' }).join('')
    $('#vol').innerHTML = P.scenes.map(function (s, i) { return '<label><span>Scene ' + (i + 1) + '</span><textarea rows="1" maxlength="160" data-s="' + s.id + '" placeholder="No voice in this scene">' + esc(line(s)) + '</textarea></label>' }).join('')
    document.querySelectorAll('#vol textarea').forEach(grow); voState()
  }
  $('#vov').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; P.voice = b.dataset.v; save(); $('#vov').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b) }); voState(); hear(P.voice) })
  var SMP = {}, HE = new Audio()
  function hear(v) { if (playing) setPlay(false); HE.pause(); (SMP[v] = SMP[v] || fetch('/api/voice?sample=' + v).then(function (r) { if (!r.ok) throw 0; return r.json() }).then(function (d) { return 'data:audio/mpeg;base64,' + d.audio })).then(function (u) { if (P.voice !== v || playing) return; HE.src = u; return HE.play() }).catch(function () { delete SMP[v] }) }
  $('#vol').addEventListener('input', function (e) { var s = P.scenes.find(function (q) { return q.id === e.target.dataset.s }); if (!s) return; s.say = e.target.value; grow(e.target); save(); voState() })
  // recordings are kept in this browser, so a refresh does not lose them
  function vdb(mode, fn) { return new Promise(function (ok) { try { var q = indexedDB.open('outpix', 1); q.onupgradeneeded = function () { q.result.createObjectStore('kv') }; q.onerror = function () { ok(null) }; q.onsuccess = function () { try { var r = fn(q.result.transaction('kv', mode).objectStore('kv')); r.onsuccess = function () { ok(r.result) }; r.onerror = function () { ok(null) } } catch (e) { ok(null) } } } catch (e) { ok(null) } }) }
  function bytes(b64) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer }
  function decode(ab) { var C = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new C(1, 1, 48000); return new Promise(function (ok, no) { var p = c.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no) }) }
  async function voLoad(rec, fit) {
    var clips = {}; for (var i = 0; i < rec.clips.length; i++) clips[rec.clips[i].id] = await decode(bytes(rec.clips[i].audio))
    VO.clips = clips; VO.said = rec.said; VO.n++
    if (fit) { P.scenes.forEach(function (s) { var b = clips[s.id]; if (b) s.dur = Math.max(s.dur, Math.min(12, Math.ceil((b.duration + .55) * 2) / 2)) }); save(); list() }
    mkey = ''; voState()
  }
  vdb('readonly', function (s) { return s.get('voice') }).then(function (rec) { if (rec && rec.clips && P.scenes.some(function (s) { return rec.said[s.id] })) return voLoad(rec) }).catch(function () {})
  $('#vorm').addEventListener('click', function () { VO.clips = {}; VO.said = {}; VO.n++; mkey = ''; vdb('readwrite', function (s) { return s.delete('voice') }); if (playing) replay(); voState() })
  $('#vogo').addEventListener('click', async function () {
    if (VO.busy) return; var L = P.scenes.map(function (s) { return { id: s.id, text: line(s).trim() } }).filter(function (l) { return l.text })
    if (!L.length) return toast('Write at least one line to read.'); if (L.reduce(function (a, l) { return a + l.text.length }, 0) > 700) return toast('Shorten the script to 700 characters.')
    var U = window.outpixAuth; if (!U || !U.ready) return toast('Loading login, try again in a second.'); if (!U.authenticated) return U.login()
    unlock(); VO.busy = true; var b = this; b.disabled = true; b.textContent = 'Recording\u2026'; var v = P.voice, said = {}; L.forEach(function (l) { said[l.id] = v + '|' + l.text })
    try {
      var r = await fetch('/api/voice', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await U.getToken() }, body: JSON.stringify({ voice: v, lines: L }) }), d = await r.json().catch(function () { return {} })
      if (!r.ok) throw new Error(d.error || 'The voice could not be made. Try again.')
      var rec = { clips: d.clips, said: said }; await voLoad(rec, true); vdb('readwrite', function (s) { return s.put(rec, 'voice') })
      if (D() > MAXT) toast('The voice made this ' + Math.round(D()) + ' seconds long. Shorten it to ' + MAXT + ' to download.'); else toast('Voice added'); replay()
    } catch (e) { toast(e.message) } VO.busy = false; b.disabled = false; voState()
  })

  // ---------- export ----------
  var stopX = false, file = null, lock = null, url = ''
  $('#exp').addEventListener('click', async function () {
    if (P.scenes.some(function (s) { return s.kind === 'image' && !A.pics[s.id] })) { tab('scenes'); return toast('Add a picture to your Picture scene, or delete it.') }
    if (X.THEMES[P.theme].pro && !PRO) { tab('style'); thumbs(); $('#pron').hidden = false; $('#pron').scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast(X.THEMES[P.theme].name + ' is a holder style. Preview is free.') }
    if (D() > MAXT) return toast('Videos can be up to ' + MAXT + ' seconds. Yours is ' + Math.round(D()) + '.' + (MAXT < 120 ? ' $OUTPIX holders get more.' : ''))
    unlock(); setPlay(false); stopX = false; $('#vsx').className = 'vsx on run'; $('#xpb').style.width = '0%'; $('#xnote').textContent = 'Keep this tab open.'; document.body.classList.add('msopen')
    try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen') } catch (e) {}
    try {
      await fonts(); X.clear(); var r = await X.render(P, Object.assign({ audio: AC, voice: VO }, A), function (k, live) { $('#xpb').style.width = Math.round(k * 100) + '%'; $('#xnote').textContent = (live ? 'Recording in real time, ' : '') + Math.round(k * 100) + '%. Keep this tab open.' }, function () { return stopX })
      if (!r) return close(); var nm = (P.name || 'outpix').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'outpix'; file = new File([r.blob], nm + '-video.' + r.ext, { type: r.blob.type }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file); $('#xvid').src = url; $('#xvid').play().catch(function () { $('#xvid').currentTime = 1.2 }); $('#vsx').className = 'vsx on done'
      $('#xsh').hidden = !(navigator.canShare && navigator.canShare({ files: [file] })); if (r.ext === 'webm') toast('Saved as WebM. Convert it to MP4 before posting on X.'); else if (r.silent) toast('This browser cannot add sound. The video is ready without sound.')
    } catch (e) { close(); toast(e.message || 'Video export failed.') } finally { X.clear(); dirty = true; try { lock && lock.release() } catch (e) {} lock = null }
  })
  function close() { $('#vsx').className = 'vsx'; $('#xvid').pause(); document.body.classList.remove('msopen') }
  $('#xstop').addEventListener('click', function () { stopX = true }); $('#xcl').addEventListener('click', close)
  $('#xdl').addEventListener('click', function () { var a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove() })
  $('#xsh').addEventListener('click', function () { navigator.share({ files: [file] }).catch(function () {}) })

  function fonts() { if (!document.fonts || !document.fonts.load) return Promise.resolve(); return Promise.race([Promise.all(Object.keys(X.FONTS).map(function (k) { var F = X.FONTS[k]; return document.fonts.load(F.w + ' 40px ' + F.fam).catch(function () {}) }).concat([document.fonts.load('600 40px Sora'), document.fonts.load('500 40px Sora'), document.fonts.load('500 40px "Geist Mono"')])), new Promise(function (r) { setTimeout(r, 4000) })]) }
  place(); size(); ui(); perk(); if (P.logo) setLogo(P.logo); $('#play').innerHTML = IC.play; T = Math.min(1.9, D() - .5)
  raf = requestAnimationFrame(loop); fonts().then(function () { tplThumbs(); thumbs(); dirty = true })
  var rz, ww = window.innerWidth; window.addEventListener('resize', function () { if (ww === window.innerWidth) return; ww = window.innerWidth; clearTimeout(rz); rz = setTimeout(function () { place(); size() }, 200) })
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) setPlay(false) })
})()
