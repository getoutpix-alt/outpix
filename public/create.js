(function(){
  var $=function(s){return document.querySelector(s)};
  var toastT=$('#toast'),tm;
  function toast(m){toastT.textContent=m;toastT.classList.add('on');clearTimeout(tm);tm=setTimeout(function(){toastT.classList.remove('on')},2200)}
  document.querySelectorAll('.soon').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();toast('Coming soon. Follow us for the launch.')})});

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
  function dl(name,blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)}
  var lastSVG='',lastName='outpix-logo',lastPaths=[],lastStyle='chrome';
  // ---------- Launch teaser video (canvas animation, recorded in the browser) ----------
  var VID = { W: 1080, H: 1080, DUR: 7.2, img: null, data: null, raf: 0, busy: false, ratio: 'square' };
  var RATIOS = {
    square: { name: 'Square 1:1', W: 1080, H: 1080, logo: 430, cy0: .45, cy1: .32, tick: .66, tag: .79, pill: 92, tf: 128, tw: 200 },
    portrait: { name: 'Portrait 9:16', W: 1080, H: 1920, logo: 600, cy0: .45, cy1: .375, tick: .6, tag: .69, pill: 240, tf: 150, tw: 150, tgf: 56 },
    landscape: { name: 'Landscape 16:9', W: 1920, H: 1080, logo: 380, cy0: .45, cy1: .31, tick: .655, tag: .79, pill: 74, tf: 116, tw: 640 }
  };
  var ACC = { chrome: '#e9e9ef', gold: '#f3cf6b', green: '#5dff86', glass: '#dfe7ff', neon: '#5dff9a', flat: '#f6f6f8', print: '#efdfc2', forest: '#5dd39e', navy: '#8fa8ff', outline: '#e2c492' };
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
  out.addEventListener('click',function(e){var st=e.target.closest('[data-st]');if(st&&lastPaths.length){lastStyle=st.dataset.st;lastSVG=logoSVG(lastPaths,lastStyle,bgColor);var lw=out.querySelector('.lwrap');if(lw&&kitData)lw.outerHTML=lopts(kitData);out.querySelector('.lgart').innerHTML=lastSVG;out.querySelectorAll('[data-st]').forEach(function(x){x.classList.toggle('on',x===st)});var cv=out.querySelector('#vcv');if(cv)vLoadLogo(lastSVG,function(){if(!VID.busy)vPlay(cv)});kitDraw();postDraw();return}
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
  var customLogo=null,useMine=false,kitData=null,logoPick=0,namePick=0,aiLogo=null,bgColor='',stickerImgs=null;
  function pathsFor(c,k){return k===1&&c&&c.logo_alt_paths&&c.logo_alt_paths.length?c.logo_alt_paths:((c&&c.logo_paths)||[])}
  function showingAi(){return !useMine&&logoPick===2&&aiLogo&&aiLogo.img}
  // the image every output uses: your upload, the AI render or the vector concept
  function curLogoImg(cb){
    if(useMine&&customLogo)return cb(customLogo.img);
    if(showingAi()){if(!aiLogo.rounded){var c=document.createElement('canvas'),n=Math.min(aiLogo.img.width,aiLogo.img.height)||1024;c.width=c.height=n;var x=c.getContext('2d');vRound(x,0,0,n,n,n*.22);x.clip();x.drawImage(aiLogo.img,0,0,n,n);aiLogo.rounded=c}return cb(aiLogo.rounded)}
    var im=new Image();im.onload=function(){cb(im)};im.src=URL.createObjectURL(new Blob([lastSVG],{type:'image/svg+xml'}));
  }
  function redrawAll(){
    var a=out.querySelector('.lgart');if(a)a.innerHTML=logoArt();
    var vec=!(useMine&&customLogo)&&!showingAi();out.querySelectorAll('.lstyles,.lbg').forEach(function(x){x.hidden=!vec});
    out.querySelectorAll('[data-lp]').forEach(function(x){var k=x.dataset.lp;x.classList.toggle('on',useMine?k==='mine':String(logoPick)===k)});
    var cv=out.querySelector('#vcv');if(cv)vLoadLogo(lastSVG,function(){if(!VID.busy)vPlay(cv)});kitDraw();postDraw();
  }
  function lopts(c){
    var t=function(k,lab,inner){return '<button class="lopt" data-lp="'+k+'"><span class="lthumb">'+inner+'</span><span>'+lab+'</span></button>'};
    return '<div class="lwrap"><div class="lopts">'+(customLogo?t('mine','Your logo','<img src="'+customLogo.url+'" alt="">'):'')+
      t('0','Concept A',logoSVG(pathsFor(c,0),lastStyle,bgColor))+
      (c.logo_alt_paths&&c.logo_alt_paths.length?t('1','Concept B',logoSVG(pathsFor(c,1),lastStyle,bgColor)):'')+
      t('2','AI render',aiLogo&&aiLogo.url?'<img src="'+aiLogo.url+'" alt="">':'<i class="lspin">'+(aiLogo&&aiLogo.err?'\u2715':'')+'</i>')+'</div>'+
      '<div class="lreroll"><button class="cpy" data-k="reroll"'+(aiLogo&&!aiLogo.url&&!aiLogo.err?' disabled':'')+'>\u21bb New AI render</button></div></div>';
  }
  var BGS=[['','Auto'],['#0b0b0c','Black'],['#f4f4f6','White'],['#0c3b1f','Green'],['#0f2350','Blue'],['#2b1452','Purple'],['#4a2108','Orange']];
  function bgRow(){return '<div class="chips lst lbg"'+(useMine&&customLogo||showingAi()?' hidden':'')+'><span class="lbgl">Background</span>'+BGS.map(function(b){return '<span class="sw'+(bgColor===b[0]?' on':'')+'" data-bg="'+b[0]+'" title="'+b[1]+'" style="background:'+(b[0]||'linear-gradient(135deg,#2a2a2f,#070708)')+'"></span>'}).join('')+'<label class="sw swc" title="Custom colour"><input type="color" id="bgc" value="'+(bgColor||'#1a1a1f')+'"></label></div>'}
  function setPaths(){lastPaths=pathsFor(kitData,logoPick===1?1:0);lastSVG=lastPaths.length?logoSVG(lastPaths,lastStyle,bgColor):''}
  out.addEventListener('click',function(e){var m=e.target.closest('[data-nm]');if(!m)return;var i=+m.dataset.nm;if(i===namePick)return;namePick=i;
    out.querySelectorAll('[data-nm]').forEach(function(x){var on=+x.dataset.nm===i;x.classList.toggle('on',on);var u=x.querySelector('.use');if(u)u.textContent=on?'Using':'Use'});
    var n=curName(kitData||{});lastName='outpix-'+String(n.ticker||'logo').replace(/^\$/,'').toLowerCase();redrawAll();toast('Using '+(n.name||'')+' ($'+String(n.ticker||'').replace(/^\$/,'').toUpperCase()+')')});
  (function(){var tt=document.getElementById('ttick');if(tt)tt.addEventListener('input',function(){var v=tt.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,10);if(v!==tt.value)tt.value=v})})();
  out.addEventListener('click',function(e){var b=e.target.closest('[data-lp]');if(!b)return;var k=b.dataset.lp;
    if(k==='mine'){useMine=true}else{useMine=false;logoPick=+k;if(k==='2'&&!(aiLogo&&aiLogo.img)){toast(aiLogo&&aiLogo.err?aiLogo.err:'The AI logo is still rendering\u2026');logoPick=0}}
    setPaths();redrawAll()});
  out.addEventListener('click',function(e){var b=e.target.closest('[data-bg]');if(!b)return;bgColor=b.dataset.bg;out.querySelectorAll('[data-bg]').forEach(function(x){x.classList.toggle('on',x===b)});setPaths();refreshThumbs();redrawAll()});
  out.addEventListener('input',function(e){if(e.target.id!=='bgc')return;bgColor=e.target.value;out.querySelectorAll('[data-bg]').forEach(function(x){x.classList.remove('on')});setPaths();refreshThumbs();redrawAll()});
  function refreshThumbs(){var w=out.querySelector('.lwrap');if(w&&kitData)w.outerHTML=lopts(kitData);redrawAll()}
  async function loadAiLogo(c,id){
    aiLogo={};var A=window.outpixAuth;if(!c.logo_image_prompt||!A||!A.authenticated){aiLogo.err='AI render is not available for this launch.';return refreshThumbs()}
    try{var token=await A.getToken();var r=await fetch('/api/logo',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({prompt:c.logo_image_prompt,kind:c.logo_kind||'symbol',letter:String(curName(c).ticker||'').replace(/^\$/,'')})});var d=await r.json().catch(function(){return{}});
      if(currentId!==id)return;if(!r.ok)throw new Error(d.error||'AI render failed.');
      var im=new Image();im.crossOrigin='anonymous';im.onload=function(){if(currentId!==id)return;aiLogo={url:d.url,img:im};refreshThumbs()};im.onerror=function(){aiLogo={err:'AI render failed.'};refreshThumbs()};im.src=d.url;
    }catch(err){if(currentId===id){aiLogo={err:err.message};refreshThumbs()}}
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
    if(k==='reroll'){if(!kitData)return;logoPick=2;b.disabled=true;b.textContent='Rendering\u2026';return loadAiLogo(kitData,currentId)}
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
  var PI={tpl:'launch',size:'wide'},PSIZE={wide:{n:'16:9',W:1600,H:900},square:{n:'1:1',W:1080,H:1080},tall:{n:'4:5',W:1080,H:1350}},PTPL={launch:'Launch',quote:'Tagline',mascot:'Mascot'};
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
  function postDraw(){
    var cv=out.querySelector('#pcv');if(!cv)return;var S=PSIZE[PI.size];cv.width=S.W;cv.height=S.H;cv.className='p-'+PI.size;
    var note=out.querySelector('#pnote');
    kitLogo(function(logo){loadMascot(function(masc){
      var c=cv.getContext('2d'),W=S.W,H=S.H,tk=kTick(),nm=kName(),tag=(kitData&&kitData.tagline)||'',acc=useMine&&customLogo?'#5dff9a':(ACC[lastStyle]||'#fff'),sc=Math.min(W,H)/1080;
      var tpl=PI.tpl;if(tpl==='mascot'&&!masc){tpl='launch';if(note)note.textContent='Generate a mascot below to use the Mascot layout.'}else if(note)note.textContent='Sized for X: '+S.W+'\u00d7'+S.H+'.';
      kBg(c,W,H);
      function pill(x,y,txt,center){c.font='500 '+Math.round(24*sc)+'px "Geist Mono", ui-monospace, monospace';var lw=c.measureText(txt).width+70*sc,h=54*sc,x0=center?x-lw/2:x;
        c.fillStyle='rgba(20,20,23,.92)';c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=2;vRound(c,x0,y-h/2,lw,h,h/2);c.fill();c.stroke();
        c.fillStyle=acc;c.beginPath();c.arc(x0+28*sc,y,7*sc,0,7);c.fill();c.fillStyle='#e4e4ea';c.textAlign='left';c.textBaseline='middle';c.fillText(txt,x0+46*sc,y+1);c.textBaseline='alphabetic'}
      function wm(){c.globalAlpha=.55;c.textAlign='right';c.fillStyle='#76767e';c.font='500 '+Math.round(20*sc)+'px "Geist Mono", ui-monospace, monospace';c.fillText('made with outpix.xyz',W-36*sc,H-32*sc);c.globalAlpha=1}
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
  // ---------- share to gallery ----------
  out.addEventListener('click',async function(e){var b=e.target.closest('[data-share]');if(!b||!currentId||sharedIds[currentId])return;
    var A=window.outpixAuth;if(!A||!A.authenticated){A&&A.login();return}
    b.disabled=true;b.textContent='Sharing\u2026';
    try{var token=await A.getToken();var r=await fetch('/api/gallery',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({id:currentId,style:lastStyle,pick:logoPick===1?1:0,name:namePick})});var d=await r.json().catch(function(){return{}});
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
  var currentId='',hist=[],sharedIds={},currentRenderId=null;
  function render(c,id){
    store={};currentId=id||'';
    if(id!==currentRenderId)namePick=0;
    var names=(c.names||[]).map(function(n,i){return '<div class="nm'+(i===namePick?' on':'')+'" data-nm="'+i+'"><b>'+esc(n.name)+'</b><span class="tk">$'+esc(String(n.ticker||'').replace(/^\$/,''))+'</span><span class="use">'+(i===namePick?'Using':'Use')+'</span><p>'+esc(n.why)+(n.mine?'<span class="mine">your pick</span>':'')+'</p></div>'}).join('');
    var namesTxt=(c.names||[]).map(function(n){return n.name+' ($'+String(n.ticker||'').replace(/^\$/,'')+')'}).join('\n');
    var thread=(c.thread||[]).map(function(t,i){store['t'+i]=t;return '<div class="tw"><i>'+(i+1)+'/'+(c.thread.length)+'</i><span>'+esc(t)+'</span><button class="cpy" data-c="t'+i+'">Copy</button></div>'}).join('');
    if(id!==currentRenderId){if(!c._st){var ks=Object.keys(LOGO_STYLES);c._st=ks[Math.floor(Math.random()*ks.length)]}lastStyle=c._st;currentRenderId=id;logoPick=0;aiLogo=null;stickerImgs=null;bgColor='';kitData=c;setTimeout(function(){loadAiLogo(c,id)},0)}
    kitData=c;lastPaths=pathsFor(c,logoPick===1?1:0);lastSVG=lastPaths.length?logoSVG(lastPaths,lastStyle,bgColor):'';
    var tk=curName(c).ticker?String(curName(c).ticker).replace(/^\$/,'').toLowerCase():'logo';lastName='outpix-'+tk;
    var logo=lastSVG?'<div class="ob lg"><div class="oh"><span class="lbl">Logo</span><span class="dls">'+(currentId?'<button class="cpy shr" data-share>'+(sharedIds[currentId]?'Shared \u2713':'Share to gallery')+'</button>':'')+'<button class="cpy" data-dl="png">PNG</button><button class="cpy" data-dl="svg">SVG</button></span></div><div class="lgart">'+logoArt()+'</div>'+lopts(c)+'<div class="chips lst lstyles"'+(useMine&&customLogo||showingAi()?' hidden':'')+'>'+Object.keys(LOGO_STYLES).map(function(k){return '<span class="chip'+(k===lastStyle?' on':'')+'" data-st="'+k+'">'+LOGO_STYLES[k].name+'</span>'}).join('')+'</div>'+bgRow()+'</div>':'';
    out.innerHTML=logo+
      block('names','Name ideas',names,false,namesTxt)+
      block('tag','Tagline','<div class="ot big">'+esc(c.tagline)+'</div>',false,c.tagline)+
      block('bio','X bio · '+String(c.x_bio||'').length+' chars','<div class="ot">'+esc(c.x_bio)+'</div>',false,c.x_bio)+
      block('pons','Pons listing','<div class="ot">'+esc(c.pons_description)+'</div>',!lastSVG,c.pons_description)+
      (lastSVG?'<div class="ob wide vid"><div class="oh"><span class="lbl">Launch video · 7s · 1080×1080</span><span class="dls"><button class="cpy" data-v="play">Replay</button><button class="cpy" data-v="rec">Download MP4</button></span></div><canvas id="vcv" width="1080" height="1080"></canvas><div class="chips lst">'+Object.keys(RATIOS).map(function(k){return '<span class="chip'+(k===VID.ratio?' on':'')+'" data-r="'+k+'">'+RATIOS[k].name+'</span>'}).join('')+'</div><p class="vnote">Plays in real time while it records, keep this tab open.</p></div>':'')+
      (lastSVG?postHTML():'')+
      (lastSVG?kitHTML():'')+
      block('thread','Launch thread',thread,true,(c.thread||[]).join('\n\n'))+
      block('mascot','Mascot','<div class="mwrap"><div class="mimg" id="mimg"><div class="mph"><b>Turn the prompt into a mascot</b><span>1024\u00d71024 PNG \u00b7 1 free per day, then 2 credits</span><button class="btn btn-w btn-sm" data-m="go">Generate mascot</button></div></div><div class="mtxt"><span class="lbl">Prompt</span><div class="ot" style="color:var(--tx2);font-size:15px">'+esc(c.mascot_prompt)+'</div></div></div>',true,c.mascot_prompt);
    lastMascot=c.mascot_prompt||'';lastMascotUrl='';
    kitData=c;
    if(lastSVG){vMount(c);kitDraw();postDraw()}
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
      var r=await fetch('/api/copy',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({idea:text,vibe:vibe,logo:ltype,name:(document.getElementById('tname')||{}).value||'',ticker:(document.getElementById('ttick')||{}).value||''})});
      var d=await r.json().catch(function(){return{}});
      if(!r.ok){if(d.code==='no_credits'&&window.outpixCredits)window.outpixCredits.show();throw new Error(d.error||'Something went wrong. Try again.')}
      render(d.copy,d.id);if(window.outpixCredits)window.outpixCredits.refresh();
      if(d.id){hist.unshift({id:d.id,t:Date.now(),idea:text,vibe:vibe,copy:d.copy});renderHist()}
    }catch(e){fail(e.message)}
    busy=false;go.disabled=false;go.innerHTML=label;
  });
})();
