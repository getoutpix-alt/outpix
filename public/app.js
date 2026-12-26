(function(){
  var $=function(s){return document.querySelector(s)},$$=function(s){return document.querySelectorAll(s)};
  var t=$('#toast'),tm;
  var pages=['studio','pay','token','roadmap'];
  function show(){var p=location.hash.slice(1);if(pages.indexOf(p)<0)p='studio';
    $$('.page').forEach(function(s){s.classList.toggle('on',s.id===p);});
    $$('.bnav a[data-p]').forEach(function(a){a.classList.toggle('on',a.dataset.p===p);});
    window.scrollTo(0,0);}
  window.addEventListener('hashchange',show);
  // ---------- studio ----------
  var L=window.outpixLogo,X=window.outpixVideo,CUP=['M16 46H70V68A20 20 0 0 1 50 88H36A20 20 0 0 1 16 68Z','M74 50H78A13 13 0 0 1 78 76H72V69H78A6 6 0 0 0 78 57H74Z','M28 20h8v14h-8zM31 14h2v6h-2zM31 34h2v6h-2z','M52 14h8v18h-8zM55 8h2v6h-2zM55 32h2v8h-2z'];
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  $('#mklogo').innerHTML=['navy','aura','chrome'].map(function(k){return '<i>'+L.svg(CUP,k)+'</i>'}).join('');
  (function(){var cv=$('#mkvid');if(!X||!cv)return;var c=cv.getContext('2d',{alpha:false}),still=matchMedia('(prefers-reduced-motion: reduce)').matches,seen=false,t=still?1.6:0,last=0,done=false,
    mk=function(th,a,b){return{name:'',ticker:'',theme:th,font:'clean',motion:'words',accent:'',align:'center',ratio:'landscape',music:'none',noMark:true,scenes:[{id:th,kind:'text',title:a,body:b||'',kicker:'',dur:3.4}]}},
    Q=[mk('midnight','Your words, *moving*'),mk('horizon','It is *launch* day'),mk('aura','Now with a *voice*')],q=0;
    if(document.fonts)document.fonts.ready.then(function(){done=false});
    new IntersectionObserver(function(e){seen=e[0].isIntersecting}).observe(cv);
    (function f(n){if(seen&&(!still||!done)){if(last&&!still)t+=Math.min(.1,(n-last)/1000);if(t>=3.4){t=0;q=(q+1)%Q.length}X.draw(c,960,540,Q[q],t,{});done=true}last=n;requestAnimationFrame(f)})(0)})();
  // the signed-in creator's saved launches, each one opens on the Create page
  var mine=$('#mine'),got=false;
  function art(h){var c=h.copy||{},l=h.look||{},k=c.logo_look||{};if(l.img)return L.art({id:h.id,img:1});if(!c.logo_paths||!c.logo_paths.length)return '';var st=l.style||k.finish;if(!L.STYLES[st])st='chrome';return L.svg(c.logo_paths,st,l.bg||(st==='aura'&&k.mesh?'mesh:'+k.mesh:''))}
  function none(m,b){mine.innerHTML='<div class="mine0"><p>'+m+'</p>'+b+'</div>'}
  async function load(){var A=window.outpixAuth;if(!A||!A.ready||got)return;
    if(!A.authenticated)return none('Sign in and every launch you write is saved here.','<button class="btn btn-o btn-sm" data-in>Sign in</button>');
    got=true;try{var r=await fetch('/api/history',{headers:{authorization:'Bearer '+await A.getToken()}});if(!r.ok)throw 0;var it=((await r.json()).items||[]);
      if(!it.length)return none('No launches yet. Your first one takes about 20 seconds.','<a class="btn btn-w btn-sm" href="create">Write a launch</a>');
      $('#allh').hidden=it.length<=8;
      mine.innerHTML=it.slice(0,8).map(function(h){var c=h.copy||{},n=(c.names&&c.names[0])||{};return '<a class="ml" href="create?open='+encodeURIComponent(h.id)+'"><span class="mla">'+art(h)+'</span><b>'+esc(n.name||'Untitled')+'</b><span class="mls"><span>$'+esc(String(n.ticker||'').replace(/^\$/,''))+'</span>'+(h.live?'<em>Live on Pons</em>':h.shared?'<span>In gallery</span>':'')+'</span></a>'}).join('');
    }catch(e){got=false;none('Your launches could not be loaded.','<button class="btn btn-o btn-sm" data-re>Try again</button>')}}
  mine.addEventListener('click',function(e){if(e.target.closest('[data-in]')){var A=window.outpixAuth;if(A&&A.login)A.login()}if(e.target.closest('[data-re]'))load()});
  document.addEventListener('outpix:auth',load);load();setTimeout(function(){if(!window.outpixAuth||!window.outpixAuth.ready)none('Login did not load. Refresh the page to see your launches.','')},9000);
  var steps=['0','100K','500K','1M','2M','5M','10M'],holdR=$('#holdR');
  function hold(){var v=+holdR.value;$('#holdV').textContent=steps[v];var best=null;$$('.tier').forEach(function(x){if(v>=+x.dataset.min)best=x;});$$('.tier').forEach(function(x){x.classList.toggle('act',x===best);});}
  holdR.addEventListener('input',hold);hold();
  var rt=$$('#rtabs .rtab'),rps=$$('.rp');
  rt.forEach(function(b,k){b.addEventListener('click',function(){rt.forEach(function(x,j){x.classList.toggle('on',j===k);rps[j].classList.toggle('on',j===k);});$('#rfill').style.width=((k+1)*25)+'%';});});
  show();
})();

// "Check any wallet's tier": reads the balance onchain through /api/credits?wallet=
;(function(){var f=document.getElementById('tchk');if(!f)return;var m=document.getElementById('tchkm');
f.addEventListener('submit',async function(e){e.preventDefault();var w=document.getElementById('tchkw').value.trim();if(!/^0x[0-9a-fA-F]{40}$/.test(w)){m.textContent='Enter a wallet address. It starts with 0x and has 42 characters.';return}
m.textContent='Reading the balance\u2026';try{var r=await fetch('/api/credits?wallet='+w),d=await r.json();if(!r.ok)throw new Error(d.error);
m.textContent='Holds '+Number(d.balance).toLocaleString('en-US')+' $OUTPIX. '+(d.creditsPerDay?'That unlocks '+d.creditsPerDay+' credits a day'+(d.noWatermark?', exports without a watermark':'')+(d.premiumStyles?' and the premium styles':'')+'.':'The first tier starts at 500,000 $OUTPIX.')}catch(x){m.textContent=x.message||'Could not check this wallet. Try again.'}})})();
