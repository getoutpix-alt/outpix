// Homepage: a working prompt, a sample kit drawn with the real logo and video engines, and the live gallery.
(function(){
  var L=window.outpixLogo,X=window.outpixVideo,$=function(i){return document.getElementById(i)};if(!L)return;
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var KITS=[
    {chip:'Opening bell coffee',idea:'A coffee cup for traders who are up before the opening bell',name:'Open Bell Coffee',tick:'BREW',tag:'First sip, first trade.',bio:'Poured before the opening bell. A warm cup for everyone who is up too early on Robinhood Chain.',post:'9:29 am. Cup is full. Meet $BREW, up before the bell.',style:'aura',theme:'aura',acc:'#ff8a5c',paths:['M16 46H70V68A20 20 0 0 1 50 88H36A20 20 0 0 1 16 68Z','M74 50H78A13 13 0 0 1 78 76H72V69H78A6 6 0 0 0 78 57H74Z','M28 20h8v14h-8zM31 14h2v6h-2zM31 34h2v6h-2z','M52 14h8v18h-8zM55 8h2v6h-2zM55 32h2v8h-2z']},
    {chip:'Trading agent',idea:'An AI agent that trades tokenized stocks around the clock',name:'Bull Agent',tick:'BULLAI',tag:'Built for the long shift.',bio:'An AI agent for tokenized stocks on Robinhood Chain. No sleep, no panic, just the job.',post:'Every desk has someone who never leaves. Meet $BULLAI.',style:'green',theme:'terminal',acc:'#5dff9a',paths:['M22 30h56a10 10 0 0 1 10 10v30a10 10 0 0 1-10 10h-56a10 10 0 0 1-10-10v-30a10 10 0 0 1 10-10zM38 44a6 6 0 1 0 0.01 0zM62 44a6 6 0 1 0 0.01 0zM31 69L42 61L50 65L66 56L68 60L50 70L42 66L33 72z','M48 14h4v16h-4zM50 4a6 6 0 1 0 0.01 0zM6 46h6v16h-6zM88 46h6v16h-6z']},
    {chip:'Night owl',idea:'A night owl that watches the market while you sleep',name:'Night Owl',tick:'OWL',tag:'Awake after the bell.',bio:'The bell rings, everyone goes home. The owl stays on Robinhood Chain and keeps both eyes open.',post:'Markets close. Eyes don\u2019t. Meet $OWL, on watch every night.',style:'navy',theme:'midnight',acc:'#8fa6ff',paths:['M18 12L39 23H61L82 12V58A32 32 0 0 1 18 58Z','M36 34a12 12 0 1 0 .01 0Z','M64 34a12 12 0 1 0 .01 0Z','M36 41a5 5 0 1 0 .01 0Z','M64 41a5 5 0 1 0 .01 0Z','M50 58L56 65L50 73L44 65Z']}
  ];
  var cur=0,style='',ask=$('ask'),ta=$('hidea'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- the prompt ----------
  $('tries').innerHTML=KITS.map(function(k,i){return '<button type="button" class="chip" data-i="'+i+'">'+k.chip+'</button>'}).join('');
  $('tries').addEventListener('click',function(e){var b=e.target.closest('[data-i]');if(!b)return;ta.value=KITS[+b.dataset.i].idea;ask.classList.remove('need');pick(+b.dataset.i)});
  ask.addEventListener('submit',function(e){e.preventDefault();var t=ta.value.trim();if(t.length<3){ta.focus();ask.classList.add('need');return}
    try{sessionStorage.setItem('opx_idea',t);sessionStorage.setItem('opx_go','1')}catch(x){}location.href='create'});
  ta.addEventListener('input',function(){ask.classList.remove('need')});
  ta.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask.requestSubmit?ask.requestSubmit():ask.querySelector('[type=submit]').click()}});

  // ---------- players: draw only while on screen ----------
  function img(svg,cb){var i=new Image();i.onload=function(){cb(i)};i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}
  function player(cv,at){var c=cv.getContext('2d',{alpha:false}),S={p:null,logo:null,t:0},r=cv.height/cv.width,fit=function(){var w=Math.round(Math.min(1280,cv.clientWidth*Math.min(2,devicePixelRatio||1)));if(w>200&&Math.abs(w-cv.width)>8){cv.width=w;cv.height=Math.round(w*r);if(X.clear)X.clear();drawn=0}},last=0,seen=false,drawn=0;
    new IntersectionObserver(function(e){seen=e[0].isIntersecting}).observe(cv);
    fit();addEventListener('resize',fit);
    S.set=function(p,logo){S.p=p;S.logo=logo||null;S.t=still?at:0;drawn=0};S.dirty=function(){drawn=0};
    (function f(n){if(S.p&&seen&&(!still||!drawn)){if(last&&!still)S.t=(S.t+Math.min(.1,(n-last)/1000))%X.total(S.p);X.draw(c,cv.width,cv.height,S.p,S.t,{logo:S.logo});drawn=1}last=n;requestAnimationFrame(f)})(0);
    return S}
  var kv=X&&player($('kvid'),1.6),vv=X&&player($('vsc'),1.8);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(kv)kv.dirty();if(vv)vv.dirty()});
  function sc(kind,title,body,kick,dur){return{id:kind+title,kind:kind,title:title,body:body||'',kicker:kick||'',dur:dur}}

  // ---------- the sample kit ----------
  var FIN=['navy','green','aura','chrome','gold','print'];
  function paint(){var k=KITS[cur],svg=L.svg(k.paths,style),S=L.STYLES[style],bg=S.mesh?L.meshCSS(S.mesh.slice(5)):'linear-gradient(120deg,'+S.bg[2]+','+S.bg[1]+' 55%,'+S.bg[0]+')',light=!!S.mesh||style==='print';
    var b=$('kban');b.style.background=bg;b.classList.toggle('lt',light);b.querySelector('b').textContent='$'+k.tick;b.querySelector('span').textContent=k.tag;b.querySelector('.kmark').innerHTML=svg;$('kpfp').innerHTML=svg;
    $('kname').textContent=k.name;$('ktick').textContent='$'+k.tick;$('kbio').textContent=k.bio;$('kpost').textContent=k.post;
    $('kfin').querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.s===style)});
    $('tries').querySelectorAll('button').forEach(function(x,i){x.setAttribute('aria-pressed',i===cur)});
    var pg=$('pg');pg.querySelector('.pgb').style.background=bg;pg.querySelector('i').innerHTML=svg;pg.querySelector('b').textContent=k.name;pg.querySelector('span').textContent='$'+k.tick;pg.querySelector('p').textContent=k.bio;
    if(kv)img(svg,function(im){if(X.clear)X.clear();kv.set({name:k.name,ticker:k.tick,theme:light?'aura':k.theme,font:'clean',motion:'rise',accent:light?'#ff8a5c':k.acc,align:'center',ratio:'landscape',music:'none',noMark:true,scenes:[sc('logo','$'+k.tick,k.name,'Meet',2.8),sc('text',k.tag,'','',2.6),sc('end','Live on Pons','Robinhood Chain','',2.6)]},im)})}
  function pick(i){cur=i;style=KITS[i].style;var K=$('kit');K.classList.remove('sw');void K.offsetWidth;K.classList.add('sw');paint()}
  $('kfin').innerHTML=FIN.map(function(s){var S=L.STYLES[s];return '<button type="button" data-s="'+s+'" title="'+S.name+'" aria-label="'+S.name+' finish"><i style="background:'+(S.mesh?L.meshCSS(S.mesh.slice(5)):S.stops?'linear-gradient(135deg,'+S.stops.map(function(x){return x[1]+' '+x[0]*100+'%'}).join(',')+')':S.bg[0])+'"></i></button>'}).join('');
  $('kfin').addEventListener('click',function(e){var b=e.target.closest('[data-s]');if(b){style=b.dataset.s;paint()}});
  pick(0);

  // ---------- Video Studio, live ----------
  var TH=['chrome','midnight','aura','glass','studio','horizon','terminal','bold'],th='chrome',vt=$('vst');
  if(vv){
    $('vsk').innerHTML=TH.map(function(t){return '<button type="button" class="chip" data-t="'+t+'">'+X.THEMES[t].name+'</button>'}).join('');
    var show=function(){var T=X.THEMES[th];vv.set({name:'Outpix',ticker:'',theme:th,font:T.font||'clean',motion:'words',accent:'',align:'center',ratio:'landscape',music:'none',noMark:true,scenes:[sc('text',vt.value.trim()||'Your headline here','','',4.5)]});$('vsk').querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===th)})},tm;
    $('vsk').addEventListener('click',function(e){var b=e.target.closest('[data-t]');if(b){th=b.dataset.t;show()}});
    vt.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(show,250)});show();
  }

  // ---------- live numbers and gallery ----------
  fetch('/api/stats',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){if(d.launches>0&&d.creators>0)$('made').textContent=d.launches.toLocaleString('en-US')+' launch kits by '+d.creators.toLocaleString('en-US')+' creators so far. They are brand concepts unless marked Live on Pons.'}).catch(function(){});
  function marquee(strip,track,set){
    var setW=0,off=0,last=0,speed=30,drag=null,moved=0,hover=false;strip.addEventListener('pointerenter',function(e){hover=e.pointerType==='mouse'});strip.addEventListener('pointerleave',function(){hover=false});strip.addEventListener('focusin',function(){hover=true});strip.addEventListener('focusout',function(){hover=false});
    function measure(){
      var first=track.children,n=first.length,w=0;
      // width of one set = distance from first card of copy 1 to first card of copy 2
      if(!setW){var c=track.children.length;track.insertAdjacentHTML('beforeend',set(1));setW=track.children[c].offsetLeft-track.children[0].offsetLeft}
      // keep enough copies to cover the strip plus one set
      while(track.scrollWidth<strip.clientWidth+setW*2)track.insertAdjacentHTML('beforeend',set(1));
    }
    measure();window.addEventListener('resize',function(){measure()});
    function tick(t){var dt=last?Math.min(64,t-last):16;last=t;
      if(!drag&&!hover&&!still&&!document.hidden)off+=speed*dt/1000;
      if(setW){off=((off%setW)+setW)%setW;track.style.transform='translate3d('+(-off)+'px,0,0)'}
      requestAnimationFrame(tick)}
    requestAnimationFrame(tick);
    strip.addEventListener('pointerdown',function(e){drag={x:e.clientX,o:off};moved=0});
    window.addEventListener('pointermove',function(e){if(!drag)return;var d=e.clientX-drag.x;moved=Math.max(moved,Math.abs(d));off=drag.o-d});
    window.addEventListener('pointerup',function(){setTimeout(function(){drag=null},0)});
    window.addEventListener('pointercancel',function(){drag=null});
    strip.addEventListener('click',function(e){if(moved>6){e.preventDefault();e.stopPropagation()}},true);
  }
  fetch('/api/gallery',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){
    var items=(d.items||[]).slice(0,10),strip=$('gstrip');if(items.length<4)return;
    var card=function(it,dup){return '<a class="gcard" href="t/'+esc(it.id)+'"'+(dup?' aria-hidden="true" tabindex="-1"':'')+'><span class="gart">'+L.art(it)+'</span><b>'+esc(it.name||'$'+it.ticker)+'</b><span class="gsub">$'+esc(it.ticker)+'<i class="gkind'+(it.live?' lv':'')+'">'+(it.live?'Live on Pons':'Concept')+'</i></span></a>'};
    var set=function(dup){return items.map(function(it){return card(it,dup)}).join('')};
    strip.innerHTML='<div class="gmq">'+set(0)+'</div>';$('fresh').hidden=false;marquee(strip,strip.firstChild,set);
  }).catch(function(){});
})();
