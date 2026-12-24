// New-likes notice: when someone likes your shared launches, a small pill shows up on every page.
(function () {
  var done = false, CSS = '.onote{position:fixed;top:78px;right:16px;z-index:150;display:flex;align-items:center;gap:10px;padding:10px 12px 10px 14px;border-radius:99px;background:rgba(16,16,19,.94);border:1px solid rgba(255,90,122,.45);box-shadow:0 12px 30px rgba(0,0,0,.5);color:#fff;font:500 13.5px Geist,system-ui,sans-serif;text-decoration:none;opacity:0;transform:translateY(-8px);transition:opacity .35s,transform .35s;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
    '.onote.on{opacity:1;transform:none}.onote svg{color:#ff5a7a;flex:none}.onote b{font-weight:600}.onote button{background:none;border:0;color:#8a8a93;font-size:18px;line-height:1;padding:0 2px;cursor:pointer}' +
    '@media(max-width:600px){.onote{top:72px;right:12px;left:auto}}'
  async function check() {
    var A = window.outpixAuth
    if (done || !A || !A.authenticated) return
    done = true
    try {
      var tok = await A.getToken()
      var r = await fetch('/api/gallery?me=1', { headers: { authorization: 'Bearer ' + tok } })
      if (!r.ok) return
      var d = await r.json(), n = (d.likes || 0) - (d.seen || 0)
      if (n <= 0 || /[?&]c=/.test(location.search) && location.search.indexOf(d.cid) > -1) return
      try { if (sessionStorage.getItem('opx_note') === String(d.likes)) return } catch (e) {}
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st)
      var a = document.createElement('a'); a.className = 'onote'; a.href = 'gallery?c=' + d.cid
      a.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg><span><b>' + n + ' new like' + (n === 1 ? '' : 's') + '</b> on your launches</span><button aria-label="Dismiss">\u00d7</button>'
      a.querySelector('button').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try { sessionStorage.setItem('opx_note', String(d.likes)) } catch (x) {} a.classList.remove('on'); setTimeout(function () { a.remove() }, 400) })
      document.body.appendChild(a); requestAnimationFrame(function () { requestAnimationFrame(function () { a.classList.add('on') }) })
      document.addEventListener('outpix:seen', function () { a.remove() })
    } catch (e) { done = false }
  }
  document.addEventListener('outpix:auth', function (e) { if (e.detail && e.detail.authenticated) check() })
  check()
})();
