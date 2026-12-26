// Admin: moves creator fees of tokens launched with the Outpix key to the creator's wallet.
// The connected wallet signs transferCreatorFeeRecipient(token, creator) on the pons factory. Nothing is signed on the server.
(function () {
  var box = document.getElementById('fees'), msg = document.getElementById('fmsg'), tk = document.getElementById('tk'), D = null, busy = {}, note = {}
  var FACTORY = '0x134216de473810945cd63d6c874e7a5c42e64ced', EX = 'https://robinhoodchain.blockscout.com/'
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';' }) }
  function isA(a) { return /^0x[0-9a-f]{40}$/.test(a || '') }
  function me() { return String((window.outpixWalletApi && window.outpixWalletApi.address) || '').toLowerCase() }
  function pad(a) { return a.slice(2).toLowerCase().padStart(64, '0') }
  function draw() {
    if (!D) return
    var w = me(), h = ''
    h += D.waiting.map(function (x) {
      var can = w && x.now === w, why = !x.now ? 'The chain could not be read. Load the list again.' : !w ? 'Connect the wallet that holds these fees: ' + x.now : !can ? 'Wrong wallet connected. Connect ' + x.now : ''
      return '<div class="fee"><b>' + esc(x.name) + ' $' + esc(x.symbol) + '</b><dl><dt>Token</dt><dd><a href="' + EX + 'token/' + esc(x.token) + '" target="_blank" rel="noopener">' + esc(x.token) + '</a></dd><dt>Fees go to now</dt><dd>' + esc(x.now || 'unknown') + '</dd><dt>Move to</dt><dd>' + esc(x.payout) + '</dd><dt>Launched</dt><dd>' + esc(new Date(x.t).toUTCString()) + '</dd></dl><button class="btn btn-w btn-sm" data-mv="' + esc(x.id) + '"' + (can && !busy[x.id] ? '' : ' disabled') + '>' + (busy[x.id] ? 'Waiting\u2026' : 'Move fees to creator') + '</button>' + (note[x.id] || why ? '<p>' + esc(note[x.id] || why) + '</p>' : '') + '</div>'
    }).join('')
    h += D.queued.map(function (x) { return '<div class="fee"><b>' + esc(x.name) + ' $' + esc(x.symbol) + '</b><p>Still in line at Pons. Load the list again in a minute.</p></div>' }).join('')
    h += D.lost.map(function (x) { return '<div class="fee"><b>' + esc(x.name) + ' $' + esc(x.symbol) + '</b><p>Pons never confirmed this request. Look at your launches on ponsfamily.com. If the token exists, its fees belong to ' + esc(x.payout) + '.</p></div>' }).join('')
    if (D.moved.length) h += '<h2>Moved</h2>' + D.moved.map(function (x) { return '<div class="fee ok"><b>' + esc(x.name) + ' $' + esc(x.symbol) + '</b><p>Fees moved to ' + esc(x.payout) + ', confirmed onchain.</p></div>' }).join('')
    box.innerHTML = h
    msg.textContent = !D.ready ? 'Launching with the Outpix key is closed. Set PONS_API_KEY and PONS_WALLET in Vercel to open it.' : D.waiting.length ? D.waiting.length + (D.waiting.length === 1 ? ' token is' : ' tokens are') + ' waiting for a move.' + (D.more ? ' ' + D.more + ' more after these.' : '') : 'Nothing to move.'
  }
  async function load() {
    var t = tk.value.trim(); if (!t) return
    try {
      var r = await fetch('/api/launch?admin=1', { headers: { 'x-admin': t }, cache: 'no-store' }), d = await r.json()
      if (!r.ok) { D = null; box.innerHTML = ''; msg.textContent = d.error || 'Could not load the launches.'; return }
      D = d; draw()
    } catch (e) { console.error('fees', e); msg.textContent = 'Could not load the launches. Try again.' }
  }
  async function move(id) {
    var x = D.waiting.filter(function (y) { return y.id === id })[0], w = window.outpixWalletApi
    if (!x || !w || busy[id] || me() !== x.now || !isA(x.token) || !isA(x.payout)) return
    if (!confirm('Move the creator fees and controls of $' + x.symbol + ' to\n' + x.payout + '\n\nYou cannot take them back.')) return
    busy[id] = 1; note[id] = 'Confirm the move in your wallet.'; draw()
    try {
      await w.send({ to: FACTORY, data: '0x2931861b' + pad(x.token) + pad(x.payout), value: '0x0' })
      note[id] = 'Sent. Waiting for Robinhood Chain.'; draw()
      for (var i = 0; i < 15; i++) { await new Promise(function (r) { setTimeout(r, 3000) }); await load(); if (D && !D.waiting.some(function (y) { return y.id === id })) return }
      note[id] = 'Sent, but not confirmed yet. Look at the transaction in your wallet before you try again.'
    } catch (e) { console.error('move', e); note[id] = e && (e.code === 4001 || /reject|denied/i.test(e.message || '')) ? 'You cancelled the move. Nothing was sent.' : 'The move was not sent. Check that this wallet has a little ETH on Robinhood Chain for gas.' }
    finally { delete busy[id]; draw() }
  }
  box.addEventListener('click', function (e) { var b = e.target.closest('[data-mv]'); if (b) move(b.dataset.mv) })
  document.addEventListener('outpix:wallet', function () { setTimeout(draw, 50) })
  window.outpixFees = load
  if (tk.value) load()
})()
