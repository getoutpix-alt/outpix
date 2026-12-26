(function(){
  var $=function(s){return document.querySelector(s)};
  var toastT=$('#toast'),tm;
  function toast(m){toastT.textContent=m;toastT.classList.add('on');clearTimeout(tm);tm=setTimeout(function(){toastT.classList.remove('on')},2200)}

  var idea=$('#idea'),cnt=$('#cnt'),go=$('#go'),out=$('#out'),quota=$('#quota'),vibe='degen';
  try{var saved=sessionStorage.getItem('opx_idea');if(saved)idea.value=saved}catch(e){}
  function count(){cnt.textContent=idea.value.length+' / 400'}
  idea.addEventListener('input',function(){count();try{sessionStorage.setItem('opx_idea',idea.value)}catch(e){}});count();
  var ltype='auto';$('#ltypes').addEventListener('click',function(e){var c=e.target.closest('.chip');if(!c)return;document.querySelectorAll('#ltypes .chip').forEach(function(x){x.classList.toggle('on',x===c)});ltype=c.dataset.t});
  $('#vibes').addEventListener('click',function(e){var c=e.target.closest('.chip');if(!c)return;document.querySelectorAll('#vibes .chip').forEach(function(x){x.classList.toggle('on',x===c)});vibe=c.dataset.v});

  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var store={};
  function block(id,label,inner,wide,copyText){store[id]=copyText;return '<div class="ob'+(wide?' wide':'')+'"><div class="oh"><span class="lbl">'+label+'</span><button class="cpy" data-c="'+id+'">Copy</button></div>'+inner+'</div>'}
  out.addEventListener('click',function(e){var b=e.target.closest('[data-c]');if(!b)return;var t=store[b.dataset.c];if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){toast('Copied')},function(){toast('Copy failed')});});


  var LOGO_STYLES=window.outpixLogo.STYLES,logoSVG=window.outpixLogo.svg;
  // holder perks (set by credits.js): no watermark for any holder tier, premium finishes from 2M $OUTPIX
  function noMark(){return !!(window.outpixPerks&&window.outpixPerks.noMark)}
  function premOK(){return !!(window.outpixPerks&&window.outpixPerks.premium)}
  function freeStyles(){return Object.keys(LOGO_STYLES).filter(function(k){return !LOGO_STYLES[k].premium})}
  document.addEventListener('outpix:perks',function(){var o=document.getElementById('out');if(!o)return;o.querySelectorAll('[data-st]').forEach(function(x){var P=LOGO_STYLES[x.dataset.st]||{};x.classList.toggle('lock',!!P.premium&&!premOK())})});
  function dl(name,blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)}
  var lastSVG='',lastName='outpix-logo',lastPaths=[],lastStyle='chrome';
  // ---------- Launch teaser video (canvas animation, recorded in the browser) ----------
  var VID = { W: 1080, H: 1080, DUR: 7.2, img: null, data: null, raf: 0, busy: false, ratio: 'square' };
  var RATIOS = {
    square: { name: 'Square 1:1', W: 1080, H: 1080, logo: 430, cy0: .45, cy1: .32, tick: .66, tag: .79, pill: 92, tf: 128, tw: 200 },
    portrait: { name: 'Portrait 9:16', W: 1080, H: 1920, logo: 600, cy0: .45, cy1: .375, tick: .6, tag: .69, pill: 240, tf: 150, tw: 150, tgf: 56 },
    landscape: { name: 'Landscape 16:9', W: 1920, H: 1080, logo: 380, cy0: .45, cy1: .31, tick: .655, tag: .79, pill: 74, tf: 116, tw: 640 }
  };
  var ACC = { chrome: '#e9e9ef', gold: '#f3cf6b', green: '#5dff86', glass: '#dfe7ff', neon: '#5dff9a', flat: '#f6f6f8', print: '#efdfc2', forest: '#5dd39e', navy: '#8fa8ff', outline: '#e2c492', holo: '#c8b8ff', obsidian: '#c9b8ff', aura: '#ffb38a' };
  function vEase(x) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3) }
  function vSeg(t, a, b) { return Math.min(1, Math.max(0, (t - a) / (b - a))) }
  function vLoadLogo(svg, cb) {
    if ((useMine && customLogo) || showingAi()) { if (useMine && customLogo) { VID.img = customLogo.img; cb && cb(); return } return curLogoImg(function (im) { VID.img = im; cb && cb() }) }
    var u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), im = new Image();
    im.onload = function () { VID.img = im; cb && cb() }; im.onerror = function () { VID.img = null; cb && cb() }; im.src = u;
  }
  function vWrap(ctx, text, maxW) {
    var words = String(text || '').split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w } else cur = t });
    if (cur) lines.push(cur);
    if (lines.length === 2) { // balance two lines so no single word is left alone
      var best = null; for (var i = 1; i < words.length; i++) { var a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (m <= maxW && (!best || m < best[0])) best = [m, a, b] }
      if (best) lines = [best[1], best[2]];
    }
    return lines.slice(0, 3);
  }
  function tReveal(ctx, t, E) {
    var R = E.R, W = E.W, H = E.H, d = E.d, acc = E.acc;
    // background
    var g = ctx.createRadialGradient(W * .5, H * .38, 40, W * .5, H * .45, W * .85);
    g.addColorStop(0, '#1b1b20'); g.addColorStop(.55, '#0b0b0d'); g.addColorStop(1, '#030304');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // dotted grid
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (var y = 30; y < H; y += 36) for (var x = 30; x < W; x += 36) ctx.fillRect(x, y, 2, 2);
    // global fade
    var fin = vEase(vSeg(t, 0, .5)), fout = 1 - vSeg(t, VID.DUR - .6, VID.DUR);
    ctx.globalAlpha = fin * fout;
    // logo
    var a = vEase(vSeg(t, .15, 1.3)), settle = vEase(vSeg(t, 1.3, 2.6));
    var size = R.logo * (.55 + .45 * a) * (1 - .22 * settle), cx = W / 2, cy = H * (R.cy0 - (R.cy0 - R.cy1) * settle);
    if (VID.img) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((1 - a) * -0.9 + Math.sin(t * 1.2) * .02);
      vHalo(ctx, 0, 0, size * .75, acc, a); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 40 * a; ctx.shadowOffsetY = 16 * a; ctx.globalAlpha *= a;
      ctx.drawImage(VID.img, -size / 2, -size / 2, size, size); ctx.restore();
      ctx.globalAlpha = fin * fout;
      // light sweep across the logo
      var sw = vSeg(t, 1.0, 1.9);
      if (sw > 0 && sw < 1) {
        ctx.save(); vRound(ctx, cx - size * .46, cy - size * .46, size * .92, size * .92, size * .2); ctx.clip();
        var sx = cx - size + sw * size * 2, lg = ctx.createLinearGradient(sx - 90, 0, sx + 90, 0);
        lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.28)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = lg; ctx.fillRect(cx - size / 2, cy - size / 2, size, size); ctx.restore();
      }
    }
    // ticker + name
    var tk = String((curName(d).ticker) || 'TOKEN').replace(/^\$/, '').toUpperCase();
    var nm = curName(d).name || '';
    var k1 = vEase(vSeg(t, 1.9, 2.7));
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = fin * fout * k1;
    ctx.fillStyle = '#fafafa'; ctx.font = '700 ' + R.tf + 'px Sora, system-ui, sans-serif';
    ctx.fillText('$' + tk, W / 2, H * R.tick + 30 * (1 - k1));
    ctx.globalAlpha = fin * fout * vEase(vSeg(t, 2.3, 3.0));
    ctx.fillStyle = '#8d8d96'; ctx.font = '500 30px "Geist Mono", ui-monospace, monospace';
    ctx.fillText(nm.toUpperCase().split('').join(' '), W / 2, H * R.tick + 58);
    // tagline
    ctx.font = '600 ' + (R.tgf || 46) + 'px Sora, system-ui, sans-serif';
    var lines = vWrap(ctx, E.head, W - R.tw);
    lines.forEach(function (ln, i) {
      var k = vEase(vSeg(t, 3.0 + i * .35, 3.7 + i * .35));
      ctx.globalAlpha = fin * fout * k; ctx.fillStyle = i ? '#a3a3ab' : '#f4f4f6';
      ctx.fillText(ln, W / 2, H * R.tag + i * ((R.tgf || 46) + 12) + 20 * (1 - k));
    });
    // pill
    var kp = vEase(vSeg(t, 4.6, 5.3));
    ctx.globalAlpha = fin * fout * kp;
    ctx.font = '500 26px "Geist Mono", ui-monospace, monospace';
    var label = E.sub, lw = ctx.measureText(label).width + 90, py = H - R.pill;
    ctx.fillStyle = 'rgba(20,20,23,.9)'; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
    vRound(ctx, W / 2 - lw / 2, py - 34, lw, 62, 31); ctx.fill(); ctx.stroke();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(W / 2 - lw / 2 + 34, py - 3, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#e4e4ea'; ctx.textAlign = 'left'; ctx.fillText(label, W / 2 - lw / 2 + 56, py + 6);
    // watermark
    if (!noMark()) { ctx.globalAlpha = fin * fout * .55; ctx.textAlign = 'right'; ctx.fillStyle = '#76767e';
    ctx.font = '500 20px "Geist Mono", ui-monospace, monospace'; ctx.fillText('made with outpix.xyz', W - 40, 52); }
    ctx.globalAlpha = 1; ctx.textAlign = 'center';
  }
  // ---- more video styles ----
  var SORA = 'Sora, system-ui, sans-serif', MONO = '"Geist Mono", ui-monospace, monospace';
  function vRnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
  function vBack(x) { x = Math.min(1, Math.max(0, x)); var c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
  function vLogo(ctx, cx, cy, size, a, rot) { if (!VID.img || a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = size * .08; ctx.shadowOffsetY = size * .035; ctx.drawImage(VID.img, -size / 2, -size / 2, size, size); ctx.restore() }
  function vFit(ctx, text, weight, size, maxW, fam) { ctx.font = weight + ' ' + size + 'px ' + (fam || SORA); var w = ctx.measureText(text).width; if (w > maxW) { size = Math.floor(size * maxW / w); ctx.font = weight + ' ' + size + 'px ' + (fam || SORA) } return size }
  function vPill(ctx, W, y, label, acc, a, light) {
    ctx.save(); ctx.globalAlpha *= a; ctx.font = '500 ' + Math.round(Math.min(W, 1080) * .024) + 'px ' + MONO;
    var fs = Math.round(Math.min(W, 1080) * .024), lw = ctx.measureText(label).width + fs * 3.6, h = fs * 2.4;
    ctx.fillStyle = light ? 'rgba(28,42,82,.08)' : 'rgba(20,20,23,.9)'; ctx.strokeStyle = light ? 'rgba(28,42,82,.5)' : 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
    vRound(ctx, W / 2 - lw / 2, y - h / 2, lw, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(W / 2 - lw / 2 + fs * 1.3, y, fs * .28, 0, 7); ctx.fill();
    ctx.fillStyle = light ? '#1c2a52' : '#e4e4ea'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, W / 2 - lw / 2 + fs * 2.1, y + 1); ctx.restore(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center'
  }
  function vMark(ctx, W, light) { if (noMark()) return; ctx.save(); ctx.globalAlpha *= .55; ctx.textAlign = 'right'; ctx.fillStyle = light ? '#1c2a52' : '#76767e'; ctx.font = '500 20px ' + MONO; ctx.fillText('made with outpix.xyz', W - 40, 52); ctx.restore() }
  function vHead(ctx, E, y, maxW, size, col, col2, t0, t) {
    ctx.font = '600 ' + size + 'px ' + SORA; var lines = vWrap(ctx, E.head, maxW);
    lines.forEach(function (ln, i) { var k = vEase(vSeg(t, t0 + i * .3, t0 + .6 + i * .3)); ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = i ? col2 : col; ctx.fillText(ln, E.W / 2, y + i * size * 1.22 + 18 * (1 - k)); ctx.restore() });
  }
  // Kinetic: the headline slams in word by word, then the logo
  function tKinetic(ctx, t, E) {
    var W = E.W, H = E.H, S = Math.min(W, H);
    ctx.fillStyle = '#050506'; ctx.fillRect(0, 0, W, H);
    var words = E.head.split(/\s+/).filter(Boolean).slice(0, 7), step = .42, end = .2 + words.length * step;
    if (t < end + .1) {
      ctx.save(); ctx.globalAlpha = .07; ctx.strokeStyle = E.acc; ctx.lineWidth = S * .05;
      for (var i = -6; i < 12; i++) { var o = (t * 220) % (S * .16); ctx.beginPath(); ctx.moveTo(i * S * .16 + o, -50); ctx.lineTo(i * S * .16 + o - H * .6, H + 50); ctx.stroke() } ctx.restore();
      var wi = Math.min(words.length - 1, Math.floor((t - .2) / step));
      if (t >= .2) { var lt = (t - .2 - wi * step) / step, k = vEase(lt * 2.2), sc = 1.5 - .5 * k, sh = (1 - k) * S * .012;
        ctx.save(); ctx.translate(W / 2 + (vRnd(wi + t) - .5) * sh, H / 2 + (vRnd(wi + t * 2) - .5) * sh); ctx.scale(sc, sc);
        var fs = vFit(ctx, words[wi].toUpperCase(), '800', S * .22, W * .86 / 1.0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = wi === words.length - 1 ? E.acc : '#fafafa'; ctx.globalAlpha = Math.min(1, k * 1.5); ctx.fillText(words[wi].toUpperCase(), 0, 0); ctx.restore(); ctx.textBaseline = 'alphabetic' }
    }
    if (t > end) {
      var fl = 1 - vSeg(t, end, end + .25); if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + fl * .85 + ')'; ctx.fillRect(0, 0, W, H) }
      var k2 = vBack(vSeg(t, end, end + .6)); vLogo(ctx, W / 2, H * .4, S * .4 * k2, vSeg(t, end, end + .2));
      var k3 = vEase(vSeg(t, end + .3, end + .9)); ctx.globalAlpha = k3; ctx.textAlign = 'center'; vFit(ctx, '$' + E.tk, '700', S * .12, W * .8); ctx.fillStyle = '#fafafa'; ctx.fillText('$' + E.tk, W / 2, H * .4 + S * .32);
      ctx.globalAlpha = vEase(vSeg(t, end + .6, end + 1.1)); ctx.font = '500 ' + Math.round(S * .028) + 'px ' + MONO; ctx.fillStyle = '#8d8d96'; ctx.fillText(E.nm.toUpperCase(), W / 2, H * .4 + S * .32 + S * .06);
      ctx.globalAlpha = 1; vPill(ctx, W, H - S * .09, E.sub, E.acc, vEase(vSeg(t, end + .9, end + 1.4)));
    }
    vMark(ctx, W);
  }
  // Glitch: RGB split, slices and scanlines
  function tGlitch(ctx, t, E) {
    var W = E.W, H = E.H, S = Math.min(W, H), fr = Math.floor(t * 30);
    ctx.fillStyle = '#06060a'; ctx.fillRect(0, 0, W, H);
    var burst = (t < 1.4) || (t > 3.4 && t < 3.7) || (t > 5.2 && t < 5.45), amt = burst ? (t < 1.4 ? 1 - t / 1.4 : .7) : 0;
    var cy = H * .4, size = S * .42;
    if (VID.img) {
      var a = vSeg(t, .1, .5);
      ctx.save(); ctx.globalAlpha = a * .7; ctx.globalCompositeOperation = 'lighter';
      [[-1, 'rgba(255,40,90,1)'], [1, 'rgba(40,220,255,1)']].forEach(function (c) { ctx.save(); ctx.translate(c[0] * (6 + 40 * amt), 0); ctx.globalAlpha = a * .5; ctx.drawImage(VID.img, W / 2 - size / 2, cy - size / 2, size, size); ctx.restore() });
      ctx.restore(); vLogo(ctx, W / 2, cy, size, a);
      if (amt > 0) for (var i = 0; i < 7; i++) { var sy = vRnd(fr * 7 + i) * size, sh = 6 + vRnd(fr + i * 3) * 26, off = (vRnd(fr * 3 + i) - .5) * 120 * amt;
        try { ctx.drawImage(ctx.canvas, W / 2 - size / 2, cy - size / 2 + sy, size, sh, W / 2 - size / 2 + off, cy - size / 2 + sy, size, sh) } catch (e) {} }
    }
    var k = vEase(vSeg(t, 1.2, 1.8)); ctx.textAlign = 'center'; var fs = vFit(ctx, '$' + E.tk, '800', S * .13, W * .84); var ty = cy + size / 2 + fs * 1.1;
    ctx.save(); ctx.globalAlpha = k; ctx.globalCompositeOperation = 'lighter'; var j = 4 + 14 * amt;
    ctx.fillStyle = 'rgba(255,40,90,.85)'; ctx.fillText('$' + E.tk, W / 2 - j, ty); ctx.fillStyle = 'rgba(40,220,255,.85)'; ctx.fillText('$' + E.tk, W / 2 + j, ty); ctx.restore();
    ctx.globalAlpha = k; ctx.fillStyle = '#ffffff'; ctx.fillText('$' + E.tk, W / 2, ty); ctx.globalAlpha = 1;
    vHead(ctx, E, ty + S * .09, W * .8, Math.round(S * .042), '#f4f4f6', '#a3a3ab', 2.2, t);
    vPill(ctx, W, H - S * .09, E.sub, E.acc, vEase(vSeg(t, 3.8, 4.4)));
    ctx.fillStyle = 'rgba(0,0,0,.22)'; for (var y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
    if (burst && vRnd(fr) > .5) { ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(0, vRnd(fr + 9) * H, W, 20 + vRnd(fr + 4) * 80) }
    vMark(ctx, W);
  }
  // Poster: retro print on cream paper
  function tPoster(ctx, t, E) {
    var W = E.W, H = E.H, S = Math.min(W, H), ink = '#1c2a52', red = '#c2402f';
    ctx.fillStyle = '#efdfc2'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(28,42,82,.07)'; var gs = S * .03; for (var y = gs / 2; y < H; y += gs) for (var x = gs / 2; x < W; x += gs) { var r = gs * .22 * (.4 + .6 * (y / H)); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
    var fk = vEase(vSeg(t, .1, .8)); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.globalAlpha = fk; var m = S * .05; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m); ctx.lineWidth = 1.5; ctx.strokeRect(m + 12, m + 12, W - 2 * m - 24, H - 2 * m - 24); ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.fillStyle = ink; ctx.globalAlpha = vEase(vSeg(t, .3, .8)); ctx.font = '500 ' + Math.round(S * .026) + 'px ' + MONO; ctx.fillText(E.nm.toUpperCase().split('').join(' '), W / 2, m + S * .072); ctx.globalAlpha = 1;
    var sk = vSeg(t, .6, 1.1), sc = 1.7 - .7 * vEase(sk), shake = sk > .8 && sk < 1 ? (vRnd(t * 99) - .5) * 10 : 0;
    var py = H * .4 - S * .04; vLogo(ctx, W / 2 + shake, py, S * .36 * sc, Math.min(1, sk * 2));
    var tk = vEase(vSeg(t, 1.4, 2)); ctx.globalAlpha = tk; ctx.fillStyle = ink; vFit(ctx, '$' + E.tk, '800', S * .14, W * .8); ctx.fillText('$' + E.tk, W / 2, py + S * .3); ctx.globalAlpha = 1;
    vHead(ctx, E, py + S * .39, W * .74, Math.round(S * .04), ink, 'rgba(28,42,82,.7)', 2.2, t);
    var stk = vBack(vSeg(t, 3.6, 4.1)); if (stk > 0) { ctx.save(); ctx.translate(W / 2, H - m - S * .075); ctx.rotate(-.06); ctx.scale(stk, stk); ctx.font = '700 ' + Math.round(S * .028) + 'px ' + MONO; var lab = E.sub, w = ctx.measureText(lab).width + 40; ctx.strokeStyle = red; ctx.lineWidth = 4; ctx.strokeRect(-w / 2, -S * .035, w, S * .07); ctx.fillStyle = red; ctx.textBaseline = 'middle'; ctx.fillText(lab, 0, 2); ctx.restore(); ctx.textBaseline = 'alphabetic' }
    vMark(ctx, W, true);
  }
  // Countdown: 3, 2, 1, then the reveal
  function tCountdown(ctx, t, E) {
    var W = E.W, H = E.H, S = Math.min(W, H);
    var g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, S * .8); g.addColorStop(0, '#16161b'); g.addColorStop(1, '#030304'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (t < 2.4) { var n = 3 - Math.floor(t / .8), lt = (t % .8) / .8;
      ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = S * .012; ctx.beginPath(); ctx.arc(W / 2, H / 2, S * .26, 0, 7); ctx.stroke();
      ctx.strokeStyle = E.acc; ctx.beginPath(); ctx.arc(W / 2, H / 2, S * .26, -Math.PI / 2, -Math.PI / 2 + lt * Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.translate(W / 2, H / 2); var sc = 1.25 - .25 * vEase(lt * 2.5); ctx.scale(sc, sc); ctx.globalAlpha = 1 - vSeg(lt, .8, 1); ctx.font = '800 ' + Math.round(S * .3) + 'px ' + SORA; ctx.fillStyle = '#fafafa'; ctx.fillText(String(n), 0, S * .02); ctx.restore();
      ctx.font = '500 ' + Math.round(S * .026) + 'px ' + MONO; ctx.fillStyle = '#8d8d96'; ctx.fillText('$' + E.tk + ' IN', W / 2, H / 2 - S * .36);
    } else {
      var k = vSeg(t, 2.4, 3); var fl = 1 - vSeg(t, 2.4, 2.65); if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + fl + ')'; ctx.fillRect(0, 0, W, H) }
      ctx.save(); ctx.translate(W / 2, H * .4); ctx.rotate(t * .25); ctx.globalAlpha = .12 * vEase(k); ctx.fillStyle = E.acc;
      for (var i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(S, -S * .07); ctx.lineTo(S, S * .07); ctx.closePath(); ctx.fill() } ctx.restore();
      vLogo(ctx, W / 2, H * .4, S * .42 * vBack(k), Math.min(1, k * 3));
      ctx.textBaseline = 'alphabetic'; var k2 = vEase(vSeg(t, 2.9, 3.5)); ctx.globalAlpha = k2; vFit(ctx, '$' + E.tk, '800', S * .13, W * .84); ctx.fillStyle = '#fafafa'; ctx.fillText('$' + E.tk, W / 2, H * .4 + S * .33); ctx.globalAlpha = 1;
      vHead(ctx, E, H * .4 + S * .42, W * .8, Math.round(S * .04), '#f4f4f6', '#a3a3ab', 3.4, t);
      vPill(ctx, W, H - S * .09, E.sub, E.acc, vEase(vSeg(t, 4.4, 5)));
    }
    ctx.textBaseline = 'alphabetic'; vMark(ctx, W);
  }
  // Market: candles rising and a scrolling ticker tape
  function tMarket(ctx, t, E) {
    var W = E.W, H = E.H, S = Math.min(W, H), up = '#3ddc84', dn = '#e5484d';
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#050a07'); g.addColorStop(1, '#0a1a10'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var cw = S * .04, base = H * .9, n = Math.ceil(W / (cw * 1.6)) + 2, scroll = (t * cw * 1.2) % (cw * 1.6), grow = vEase(vSeg(t, 0, 2.5));
    ctx.globalAlpha = .55; for (var i = 0; i < n; i++) { var id = i + Math.floor(t * 1.2 / 1.6 * 0) , x = i * cw * 1.6 - scroll, trend = i / n, h = (S * .08 + trend * S * .32 + vRnd(i) * S * .08) * grow, isUp = vRnd(i + 5) > .25;
      ctx.fillStyle = isUp ? up : dn; ctx.fillRect(x, base - h, cw, h * (isUp ? 1 : .6)); ctx.fillRect(x + cw / 2 - 1.5, base - h - S * .03, 3, h + S * .05) } ctx.globalAlpha = 1;
    var vg = ctx.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(5,10,7,.95)'); vg.addColorStop(.55, 'rgba(5,10,7,.55)'); vg.addColorStop(1, 'rgba(5,10,7,.2)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    function tape(y, dir, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(61,220,132,.12)'; ctx.fillRect(0, y - S * .03, W, S * .06); ctx.font = '600 ' + Math.round(S * .026) + 'px ' + MONO; ctx.fillStyle = up; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      var unit = '\u25B2 $' + E.tk + '   \u2605   ' + E.nm.toUpperCase() + '   \u2605   ', uw = ctx.measureText(unit).width, off = (t * S * .12 * dir) % uw; for (var x = -uw + off; x < W + uw; x += uw) ctx.fillText(unit, x, y); ctx.restore(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic' }
    tape(S * .07, 1, vEase(vSeg(t, .2, .8)));
    var k = vBack(vSeg(t, .8, 1.4)); vLogo(ctx, W / 2, H * .38, S * .38 * k, Math.min(1, vSeg(t, .8, 1) * 2));
    var k2 = vEase(vSeg(t, 1.5, 2.1)); ctx.globalAlpha = k2; vFit(ctx, '$' + E.tk, '800', S * .13, W * .84); ctx.fillStyle = '#fafafa'; ctx.fillText('$' + E.tk, W / 2, H * .38 + S * .31);
    ctx.globalAlpha = 1;
    vHead(ctx, E, H * .38 + S * .4, W * .8, Math.round(S * .04), '#f4f4f6', '#9fb8a8', 2.4, t);
    vPill(ctx, W, H - S * .1, E.sub, up, vEase(vSeg(t, 3.8, 4.4)));
    vMark(ctx, W);
  }
  // Orbit: rings and particles around the logo
  function tOrbit(ctx, t, E) {
    var W = E.W, H = E.H, S = Math.min(W, H), cx = W / 2, cy = H * .4;
    var g = ctx.createRadialGradient(cx, cy, 10, cx, cy, S * .9); g.addColorStop(0, '#121633'); g.addColorStop(.5, '#07081a'); g.addColorStop(1, '#020208'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < 90; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (.15 + .5 * vRnd(i + 2) * (.6 + .4 * Math.sin(t * 2 + i))) + ')'; ctx.fillRect(vRnd(i) * W, vRnd(i + 1) * H, 2, 2) }
    var a = vEase(vSeg(t, .2, 1.2));
    [[.36, .14, .5, 1], [.44, .2, -.35, .7]].forEach(function (r, j) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.35 + j * .7); ctx.globalAlpha = a * .5; ctx.strokeStyle = E.acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, S * r[0], S * r[1], 0, 0, 7); ctx.stroke();
      for (var p = 0; p < 3; p++) { var ang = t * r[2] * 2 + p * 2.1; ctx.globalAlpha = a; ctx.fillStyle = j ? '#fff' : E.acc; ctx.beginPath(); ctx.arc(Math.cos(ang) * S * r[0], Math.sin(ang) * S * r[1], S * .008 * r[3] + 2, 0, 7); ctx.fill() } ctx.restore() });
    var pulse = 1 + .03 * Math.sin(t * 3); vHalo(ctx, cx, cy, S * .32, E.acc, a); vLogo(ctx, cx, cy, S * .36 * vBack(vSeg(t, .3, 1.1)) * pulse, a);
    var k = vEase(vSeg(t, 1.5, 2.3)); ctx.globalAlpha = k; ctx.textAlign = 'center'; var sp = (1 - k) * S * .02; var fs = vFit(ctx, '$' + E.tk, '700', S * .12, W * .84); ctx.fillStyle = '#fafafa';
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = sp + 'px'; ctx.fillText('$' + E.tk, cx, cy + S * .34); if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px'; ctx.globalAlpha = 1;
    vHead(ctx, E, cy + S * .43, W * .8, Math.round(S * .04), '#f4f4f6', '#a3a8c9', 2.4, t);
    vPill(ctx, W, H - S * .09, E.sub, E.acc, vEase(vSeg(t, 3.8, 4.4)));
    vMark(ctx, W);
  }
  var VTPL = { reveal: ['Reveal', tReveal], kinetic: ['Kinetic', tKinetic], glitch: ['Glitch', tGlitch], poster: ['Poster', tPoster], countdown: ['Countdown', tCountdown], market: ['Market', tMarket], orbit: ['Orbit', tOrbit] };
  VID.tpl = 'reveal'; VID.head = ''; VID.sub = '';
  function vDraw(ctx, t) {
    var R = RATIOS[VID.ratio] || RATIOS.square, d = VID.data || {}, n = curName(d);
    var E = { R: R, W: R.W, H: R.H, d: d, acc: ACC[lastStyle] || '#fff', tk: String(n.ticker || 'TOKEN').replace(/^\$/, '').toUpperCase(), nm: n.name || '',
      head: (VID.head || d.tagline || '').trim(), sub: (VID.sub || 'Launching on Pons · Robinhood Chain').trim().toUpperCase() };
    ctx.save(); ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    (VTPL[VID.tpl] || VTPL.reveal)[1](ctx, t, E);
    ctx.restore();
    var fo = vSeg(t, VID.DUR - .5, VID.DUR), fi = 1 - vSeg(t, 0, .25);
    if (VID.tpl !== 'reveal' && (fo > 0 || fi > 0)) { ctx.fillStyle = 'rgba(0,0,0,' + Math.max(fo, fi) + ')'; ctx.fillRect(0, 0, R.W, R.H) }
  }
  function vHalo(c, x, y, r, col, k) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalAlpha *= .16 * (k == null ? 1 : k); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore() }
  function vRound(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }
  function vPlay(cv, onEnd) {
    cancelAnimationFrame(VID.raf); var ctx = cv.getContext('2d'), t0 = performance.now();
    (function f(n) { var t = (n - t0) / 1000; vDraw(ctx, Math.min(t, VID.DUR)); if (t < VID.DUR) VID.raf = requestAnimationFrame(f); else onEnd && onEnd() })(t0);
  }
  function vRecord(cv, btn) {
    if (VID.busy) return;
    if (!cv.captureStream || !window.MediaRecorder) { toast('Video export is not supported in this browser.'); return }
    var types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = types.find(function (x) { return MediaRecorder.isTypeSupported(x) }) || '';
    var rec, chunks = [];
    try { rec = new MediaRecorder(cv.captureStream(30), type ? { mimeType: type, videoBitsPerSecond: 8e6 } : undefined) } catch (e) { toast('Video export failed.'); return }
    VID.busy = true; var old = btn.textContent; btn.textContent = 'Recording…';
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data) };
    rec.onstop = function () {
      VID.busy = false; btn.textContent = old;
      var mime = (rec.mimeType || type || 'video/webm'), ext = mime.indexOf('mp4') > -1 ? 'mp4' : 'webm';
      dl(lastName + '-teaser-' + VID.ratio + '.' + ext, new Blob(chunks, { type: mime.split(';')[0] }));
      if (ext === 'webm') toast('Saved as WebM. Convert it to MP4 before posting on X.');
    };
    rec.start(200); vPlay(cv, function () { setTimeout(function () { rec.stop() }, 150) });
  }
  // hand the logo, name and ticker over to the Video Studio
  out.addEventListener('click', function (e) {
    if (!e.target.closest('[data-vs]')) return; var n = curName(VID.data || {}), o = { name: n.name || '', ticker: String(n.ticker || '').replace(/^\$/, ''), line: (VID.data || {}).tagline || '' };
    try { if (VID.img) { var k = document.createElement('canvas'); k.width = k.height = 640; k.getContext('2d').drawImage(VID.img, 0, 0, 640, 640); o.logo = k.toDataURL('image/png') } } catch (x) {}
    try { sessionStorage.setItem('opx_vs', JSON.stringify(o)) } catch (x) { delete o.logo; try { sessionStorage.setItem('opx_vs', JSON.stringify(o)) } catch (y) {} }
    location.href = 'video';
  });
  function vMount(c) {
    VID.data = c; var cv = out.querySelector('#vcv'); if (!cv) return; vSetRatio(cv, VID.ratio);
    vLoadLogo(lastSVG, function () { (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { vPlay(cv) }) });
  }
  out.addEventListener('click', function (e) {
    var b = e.target.closest('[data-v]'); if (!b) return; var cv = out.querySelector('#vcv'); if (!cv) return;
    if (b.dataset.v === 'play') { if (!VID.busy) vPlay(cv) } else vRecord(cv, b);
  });
  out.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vt]'); if (!b || VID.busy) return; VID.tpl = b.dataset.vt;
    out.querySelectorAll('[data-vt]').forEach(function (x) { x.classList.toggle('on', x === b) }); var cv = out.querySelector('#vcv'); if (cv) vPlay(cv);
  });
  var vTxtT; out.addEventListener('input', function (e) {
    if (e.target.id !== 'vhead' && e.target.id !== 'vsub') return; VID[e.target.id === 'vhead' ? 'head' : 'sub'] = e.target.value;
    clearTimeout(vTxtT); vTxtT = setTimeout(function () { var cv = out.querySelector('#vcv'); if (cv && !VID.busy) vPlay(cv) }, 500);
  });
  function vSetRatio(cv, r) { var R = RATIOS[r]; if (!R) return; VID.ratio = r; cv.width = R.W; cv.height = R.H; cv.className = 'r-' + r; var l = out.querySelector('.vid .lbl'); if (l) l.textContent = 'Launch video \u00b7 7s \u00b7 ' + R.W + '\u00d7' + R.H }
  out.addEventListener('click', function (e) {
    var b = e.target.closest('[data-r]'); if (!b || VID.busy) return; var cv = out.querySelector('#vcv'); if (!cv) return;
    vSetRatio(cv, b.dataset.r); out.querySelectorAll('[data-r]').forEach(function (x) { x.classList.toggle('on', x === b) }); vPlay(cv);
  });
  out.addEventListener('click',function(e){var st=e.target.closest('[data-st]');if(st&&(LOGO_STYLES[st.dataset.st]||{}).premium&&!premOK()){var tt=document.getElementById('toast');if(tt){tt.textContent='Holder finish: hold 2M+ $OUTPIX and link your wallet to unlock';tt.classList.add('on');clearTimeout(tt._h);tt._h=setTimeout(function(){tt.classList.remove('on')},2800)}return}if(st&&lastPaths.length){lastStyle=st.dataset.st;lastSVG=vecSVG();var lw=out.querySelector('.lwrap');if(lw&&kitData)lw.outerHTML=lopts(kitData);out.querySelector('.lgart').innerHTML=lastSVG;out.querySelectorAll('[data-st]').forEach(function(x){x.classList.toggle('on',x===st)});var cv=out.querySelector('#vcv');if(cv)vLoadLogo(lastSVG,function(){if(!VID.busy)vPlay(cv)});kitDraw();postDraw();memeRenderAll();return}
    var b=e.target.closest('[data-dl]');if(!b||!lastSVG)return;
    if(b.dataset.dl==='svg'){dl(lastName+'-'+lastStyle+'.svg',new Blob([lastSVG],{type:'image/svg+xml'}));return}
    var img=new Image(),u=URL.createObjectURL(new Blob([lastSVG],{type:'image/svg+xml'}));
    img.onload=function(){var c=document.createElement('canvas');c.width=c.height=1024;c.getContext('2d').drawImage(img,0,0,1024,1024);URL.revokeObjectURL(u);c.toBlob(function(bl){dl(lastName+'-'+lastStyle+'.png',bl)},'image/png')};img.src=u;});
  var lastMascot='',lastMascotUrl='',mBusy=false;
  function mShow(html){var m=out.querySelector('#mimg');if(m)m.innerHTML=html}
  async function mGo(){
    if(mBusy||!lastMascot)return;
    var A=window.outpixAuth;if(!A||!A.ready){toast('Loading login, try again in a second.');return}
    if(!A.authenticated){A.login();return}
    mBusy=true;mShow('<div class="mload sk2"><span>Painting your mascot\u2026</span></div>');
    try{
      var token=await A.getToken();
      var r=await fetch('/api/mascot',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({prompt:lastMascot})});
      var d=await r.json().catch(function(){return{}});
      if(!r.ok){if(d.code==='no_credits'&&window.outpixCredits)window.outpixCredits.show();throw new Error(d.error||'Mascot generation failed. Try again.')}
      if(window.outpixCredits)window.outpixCredits.refresh();
      lastMascotUrl=d.url;
      setTimeout(postDraw,50);
      mShow('<img src="'+esc(d.url)+'" alt="Generated mascot"><div class="mact"><button class="cpy" data-m="dl">Download PNG</button><button class="cpy" data-m="go">Regenerate</button><span class="hint">'+(typeof d.left==='number'?d.left+' left today':'')+'</span></div>');
    }catch(e){mShow('<div class="mph"><b>'+esc(e.message)+'</b><button class="btn btn-o btn-sm" data-m="go">Try again</button></div>')}
    mBusy=false;
  }
  out.addEventListener('click',function(e){var b=e.target.closest('[data-m]');if(!b)return;
    if(b.dataset.m==='go')return mGo();
    if(b.dataset.m==='dl'&&lastMascotUrl){fetch(lastMascotUrl).then(function(r){return r.blob()}).then(function(bl){dl(lastName+'-mascot.png',bl)}).catch(function(){window.open(lastMascotUrl,'_blank','noopener')})}
  });
  // ---------- your own logo (stays in the browser) ----------
  var customLogo=null,useMine=false,kitData=null,logoPick=0,namePick=0,aiLogo=null,aiLogos={1:null,2:null},bgColor='',stickerImgs=null;
  function pathsFor(c,k){return (c&&c.logo_paths)||[]}
  // ---------- pixel art concept A: a 16x16 grid with an automatic black outline ----------
  var PXBGS=['#f39a4a','#5b6fa8','#7cc4e8','#8fdcb0','#b9a7e8','#f2cf4a','#5bb8b0'];
  function artOK(a){return !!(a&&a.palette&&Array.isArray(a.rows)&&a.rows.length===16)}
  function pxBg(c){if(bgColor)return bgColor;var s=String((c&&c.tagline)||'')+String(curName(c||{}).ticker||''),h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return PXBGS[h%PXBGS.length]}
  function pxCells(a){var N=18,g=[];for(var y=0;y<N;y++){g.push([]);for(var x=0;x<N;x++){var ch=(y>0&&y<17&&x>0&&x<17)?a.rows[y-1][x-1]:'.';g[y].push(a.palette[ch]||null)}}
    var o=g.map(function(r){return r.slice()});for(var y2=0;y2<N;y2++)for(var x2=0;x2<N;x2++){if(g[y2][x2])continue;var nb=[[0,1],[1,0],[0,-1],[-1,0]].some(function(d){var yy=y2+d[0],xx=x2+d[1];return yy>=0&&yy<N&&xx>=0&&xx<N&&g[yy][xx]});if(nb)o[y2][x2]='#0e0e10'}return o}
  function pixelSVG(a,c){var g=pxCells(a),bg=pxBg(c),r='',M=window.outpixLogo.meshOf(bg),ms=M?window.outpixLogo.meshSVG(M,'px'+Math.random().toString(36).slice(2,8)):null;for(var y=0;y<18;y++){var x=0;while(x<18){var col=g[y][x];if(!col){x++;continue}var e=x;while(e<18&&g[y][e]===col)e++;r+='<rect x="'+x+'" y="'+y+'" width="'+(e-x)+'" height="1" fill="'+col+'"/>';x=e}}
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs><clipPath id="pxc"><rect width="512" height="512" rx="112"/></clipPath>'+(ms?ms.defs:'')+'</defs><g clip-path="url(#pxc)">'+(ms?ms.art:'<rect width="512" height="512" fill="'+bg+'"/>')+'<g transform="translate(40 40) scale(24)" shape-rendering="crispEdges">'+r+'</g></g></svg>'}
  function pixelPNG(a,c){var cv=document.createElement('canvas');cv.width=cv.height=512;var x=cv.getContext('2d');if(!window.outpixLogo.meshPaint(x,512,pxBg(c))){x.fillStyle=pxBg(c);x.fillRect(0,0,512,512)}var g=pxCells(a);for(var y=0;y<18;y++)for(var xx=0;xx<18;xx++)if(g[y][xx]){x.fillStyle=g[y][xx];x.fillRect(40+xx*24,40+y*24,24,24)}return cv.toDataURL('image/png')}
  function pixA(c){c=c||kitData;return !!(c&&c.logo_kind==='pixel'&&artOK(c.pixel_art))}
  function isPixA(){return !useMine&&logoPick===0&&pixA()}
  function vecSVG(){return pixA()?pixelSVG(kitData.pixel_art,kitData):logoSVG(lastPaths,lastStyle,bgColor)}

  // concept B and the AI render are both image renders; aiLogo always points at the one on screen
  function showingAi(){aiLogo=logoPick>=1?aiLogos[logoPick]:null;return !useMine&&logoPick>=1&&!!(aiLogo&&aiLogo.img)}
  // the image every output uses: your upload, the AI render or the vector concept
  function curLogoImg(cb){
    if(useMine&&customLogo)return cb(customLogo.img);
    if(showingAi()){if(!aiLogo.rounded){var c=document.createElement('canvas'),n=Math.min(aiLogo.img.width,aiLogo.img.height)||1024;c.width=c.height=n;var x=c.getContext('2d');vRound(x,0,0,n,n,n*.22);x.clip();x.drawImage(aiLogo.img,0,0,n,n);aiLogo.rounded=c}return cb(aiLogo.rounded)}
    var im=new Image();im.onload=function(){cb(im)};im.src=URL.createObjectURL(new Blob([lastSVG],{type:'image/svg+xml'}));
  }
  function redrawAll(){
    var a=out.querySelector('.lgart');if(a)a.innerHTML=logoArt();
    var vec=!(useMine&&customLogo)&&!showingAi();out.querySelectorAll('.lbg').forEach(function(x){x.hidden=!vec});out.querySelectorAll('.lstyles').forEach(function(x){x.hidden=!vec||isPixA()});
    out.querySelectorAll('[data-lp]').forEach(function(x){var k=x.dataset.lp;x.classList.toggle('on',useMine?k==='mine':String(logoPick)===k)});
    var cv=out.querySelector('#vcv');if(cv)vLoadLogo(lastSVG,function(){if(!VID.busy)vPlay(cv)});kitDraw();postDraw();memeRenderAll();
  }
  function lopts(c){
    var t=function(k,lab,inner){return '<button class="lopt" data-lp="'+k+'"><span class="lthumb">'+inner+'</span><span>'+lab+'</span></button>'};
    return '<div class="lwrap"><div class="lopts">'+(customLogo?t('mine','Your logo','<img src="'+customLogo.url+'" alt="">'):'')+
      t('0','Concept A',pixA(c)?pixelSVG(c.pixel_art,c):logoSVG(pathsFor(c,0),lastStyle,bgColor))+
      [1,2].map(function(k){var a=aiLogos[k];return t(String(k),k===1?'Concept B':'AI render',a&&a.url?'<img src="'+a.url+'" alt="">':'<i class="lspin">'+(a&&a.err?'\u2715':'')+'</i>')}).join('')+'</div>'+
      '<div class="lreroll"><select class="rkind" aria-label="Type for the next render"><option value="">Same type</option>'+[['symbol','Symbol'],['letter','Letter'],['mascot','Mascot'],['3d','3D'],['emblem','Emblem'],['pixel','Pixel']].map(function(k){return '<option value="'+k[0]+'"'+(REKIND===k[0]?' selected':'')+'>'+k[1]+'</option>'}).join('')+'</select><button class="cpy" data-k="reroll"'+((aiLogos[1]&&!aiLogos[1].url&&!aiLogos[1].err)||(aiLogos[2]&&!aiLogos[2].url&&!aiLogos[2].err)?' disabled':'')+'>\u21bb New render</button></div></div>';
  }
  var BGS=[['','Auto'],['#0b0b0c','Black'],['#f4f4f6','White'],['#0c3b1f','Green'],['#0f2350','Blue'],['#2b1452','Purple'],['#4a2108','Orange']].concat(Object.keys(window.outpixLogo.MESHES).map(function(k){return ['mesh:'+k,window.outpixLogo.MESHES[k].name]}));
  function swBg(v){return /^mesh:/.test(v)?window.outpixLogo.meshCSS(v.slice(5)):(v||'linear-gradient(135deg,#2a2a2f,#070708)')}
  function bgRow(){return '<div class="chips lst lbg"'+(useMine&&customLogo||showingAi()?' hidden':'')+'><span class="lbgl">Background</span>'+BGS.map(function(b){return '<span class="sw'+(bgColor===b[0]?' on':'')+'" data-bg="'+b[0]+'" title="'+b[1]+'" style="background:'+swBg(b[0])+'"></span>'}).join('')+'<label class="sw swc" title="Custom colour"><input type="color" id="bgc" value="'+(/^#/.test(bgColor)?bgColor:'#1a1a1f')+'"></label></div>'}
  function setPaths(){lastPaths=pathsFor(kitData,0);lastSVG=lastPaths.length?vecSVG():''}
  out.addEventListener('click',function(e){var m=e.target.closest('[data-nm]');if(!m)return;var i=+m.dataset.nm;if(i===namePick)return;namePick=i;
    out.querySelectorAll('[data-nm]').forEach(function(x){var on=+x.dataset.nm===i;x.classList.toggle('on',on);var u=x.querySelector('.use');if(u)u.textContent=on?'Using':'Use'});
    var n=curName(kitData||{});lastName='outpix-'+String(n.ticker||'logo').replace(/^\$/,'').toLowerCase();redrawAll();toast('Using '+(n.name||'')+' ($'+String(n.ticker||'').replace(/^\$/,'').toUpperCase()+')')});
  (function(){var tt=document.getElementById('ttick');if(tt)tt.addEventListener('input',function(){var v=tt.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,10);if(v!==tt.value)tt.value=v})})();
  out.addEventListener('click',function(e){var b=e.target.closest('[data-lp]');if(!b)return;var k=b.dataset.lp;
    if(k==='mine'){useMine=true}else{useMine=false;logoPick=+k;var al=aiLogos[logoPick];if(logoPick>=1&&!(al&&al.img)){toast(al&&al.err?al.err:'This logo is still rendering\u2026');logoPick=0}}
    setPaths();redrawAll()});
  out.addEventListener('click',function(e){var b=e.target.closest('[data-bg]');if(!b)return;bgColor=b.dataset.bg;out.querySelectorAll('[data-bg]').forEach(function(x){x.classList.toggle('on',x===b)});setPaths();refreshThumbs();redrawAll()});
  out.addEventListener('input',function(e){if(e.target.id!=='bgc')return;bgColor=e.target.value;out.querySelectorAll('[data-bg]').forEach(function(x){x.classList.remove('on')});setPaths();refreshThumbs();redrawAll()});
  function refreshThumbs(){var w=out.querySelector('.lwrap');if(w&&kitData)w.outerHTML=lopts(kitData);redrawAll();ponsMount()}
  // turns the AI render into true pixel art: snap to a 32x32 grid (most common colour per cell), cut the palette to 16 colours
  function pixelate(img,G,K){G=G||32;K=K||14;var N=1024,c=document.createElement('canvas');c.width=c.height=N;var x=c.getContext('2d',{willReadFrequently:true});var n=Math.min(img.width,img.height);x.drawImage(img,(img.width-n)/2,(img.height-n)/2,n,n,0,0,N,N);
    var D=x.getImageData(0,0,N,N).data,S=N/G,cells=[];
    for(var cy=0;cy<G;cy++)for(var cx=0;cx<G;cx++){var h={},best=null;
      for(var yy=Math.floor(cy*S+S*.15);yy<(cy+1)*S-S*.15;yy+=2)for(var xx=Math.floor(cx*S+S*.15);xx<(cx+1)*S-S*.15;xx+=2){var i=(yy*N+xx)*4,k=(D[i]>>5)+'_'+(D[i+1]>>5)+'_'+(D[i+2]>>5),b=h[k]||(h[k]={n:0,r:0,g:0,b:0});b.n++;b.r+=D[i];b.g+=D[i+1];b.b+=D[i+2];if(!best||b.n>best.n)best=b}
      cells.push([best.r/best.n,best.g/best.n,best.b/best.n])}
    // k-means palette
    var dist=function(a,b){return(a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1])+(a[2]-b[2])*(a[2]-b[2])};
    var P=[cells[Math.floor(cells.length/2)].slice()];while(P.length<K){var far=null,fd=-1;cells.forEach(function(p){var d=1e9;P.forEach(function(m){d=Math.min(d,dist(p,m))});if(d>fd){fd=d;far=p}});if(fd<60)break;P.push(far.slice())}
    var as=new Array(cells.length);for(var it=0;it<8;it++){var sum=P.map(function(){return[0,0,0,0]});
      cells.forEach(function(p,q){var bi=0,bd=1e9;P.forEach(function(m,mi){var d=(p[0]-m[0])*(p[0]-m[0])+(p[1]-m[1])*(p[1]-m[1])+(p[2]-m[2])*(p[2]-m[2]);if(d<bd){bd=d;bi=mi}});as[q]=bi;var s2=sum[bi];s2[0]+=p[0];s2[1]+=p[1];s2[2]+=p[2];s2[3]++});
      P=P.map(function(m,mi){var s2=sum[mi];return s2[3]?[s2[0]/s2[3],s2[1]/s2[3],s2[2]/s2[3]]:m})}
    P=P.map(function(m){var l=.3*m[0]+.59*m[1]+.11*m[2];return l<30?[14,14,16]:m.map(Math.round)});
    // clean stray pixels: a lone cell whose 4 neighbours mostly agree takes their colour
    for(var pass=0;pass<2;pass++){var nx=as.slice();for(var q2=0;q2<as.length;q2++){var gx=q2%G,gy=Math.floor(q2/G),nb=[];if(gx>0)nb.push(as[q2-1]);if(gx<G-1)nb.push(as[q2+1]);if(gy>0)nb.push(as[q2-G]);if(gy<G-1)nb.push(as[q2+G]);
      if(nb.indexOf(as[q2])<0){var cnt={},bk=-1,bn=0;nb.forEach(function(v){cnt[v]=(cnt[v]||0)+1;if(cnt[v]>bn){bn=cnt[v];bk=v}});if(bn>=3||(bn>=2&&nb.length<4))nx[q2]=bk}}as=nx}
    var o=document.createElement('canvas');o.width=o.height=N;var ox=o.getContext('2d');
    cells.forEach(function(p,q){var m=P[as[q]];ox.fillStyle='rgb('+m[0]+','+m[1]+','+m[2]+')';ox.fillRect((q%G)*S,Math.floor(q/G)*S,S+.5,S+.5)});
    return o.toDataURL('image/png')}
  // the finish and colours the studio picked to fit the idea (older launches have none)
  function lookOf(c){var l=(c&&c.logo_look)||{},K=Object.keys(window.outpixLogo.MESHES);return {mesh:K.indexOf(l.mesh)>=0?l.mesh:K[Math.floor(Math.random()*K.length)],finish:freeStyles().indexOf(l.finish)>=0?l.finish:'',picked:K.indexOf(l.mesh)>=0}}
  // the creator can switch type for a new render, so a launch saved as pixel is not stuck with it
  var REKIND='',REFOR='';
  out.addEventListener('change',function(e){if(e.target.classList.contains('rkind'))REKIND=e.target.value});
  async function loadAiLogo(c,id,slot,reroll){
    if(REFOR!==id){REFOR=id;REKIND=''}
    if(!slot){loadAiLogo(c,id,1);aiLogos[2]={};return setTimeout(function(){if(currentId===id)loadAiLogo(c,id,2)},2600)}
    var set=function(v){aiLogos[slot]=v;showingAi()};
    set({});var A=window.outpixAuth,prompt=slot===1?(c.logo_image_prompt_b||c.logo_image_prompt):c.logo_image_prompt,kind=(reroll&&REKIND)||(slot===1?(c.logo_kind_b||c.logo_kind||'symbol'):(c.logo_kind||'symbol'));
    if(!prompt||!A||!A.authenticated){set({err:prompt?'Sign in to see this logo.':'Image logos are not available for this launch.'});return refreshThumbs()}
    try{var token=await A.getToken();var r=await fetch('/api/logo',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({prompt:prompt,kind:kind,letter:String(curName(c).ticker||'').replace(/^\$/,''),mesh:reroll?'any':slot===1?lookOf(c).mesh:'',slot:slot})});var d=await r.json().catch(function(){return{}});
      if(currentId!==id)return;if(!r.ok)throw new Error(d.error||'Render failed.');
      var im=new Image();im.crossOrigin='anonymous';im.onload=function(){if(currentId!==id)return;
        if(kind==='pixel'){try{var px=pixelate(im);var pi=new Image();pi.onload=function(){if(currentId!==id)return;set({url:px,img:pi});if(logoPick===0&&!useMine&&c.logo_kind==='pixel'&&!pixA(c)){logoPick=slot;setPaths()}refreshThumbs()};pi.src=px;return}catch(e){}}
        set({url:d.url,img:im});refreshThumbs()};im.onerror=function(){set({err:'Render failed.'});refreshThumbs()};im.src=d.url;
    }catch(err){if(currentId===id){set({err:err.message});refreshThumbs()}}
  }
  function logoArt(){return useMine&&customLogo?'<img class="mine" src="'+customLogo.url+'" alt="Your logo">':showingAi()?'<img class="mine" src="'+aiLogo.url+'" alt="AI logo">':lastSVG}
  var upEl=$('#up'),upf=$('#upf'),upd=$('#upd');
  function setUpload(file){
    if(!file)return;
    if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)){toast('Use a PNG, JPG, WebP or SVG image.');return}
    if(file.size>5*1024*1024){toast('That image is over 5 MB.');return}
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){customLogo={img:im,url:url,name:file.name};useMine=true;
      $('#upimg').src=url;$('#upn').textContent=file.name;upd.hidden=false;upEl.hidden=true;toast('Logo added');refreshLogo()};
    im.onerror=function(){toast('Could not read that image.')};im.src=url;
  }
  if(upf){upf.addEventListener('change',function(){setUpload(upf.files[0]);upf.value=''});
    ['dragover','dragenter'].forEach(function(ev){upEl.addEventListener(ev,function(e){e.preventDefault();upEl.classList.add('drag')})});
    ['dragleave','drop'].forEach(function(ev){upEl.addEventListener(ev,function(e){e.preventDefault();upEl.classList.remove('drag')})});
    upEl.addEventListener('drop',function(e){setUpload(e.dataTransfer.files[0])});
    $('#uprm').addEventListener('click',function(){customLogo=null;useMine=false;upd.hidden=true;upEl.hidden=false;refreshLogo()});}
  function refreshLogo(){if(kitData&&lastSVG)render(kitData,currentId)}
  out.addEventListener('click',function(e){var b=e.target.closest('[data-ls]');if(!b)return;useMine=b.dataset.ls==='mine';
    out.querySelector('.lgart').innerHTML=logoArt();out.querySelectorAll('[data-ls]').forEach(function(x){x.classList.toggle('on',x===b)});
    var st=out.querySelector('.lstyles');if(st)st.hidden=useMine;
    var cv=out.querySelector('#vcv');if(cv)vLoadLogo(lastSVG,function(){if(!VID.busy)vPlay(cv)});kitDraw();postDraw()});

  // ---------- launch kit: X banner, PFP, Telegram stickers ----------
  var STICK=['GM','LFG','WAGMI','HODL','$TICKER','TO THE MOON'];
  function kitHTML(){
    return '<div class="ob wide kit"><div class="oh"><span class="lbl">Launch kit \u00b7 banner, PFP, stickers</span><span class="dls"><button class="cpy" data-k="all">Download all (.zip)</button></span></div>'+
      '<div class="kgrid"><div class="kb"><canvas id="kban" width="1500" height="500"></canvas><div class="krow"><span>X banner \u00b7 1500\u00d7500</span><button class="cpy" data-k="ban">PNG</button></div></div>'+
      '<div class="kp"><canvas id="kpfp" width="400" height="400"></canvas><div class="krow"><span>PFP \u00b7 400\u00d7400</span><button class="cpy" data-k="pfp">PNG</button></div></div></div>'+
      '<div class="kshd"><span class="lbl" style="margin:0">Telegram stickers \u00b7 512\u00d7512</span><button class="cpy" data-k="ai">'+(stickerImgs?'Remake AI stickers':'Make AI stickers from mascot')+'</button></div><div class="kst">'+STICK.map(function(_,i){return '<div class="ks"><canvas data-si="'+i+'" width="512" height="512"></canvas></div>'}).join('')+'</div></div>';
  }
  function kitLogo(cb){curLogoImg(cb)}

  function kTick(){var d=kitData||{};return String(curName(d).ticker||'TOKEN').replace(/^\$/,'').toUpperCase()}
  function kName(){var d=kitData||{};return curName(d).name||''}
  function curName(d){var n=(d&&d.names)||[];return n[namePick]||n[0]||{}}
  function fitImg(ctx,im,cx,cy,box){var r=Math.min(box/im.width,box/im.height),w=im.width*r,h=im.height*r;ctx.drawImage(im,cx-w/2,cy-h/2,w,h)}
  function kBg(ctx,W,H){var g=ctx.createRadialGradient(W*.7,H*.4,20,W*.6,H*.5,W*.8);g.addColorStop(0,'#202026');g.addColorStop(.6,'#0b0b0d');g.addColorStop(1,'#040405');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,255,255,.05)';for(var y=24;y<H;y+=30)for(var x=24;x<W;x+=30)ctx.fillRect(x,y,2,2)}
  function kitDraw(){
    var ban=out.querySelector('#kban');if(!ban)return;
    kitLogo(function(im){
      var acc=useMine&&customLogo?'#5dff9a':(ACC[lastStyle]||'#fff'),tk=kTick(),nm=kName(),tag=(kitData&&kitData.tagline)||'';
      // banner: content sits right of the corner X covers with the profile photo
      var c=ban.getContext('2d'),W=1500,H=500;kBg(c,W,H);
      vHalo(c,1230,250,260,acc);c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=35;c.shadowOffsetY=12;fitImg(c,im,1230,250,300);c.restore();
      c.textAlign='left';c.fillStyle='#fafafa';c.font='600 104px Sora, system-ui, sans-serif';c.fillText('$'+tk,480,232);
      c.fillStyle='#8d8d96';c.font='500 26px "Geist Mono", ui-monospace, monospace';c.fillText(nm.toUpperCase(),484,282);
      c.fillStyle='#d6d6dc';c.font='500 34px Sora, system-ui, sans-serif';var tl=vWrap(c,tag,620);tl.slice(0,2).forEach(function(l,i){c.fillText(l,482,346+i*44)});
      c.font='500 20px "Geist Mono", ui-monospace, monospace';var lab='LAUNCHING ON PONS \u00b7 ROBINHOOD CHAIN',lw=c.measureText(lab).width+64;
      c.fillStyle='rgba(20,20,23,.9)';c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=2;vRound(c,480,52,lw,46,23);c.fill();c.stroke();
      c.fillStyle=acc;c.beginPath();c.arc(504,75,6,0,7);c.fill();c.fillStyle='#e4e4ea';c.fillText(lab,520,82);
      var p=out.querySelector('#kpfp').getContext('2d');kBg(p,400,400);p.save();p.shadowColor='rgba(0,0,0,.55)';p.shadowBlur=21;p.shadowOffsetY=8;fitImg(p,im,200,200,useMine&&customLogo?300:400);p.restore();
      out.querySelectorAll('[data-si]').forEach(function(cv){var s=cv.getContext('2d'),i=+cv.dataset.si,txt=STICK[i].replace('TICKER',tk);
        s.clearRect(0,0,512,512);var si=stickerImgs&&stickerImgs[i];s.save();s.shadowColor='rgba(0,0,0,.45)';s.shadowBlur=18;s.shadowOffsetY=8;if(si)fitImg(s,si,256,200,400);else fitImg(s,im,256,214,340);s.restore();
        s.font='700 '+(txt.length>8?54:72)+'px Sora, system-ui, sans-serif';var tw=s.measureText(txt).width+56,th=txt.length>8?80:96;
        s.save();s.translate(256,424);s.rotate((i%2?1:-1)*.05);s.fillStyle='#fff';s.strokeStyle='#000';s.lineWidth=6;vRound(s,-tw/2,-th/2,tw,th,th/2);s.fill();s.stroke();
        s.fillStyle='#09090a';s.textAlign='center';s.textBaseline='middle';s.fillText(txt,0,4);s.restore()});
    });
  }
  function cvBlob(cv){return new Promise(function(r){cv.toBlob(r,'image/png')})}
  out.addEventListener('click',async function(e){var b=e.target.closest('[data-k]');if(!b)return;var k=b.dataset.k,tk=kTick().toLowerCase();
    if(k==='ai')return makeStickers(b);
    if(k==='reroll'){if(!kitData)return;var sl=logoPick===1?1:2;logoPick=sl;b.disabled=true;b.textContent='Rendering\u2026';return loadAiLogo(kitData,currentId,sl,true)}
    if(k==='ban')return dl('outpix-'+tk+'-x-banner.png',await cvBlob(out.querySelector('#kban')));
    if(k==='pfp')return dl('outpix-'+tk+'-pfp.png',await cvBlob(out.querySelector('#kpfp')));
    var files=[['x-banner.png',out.querySelector('#kban')],['pfp.png',out.querySelector('#kpfp')]];
    out.querySelectorAll('[data-si]').forEach(function(cv,i){files.push(['stickers/sticker-'+(i+1)+'-'+STICK[i].replace('$TICKER',tk).toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png',cv])});
    var parts=[];for(var i=0;i<files.length;i++)parts.push([files[i][0],new Uint8Array(await (await cvBlob(files[i][1])).arrayBuffer())]);
    dl('outpix-'+tk+'-launch-kit.zip',zipStore(parts));
  });
  async function makeStickers(b){
    if(!lastMascotUrl){toast('Generate your mascot first (Mascot section below).');var m=out.querySelector('#mimg');if(m)m.scrollIntoView({behavior:'smooth',block:'center'});return}
    var A=window.outpixAuth;if(!A||!A.authenticated){A&&A.login();return}
    var old=b.textContent;b.disabled=true;b.textContent='Drawing 6 stickers\u2026';
    try{var token=await A.getToken();var r=await fetch('/api/stickers',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({mascot_url:lastMascotUrl})});var d=await r.json().catch(function(){return{}});
      if(!r.ok){if(d.code==='no_credits'&&window.outpixCredits)window.outpixCredits.show();throw new Error(d.error||'Sticker generation failed.')}
      if(window.outpixCredits)window.outpixCredits.refresh();
      stickerImgs=await Promise.all(d.stickers.map(function(st){return new Promise(function(res){var im=new Image();im.crossOrigin='anonymous';im.onload=function(){res(im)};im.onerror=function(){res(null)};im.src=st.url})}));
      kitDraw();b.textContent='Remake AI stickers';toast('Stickers ready');
    }catch(err){b.textContent=old;toast(err.message)}
    b.disabled=false;
  }
  // minimal ZIP writer (stored, no compression): enough for PNGs, which are already compressed
  var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
  function crc32(d){var c=0xFFFFFFFF;for(var i=0;i<d.length;i++)c=CRC[(c^d[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
  function zipStore(files){
    var chunks=[],central=[],off=0,enc=new TextEncoder();
    function u16(v){return [v&255,(v>>>8)&255]}function u32(v){return [v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255]}
    files.forEach(function(f){var name=enc.encode(f[0]),data=f[1],crc=crc32(data);
      var head=[].concat([0x50,0x4b,3,4],u16(20),u16(0),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0));
      chunks.push(new Uint8Array(head),name,data);
      central.push(new Uint8Array([].concat([0x50,0x4b,1,2],u16(20),u16(20),u16(0),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(off))),name);
      off+=head.length+name.length+data.length});
    var csize=central.reduce(function(a,b){return a+b.length},0);
    var end=new Uint8Array([].concat([0x50,0x4b,5,6],u16(0),u16(0),u16(files.length),u16(files.length),u32(csize),u32(off),u16(0)));
    return new Blob(chunks.concat(central,[end]),{type:'application/zip'});
  }
  // ---------- post image for X (static, client-side) ----------
  var PI={tpl:'launch',size:'wide'},PSIZE={wide:{n:'16:9',W:1600,H:900},square:{n:'1:1',W:1080,H:1080},tall:{n:'4:5',W:1080,H:1350}},PTPL={launch:'Launch',quote:'Tagline',mascot:'Mascot','v:kinetic':'Kinetic','v:glitch':'Glitch','v:poster':'Poster','v:market':'Market','v:orbit':'Orbit','v:countdown':'Burst'};
  function postHTML(){
    return '<div class="ob wide pimg"><div class="oh"><span class="lbl">Post image \u00b7 for X</span><span class="dls"><button class="cpy" data-p="dl">Download PNG</button></span></div>'+
      '<canvas id="pcv" width="1600" height="900" class="p-wide"></canvas>'+
      '<div class="chips lst">'+Object.keys(PTPL).map(function(k){return '<span class="chip'+(k===PI.tpl?' on':'')+'" data-pt="'+k+'">'+PTPL[k]+'</span>'}).join('')+'<span class="psep"></span>'+Object.keys(PSIZE).map(function(k){return '<span class="chip'+(k===PI.size?' on':'')+'" data-ps="'+k+'">'+PSIZE[k].n+'</span>'}).join('')+'</div>'+
      '<p class="vnote" id="pnote"></p></div>';
  }
  var mascotImg=null;
  function loadMascot(cb){
    if(!lastMascotUrl){mascotImg=null;return cb(null)}
    if(mascotImg&&mascotImg._src===lastMascotUrl)return cb(mascotImg);
    var im=new Image();im.crossOrigin='anonymous';im.onload=function(){im._src=lastMascotUrl;mascotImg=im;cb(im)};im.onerror=function(){cb(null)};im.src=lastMascotUrl;
  }
  function postDraw(){motionRefresh();
    var cv=out.querySelector('#pcv');if(!cv)return;var S=PSIZE[PI.size];cv.width=S.W;cv.height=S.H;cv.className='p-'+PI.size;
    var note=out.querySelector('#pnote');
    kitLogo(function(logo){loadMascot(function(masc){
      var c=cv.getContext('2d'),W=S.W,H=S.H,tk=kTick(),nm=kName(),tag=(kitData&&kitData.tagline)||'',acc=useMine&&customLogo?'#5dff9a':(ACC[lastStyle]||'#fff'),sc=Math.min(W,H)/1080;
      var tpl=PI.tpl;if(tpl==='mascot'&&!masc){tpl='launch';if(note)note.textContent='Generate a mascot below to use the Mascot layout.'}else if(note)note.textContent='Sized for X: '+S.W+'\u00d7'+S.H+'.';
      if(tpl.indexOf('v:')===0){var key=tpl.slice(2),fn=VTPL[key]&&VTPL[key][1];if(fn){var keep=VID.img;VID.img=logo;
        var n0=curName(kitData||{}),E={R:null,W:W,H:H,d:kitData||{},acc:acc,tk:tk,nm:nm,head:(VID.head||tag||'').trim(),sub:(VID.sub||'Now live on Pons \u00b7 Robinhood Chain').trim().toUpperCase()};
        c.save();c.textAlign='center';c.textBaseline='alphabetic';try{fn(c,6.9,E)}finally{c.restore();VID.img=keep}
        if(note)note.textContent='Sized for X: '+S.W+'\u00d7'+S.H+'. Headline and bottom line follow \u201cYour text\u201d in the video.';return}}
      kBg(c,W,H);
      function pill(x,y,txt,center){c.font='500 '+Math.round(24*sc)+'px "Geist Mono", ui-monospace, monospace';var lw=c.measureText(txt).width+70*sc,h=54*sc,x0=center?x-lw/2:x;
        c.fillStyle='rgba(20,20,23,.92)';c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=2;vRound(c,x0,y-h/2,lw,h,h/2);c.fill();c.stroke();
        c.fillStyle=acc;c.beginPath();c.arc(x0+28*sc,y,7*sc,0,7);c.fill();c.fillStyle='#e4e4ea';c.textAlign='left';c.textBaseline='middle';c.fillText(txt,x0+46*sc,y+1);c.textBaseline='alphabetic'}
      function wm(){if(noMark())return;c.globalAlpha=.55;c.textAlign='right';c.fillStyle='#76767e';c.font='500 '+Math.round(20*sc)+'px "Geist Mono", ui-monospace, monospace';c.fillText('made with outpix.xyz',W-36*sc,H-32*sc);c.globalAlpha=1}
      if(tpl==='mascot'){
        var r=Math.max(W/masc.width,H/masc.height);c.drawImage(masc,(W-masc.width*r)/2,(H-masc.height*r)/2,masc.width*r,masc.height*r);
        var g=c.createLinearGradient(0,H*.45,0,H);g.addColorStop(0,'rgba(4,4,5,0)');g.addColorStop(1,'rgba(4,4,5,.92)');c.fillStyle=g;c.fillRect(0,0,W,H);
        c.textAlign='left';c.fillStyle='#fff';c.font='600 '+Math.round(120*sc)+'px Sora, system-ui, sans-serif';c.fillText('$'+tk,56*sc,H-150*sc);
        c.fillStyle='#d6d6dc';c.font='500 '+Math.round(36*sc)+'px Sora, system-ui, sans-serif';c.fillText(vWrap(c,tag,W-120*sc)[0]||'',60*sc,H-88*sc);
        pill(56*sc,64*sc,'LIVE ON PONS \u00b7 ROBINHOOD CHAIN',false);wm();return;
      }
      if(tpl==='quote'){
        c.fillStyle='#fafafa';c.textAlign='center';var fs=Math.round((PI.size==='wide'?88:96)*sc);c.font='600 '+fs+'px Sora, system-ui, sans-serif';
        var lines=vWrap(c,'\u201C'+tag+'\u201D',W-200*sc),y0=H/2-(lines.length-1)*fs*.6-40*sc;
        lines.forEach(function(l,i){c.fillStyle=i?'#c9c9d1':'#fafafa';c.fillText(l,W/2,y0+i*fs*1.15)});
        var ly=H-170*sc;c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=21;c.shadowOffsetY=8;fitImg(c,logo,W/2-150*sc,ly,110*sc);c.restore();
        c.textAlign='left';c.fillStyle='#fff';c.font='600 '+Math.round(46*sc)+'px Sora, system-ui, sans-serif';c.fillText('$'+tk,W/2-80*sc,ly+4*sc);
        c.fillStyle='#8d8d96';c.font='500 '+Math.round(20*sc)+'px "Geist Mono", ui-monospace, monospace';c.fillText(nm.toUpperCase(),W/2-78*sc,ly+38*sc);wm();return;
      }
      // launch layout
      if(PI.size==='wide'){
        vHalo(c,W*.72,H/2,520*sc,acc);c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=49;c.shadowOffsetY=18;fitImg(c,logo,W*.72,H/2,520*sc*1.25);c.restore();
        pill(110*sc,H/2-230*sc,'NOW LIVE ON PONS',false);
        c.textAlign='left';c.fillStyle='#fff';c.font='600 '+Math.round(150*sc)+'px Sora, system-ui, sans-serif';c.fillText('$'+tk,104*sc,H/2-40*sc);
        c.fillStyle='#8d8d96';c.font='500 '+Math.round(28*sc)+'px "Geist Mono", ui-monospace, monospace';c.fillText(nm.toUpperCase(),110*sc,H/2+20*sc);
        c.fillStyle='#d6d6dc';c.font='500 '+Math.round(44*sc)+'px Sora, system-ui, sans-serif';vWrap(c,tag,W*.5).slice(0,2).forEach(function(l,i){c.fillText(l,108*sc,H/2+110*sc+i*58*sc)});
      }else{
        var top=PI.size==='tall'?.34:.36;vHalo(c,W/2,H*top,460*sc,acc);c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=49;c.shadowOffsetY=18;fitImg(c,logo,W/2,H*top,(PI.size==='tall'?560:500)*sc);c.restore();
        c.textAlign='center';c.fillStyle='#fff';c.font='600 '+Math.round(130*sc)+'px Sora, system-ui, sans-serif';c.fillText('$'+tk,W/2,H*(PI.size==='tall'?.66:.71));
        c.fillStyle='#d6d6dc';c.font='500 '+Math.round(42*sc)+'px Sora, system-ui, sans-serif';vWrap(c,tag,W-180*sc).slice(0,2).forEach(function(l,i){c.fillText(l,W/2,H*(PI.size==='tall'?.73:.79)+i*54*sc)});
        pill(W/2,H-(PI.size==='tall'?150:100)*sc,'NOW LIVE ON PONS \u00b7 ROBINHOOD CHAIN',true);
      }
      wm();
    })});
  }
  out.addEventListener('click',async function(e){
    var t=e.target.closest('[data-pt]'),z=e.target.closest('[data-ps]'),d=e.target.closest('[data-p]');
    if(t){PI.tpl=t.dataset.pt;out.querySelectorAll('[data-pt]').forEach(function(x){x.classList.toggle('on',x===t)});postDraw()}
    if(z){PI.size=z.dataset.ps;out.querySelectorAll('[data-ps]').forEach(function(x){x.classList.toggle('on',x===z)});postDraw()}
    if(d){var cv=out.querySelector('#pcv');try{dl('outpix-'+kTick().toLowerCase()+'-post-'+PI.tpl+'-'+PSIZE[PI.size].n.replace(':','x')+'.png',await cvBlob(cv))}catch(err){toast('Could not save the image. Try another layout.')}}
  });
  // ---------- remix from gallery ----------
  var REMIX=null;
  (function(){var m=location.search.match(/[?&]remix=([a-z0-9]{4,16})/i),box=document.getElementById('remix');if(!m||!box)return;
    fetch('/api/gallery?id='+m[1],{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(d){if(!d||!d.item)return;REMIX=d.item;
      var st=(window.outpixLogo.STYLES[REMIX.style]||{}).name||'';
      box.innerHTML='<span class="rxart">'+window.outpixLogo.art(REMIX)+'</span><span class="rxt"><b>Remixing $'+esc(REMIX.ticker)+'</b><span>Your launch gets the same '+esc(st)+' look. Write your own idea below.</span></span><button class="rxx" aria-label="Stop remixing">\u00d7</button>';
      box.hidden=false;box.querySelector('.rxx').addEventListener('click',function(){REMIX=null;box.hidden=true;history.replaceState(null,'',location.pathname)});
    }).catch(function(){})})();
  // ---------- weekly challenge: create?challenge=1 prefills the theme, sharing also enters it ----------
  var CHALLENGE=/[?&]challenge=1/.test(location.search);
  if(CHALLENGE)fetch('/api/gallery?challenge=1',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){var c=d.challenge,box=document.getElementById('remix'),ta=document.getElementById('idea');if(!c||!box||REMIX)return;
    if(ta&&!ta.value)ta.value=c.theme.prompt;
    box.innerHTML='<span class="rxt"><b>Weekly challenge: '+esc(c.theme.name)+'</b><span>'+esc(c.theme.desc)+' Share your logo to the gallery and it enters automatically.</span></span><button class="rxx" aria-label="Leave challenge">\u00d7</button>';
    box.hidden=false;box.querySelector('.rxx').addEventListener('click',function(){CHALLENGE=false;box.hidden=true;history.replaceState(null,'',location.pathname)})}).catch(function(){});

  // image logo for the gallery: the AI render, concept B or your upload, as a 512px picture
  function shareImage(){if(isPixA())try{return pixelPNG(kitData.pixel_art,kitData)}catch(e){return ''}var src=useMine&&customLogo?customLogo.img:(showingAi()?aiLogo.img:null);if(!src)return '';
    var c=document.createElement('canvas');c.width=c.height=512;var x=c.getContext('2d');var n=Math.min(src.width||src.naturalWidth,src.height||src.naturalHeight)||512,w=src.width||src.naturalWidth,h=src.height||src.naturalHeight;
    x.fillStyle='#0b0b0c';x.fillRect(0,0,512,512);x.drawImage(src,(w-n)/2,(h-n)/2,n,n,0,0,512,512);
    var pix=/^data:image\/png/.test(aiLogo&&aiLogo.url||'')&&!(useMine&&customLogo);try{return pix?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.88)}catch(e){return ''}}
  // ---------- animated logo (GIF / MP4) ----------
  var MO={style:'spin',stop:null,busy:false};
  function motionHTML(){var M=window.outpixMotion;if(!M)return '';
    return '<div class="ob wide mo"><div class="oh"><span class="lbl">Animated logo \u00b7 for PFP and posts</span><span class="dls"><button class="cpy" data-mo="gif">GIF</button><button class="cpy" data-mo="mp4">MP4</button></span></div>'+
      '<div class="mowrap"><canvas id="mocv" width="360" height="360"></canvas><div class="mosd"><span class="lbl">Motion</span><div class="chips">'+Object.keys(M.STYLES).map(function(k){return '<span class="chip'+(k===MO.style?' on':'')+'" data-mos="'+k+'">'+M.STYLES[k]+'</span>'}).join('')+'</div><p class="mohint">GIF loops forever and works as a Telegram or Discord PFP. MP4 is 1080\u00d71080 for X posts.</p></div></div></div>'}
  function motionRefresh(){var cv=out.querySelector('#mocv');if(!cv||!window.outpixMotion||!lastSVG)return;curLogoImg(function(img){if(MO.stop)MO.stop();MO.img=img;MO.stop=window.outpixMotion.preview(cv,img,MO.style)})}
  out.addEventListener('click',function(e){var s=e.target.closest('[data-mos]');if(s){MO.style=s.dataset.mos;out.querySelectorAll('[data-mos]').forEach(function(x){x.classList.toggle('on',x===s)});motionRefresh();return}
    var b=e.target.closest('[data-mo]');if(!b||MO.busy||!MO.img)return;var M=window.outpixMotion,old=b.textContent;MO.busy=true;
    if(b.dataset.mo==='gif'){b.textContent='Making GIF\u2026';M.gif(MO.img,MO.style).then(function(bl){dl(lastName+'-'+MO.style+'.gif',bl)}).catch(function(){toast('Could not make the GIF.')}).then(function(){MO.busy=false;b.textContent=old})}
    else{b.textContent='Recording\u2026';M.video(MO.img,MO.style).then(function(r){dl(lastName+'-'+MO.style+'.'+r.ext,r.blob);if(r.ext==='webm')toast('Saved as WebM. Convert it to MP4 before posting on X.')}).catch(function(err){toast(err.message||'Video export failed.')}).then(function(){MO.busy=false;b.textContent=old})}});
  // ---------- launch pack: everything in one zip ----------
  function packHTML(){return '<div class="ob wide pack"><div class="packt"><b>Launch pack</b><span>Logo, animated logo, launch video, X banner, PFP, stickers, post image, memes, mascot and every line of copy in one zip.</span></div><button class="btn btn-w btn-sm" data-pack>Download launch pack</button></div>'}
  function vCapture(cv){return new Promise(function(res){if(VID.busy||!cv||!cv.captureStream||!window.MediaRecorder)return res(null);
    var types=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'],type=types.find(function(x){return MediaRecorder.isTypeSupported(x)})||'',rec,chunks=[];
    try{rec=new MediaRecorder(cv.captureStream(30),type?{mimeType:type,videoBitsPerSecond:8e6}:undefined)}catch(e){return res(null)}
    VID.busy=true;rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
    rec.onstop=function(){VID.busy=false;var mime=rec.mimeType||type||'video/webm';res({blob:new Blob(chunks,{type:mime.split(';')[0]}),ext:mime.indexOf('mp4')>-1?'mp4':'webm'})};
    rec.start(200);vPlay(cv,function(){setTimeout(function(){rec.stop()},150)})})}
  function packCopy(c){var n=curName(c),L=[],tk=String(n.ticker||'').replace(/^\$/,'');
    L.push((n.name||'')+' ($'+tk+')','','TAGLINE',c.tagline||'','','X BIO',c.x_bio||'','','PONS LISTING',c.pons_description||'','','LAUNCH THREAD');
    (c.thread||[]).forEach(function(t,i){L.push((i+1)+'/'+c.thread.length+' '+t,'')});
    L.push('NAME IDEAS');(c.names||[]).forEach(function(x){L.push('- '+x.name+' ($'+String(x.ticker||'').replace(/^\$/,'')+')'+(x.why?': '+x.why:''))});
    if(c.mascot_prompt)L.push('','MASCOT PROMPT',c.mascot_prompt);
    L.push('','Made with Outpix \u00b7 outpix.xyz');return L.join('\n')}
  out.addEventListener('click',async function(e){var b=e.target.closest('[data-pack]');if(!b||b.disabled||!kitData)return;var old=b.textContent;b.disabled=true;
    var tk=kTick().toLowerCase(),parts=[],enc=new TextEncoder(),step=function(s){b.textContent=s};
    var u8=async function(bl){return new Uint8Array(await bl.arrayBuffer())},cvU8=async function(cv){return cv?u8(await cvBlob(cv)):null},add=function(n,d){if(d)parts.push([n,d])};
    try{
      step('Logo\u2026');var img=await new Promise(function(r){curLogoImg(r)});var lc=document.createElement('canvas');lc.width=lc.height=1024;lc.getContext('2d').drawImage(img,0,0,1024,1024);add('logo/logo-1024.png',await cvU8(lc));
      if(!(useMine&&customLogo)&&!showingAi()&&lastSVG)add('logo/logo.svg',enc.encode(lastSVG));
      if(window.outpixMotion){step('Animated logo\u2026');try{add('logo/logo-animated-'+MO.style+'.gif',await u8(await window.outpixMotion.gif(img,MO.style)))}catch(x){}}
      add('x/x-banner.png',await cvU8(out.querySelector('#kban')));add('x/pfp.png',await cvU8(out.querySelector('#kpfp')));add('x/post-image.png',await cvU8(out.querySelector('#pcv')));
      var si=out.querySelectorAll('[data-si]');for(var i=0;i<si.length;i++)add('stickers/sticker-'+(i+1)+'.png',await cvU8(si[i]));
      var mi=out.querySelectorAll('[data-mi]');for(var j=0;j<mi.length;j++)add('memes/meme-'+(j+1)+'.png',await cvU8(mi[j]));
      if(lastMascotUrl){step('Mascot\u2026');try{add('mascot.png',await u8(await (await fetch(lastMascotUrl)).blob()))}catch(x){}}
      step('Recording video\u2026');var v=await vCapture(out.querySelector('#vcv'));if(v)add('video/launch-video-'+VID.ratio.replace(':','x')+'.'+v.ext,await u8(v.blob));
      add('launch-copy.txt',enc.encode(packCopy(kitData)));
      step('Zipping\u2026');dl('outpix-'+tk+'-launch-pack.zip',zipStore(parts));toast('Launch pack ready: '+parts.length+' files');
    }catch(err){toast('Could not build the pack, try again.')}
    b.disabled=false;b.textContent=old});
  // ---------- meme generator ----------
  var MEMES=null;
  function memeHTML(){
    return '<div class="ob wide memes"><div class="oh"><span class="lbl">Memes \u00b7 for X and Telegram</span><span class="dls">'+(MEMES?'<button class="cpy" data-mm="all">Download all (.zip)</button>':'')+'</span></div>'+
      '<div class="mmgrid" id="mmgrid">'+(MEMES?MEMES.map(function(m,i){return '<div class="mmc"><canvas width="1080" height="1080" data-mi="'+i+'"></canvas><button class="cpy" data-mm="'+i+'">PNG</button></div>'}).join(''):'')+'</div>'+
      '<div class="mmgo"><button class="btn btn-w btn-sm" data-mm="gen">'+(MEMES?'\u21bb New memes':'Make 6 memes')+'</button><span class="hint">Uses your mascot if you made one, otherwise your logo \u00b7 2 free a day, then 1 credit</span></div></div>';
  }
  function memeFit(c,txt,maxW,size,maxLines){var lines;for(;;){c.font='800 '+size+'px Sora, system-ui, sans-serif';lines=vWrap(c,txt,maxW);var wide=lines.some(function(l){return c.measureText(l).width>maxW});if((lines.length<=maxLines&&!wide)||size<=34)break;size-=4}return{size:size,lines:lines.slice(0,maxLines+1)}}
  function memeText(c,txt,x,y,maxW,size,align,fill,stroke,fromBottom){
    var f=memeFit(c,txt,maxW,size,2),lh=f.size*1.06;c.font='800 '+f.size+'px Sora, system-ui, sans-serif';if(fromBottom)y=y-(f.lines.length-1)*lh;
    c.textAlign=align||'center';c.lineJoin='round';f.lines.forEach(function(l,i){var yy=y+i*lh;if(stroke){c.strokeStyle=stroke;c.lineWidth=f.size*.16;c.strokeText(l,x,yy)}c.fillStyle=fill||'#fff';c.fillText(l,x,yy)});
  }
  function memeDraw(cv,m,img,isMascot){
    var c=cv.getContext('2d'),W=1080,H=1080,tk=kTick(),acc=ACC[lastStyle]||'#fff';
    function cover(x0,y0,w,h){if(isMascot){var r=Math.max(w/img.width,h/img.height);c.save();c.beginPath();c.rect(x0,y0,w,h);c.clip();c.drawImage(img,x0+(w-img.width*r)/2,y0+(h-img.height*r)/2,img.width*r,img.height*r);c.restore()}
      else{c.save();c.beginPath();c.rect(x0,y0,w,h);c.clip();kBg(c,W,H);vHalo(c,x0+w/2,y0+h/2,Math.min(w,h)*.7,acc);fitImg(c,img,x0+w/2,y0+h/2,Math.min(w,h)*.62);c.restore()}}
    var up=function(s){return String(s||'').toUpperCase()};
    c.clearRect(0,0,W,H);c.textBaseline='alphabetic';
    if(m.format==='pov'||m.format==='nobody'){
      c.fillStyle='#fff';c.fillRect(0,0,W,H);var txt=m.format==='pov'?m.top:'Nobody: '+m.top;
      c.font='600 54px Sora, system-ui, sans-serif';var l1=vWrap(c,txt,W-120);var bt=String(m.bottom||'').replace(new RegExp('^\\$?'+tk+'\\s+holders[:,]?\\s*','i'),'');var l2=m.format==='nobody'?vWrap(c,'$'+tk+' holders: '+bt,W-120):[];
      var bh=70+(l1.length+(l2.length?l2.length+0.6:0))*64;c.fillStyle='#111';c.textAlign='left';
      l1.forEach(function(l,i){c.fillText(l,60,95+i*64)});l2.forEach(function(l,i){c.fillText(l,60,95+(l1.length+.6+i)*64)});
      cover(0,bh,W,H-bh);
    }else if(m.format==='versus'){
      c.fillStyle='#0b0b0d';c.fillRect(0,0,W,H);
      c.save();c.beginPath();c.rect(0,0,W/2,H);c.clip();c.fillStyle='#1a1a1f';c.fillRect(0,0,W/2,H);c.restore();
      c.save();c.globalAlpha=.35;c.filter='grayscale(1)';cover(0,260,W/2-4,H-260);c.restore();cover(W/2+4,260,W/2-4,H-260);
      c.fillStyle='#16161a';c.fillRect(0,0,W,260);c.fillStyle='#fff';c.fillRect(W/2-4,0,8,H);
      c.font='600 26px "Geist Mono", ui-monospace, monospace';c.textAlign='center';c.fillStyle='#8d8d96';c.fillText('THEM',W/4,60);c.fillStyle=acc;c.fillText('$'+tk+' HOLDERS',W*.75,60);
      c.font='700 40px Sora, system-ui, sans-serif';c.fillStyle='#d6d6dc';vWrap(c,m.top,W/2-70).slice(0,4).forEach(function(l,i){c.fillText(l,W/4,120+i*46)});
      c.fillStyle='#fff';vWrap(c,m.bottom,W/2-70).slice(0,4).forEach(function(l,i){c.fillText(l,W*.75,120+i*46)});
    }else if(m.format==='breaking'){
      cover(0,0,W,H);var g=c.createLinearGradient(0,H*.5,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');c.fillStyle=g;c.fillRect(0,0,W,H);
      c.fillStyle='#e5484d';c.fillRect(48,H-330,250,58);c.font='800 34px Sora, system-ui, sans-serif';c.fillStyle='#fff';c.textAlign='left';c.fillText('BREAKING',66,H-289);
      c.fillStyle='rgba(255,255,255,.96)';c.fillRect(48,H-262,W-96,150);c.fillStyle='#0b0b0d';c.font='800 46px Sora, system-ui, sans-serif';vWrap(c,up(m.top),W-150).slice(0,2).forEach(function(l,i){c.fillText(l,72,H-205+i*52)});
      c.fillStyle='#16161a';c.fillRect(48,H-112,W-96,56);c.fillStyle='#e4e4ea';c.font='500 26px "Geist Mono", ui-monospace, monospace';c.fillText(up(m.bottom).slice(0,58),72,H-75);
    }else{
      cover(0,0,W,H);memeText(c,up(m.top),W/2,118,W-110,92,'center','#fff','#000');
      memeText(c,up(m.bottom),W/2,H-70,W-110,92,'center','#fff','#000',true);
    }
    c.globalAlpha=.7;c.textAlign='right';c.font='500 20px "Geist Mono", ui-monospace, monospace';c.fillStyle=m.format==='pov'||m.format==='nobody'?'#888':'#fff';c.fillText('$'+tk+' \u00b7 outpix.xyz',W-28,H-24);c.globalAlpha=1;
  }
  function memeRenderAll(){
    if(!MEMES)return;kitLogo(function(logo){loadMascot(function(masc){
      out.querySelectorAll('[data-mi]').forEach(function(cv){var m=MEMES[+cv.dataset.mi];if(m)memeDraw(cv,m,masc||logo,!!masc)})})});
  }
  async function makeMemes(b){
    var A=window.outpixAuth;if(!A||!A.authenticated){A&&A.login&&A.login();return}
    var n=curName(kitData||{});b.disabled=true;b.textContent='Writing memes\u2026';
    try{var token=await A.getToken();var r=await fetch('/api/memes',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({name:n.name||'',ticker:String(n.ticker||'').replace(/^\$/,''),tagline:(kitData&&kitData.tagline)||'',idea:(document.getElementById('idea')||{}).value||''})});
      var d=await r.json().catch(function(){return{}});
      if(!r.ok){if(d.code==='no_credits'&&window.outpixCredits)window.outpixCredits.show();throw new Error(d.error||'Meme generation failed.')}
      MEMES=d.memes;var blk=out.querySelector('.memes');if(blk){blk.outerHTML=memeHTML()}memeRenderAll();if(window.outpixCredits)window.outpixCredits.refresh();toast('6 memes ready');
    }catch(err){toast(err.message);b.disabled=false;b.textContent=MEMES?'\u21bb New memes':'Make 6 memes'}
  }
  out.addEventListener('click',async function(e){var b=e.target.closest('[data-mm]');if(!b)return;var k=b.dataset.mm,tk=kTick().toLowerCase();
    if(k==='gen')return makeMemes(b);
    if(k==='all'){var parts=[],cvs=out.querySelectorAll('[data-mi]');for(var i=0;i<cvs.length;i++)parts.push(['meme-'+(i+1)+'.png',new Uint8Array(await (await cvBlob(cvs[i])).arrayBuffer())]);return dl('outpix-'+tk+'-memes.zip',zipStore(parts))}
    var cv=out.querySelector('[data-mi="'+k+'"]');if(cv)dl('outpix-'+tk+'-meme-'+(+k+1)+'.png',await cvBlob(cv));
  });
  // ---------- share to gallery ----------
  out.addEventListener('click',async function(e){var b=e.target.closest('[data-share]');if(!b||!currentId)return;
    if(sharedIds[currentId]){var u=location.origin+'/t/'+currentId,tx='Made with @getoutpix';if(/iPhone|iPad|Android/i.test(navigator.userAgent)&&navigator.share)navigator.share({text:tx,url:u}).catch(function(){});else window.open('https://x.com/intent/post?text='+encodeURIComponent(tx)+'&url='+encodeURIComponent(u),'_blank','noopener');return}
    var A=window.outpixAuth;if(!A||!A.authenticated){A&&A.login();return}
    b.disabled=true;b.textContent='Sharing\u2026';
    try{var token=await A.getToken();var r=await fetch('/api/gallery',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({id:currentId,style:lastStyle,bg:bgColor,pick:0,name:namePick,image:shareImage()})});var d=await r.json().catch(function(){return{}});
      if(!r.ok)throw new Error(d.error||'Could not share right now.');
      sharedIds[currentId]=1;b.disabled=false;b.textContent='Post on X';toast('Added to the gallery');
      if(CHALLENGE){fetch('/api/gallery',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({enter:currentId})}).then(function(r){return r.json().then(function(d){toast(r.ok?'Added to the gallery and entered the weekly challenge':(d.error||'Shared, but could not enter the challenge'))})}).catch(function(){})}renderHist();
    }catch(err){b.disabled=false;b.textContent='Share to gallery';toast(err.message)}
  });
  // ---------- your launches (history) ----------
  var histEl=$('#hist'),histLoaded=false;
  // the same look the launch has in its kit or in the gallery
  function histArt(h){var c=h.copy||{},l=h.look||{};if(l.img)return window.outpixLogo.art({id:h.id,img:1});if(!h.look&&pixA(c))return pixelSVG(c.pixel_art,c);if(!c.logo_paths||!c.logo_paths.length)return '';
    var k=c.logo_look||{},S=window.outpixLogo.STYLES,st=l.style||c._st||k.finish;if(!st||(Array.isArray(S)?!S.some(function(s){return s===st||s[0]===st||s.id===st}):!S[st]))st='chrome';return logoSVG(c.logo_paths,st,l.bg||c._bg||(st==='aura'&&k.mesh?'mesh:'+k.mesh:''))}
  function ago(t){var s=(Date.now()-t)/1000;if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago'}
  function renderHist(){
    if(!histEl)return;if(!hist.length){histEl.innerHTML='';return}
    histEl.innerHTML='<div class="hhead"><span class="lbl">Your launches</span><span class="hint">Saved to your account \u00b7 last 20</span></div><div class="hlist">'+hist.map(function(h,i){var c=h.copy||{},n=(c.names&&c.names[0])||{};
      return '<button class="hrow'+(h.id===currentId?' on':'')+'" data-h="'+i+'"><span class="hlogo">'+histArt(h)+'</span><span class="htxt"><b>'+esc(n.name||'Untitled')+' <i>$'+esc(String(n.ticker||'').replace(/^\$/,''))+'</i></b><span>'+esc(c.tagline||h.idea||'')+'</span></span><span class="hmeta">'+(h.live?'<em>Live on Pons</em>':sharedIds[h.id]?'<em>In gallery</em>':'')+ago(h.t)+'</span></button>'}).join('')+'</div>';
  }
  if(histEl)histEl.addEventListener('click',function(e){var b=e.target.closest('[data-h]');if(!b)return;var h=hist[+b.dataset.h];if(!h)return;render(h.copy,h.id);renderHist();out.scrollIntoView({behavior:'smooth',block:'start'})});
  async function loadHist(){
    var A=window.outpixAuth;if(histLoaded||!A||!A.ready||!A.authenticated)return;histLoaded=true;
    try{var token=await A.getToken();var r=await fetch('/api/history',{headers:{authorization:'Bearer '+token}});var d=await r.json();
      (d.items||[]).forEach(function(x){if(x.shared)sharedIds[x.id]=1});
      var have={};hist.forEach(function(x){have[x.id]=1});hist=hist.concat((d.items||[]).filter(function(x){return !have[x.id]}));renderHist();openAsked();
    }catch(e){histLoaded=false}
  }
  // opened from the Studio page: create?open=<launch id>
  var askId=(location.search.match(/[?&]open=([a-z0-9]{4,32})/i)||[])[1];
  function openAsked(){if(!askId)return;var h=hist.filter(function(x){return x.id===askId})[0];askId='';if(!h)return;render(h.copy,h.id);renderHist();out.scrollIntoView({block:'start'})}
  document.addEventListener('outpix:auth',function(e){if(e.detail&&e.detail.authenticated)quota.textContent='2 free a day, then 1 credit'});
  document.addEventListener('outpix:auth',loadHist);setTimeout(loadHist,1500);
  var currentId='',hist=[],sharedIds={},currentRenderId=null;
  function render(c,id){
    store={};currentId=id||'';
    if(id!==currentRenderId)namePick=0;
    var names=(c.names||[]).map(function(n,i){return '<div class="nm'+(i===namePick?' on':'')+'" data-nm="'+i+'"><b>'+esc(n.name)+'</b><span class="tk">$'+esc(String(n.ticker||'').replace(/^\$/,''))+'</span><span class="use">'+(i===namePick?'Using':'Use')+'</span><p>'+esc(n.why)+(n.mine?'<span class="mine">your pick</span>':'')+'</p></div>'}).join('');
    var namesTxt=(c.names||[]).map(function(n){return n.name+' ($'+String(n.ticker||'').replace(/^\$/,'')+')'}).join('\n');
    var thread=(c.thread||[]).map(function(t,i){store['t'+i]=t;return '<div class="tw"><i>'+(i+1)+'/'+(c.thread.length)+'</i><span>'+esc(t)+'</span><button class="cpy" data-c="t'+i+'">Copy</button></div>'}).join('');
    if(id!==currentRenderId){VID.head='';MEMES=null;if(!c._st&&REMIX&&REMIX.style){c._st=REMIX.style;c._bg=REMIX.bg||''}if(!c._st){var ks=freeStyles(),lk=lookOf(c);c._st=lk.finish||ks[Math.floor(Math.random()*ks.length)];if(c._st==='aura')c._bg='mesh:'+lk.mesh}lastStyle=c._st;currentRenderId=id;logoPick=0;aiLogo=null;aiLogos={1:null,2:null};stickerImgs=null;bgColor=c._bg||'';kitData=c;setTimeout(function(){loadAiLogo(c,id)},0)}
    kitData=c;lastPaths=pathsFor(c,logoPick===1?1:0);lastSVG=lastPaths.length?vecSVG():'';
    var tk=curName(c).ticker?String(curName(c).ticker).replace(/^\$/,'').toLowerCase():'logo';lastName='outpix-'+tk;
    var logo=lastSVG?'<div class="ob lg"><div class="oh"><span class="lbl">Logo</span><span class="dls">'+(currentId?'<button class="cpy shr" data-share>'+(sharedIds[currentId]?'Post on X':'Share to gallery')+'</button>':'')+'<button class="cpy" data-dl="png">PNG</button><button class="cpy" data-dl="svg">SVG</button></span></div><div class="lgart">'+logoArt()+'</div>'+lopts(c)+'<div class="chips lst lstyles"'+(useMine&&customLogo||showingAi()||isPixA()?' hidden':'')+'>'+Object.keys(LOGO_STYLES).map(function(k){var P=LOGO_STYLES[k].premium;return '<span class="chip'+(k===lastStyle?' on':'')+(P?' prem'+(premOK()?'':' lock'):'')+'" data-st="'+k+'"'+(P?' title="Holder finish \u00b7 hold 2M+ $OUTPIX"':'')+'>'+LOGO_STYLES[k].name+'</span>'}).join('')+'</div>'+bgRow()+'</div>':'';
    out.innerHTML=trialBar()+(lastSVG?packHTML():'')+logo+(lastSVG&&currentId?'<div id="plaunch"></div>':'')+(lastSVG?motionHTML():'')+
      block('names','Name ideas',names,false,namesTxt)+
      block('tag','Tagline','<div class="ot big">'+esc(c.tagline)+'</div>',false,c.tagline)+
      block('bio','X bio · '+String(c.x_bio||'').length+' chars','<div class="ot">'+esc(c.x_bio)+'</div>',false,c.x_bio)+
      block('pons','Pons listing','<div class="ot">'+esc(c.pons_description)+'</div>',!lastSVG,c.pons_description)+
      (lastSVG?'<div class="ob wide vid"><div class="oh"><span class="lbl">Launch video · 7s · 1080×1080</span><span class="dls"><button class="cpy" data-v="play">Replay</button><button class="cpy" data-v="rec">Download MP4</button></span></div><canvas id="vcv" width="1080" height="1080"></canvas><div class="chips lst">'+Object.keys(RATIOS).map(function(k){return '<span class="chip'+(k===VID.ratio?' on':'')+'" data-r="'+k+'">'+RATIOS[k].name+'</span>'}).join('')+'</div><div class="vopt"><span class="lbl">Video style</span><div class="chips vtpl">'+Object.keys(VTPL).map(function(k){return '<span class="chip'+(k===VID.tpl?' on':'')+'" data-vt="'+k+'">'+VTPL[k][0]+'</span>'}).join('')+'</div><span class="lbl">Your text <span class="opt">optional</span></span><div class="vtxt"><input id="vhead" maxlength="70" placeholder="Headline, e.g. your tagline" value="'+esc(VID.head)+'"><input id="vsub" maxlength="44" placeholder="Bottom line, e.g. Live on Pons" value="'+esc(VID.sub)+'"></div></div><p class="vnote">Plays in real time while it records, keep this tab open.</p><button class="btn btn-o btn-sm vsgo" data-vs="1">Make more videos with this logo</button></div>':'')+
      (lastSVG?postHTML():'')+
      (lastSVG?kitHTML():'')+
      (lastSVG?memeHTML():'')+
      block('thread','Launch thread',thread,true,(c.thread||[]).join('\n\n'))+
      block('mascot','Mascot','<div class="mwrap"><div class="mimg" id="mimg"><div class="mph"><b>Turn the prompt into a mascot</b><span>1024\u00d71024 PNG \u00b7 1 free per day, then 2 credits</span><button class="btn btn-w btn-sm" data-m="go">Generate mascot</button></div></div><div class="mtxt"><span class="lbl">Prompt</span><div class="ot" style="color:var(--tx2);font-size:15px">'+esc(c.mascot_prompt)+'</div></div></div>',true,c.mascot_prompt);
    lastMascot=c.mascot_prompt||'';lastMascotUrl='';
    kitData=c;
    if(lastSVG){vMount(c);kitDraw();postDraw();ponsMount()}
  }
  // the panel that launches this token on Pons (pons.js)
  function ponsMount(){var el=document.getElementById('plaunch');if(!el||!window.outpixPons)return;var n=curName(kitData),h=hist.filter(function(x){return x.id===currentId})[0];
    window.outpixPons.mount(el,{id:currentId,name:n.name||'',ticker:String(n.ticker||'').replace(/^\$/,''),token:(h&&h.live)||'',sig:[logoPick,lastStyle,bgColor,useMine&&customLogo?customLogo.url:'',showingAi()?aiLogo.url:''].join('|').slice(0,300),image:launchImage})}
  function launchImage(){return new Promise(function(done,fail){
    if(isPixA()){try{return done(pixelPNG(kitData.pixel_art,kitData))}catch(e){return fail(e)}}
    var src=useMine&&customLogo?customLogo.img:(showingAi()?aiLogo.img:null),S=1000;
    function put(im){try{var cv=document.createElement('canvas');cv.width=cv.height=S;var x=cv.getContext('2d');x.fillStyle='#0b0b0c';x.fillRect(0,0,S,S);var w=im.naturalWidth||im.width||S,h=im.naturalHeight||im.height||S,k=Math.min(S/w,S/h);x.imageSmoothingQuality='high';x.drawImage(im,(S-w*k)/2,(S-h*k)/2,w*k,h*k);
      var u=cv.toDataURL('image/png');done(u.length>2600000?cv.toDataURL('image/jpeg',.93):u)}catch(e){fail(new Error('This logo cannot be exported. Pick another one.'))}}
    if(src)return put(src);
    var im=new Image();im.onload=function(){put(im)};im.onerror=function(){fail(new Error('Pick a logo first.'))};im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(lastSVG)})}
  out.addEventListener('click',function(){setTimeout(ponsMount,60)}); // keeps the launch logo in step with the picked logo
  document.addEventListener('outpix:live',function(e){hist.forEach(function(x){if(x.id===e.detail.id)x.live=e.detail.token});renderHist()});
  function loading(){
    var sk='<div class="sk" style="width:70%"></div><div class="sk"></div><div class="sk" style="width:55%"></div>';
    out.innerHTML='<div class="ob wide gst" role="status"><b id="gstep">Writing your names</b><span id="gsec">0s</span></div><div class="ob lg"><div class="oh"><span class="lbl">Logo</span></div><div class="lgart sk2"></div></div>'+[['Name ideas','names'],['Tagline','tagline'],['X bio','x_bio'],['Pons listing','pons_description']].map(function(l){return '<div class="ob"><div class="oh"><span class="lbl">'+l[0]+'</span></div><div data-pt="'+l[1]+'">'+sk+'</div></div>'}).join('')+'<div class="ob wide"><div class="oh"><span class="lbl">Launch thread</span></div><div data-pt="thread">'+sk+sk+'</div></div>';
    var t0=Date.now();clearInterval(loading.t);loading.t=setInterval(function(){var s=document.getElementById('gsec');if(!s)return clearInterval(loading.t);s.textContent=Math.round((Date.now()-t0)/1000)+'s'},500);
  }
  // shows each part as soon as it is written
  function showPart(p){
    var st=document.getElementById('gstep');if(!st)return;
    st.textContent=p.step==='draw'?'Drawing your logo':p.step==='plan'?'Planning your logo':p.thread?'Writing your thread':p.names?'Writing your tagline and bio':'Writing your names';
    var set=function(k,h){var el=out.querySelector('[data-pt="'+k+'"]');if(el&&el._h!==h){el._h=h;el.innerHTML=h}};
    if(p.names)set('names',p.names.map(function(n){return '<div class="nm"><b>'+esc(n.name)+'</b><span class="tk">$'+esc(String(n.ticker||'').replace(/^\$/,''))+'</span><p>'+esc(n.why)+'</p></div>'}).join(''));
    if(p.tagline)set('tagline','<div class="ot big">'+esc(p.tagline)+'</div>');
    ['x_bio','pons_description'].forEach(function(k){if(p[k])set(k,'<div class="ot">'+esc(p[k])+'</div>')});
    if(p.thread)set('thread',p.thread.map(function(t,i){return '<div class="tw"><i>'+(i+1)+'</i><span>'+esc(t)+'</span></div>'}).join(''));
  }
  // the answer arrives line by line: parts first, then the finished launch
  async function readParts(r){
    if(!/ndjson/.test(r.headers.get('content-type')||''))return r.json().catch(function(){return{}});
    var last={},take=function(l){if(!l.trim())return;var o;try{o=JSON.parse(l)}catch(e){return}if(o.p)showPart(o.p);else last=o};
    if(!r.body||!r.body.getReader){(await r.text()).split('\n').forEach(take);return last}
    var rd=r.body.getReader(),dec=new TextDecoder(),buf='';
    for(;;){var c=await rd.read();if(c.done)break;buf+=dec.decode(c.value,{stream:true});var a=buf.split('\n');buf=a.pop();a.forEach(take)}
    take(buf);return last;
  }
  // one launch a day without signing in; signing in afterwards keeps it
  var TRIAL=false,TK='opx_trial';
  function trial(){try{return JSON.parse(localStorage.getItem(TK)||'null')}catch(e){return null}}
  function trialUsed(){var t=trial();return !!t&&t.d===new Date().toISOString().slice(0,10)}
  function markTrial(id){try{localStorage.setItem(TK,JSON.stringify({d:new Date().toISOString().slice(0,10),id:id}))}catch(e){}}
  function trialBar(){return TRIAL&&!currentId?'<div class="ob wide gst gtr"><div><b>This is your free trial</b><p>Sign in to keep this launch, get two image logos for it and write 2 more today.</p></div><button class="btn btn-w btn-sm" data-signin>Sign in</button></div>':''}
  out.addEventListener('click',function(e){if(e.target.closest('[data-signin]')){var A=window.outpixAuth;if(A&&A.login)A.login()}});
  async function claimTrial(){
    var A=window.outpixAuth,t=trial();if(!A||!A.ready||!A.authenticated||!t||!t.id||claimTrial.on)return;claimTrial.on=true;
    try{var r=await fetch('/api/copy',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+await A.getToken()},body:JSON.stringify({claim:t.id})}),d=await r.json().catch(function(){return{}});
      if(r.ok||r.status===404)markTrial('');
      if(d.item){TRIAL=false;hist=[d.item].concat(hist.filter(function(x){return x.id!==d.item.id}));if(!busy){render(d.item.copy,d.item.id)}renderHist();toast('Your trial launch is saved')}
    }catch(e){console.error('trial',e)}claimTrial.on=false}
  document.addEventListener('outpix:auth',claimTrial);setTimeout(claimTrial,1600);
  function fail(m){out.innerHTML='<div class="err">'+esc(m)+'</div>'}

  var label=go.innerHTML,busy=false;
  go.addEventListener('click',async function(){
    if(busy)return;
    var text=idea.value.trim();
    if(text.length<3){idea.focus();toast('Describe your token idea first.');return}
    var A=window.outpixAuth;
    var authed=!!(A&&A.ready&&A.authenticated);
    if(!authed&&(!A||!A.ready)&&performance.now()<6000){toast('Loading login, try again in a second.');return}
    if(!authed&&trialUsed()){if(A&&A.login)A.login();else toast('Login is still loading. Try again in a second.');return}
    busy=true;go.disabled=true;go.firstChild.textContent='Writing… ';loading();
    out.scrollIntoView({behavior:'smooth',block:'start'});
    try{
      var hd={'content-type':'application/json'};if(authed)hd.authorization='Bearer '+await A.getToken();
      var r=await fetch('/api/copy',{method:'POST',headers:hd,body:JSON.stringify({stream:true,guest:!authed,idea:text,vibe:vibe,logo:ltype,name:(document.getElementById('tname')||{}).value||'',ticker:(document.getElementById('ttick')||{}).value||''})});
      var d=await readParts(r);
      if(!r.ok||!d.copy){if(d.code==='no_credits'&&window.outpixCredits)window.outpixCredits.show();if(d.code==='guest_used'){markTrial('');if(A&&A.login)A.login()}throw new Error(d.error||(r.ok?'The connection dropped. If your launch was finished, it is in Your launches after a refresh.':'Something went wrong. Try again.'))}
      if(d.trial){markTrial(d.trial);TRIAL=true}
      render(d.copy,d.id);if(window.outpixCredits)window.outpixCredits.refresh();
      if(d.id){hist.unshift({id:d.id,t:Date.now(),idea:text,vibe:vibe,copy:d.copy});renderHist()}
    }catch(e){fail(e.message)}
    busy=false;go.disabled=false;go.innerHTML=label;
  });
  // sample finishes beside the form
  var csl=document.getElementById('csl');if(csl)csl.innerHTML=['navy','aura','chrome','gold'].map(function(k){return logoSVG(['M16 46H70V68A20 20 0 0 1 50 88H36A20 20 0 0 1 16 68Z','M74 50H78A13 13 0 0 1 78 76H72V69H78A6 6 0 0 0 78 57H74Z','M28 20h8v14h-8zM31 14h2v6h-2zM31 34h2v6h-2z','M52 14h8v18h-8zM55 8h2v6h-2zM55 32h2v8h-2z'],k)}).join('');
  // sent here by the homepage prompt: start as soon as login has loaded, or after six seconds without it
  (function(){var go1;try{go1=sessionStorage.getItem('opx_go');sessionStorage.removeItem('opx_go')}catch(e){}if(!go1||idea.value.trim().length<3)return;
    go.disabled=true;go.firstChild.textContent='Starting\u2026 ';
    (function w(){var A=window.outpixAuth;if((A&&A.ready)||performance.now()>6200){go.disabled=false;go.innerHTML=label;go.click();return}setTimeout(w,150)})()})();
})();
