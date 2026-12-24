(function(){
  var L=window.outpixLogo,grid=document.getElementById('grid'),cnt=document.getElementById('gcount');
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function ago(t){var s=(Date.now()-t)/1000;if(s<3600)return Math.max(1,Math.floor(s/60))+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago'}
  var CREATOR=(location.search.match(/[?&]c=([a-f0-9]{6,10})/)||[])[1]||'';
  var sort='new',liked={};try{liked=JSON.parse(localStorage.getItem('opx_liked')||'{}')}catch(e){}
  var tabs=document.getElementById('gtabs');
  if(tabs)tabs.addEventListener('click',function(e){var b=e.target.closest('[data-s]');if(!b||b.dataset.s===sort)return;sort=b.dataset.s;tabs.querySelectorAll('[data-s]').forEach(function(x){x.classList.toggle('on',x===b)});load()});
  var SHARE='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10V2M5 5l3-3 3 3"/><path d="M3 9v4h10V9"/></svg>';
  var toast=function(m){var t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(toast.tm);toast.tm=setTimeout(function(){t.classList.remove('on')},2200)};
  function share(url,text){var mob=/iPhone|iPad|Android/i.test(navigator.userAgent);
    if(mob&&navigator.share){navigator.share({text:text,url:url}).catch(function(){});return}
    window.open('https://x.com/intent/post?text='+encodeURIComponent(text)+'&url='+encodeURIComponent(url),'_blank','noopener')}
  document.addEventListener('click',function(e){var b=e.target.closest('[data-share]');if(!b)return;e.preventDefault();
    share(location.origin+'/s/'+b.dataset.share,'$'+b.dataset.tk+' made with @getoutpix')});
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
  var CR=null,MINE=[],ME=null,cr=document.getElementById('gcr');
  function av(a,cls){return '<span class="'+(cls||'gav')+'">'+(a?L.svg(a.logo_paths,a.style):'')+'</span>'}
  function renderCreator(){if(!CR)return;var own=ME&&ME.cid===CR.id;cr.hidden=false;
    cr.innerHTML='<div class="gcrh">'+av(CR.avatar,'gav gav-l')+'<div class="gcri"><h1>'+esc(CR.name)+'</h1><div class="gcrs"><span><b>'+CR.count+'</b> launch'+(CR.count===1?'':'es')+'</span><span><b>'+CR.likes+'</b> like'+(CR.likes===1?'':'s')+'</span></div>'+
      '<div class="gcrb"><button class="btn btn-w btn-sm" data-pshare>Share profile</button>'+(own?'<button class="btn btn-o btn-sm" data-edit>Edit profile</button>':'')+'<a class="btn btn-o btn-sm" href="gallery">Gallery</a></div></div></div>'+
      (own?'<form class="gedit" id="gedit" hidden><label>Display name<input name="n" maxlength="20" autocomplete="off" value="'+esc(CR.custom?CR.name:'')+'" placeholder="Pick a name"></label><div class="gedl">Avatar</div><div class="gpick">'+
        MINE.map(function(it){return '<button type="button" class="gpk'+(CR.avatar&&CR.avatar.id===it.id?' on':'')+'" data-av="'+esc(it.id)+'">'+L.svg(it.logo_paths,it.style)+'</button>'}).join('')+
        '</div><div class="gedf"><button class="btn btn-w btn-sm" type="submit">Save</button><span class="gerr" id="gerr"></span></div></form>':'')}
  cr.addEventListener('click',function(e){
    if(e.target.closest('[data-pshare]')){share(location.origin+'/u/'+CR.id,CR.name+' on @getoutpix');return}
    if(e.target.closest('[data-edit]')){var f=document.getElementById('gedit');f.hidden=!f.hidden;if(!f.hidden)f.querySelector('input').focus();return}
    var pk=e.target.closest('[data-av]');if(pk){cr.querySelectorAll('.gpk').forEach(function(x){x.classList.toggle('on',x===pk)})}});
  cr.addEventListener('submit',async function(e){e.preventDefault();var f=e.target,er=document.getElementById('gerr'),bt=f.querySelector('[type=submit]'),A=window.outpixAuth;if(!A||!A.authenticated){A&&A.login&&A.login();return}
    var on=f.querySelector('.gpk.on'),body={profile:{name:f.n.value.trim(),avatar:on?on.dataset.av:''}};er.textContent='';bt.disabled=true;
    try{var tok=await A.getToken();var r=await fetch('/api/gallery',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tok},body:JSON.stringify(body)});var d=await r.json();
      if(!r.ok){er.textContent=d.error||'Could not save.';bt.disabled=false;return}
      CR.name=d.profile.n;CR.custom=true;var a=MINE.find(function(it){return it.id===d.profile.av});if(a)CR.avatar={id:a.id,logo_paths:a.logo_paths,style:a.style};
      MINE.forEach(function(it){it.byn=CR.name});document.title=CR.name+' \u00b7 Outpix';renderCreator();toast('Profile saved')}
    catch(err){er.textContent='Could not save, try again.';bt.disabled=false}});
  async function whoami(){var A=window.outpixAuth;if(!A||!A.authenticated||ME)return;try{var tok=await A.getToken();var r=await fetch('/api/gallery?me=1',{headers:{authorization:'Bearer '+tok}});if(!r.ok)return;ME=await r.json();
    var m=document.getElementById('gme');if(m&&!CREATOR){m.href='gallery?c='+ME.cid;m.hidden=false}if(CREATOR&&CR)renderCreator()}catch(e){}}
  document.addEventListener('outpix:auth',function(e){if(e.detail&&e.detail.authenticated)whoami()});whoami();
  function loadBoard(){grid.className='gboard';grid.innerHTML='<div class="gsk gsk-row"></div><div class="gsk gsk-row"></div><div class="gsk gsk-row"></div>';
    fetch('/api/gallery?board=week',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){var b=d.board||[];
      if(!b.length){grid.innerHTML='<div class="gempty"><b>No creators on the board this week yet.</b><span>Share a launch to the gallery and climb the board.</span><a href="create" class="btn btn-w btn-sm">Write a launch</a></div>';return}
      grid.innerHTML='<div class="gbh"><b>This week</b><span>Likes count 3x, each shared launch counts 1</span></div>'+b.map(function(c,i){return '<a class="gbr'+(i<3?' top':'')+'" href="gallery?c='+esc(c.id)+'"><i>'+(i+1)+'</i>'+av(c.avatar)+'<b>'+esc(c.name||'creator')+'</b><span class="gbn"><em>'+c.launches+'</em> launch'+(c.launches===1?'':'es')+'</span><span class="gbn gbl">'+HEART+'<em>'+c.likes+'</em></span></a>'}).join('')
    }).catch(function(){grid.innerHTML='<div class="gempty"><b>Could not load the board.</b><span>Refresh to try again.</span></div>'})}
  function load(){if(sort==='creators'&&!CREATOR)return loadBoard();grid.className='ggrid';grid.innerHTML='<div class="gsk"></div><div class="gsk"></div><div class="gsk"></div><div class="gsk"></div>';
  fetch('/api/gallery?'+(CREATOR?'creator='+CREATOR:'sort='+sort),{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){
    var items=d.items||[];
    if(CREATOR){var h=document.querySelector('.gpage h1'),eb=document.querySelector('.gpage .eb'),sb=document.querySelector('.gpage .sub'),tb=document.getElementById('gtabs');if(tb)tb.hidden=true;
      var cta=document.querySelector('.gpage .cta-row');if(cta)cta.hidden=true;
      if(d.creator){CR=d.creator;MINE=items;eb.hidden=h.hidden=sb.hidden=true;document.title=d.creator.name+' \u00b7 Outpix';renderCreator()}
      else{h.textContent='Creator not found';sb.innerHTML='<a href="gallery">Back to gallery</a>'}}
    if(cnt&&d.launches>=25)cnt.textContent=d.launches.toLocaleString('en-US')+' launches written so far';
    if(!items.length){grid.innerHTML='<div class="gempty"><b>The gallery is waiting for its first launch.</b><span>Write yours and tap "Share to gallery" on the logo.</span><a href="create" class="btn btn-w btn-sm">Write a launch</a></div>';return}
    grid.innerHTML=items.map(function(it){return '<article class="gitem" id="g-'+esc(it.id)+'"><div class="gart">'+L.svg(it.logo_paths,it.style)+'</div><div class="gtx"><div class="gtop"><b>'+esc(it.name)+'</b><span class="tk">$'+esc(it.ticker)+'</span></div><p>'+esc(it.tagline)+'</p>'+(it.by&&!CREATOR?'<a class="gby" href="gallery?c='+esc(it.by)+'">by '+esc(it.byn||'creator')+'</a>':'')+'<span class="gmeta">'+esc((L.STYLES[it.style]||{}).name||'')+' \u00b7 '+ago(it.t)+'</span>'+'<a class="gremix" href="create?remix='+esc(it.id)+'">Remix</a><div class="gact"><button class="gshare" data-share="'+esc(it.id)+'" data-tk="'+esc(it.ticker)+'" aria-label="Share">'+SHARE+'</button><button class="glike'+(liked[it.id]?' on':'')+'" data-like="'+esc(it.id)+'" aria-label="Like">'+HEART+'<b>'+(it.likes||0)+'</b></button></div></div></article>'}).join('');
  }).catch(function(){grid.innerHTML='<div class="gempty"><b>Could not load the gallery.</b><span>Refresh to try again.</span></div>'})}
  load();
  var t=document.getElementById('toast'),tm;
  document.querySelectorAll('.soon').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();t.textContent='Coming soon. Follow us for the launch.';t.classList.add('on');clearTimeout(tm);tm=setTimeout(function(){t.classList.remove('on')},2200)})});
})();
