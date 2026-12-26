(function(){
  var L=window.outpixLogo;if(!L)return;
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  // ---- example launch pack: the logo cycles through the six styles ----
  var BOT=[{d:'M22 30h56a10 10 0 0 1 10 10v30a10 10 0 0 1-10 10h-56a10 10 0 0 1-10-10v-30a10 10 0 0 1 10-10zM38 44a6 6 0 1 0 0.01 0zM62 44a6 6 0 1 0 0.01 0zM31 69L42 61L50 65L66 56L68 60L50 70L42 66L33 72z'},{d:'M48 14h4v16h-4zM50 4a6 6 0 1 0 0.01 0zM6 46h6v16h-6zM88 46h6v16h-6z'}];
  var ex=document.getElementById('exlogo'),chips=document.getElementById('exstyles');
  if(ex&&chips){
    var keys=Object.keys(L.STYLES),i=0,timer;
    chips.innerHTML=keys.map(function(k){return '<span class="chip" data-s="'+k+'">'+L.STYLES[k].name+'</span>'}).join('');
    function show(k){ex.innerHTML=L.svg(BOT,k);chips.querySelectorAll('.chip').forEach(function(c){c.classList.toggle('on',c.dataset.s===k)})}
    function next(){show(keys[i%keys.length]);i++}
    next();timer=setInterval(next,2600);
    chips.addEventListener('click',function(e){var c=e.target.closest('[data-s]');if(!c)return;clearInterval(timer);show(c.dataset.s)});
  }
  // ---- live usage stats ----
  var os=document.getElementById('ostats');
  function countUp(el,to){var t0=performance.now(),d=1400;(function f(now){var k=Math.min(1,(now-t0)/d),e=1-Math.pow(1-k,3);el.textContent=Math.round(to*e).toLocaleString('en-US');if(k<1)requestAnimationFrame(f)})(t0)}
  function stats(first){fetch('/api/stats',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){
    if(!os||!d.creators)return;os.hidden=false;
    var vis=0;os.querySelectorAll('[data-k]').forEach(function(b){var v=d[b.dataset.k]||0;b.parentNode.hidden=!v&&b.dataset.k!=='creators';if(!b.parentNode.hidden)vis++;if(first)countUp(b,v);else b.textContent=v.toLocaleString('en-US')});os.style.setProperty('--c',vis);
  }).catch(function(){})}
  stats(true);setInterval(function(){if(!document.hidden)stats(false)},60000);
  // ---- fresh gallery strip ----
  // Endless strip: JS-driven so it never stops (iOS Reduce Motion, sticky hover) and can be dragged.
  function marquee(strip,track,set){
    var gap=12,setW=0,off=0,last=0,speed=38,drag=null,moved=0;
    function measure(){
      var first=track.children,n=first.length,w=0;
      // width of one set = distance from first card of copy 1 to first card of copy 2
      if(!setW){var c=track.children.length;track.insertAdjacentHTML('beforeend',set(1));setW=track.children[c].offsetLeft-track.children[0].offsetLeft}
      // keep enough copies to cover the strip plus one set
      while(track.scrollWidth<strip.clientWidth+setW*2)track.insertAdjacentHTML('beforeend',set(1));
    }
    measure();window.addEventListener('resize',function(){measure()});
    function tick(t){var dt=last?Math.min(64,t-last):16;last=t;
      if(!drag&&!document.hidden)off+=speed*dt/1000;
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
    var items=(d.items||[]).slice(0,8),strip=document.getElementById('gstrip'),sec=document.getElementById('fresh');
    if(strip&&sec&&items.length>=4){
      var card=function(it,dup){return '<a class="gcard" href="t/'+esc(it.id)+'"'+(dup?' aria-hidden="true" tabindex="-1"':'')+'><span class="gart">'+L.art(it)+'</span><i class="gkind'+(it.live?' lv':'')+'">'+(it.live?'Live on Pons':'Concept')+'</i><b>$'+esc(it.ticker)+'</b><span>'+esc(it.tagline)+'</span></a>'};
      var OF=function(dup){return '<a class="gcard gofc" href="launch"'+(dup?' aria-hidden="true" tabindex="-1"':'')+'><span class="gart"><img src="favicon-512.png" alt="" draggable="false"></span><b>$OUTPIX</b><span>Official \u00b7 live on Pons</span></a>'};
      var set=function(dup){return OF(dup)+items.map(function(it){return card(it,dup)}).join('')};
      strip.innerHTML='<div class="gmq">'+set(0)+'</div>';
      sec.hidden=false;
      marquee(strip,strip.firstChild,set);
      sec.hidden=false;
    }
  }).catch(function(){});
})();
