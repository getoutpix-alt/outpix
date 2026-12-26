// $OUTPIX launch settings.
// $OUTPIX has been live on Pons since December 25, 2026. Every buy button and contract field reads from here.
window.OUTPIX_LAUNCH = {
  ca: '0xa595bb280e72c0823075f158621be5db0b1b7ba3',   // contract address
  pons: 'https://ponsfamily.com/launchpad/0xa595bb280e72c0823075f158621be5db0b1b7ba3', // $OUTPIX on Pons
  at: ''    // optional launch time for the countdown on /launch, e.g. '2026-12-30T14:00:00Z'
};

(function () {
  var L = window.OUTPIX_LAUNCH || {};
  if (!/^0x[0-9a-fA-F]{40}$/.test(L.ca || '')) {
    // not launched yet: the header "Buy $OUTPIX" button opens the launch page
    document.querySelectorAll('.tbuy').forEach(function (a) { a.classList.remove('soon'); a.href = 'launch' });
    return
  }
  var url = /^https:\/\//.test(L.pons || '') ? L.pons : 'https://robinhoodchain.blockscout.com/token/' + L.ca;
  document.documentElement.classList.add('launched');
  document.querySelectorAll('.tbuy,[data-buy]').forEach(function (a) {
    a.classList.remove('soon'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
  });
  document.querySelectorAll('[data-ca]').forEach(function (el) {
    el.textContent = L.ca; el.title = 'Click to copy'; el.style.cursor = 'pointer';
    el.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(L.ca).then(function () {
        var t = document.getElementById('toast'); if (!t) return;
        t.textContent = 'Contract copied'; t.classList.add('on'); setTimeout(function () { t.classList.remove('on') }, 2000);
      });
    });
  });
  document.querySelectorAll('[data-explorer]').forEach(function (a) { a.href = 'https://robinhoodchain.blockscout.com/token/' + L.ca });
})();

// live burn numbers wherever a page asks for them
;(function () { var e = document.querySelectorAll('[data-burn]'); if (!e.length) return; fetch('/api/burns').then(function (r) { if (!r.ok) throw 0; return r.json() }).then(function (d) { e.forEach(function (x) { var k = x.dataset.burn; x.textContent = k === 'pct' ? d.pct.toFixed(2) + '%' : k === 'm' ? (d.total / 1e6).toFixed(1) + 'M' : Math.floor(d.total).toLocaleString('en-US') }) }).catch(function () {}) })()
