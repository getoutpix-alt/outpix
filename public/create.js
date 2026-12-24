(function(){
  var $=function(s){return document.querySelector(s)};
  var toastT=$('#toast'),tm;
  function toast(m){toastT.textContent=m;toastT.classList.add('on');clearTimeout(tm);tm=setTimeout(function(){toastT.classList.remove('on')},2200)}
  document.querySelectorAll('.soon').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();toast('Coming soon. Follow us for the launch.')})});

  var idea=$('#idea'),cnt=$('#cnt'),go=$('#go'),out=$('#out'),quota=$('#quota'),vibe='degen';
  try{var saved=sessionStorage.getItem('opx_idea');if(saved)idea.value=saved}catch(e){}
  function count(){cnt.textContent=idea.value.length+' / 400'}
  idea.addEventListener('input',function(){count();try{sessionStorage.setItem('opx_idea',idea.value)}catch(e){}});count();
  $('#vibes').addEventListener('click',function(e){var c=e.target.closest('.chip');if(!c)return;document.querySelectorAll('#vibes .chip').forEach(function(x){x.classList.toggle('on',x===c)});vibe=c.dataset.v});

  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var store={};
  function block(id,label,inner,wide,copyText){store[id]=copyText;return '<div class="ob'+(wide?' wide':'')+'"><div class="oh"><span class="lbl">'+label+'</span><button class="cpy" data-c="'+id+'">Copy</button></div>'+inner+'</div>'}
  out.addEventListener('click',function(e){var b=e.target.closest('[data-c]');if(!b)return;var t=store[b.dataset.c];if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){toast('Copied')},function(){toast('Copy failed')});});


  var LOGO_STYLES=window.outpixLogo.STYLES,logoSVG=window.outpixLogo.svg;
  function dl(name,blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)}
  var lastSVG='',lastName='outpix-logo',lastPaths=[],lastStyle='chrome';
  // ---------- Launch teaser video (canvas animation, recorded in the browser) ----------
  var VID = { W: 1080, H: 1080, DUR: 7.2, img: null, data: null, raf: 0, busy: false, ratio: 'square' };
  var RATIOS = {
    square: { name: 'Square 1:1', W: 1080, H: 1080, logo: 430, cy0: .45, cy1: .32, tick: .66, tag: .79, pill: 92, tf: 128, tw: 200 },
    portrait: { name: 'Portrait 9:16', W: 1080, H: 1920, logo: 600, cy0: .45, cy1: .375, tick: .6, tag: .69, pill: 240, tf: 150, tw: 150, tgf: 56 },
    landscape: { name: 'Landscape 16:9', W: 1920, H: 1080, logo: 380, cy0: .45, cy1: .31, tick: .655, tag: .79, pill: 74, tf: 116, tw: 640 }
  };
  var ACC = { chrome: '#e9e9ef', gold: '#f3cf6b', green: '#5dff86', glass: '#dfe7ff', neon: '#5dff9a', flat: '#f6f6f8' };
  function vEase(x) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3) }
  function vSeg(t, a, b) { return Math.min(1, Math.max(0, (t - a) / (b - a))) }
  function vLoadLogo(svg, cb) {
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
  function vDraw(ctx, t) {
    var R = RATIOS[VID.ratio] || RATIOS.square, W = R.W, H = R.H, d = VID.data || {}, acc = ACC[lastStyle] || '#fff';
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
      ctx.shadowColor = acc; ctx.shadowBlur = 60 * a; ctx.globalAlpha *= a;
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
    var tk = String((d.names && d.names[0] && d.names[0].ticker) || 'TOKEN').replace(/^\$/, '').toUpperCase();
    var nm = (d.names && d.names[0] && d.names[0].name) || '';
    var k1 = vEase(vSeg(t, 1.9, 2.7));
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = fin * fout * k1;
    ctx.fillStyle = '#fafafa'; ctx.font = '700 ' + R.tf + 'px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.fillText('$' + tk, W / 2, H * R.tick + 30 * (1 - k1));
    ctx.globalAlpha = fin * fout * vEase(vSeg(t, 2.3, 3.0));
    ctx.fillStyle = '#8d8d96'; ctx.font = '500 30px "Geist Mono", ui-monospace, monospace';
    ctx.fillText(nm.toUpperCase().split('').join(' '), W / 2, H * R.tick + 58);
    // tagline
    ctx.font = '600 ' + (R.tgf || 46) + 'px "Bricolage Grotesque", system-ui, sans-serif';
    var lines = vWrap(ctx, d.tagline || '', W - R.tw);
    lines.forEach(function (ln, i) {
      var k = vEase(vSeg(t, 3.0 + i * .35, 3.7 + i * .35));
      ctx.globalAlpha = fin * fout * k; ctx.fillStyle = i ? '#a3a3ab' : '#f4f4f6';
      ctx.fillText(ln, W / 2, H * R.tag + i * ((R.tgf || 46) + 12) + 20 * (1 - k));
    });
    // pill
    var kp = vEase(vSeg(t, 4.6, 5.3));
    ctx.globalAlpha = fin * fout * kp;
    ctx.font = '500 26px "Geist Mono", ui-monospace, monospace';
    var label = 'LAUNCHING ON PONS · ROBINHOOD CHAIN', lw = ctx.measureText(label).width + 90, py = H - R.pill;
    ctx.fillStyle = 'rgba(20,20,23,.9)'; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
    vRound(ctx, W / 2 - lw / 2, py - 34, lw, 62, 31); ctx.fill(); ctx.stroke();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(W / 2 - lw / 2 + 34, py - 3, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#e4e4ea'; ctx.textAlign = 'left'; ctx.fillText(label, W / 2 - lw / 2 + 56, py + 6);
    // watermark
    ctx.globalAlpha = fin * fout * .55; ctx.textAlign = 'right'; ctx.fillStyle = '#76767e';
    ctx.font = '500 20px "Geist Mono", ui-monospace, monospace'; ctx.fillText('made with outpix.xyz', W - 40, 52);
    ctx.globalAlpha = 1; ctx.textAlign = 'center';
  }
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
      if (ext === 'webm') toast('Saved as WebM. For X, open it in Safari or convert to MP4.');
    };
    rec.start(200); vPlay(cv, function () { setTimeout(function () { rec.stop() }, 150) });
  }
  function vMount(c) {
    VID.data = c; var cv = out.querySelector('#vcv'); if (!cv) return; vSetRatio(cv, VID.ratio);
    vLoadLogo(lastSVG, function () { (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { vPlay(cv) }) });
  }
  out.addEventListener('click', function (e) {
    var b = e.target.closest('[data-v]'); if (!b) return; var cv = out.querySelector('#vcv'); if (!cv) return;
    if (b.dataset.v === 'play') { if (!VID.busy) vPlay(cv) } else vRecord(cv, b);
  });
  function vSetRatio(cv, r) { var R = RATIOS[r]; if (!R) return; VID.ratio = r; cv.width = R.W; cv.height = R.H; cv.className = 'r-' + r; var l = out.querySelector('.vid .lbl'); if (l) l.textContent = 'Launch video \u00b7 7s \u00b7 ' + R.W + '\u00d7' + R.H }
  out.addEventListener('click', function (e) {
    var b = e.target.closest('[data-r]'); if (!b || VID.busy) return; var cv = out.querySelector('#vcv'); if (!cv) return;
    vSetRatio(cv, b.dataset.r); out.querySelectorAll('[data-r]').forEach(function (x) { x.classList.toggle('on', x === b) }); vPlay(cv);
  });
  out.addEventListener('click',function(e){var st=e.target.closest('[data-st]');if(st&&lastPaths.length){lastStyle=st.dataset.st;lastSVG=logoSVG(lastPaths,lastStyle);out.querySelector('.lgart').innerHTML=lastSVG;out.querySelectorAll('[data-st]').forEach(function(x){x.classList.toggle('on',x===st)});var cv=out.querySelector('#vcv');if(cv)vLoadLogo(lastSVG,function(){if(!VID.busy)vPlay(cv)});return}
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
      if(!r.ok)throw new Error(d.error||'Mascot generation failed. Try again.');
      lastMascotUrl=d.url;
      mShow('<img src="'+esc(d.url)+'" alt="Generated mascot"><div class="mact"><button class="cpy" data-m="dl">Download PNG</button><button class="cpy" data-m="go">Regenerate</button><span class="hint">'+(typeof d.left==='number'?d.left+' left today':'')+'</span></div>');
    }catch(e){mShow('<div class="mph"><b>'+esc(e.message)+'</b><button class="btn btn-o btn-sm" data-m="go">Try again</button></div>')}
    mBusy=false;
  }
  out.addEventListener('click',function(e){var b=e.target.closest('[data-m]');if(!b)return;
    if(b.dataset.m==='go')return mGo();
    if(b.dataset.m==='dl'&&lastMascotUrl){fetch(lastMascotUrl).then(function(r){return r.blob()}).then(function(bl){dl(lastName+'-mascot.png',bl)}).catch(function(){window.open(lastMascotUrl,'_blank','noopener')})}
  });
  // ---------- share to gallery ----------
  out.addEventListener('click',async function(e){var b=e.target.closest('[data-share]');if(!b||!currentId||sharedIds[currentId])return;
    var A=window.outpixAuth;if(!A||!A.authenticated){A&&A.login();return}
    b.disabled=true;b.textContent='Sharing\u2026';
    try{var token=await A.getToken();var r=await fetch('/api/gallery',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({id:currentId,style:lastStyle})});var d=await r.json().catch(function(){return{}});
      if(!r.ok)throw new Error(d.error||'Could not share right now.');
      sharedIds[currentId]=1;b.textContent='Shared \u2713';toast('Added to the gallery');renderHist();
    }catch(err){b.disabled=false;b.textContent='Share to gallery';toast(err.message)}
  });
  // ---------- your launches (history) ----------
  var histEl=$('#hist'),histLoaded=false;
  function ago(t){var s=(Date.now()-t)/1000;if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago'}
  function renderHist(){
    if(!histEl)return;if(!hist.length){histEl.innerHTML='';return}
    histEl.innerHTML='<div class="hhead"><span class="lbl">Your launches</span><span class="hint">Saved to your account \u00b7 last 20</span></div><div class="hlist">'+hist.map(function(h,i){var c=h.copy||{},n=(c.names&&c.names[0])||{};
      return '<button class="hrow'+(h.id===currentId?' on':'')+'" data-h="'+i+'"><span class="hlogo">'+(c.logo_paths&&c.logo_paths.length?logoSVG(c.logo_paths,'chrome'):'')+'</span><span class="htxt"><b>'+esc(n.name||'Untitled')+' <i>$'+esc(String(n.ticker||'').replace(/^\$/,''))+'</i></b><span>'+esc(c.tagline||h.idea||'')+'</span></span><span class="hmeta">'+(sharedIds[h.id]?'<em>In gallery</em>':'')+ago(h.t)+'</span></button>'}).join('')+'</div>';
  }
  if(histEl)histEl.addEventListener('click',function(e){var b=e.target.closest('[data-h]');if(!b)return;var h=hist[+b.dataset.h];if(!h)return;render(h.copy,h.id);renderHist();out.scrollIntoView({behavior:'smooth',block:'start'})});
  async function loadHist(){
    var A=window.outpixAuth;if(histLoaded||!A||!A.ready||!A.authenticated)return;histLoaded=true;
    try{var token=await A.getToken();var r=await fetch('/api/history',{headers:{authorization:'Bearer '+token}});var d=await r.json();
      (d.items||[]).forEach(function(x){if(x.shared)sharedIds[x.id]=1});
      var have={};hist.forEach(function(x){have[x.id]=1});hist=hist.concat((d.items||[]).filter(function(x){return !have[x.id]}));renderHist();
    }catch(e){histLoaded=false}
  }
  document.addEventListener('outpix:auth',loadHist);setTimeout(loadHist,1500);
  var currentId='',hist=[],sharedIds={};
  function render(c,id){
    store={};currentId=id||'';
    var names=(c.names||[]).map(function(n){return '<div class="nm"><b>'+esc(n.name)+'</b><span class="tk">$'+esc(String(n.ticker||'').replace(/^\$/,''))+'</span><span></span><p>'+esc(n.why)+'</p></div>'}).join('');
    var namesTxt=(c.names||[]).map(function(n){return n.name+' ($'+String(n.ticker||'').replace(/^\$/,'')+')'}).join('\n');
    var thread=(c.thread||[]).map(function(t,i){store['t'+i]=t;return '<div class="tw"><i>'+(i+1)+'/'+(c.thread.length)+'</i><span>'+esc(t)+'</span><button class="cpy" data-c="t'+i+'">Copy</button></div>'}).join('');
    lastPaths=c.logo_paths||[];lastSVG=lastPaths.length?logoSVG(lastPaths,lastStyle):'';
    var tk=(c.names&&c.names[0]&&c.names[0].ticker)?String(c.names[0].ticker).replace(/^\$/,'').toLowerCase():'logo';lastName='outpix-'+tk;
    var logo=lastSVG?'<div class="ob lg"><div class="oh"><span class="lbl">Logo</span><span class="dls">'+(currentId?'<button class="cpy shr" data-share>'+(sharedIds[currentId]?'Shared \u2713':'Share to gallery')+'</button>':'')+'<button class="cpy" data-dl="png">PNG</button><button class="cpy" data-dl="svg">SVG</button></span></div><div class="lgart">'+lastSVG+'</div><div class="chips lst">'+Object.keys(LOGO_STYLES).map(function(k){return '<span class="chip'+(k===lastStyle?' on':'')+'" data-st="'+k+'">'+LOGO_STYLES[k].name+'</span>'}).join('')+'</div></div>':'';
    out.innerHTML=logo+
      block('names','Name ideas',names,false,namesTxt)+
      block('tag','Tagline','<div class="ot big">'+esc(c.tagline)+'</div>',false,c.tagline)+
      block('bio','X bio · '+String(c.x_bio||'').length+' chars','<div class="ot">'+esc(c.x_bio)+'</div>',false,c.x_bio)+
      block('pons','Pons listing','<div class="ot">'+esc(c.pons_description)+'</div>',!lastSVG,c.pons_description)+
      (lastSVG?'<div class="ob wide vid"><div class="oh"><span class="lbl">Launch video · 7s · 1080×1080</span><span class="dls"><button class="cpy" data-v="play">Replay</button><button class="cpy" data-v="rec">Download MP4</button></span></div><canvas id="vcv" width="1080" height="1080"></canvas><div class="chips lst">'+Object.keys(RATIOS).map(function(k){return '<span class="chip'+(k===VID.ratio?' on':'')+'" data-r="'+k+'">'+RATIOS[k].name+'</span>'}).join('')+'</div><p class="vnote">Plays in real time while it records, keep this tab open.</p></div>':'')+
      block('thread','Launch thread',thread,true,(c.thread||[]).join('\n\n'))+
      block('mascot','Mascot','<div class="mwrap"><div class="mimg" id="mimg"><div class="mph"><b>Turn the prompt into a mascot</b><span>1024\u00d71024 PNG \u00b7 3 free per day during beta</span><button class="btn btn-w btn-sm" data-m="go">Generate mascot</button></div></div><div class="mtxt"><span class="lbl">Prompt</span><div class="ot" style="color:var(--tx2);font-size:15px">'+esc(c.mascot_prompt)+'</div></div></div>',true,c.mascot_prompt);
    lastMascot=c.mascot_prompt||'';lastMascotUrl='';
    if(lastSVG)vMount(c);
  }
  function loading(){
    var sk='<div class="sk" style="width:70%"></div><div class="sk"></div><div class="sk" style="width:55%"></div>';
    out.innerHTML='<div class="ob lg"><div class="oh"><span class="lbl">Logo</span></div><div class="lgart sk2"></div></div>'+['Name ideas','Tagline','X bio','Pons listing'].map(function(l){return '<div class="ob"><div class="oh"><span class="lbl">'+l+'</span></div>'+sk+'</div>'}).join('')+'<div class="ob wide"><div class="oh"><span class="lbl">Launch thread</span></div>'+sk+sk+'</div>';
  }
  function fail(m){out.innerHTML='<div class="err">'+esc(m)+'</div>'}

  var label=go.innerHTML,busy=false;
  go.addEventListener('click',async function(){
    if(busy)return;
    var text=idea.value.trim();
    if(text.length<3){idea.focus();toast('Describe your token idea first.');return}
    var A=window.outpixAuth;
    if(!A||!A.ready){toast('Loading login, try again in a second.');return}
    if(!A.authenticated){A.login();return}
    busy=true;go.disabled=true;go.firstChild.textContent='Writing… ';loading();
    out.scrollIntoView({behavior:'smooth',block:'start'});
    try{
      var token=await A.getToken();
      var r=await fetch('/api/copy',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({idea:text,vibe:vibe})});
      var d=await r.json().catch(function(){return{}});
      if(!r.ok)throw new Error(d.error||'Something went wrong. Try again.');
      render(d.copy,d.id);
      if(d.id){hist.unshift({id:d.id,t:Date.now(),idea:text,vibe:vibe,copy:d.copy});renderHist()}
      if(typeof d.left==='number')quota.textContent=d.left+' left today · free during beta';
    }catch(e){fail(e.message)}
    busy=false;go.disabled=false;go.innerHTML=label;
  });
})();
