// Credits panel: free daily quota, $OUTPIX holder credits and top-ups paid in $OUTPIX or USDG (Robinhood Chain).
(function () {
  var box = document.getElementById('credits'); if (!box) return
  var st = null, busy = false
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var fmt = function (n) { return Number(n).toLocaleString('en-US') }
  var short = function (n) { return n >= 1e6 ? (n / 1e6) + 'M' : n >= 1e3 ? (n / 1e3) + 'K' : String(n) }
  function perks() { var p = (st && st.holder && st.holder.perks) || { noMark: false, premium: false }; window.outpixPerks = p; document.dispatchEvent(new CustomEvent('outpix:perks', { detail: p })) }
  var toast = function (m) { var t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on') }, 2800) }
  var A = function () { return window.outpixAuth }
  async function api(method, body) {
    var token = await A().getToken()
    var r = await fetch('/api/credits', { method: method, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined })
    var d = await r.json().catch(function () { return {} })
    if (r.status === 202) return { pending: true }
    if (!r.ok) throw new Error(d.error || 'Something went wrong.')
    return d
  }
  function render() {
    if (!A() || !A().authenticated) { box.innerHTML = '<div class="crh"><b>Credits</b><span>Your first launch needs no sign in. Connect for 2 free launches a day and your credits.</span></div>'; return }
    if (!st) { box.innerHTML = '<div class="crh"><b>Credits</b><span>Loading\u2026</span></div>'; return }
    var f = st.free, h = st.holder
    var hold = !h.token ? '<span class="crv mu">Not available right now</span>'
      : !st.wallet ? '<button class="cpy" data-cr="link">Link wallet to check</button>'
      : h.daily ? '<span class="crv">' + h.left + ' / ' + h.daily + ' today</span>' : '<span class="crv mu">Hold ' + fmt(h.tiers[0] ? h.tiers[0].min : 0) + '+ to unlock</span>'
    box.innerHTML =
      '<div class="crh"><b>Credits</b><span>Free first, then $OUTPIX holder credits, then paid credits.</span></div>' +
      '<div class="crg">' +
        '<div class="crc"><span class="crk">Free today</span><span class="crv">' + f.copy.left + ' launch' + (f.copy.left === 1 ? '' : 'es') + ' \u00b7 ' + f.mascot.left + ' mascot \u00b7 ' + f.stk.left + ' sticker pack' + (f.meme ? ' \u00b7 ' + f.meme.left + ' meme sets' : '') + '</span></div>' +
        '<div class="crc"><span class="crk">$OUTPIX holder</span>' + hold + '</div>' +
        '<div class="crc"><span class="crk">Paid credits</span><span class="crv big">' + fmt(st.paid) + '</span></div>' +
      '</div>' +
      (h.token && h.tiers.length ? '<div class="crt">' + h.tiers.map(function (t) { return '<span>' + fmt(t.min) + '+ $OUTPIX \u2192 ' + t.credits + '/day</span>' }).join('') + '</div>' : '') +
      '<div class="crcost">Launch ' + st.costs.copy + ' \u00b7 Mascot ' + st.costs.mascot + ' \u00b7 AI stickers ' + st.costs.stk + (st.costs.meme ? ' \u00b7 Memes ' + st.costs.meme : '') + ' credits</div>' +
      (st.tokenPacks && st.tokenPacks.length ? '<div class="crsub"><b>Pay with $OUTPIX</b><span>more credits for the same value</span></div><div class="crp crp-t">' + st.tokenPacks.map(function (p, i) { return '<button class="crpk crpk-t" data-tpk="' + i + '"><b>' + p.credits + ' credits</b><span>' + short(p.tokens) + ' $OUTPIX</span></button>' }).join('') + '</div><div class="crsub"><b>Pay with USDG</b></div>' : '') +
      '<div class="crp">' + st.packs.map(function (p, i) { return '<button class="crpk" data-pk="' + i + '"><b>' + p.credits + ' credits</b><span>' + p.usdg + ' USDG</span></button>' }).join('') + '</div>' +
      '<div class="crfoot"><span>Paid on Robinhood Chain. You need a little ETH there for gas.</span><button class="cpy" data-cr="paste">Already paid? Add by tx hash</button></div>'
  }
  async function refresh() {
    if (!A() || !A().authenticated) { st = null; render(); return }
    try { st = await api('GET') } catch (e) { st = null }
    render(); perks()
  }
  async function ensureLink() {
    var W = window.outpixWalletApi
    if (!W) throw new Error('Open your wallet first (tap Connect).')
    if (st.wallet && st.wallet === W.address.toLowerCase()) return
    toast('Sign once to link your wallet')
    var issued = Date.now()
    var msg = 'Outpix: link this wallet to my account.\n\nWallet: ' + W.address + '\nAccount: ' + st.account + '\nIssued: ' + issued
    var sig = await W.sign(msg)
    st = await api('POST', { action: 'link', address: W.address, signature: sig, issued: issued })
  }
  async function claim(tx) {
    for (var i = 0; i < 40; i++) {
      var d = await api('POST', { action: 'claim', tx: tx })
      if (!d.pending) { st = d; render(); perks(); toast('+' + d.added + ' credits added'); return }
      await new Promise(function (r) { setTimeout(r, 3000) })
    }
    throw new Error('Still confirming. Use "Add by tx hash" in a minute: ' + tx.slice(0, 10) + '\u2026')
  }
  async function buy(i) {
    var p = st.packs[i]; if (!p || busy) return
    busy = true; var b = box.querySelector('[data-pk="' + i + '"]'); var old = b.innerHTML; b.disabled = true; b.innerHTML = '<b>Confirm in wallet\u2026</b><span>' + p.usdg + ' USDG</span>'
    try {
      await ensureLink()
      var amt = BigInt(Math.round(p.usdg * 1e6)) * 10n ** BigInt(st.decimals) / 1000000n
      var data = '0xa9059cbb' + st.treasury.slice(2).padStart(64, '0') + amt.toString(16).padStart(64, '0')
      var tx = await window.outpixWalletApi.send({ to: st.usdg, data: data })
      b.innerHTML = '<b>Confirming\u2026</b><span>' + p.usdg + ' USDG</span>'
      await claim(tx)
    } catch (e) { toast(/reject|denied|cancel/i.test(e.message) ? 'Payment cancelled.' : e.message) }
    busy = false; render()
  }
  async function buyT(i) {
    var p = st.tokenPacks[i]; if (!p || busy || !st.holder.token) return
    busy = true; var b = box.querySelector('[data-tpk="' + i + '"]'); b.disabled = true; b.innerHTML = '<b>Confirm in wallet\u2026</b><span>' + short(p.tokens) + ' $OUTPIX</span>'
    try {
      await ensureLink()
      var amt = BigInt(p.tokens) * 10n ** BigInt(st.tokenDecimals)
      var data = '0xa9059cbb' + st.treasury.slice(2).padStart(64, '0') + amt.toString(16).padStart(64, '0')
      var tx = await window.outpixWalletApi.send({ to: st.holder.token, data: data })
      b.innerHTML = '<b>Confirming\u2026</b><span>' + short(p.tokens) + ' $OUTPIX</span>'
      await claim(tx)
    } catch (e) { toast(/reject|denied|cancel/i.test(e.message) ? 'Payment cancelled.' : e.message) }
    busy = false; render()
  }
  box.addEventListener('click', async function (e) {
    var tp = e.target.closest('[data-tpk]'); if (tp) return buyT(+tp.dataset.tpk)
    var pk = e.target.closest('[data-pk]'); if (pk) return buy(+pk.dataset.pk)
    var a = e.target.closest('[data-cr]'); if (!a) return
    if (a.dataset.cr === 'link') { try { await ensureLink(); render(); toast('Wallet linked') } catch (err) { toast(err.message) } }
    if (a.dataset.cr === 'paste') {
      var tx = (prompt('Paste the transaction hash of your $OUTPIX or USDG payment') || '').trim(); if (!tx) return
      try { await ensureLink(); toast('Checking payment\u2026'); await claim(tx) } catch (err) { toast(err.message) }
    }
  })
  window.outpixCredits = {
    refresh: refresh,
    show: function (msg) { refresh(); box.classList.add('hl'); box.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { box.classList.remove('hl') }, 2400); if (msg) toast(msg) }
  }
  document.addEventListener('outpix:auth', function () { refresh() })
  render(); if (A() && A().ready) refresh()
})()
