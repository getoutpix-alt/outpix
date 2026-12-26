// "More" sheet behind the gear in the bottom nav: everything that does not fit in five tabs.
(function () {
  var nav = document.querySelector('.bnav'), btn = nav && nav.querySelector('[data-more]'), top = document.querySelector('.tnav [data-more]')
  if (!btn) return
  var I = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>' }
  var app = /\/app(\.html)?$/.test(location.pathname), pre = app ? '' : 'app'
  var items = [
    ['Video Studio', 'video', I('<rect x="3" y="5" width="18" height="14" rx="3.5"/><path d="M10 9.2v5.6l4.8-2.8z" class="ac"/>'), 'video'],
    ['Pay and credits', pre + '#pay', I('<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H18a2 2 0 0 1 2 2v1"/><rect x="3.5" y="8.5" width="17" height="11.5" rx="3"/><circle cx="16.3" cy="14.3" r="1.3" class="ac"/>'), 'pay'],
    ['$OUTPIX token', 'launch', I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M14.4 9.6c-.5-.8-1.4-1.2-2.4-1.2-1.4 0-2.4.8-2.4 1.8 0 2.4 4.9 1.3 4.9 3.8 0 1.1-1.1 1.9-2.5 1.9-1.1 0-2-.5-2.5-1.3" class="ac"/>'), 'launch'],
    ['Burns', 'burns', I('<path d="M12 3c.6 3.4 5.5 5.3 5.5 10.6A5.6 5.6 0 0 1 12 19.5a5.6 5.6 0 0 1-5.5-5.9c0-2.6 1.4-4 2.4-5.3.4 1.4 1.1 2.1 1.9 2.5C10.6 8 10.800 5.500 12 3z"/><path d="M8 21.500h8" class="ac"/>'), 'burns'],
    ['Holder tiers', pre + '#token', I('<path d="M4 18h16"/><rect x="5" y="11" width="3.5" height="7" rx="1"/><rect x="10.25" y="7" width="3.5" height="11" rx="1"/><rect x="15.5" y="3.5" width="3.5" height="14.5" rx="1" class="ac"/>'), 'token'],
    ['My profile', 'gallery?me=1', I('<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.3-3.7 4.2-5.5 7.5-5.5s6.2 1.8 7.5 5.5" class="ac"/>'), 'me'],
    ['Top creators', 'gallery?tab=creators', I('<path d="M8 21h8M12 17v4M7 3.5h10v4a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5v1a3 3 0 0 0 3 3M17 5.5h2.5v1a3 3 0 0 1-3 3" class="ac"/>'), 'board'],
    ['Weekly challenge', 'create?challenge=1', I('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" class="ac"/>'), 'ch'],
    ['Weekly recap', 'recap', I('<rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4"/><path d="M8 14l2.5 2.5L16 12" class="ac"/>'), 'recap'],
    ['Roadmap', pre + '#roadmap', I('<path d="M5 20.5V4"/><path d="M5 4.5h11.5l-2 3.8 2 3.7H5" class="ac"/>'), 'roadmap'],
    ['Docs', 'docs', I('<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4"/><path d="M9 12.5h6M9 16h6" class="ac"/>'), 'docs']
  ]
  var here = function (k) {
    var p = location.pathname, h = location.hash.slice(1)
    return (k === 'burns' && /\/burns/.test(p)) || (k === 'video' && /\/video/.test(p)) || (k === 'launch' && /\/launch/.test(p)) || (k === 'docs' && /\/docs/.test(p)) || (k === 'recap' && /\/recap/.test(p)) || (app && h === k)
  }
  var el = document.createElement('div'); el.className = 'msheet'; el.setAttribute('aria-hidden', 'true')
  el.innerHTML = '<div class="msbg"></div><div class="mspan" role="dialog" aria-label="More"><div class="msgrab"></div><div class="mshd"><b>More</b><button aria-label="Close">\u00d7</button></div>' +
    '<div class="msg">' + items.map(function (it) { return '<a href="' + it[1] + '"' + (here(it[3]) ? ' class="on"' : '') + '>' + it[2] + '<span>' + it[0] + '</span></a>' }).join('') + '</div>' +
    '<div class="msl">Community</div><div class="msrow"><a href="https://x.com/getoutpix" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.8 8 10.2h-6.3l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.8 3h6.4l4.4 5.9zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>X</a><a href="https://github.com/getoutpix-alt/outpix" target="_blank" rel="noopener">GitHub</a></div></div>'
  document.body.appendChild(el)
  function open() { el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); document.body.classList.add('msopen') }
  function close() { el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); document.body.classList.remove('msopen') }
  ;[btn, top].forEach(function (b) { if (b) b.addEventListener('click', function (e) { e.preventDefault(); el.classList.contains('on') ? close() : open() }) })
  el.querySelector('.msbg').addEventListener('click', close)
  el.querySelector('.mshd button').addEventListener('click', close)
  el.querySelectorAll('.msg a').forEach(function (a) { a.addEventListener('click', function () { setTimeout(close, 60) }) })
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close() })
  // swipe down to close
  var y0 = null, pan = el.querySelector('.mspan')
  pan.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY }, { passive: true })
  pan.addEventListener('touchmove', function (e) { if (y0 == null) return; var d = e.touches[0].clientY - y0; if (d > 0) pan.style.transform = 'translate(-50%,' + d + 'px)' }, { passive: true })
  pan.addEventListener('touchend', function (e) { var d = (e.changedTouches[0].clientY - (y0 || 0)); pan.style.transform = ''; y0 = null; if (d > 80) close() })
  // header links on the app page: Studio and Pricing are tabs
  function tops() { document.querySelectorAll('.tnav a[data-h]').forEach(function (a) { a.classList.toggle('on', app && (location.hash.slice(1) || 'studio') === a.dataset.h) }) }
  window.addEventListener('hashchange', tops); tops()
  // on the app page, light up More when a tab inside it is open
  function mark() { if (!app) return; var h = location.hash.slice(1); btn.classList.toggle('on', ['pay', 'token', 'roadmap'].indexOf(h) > -1) }
  window.addEventListener('hashchange', mark); mark()
})();
