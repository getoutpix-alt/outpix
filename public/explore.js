(function(){
  var L=window.outpixLogo;if(!L)return;
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  // ---- example launch pack: the logo cycles through the six styles ----
  var FROG=[{d:'M50 22c-7 0-12 3-15 7-4-5-14-5-17 2-3 6 1 12 5 14-4 5-6 11-6 17 0 14 15 22 33 22s33-8 33-22c0-6-2-12-6-17 4-2 8-8 5-14-3-7-13-7-17-2-3-4-8-7-15-7zM26 33a5 5 0 1 0 0.01 0zM74 33a5 5 0 1 0 0.01 0z'},{d:'M33 62q17 12 34 0l-2 4q-15 9-30 0z'}];
  var ex=document.getElementById('exlogo'),chips=document.getElementById('exstyles');
  if(ex&&chips){
    var keys=Object.keys(L.STYLES),i=0,timer;
    chips.innerHTML=keys.map(function(k){return '<span class="chip" data-s="'+k+'">'+L.STYLES[k].name+'</span>'}).join('');
    function show(k){ex.innerHTML=L.svg(FROG,k);chips.querySelectorAll('.chip').forEach(function(c){c.classList.toggle('on',c.dataset.s===k)})}
    function next(){show(keys[i%keys.length]);i++}
    next();timer=setInterval(next,2600);
    chips.addEventListener('click',function(e){var c=e.target.closest('[data-s]');if(!c)return;clearInterval(timer);show(c.dataset.s)});
  }
  // ---- live data: launches counter + fresh gallery strip ----
  fetch('/api/gallery').then(function(r){return r.json()}).then(function(d){
    var n=d.launches||0,lc=document.getElementById('lcount');
    if(lc&&n>=25){lc.querySelector('b').textContent=n.toLocaleString('en-US');lc.hidden=false}
    var items=(d.items||[]).slice(0,8),strip=document.getElementById('gstrip'),sec=document.getElementById('fresh');
    if(strip&&sec&&items.length>=4){
      strip.innerHTML=items.map(function(it){return '<a class="gcard" href="gallery"><span class="gart">'+L.svg(it.logo_paths,it.style)+'</span><b>$'+esc(it.ticker)+'</b><span>'+esc(it.tagline)+'</span></a>'}).join('');
      sec.hidden=false;
    }
  }).catch(function(){});
})();
