(function(){
  var L=window.OUTPIX_LAUNCH||{},live=/^0x[0-9a-fA-F]{40}$/.test(L.ca||''),st=document.getElementById('lstat');
  if(live){st.classList.add('live');st.querySelector('span').textContent='Live on Pons';document.getElementById('ldate').textContent='$OUTPIX is live on Robinhood Chain.';
    var cp=document.getElementById('lcopy');cp.hidden=false;cp.addEventListener('click',function(){navigator.clipboard&&navigator.clipboard.writeText(L.ca).then(function(){cp.textContent='Copied';setTimeout(function(){cp.textContent='Copy'},1500)})});
    document.getElementById('lexp').hidden=false;return}
  var at=Date.parse(L.at||''),box=document.getElementById('lcount');if(!at||at<Date.now())return;
  box.hidden=false;document.getElementById('ldate').textContent=new Date(at).toUTCString().replace(' GMT',' UTC');
  var p=function(n){return String(n).padStart(2,'0')};
  (function tick(){var s=Math.max(0,Math.floor((at-Date.now())/1000));var v={d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};
    box.querySelectorAll('[data-u]').forEach(function(b){b.textContent=p(v[b.dataset.u])});if(s>0)setTimeout(tick,1000);else{st.querySelector('span').textContent='Launching now'}})();
})();
