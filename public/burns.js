// Burn tracker: fills the page with the live reading from /api/burns. The HTML already holds the last known numbers.
(function () {
  var $ = function (i) { return document.getElementById(i) }, n0 = function (n) { return Math.floor(n).toLocaleString('en-US') }
  var when = function (t) { return new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' }) + ' UTC' }
  function show(d) {
    $('btot').textContent = n0(d.total); $('bpct').textContent = d.pct.toFixed(2) + '%'; $('bcnt').textContent = d.count; $('bfill').style.width = Math.min(100, d.pct) + '%'
    $('brows').innerHTML = d.burns.filter(function (b) { return /^0x[0-9a-f]{64}$/i.test(b.tx) }).map(function (b) { return '<a class="br" href="https://robinhoodchain.blockscout.com/tx/' + b.tx + '" target="_blank" rel="noopener"><span class="bn">#' + b.n + '</span><span class="ba">' + n0(b.amount) + '</span><span class="bd">' + when(b.t) + (b.team ? '' : ', by the community') + '</span><span class="bt">' + b.tx.slice(0, 8) + '\u2026' + b.tx.slice(-4) + '</span></a>' }).join('')
    $('bnote').textContent = (d.stale ? 'The chain is slow to answer. Last read ' : 'Read from Robinhood Chain ') + when(d.at) + '.' + (d.complete ? ' The burns add up to the balance of the dead address.' : '')
  }
  function load() { fetch('/api/burns').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json() }).then(show).catch(function (e) { console.error('burns', e); $('bnote').textContent = 'The live reading is not available right now. These are the last known burns.' }) }
  load(); setInterval(function () { if (!document.hidden) load() }, 60000)
})()
