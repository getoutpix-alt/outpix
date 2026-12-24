(function(){
  var L=window.outpixLogo,grid=document.getElementById('grid'),cnt=document.getElementById('gcount');
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function ago(t){var s=(Date.now()-t)/1000;if(s<3600)return Math.max(1,Math.floor(s/60))+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago'}
  fetch('/api/gallery',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){
    var items=d.items||[];
    if(cnt&&d.launches>=25)cnt.textContent=d.launches.toLocaleString('en-US')+' launches written so far';
    if(!items.length){grid.innerHTML='<div class="gempty"><b>The gallery is waiting for its first launch.</b><span>Write yours and tap "Share to gallery" on the logo.</span><a href="create" class="btn btn-w btn-sm">Write a launch</a></div>';return}
    grid.innerHTML=items.map(function(it){return '<article class="gitem"><div class="gart">'+L.svg(it.logo_paths,it.style)+'</div><div class="gtx"><div class="gtop"><b>'+esc(it.name)+'</b><span class="tk">$'+esc(it.ticker)+'</span></div><p>'+esc(it.tagline)+'</p><span class="gmeta">'+esc((L.STYLES[it.style]||{}).name||'')+' \u00b7 '+ago(it.t)+'</span></div></article>'}).join('');
  }).catch(function(){grid.innerHTML='<div class="gempty"><b>Could not load the gallery.</b><span>Refresh to try again.</span></div>'});
  var t=document.getElementById('toast'),tm;
  document.querySelectorAll('.soon').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();t.textContent='Coming soon. Follow us for the launch.';t.classList.add('on');clearTimeout(tm);tm=setTimeout(function(){t.classList.remove('on')},2200)})});
})();
