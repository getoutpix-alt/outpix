(function(){
  var L=window.outpixLogo,grid=document.getElementById('grid'),cnt=document.getElementById('gcount');
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function ago(t){var s=(Date.now()-t)/1000;if(s<3600)return Math.max(1,Math.floor(s/60))+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago'}
  var CREATOR=(location.search.match(/[?&]c=([a-f0-9]{6,10})/)||[])[1]||'';
  var sort='new',liked={};try{liked=JSON.parse(localStorage.getItem('opx_liked')||'{}')}catch(e){}
  var tabs=document.getElementById('gtabs');
  if(tabs)tabs.addEventListener('click',function(e){var b=e.target.closest('[data-s]');if(!b||b.dataset.s===sort)return;sort=b.dataset.s;tabs.querySelectorAll('[data-s]').forEach(function(x){x.classList.toggle('on',x===b)});load()});
  grid.addEventListener('click',async function(e){var b=e.target.closest('[data-like]');if(!b)return;var A=window.outpixAuth;if(!A||!A.authenticated){A&&A.login&&A.login();return}
    var id=b.dataset.like,n=b.querySelector('b'),was=b.classList.contains('on');b.classList.toggle('on',!was);n.textContent=Math.max(0,(+n.textContent||0)+(was?-1:1));b.classList.add('pop');setTimeout(function(){b.classList.remove('pop')},350);
    try{var tok=await A.getToken();var r=await fetch('/api/gallery',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tok},body:JSON.stringify({like:id})});var d=await r.json();if(!r.ok)throw 0;
      b.classList.toggle('on',d.liked);n.textContent=d.likes;if(d.liked)liked[id]=1;else delete liked[id];try{localStorage.setItem('opx_liked',JSON.stringify(liked))}catch(e){}}
    catch(err){b.classList.toggle('on',was);n.textContent=Math.max(0,(+n.textContent||0)+(was?1:-1))}});
  var HEART='<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>';
  // ---- trending carousel ----
  var tr=document.getElementById('gtrend'),track=document.getElementById('gtrack'),auto=null,touched=false;
  function slide(dir){var c=track.querySelector('.gtc');if(!c)return;var w=c.getBoundingClientRect().width+14,max=track.scrollWidth-track.clientWidth-2;
    if(dir>0&&track.scrollLeft>=max)track.scrollTo({left:0,behavior:'smooth'});else track.scrollBy({left:dir*w,behavior:'smooth'})}
  if(tr){tr.querySelectorAll('.gtar').forEach(function(b){b.addEventListener('click',function(){touched=true;slide(+b.dataset.dir)})});
    ['pointerdown','touchstart','wheel'].forEach(function(ev){track.addEventListener(ev,function(){touched=true},{passive:true})})}
  if(!CREATOR)fetch('/api/gallery?sort=trending',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){
    var it=(d.items||[]).slice(0,10);if(!tr||it.length<3)return;
    track.innerHTML=it.map(function(x,i){return '<a class="gtc" href="#g-'+esc(x.id)+'"><div class="gtimg">'+L.svg(x.logo_paths,x.style)+'</div><div class="gtn"><i>'+(i+1)+'</i><b>'+esc(x.name)+'</b></div><div class="gtm"><span>$'+esc(x.ticker)+'</span><em>'+HEART+(x.likes||0)+'</em></div></a>'}).join('');
    tr.hidden=false;
    auto=setInterval(function(){if(!touched&&!document.hidden)slide(1)},3200);
  }).catch(function(){});
  function load(){grid.innerHTML='<div class="gsk"></div><div class="gsk"></div><div class="gsk"></div><div class="gsk"></div>';
  fetch('/api/gallery?'+(CREATOR?'creator='+CREATOR:'sort='+sort),{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){
    var items=d.items||[];
    if(CREATOR){var h=document.querySelector('.gpage h1'),eb=document.querySelector('.gpage .eb'),sb=document.querySelector('.gpage .sub'),tb=document.getElementById('gtabs');if(tb)tb.hidden=true;
      if(d.creator){eb.textContent='Creator';h.innerHTML=esc(d.creator.name);sb.innerHTML=d.creator.count+' launch'+(d.creator.count===1?'':'es')+' shared \u00b7 '+d.creator.likes+' like'+(d.creator.likes===1?'':'s')+' \u00b7 <a href="gallery">Back to gallery</a>';document.title=d.creator.name+' \u00b7 Outpix'}
      else{h.textContent='Creator not found';sb.innerHTML='<a href="gallery">Back to gallery</a>'}}
    if(cnt&&d.launches>=25)cnt.textContent=d.launches.toLocaleString('en-US')+' launches written so far';
    if(!items.length){grid.innerHTML='<div class="gempty"><b>The gallery is waiting for its first launch.</b><span>Write yours and tap "Share to gallery" on the logo.</span><a href="create" class="btn btn-w btn-sm">Write a launch</a></div>';return}
    grid.innerHTML=items.map(function(it){return '<article class="gitem" id="g-'+esc(it.id)+'"><div class="gart">'+L.svg(it.logo_paths,it.style)+'</div><div class="gtx"><div class="gtop"><b>'+esc(it.name)+'</b><span class="tk">$'+esc(it.ticker)+'</span></div><p>'+esc(it.tagline)+'</p>'+(it.by&&!CREATOR?'<a class="gby" href="gallery?c='+esc(it.by)+'">by '+esc(it.byn||'creator')+'</a>':'')+'<span class="gmeta">'+esc((L.STYLES[it.style]||{}).name||'')+' \u00b7 '+ago(it.t)+'</span>'+'<a class="gremix" href="create?remix='+esc(it.id)+'">Remix</a><button class="glike'+(liked[it.id]?' on':'')+'" data-like="'+esc(it.id)+'" aria-label="Like">'+HEART+'<b>'+(it.likes||0)+'</b></button></div></article>'}).join('');
  }).catch(function(){grid.innerHTML='<div class="gempty"><b>Could not load the gallery.</b><span>Refresh to try again.</span></div>'})}
  load();
  var t=document.getElementById('toast'),tm;
  document.querySelectorAll('.soon').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();t.textContent='Coming soon. Follow us for the launch.';t.classList.add('on');clearTimeout(tm);tm=setTimeout(function(){t.classList.remove('on')},2200)})});
})();
