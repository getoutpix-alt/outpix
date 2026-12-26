(function(){
  var $=function(s){return document.querySelector(s)},$$=function(s){return document.querySelectorAll(s)};
  var t=$('#toast'),tm;
  var pages=['studio','pay','token','roadmap'];
  function show(){var p=location.hash.slice(1);if(pages.indexOf(p)<0)p='studio';
    $$('.page').forEach(function(s){s.classList.toggle('on',s.id===p);});
    $$('.bnav a[data-p]').forEach(function(a){a.classList.toggle('on',a.dataset.p===p);});
    window.scrollTo(0,0);}
  window.addEventListener('hashchange',show);
  var spr=$('#spr'),sc=[],i,c;for(i=0;i<64;i++){c=document.createElement('i');spr.appendChild(c);sc.push(c);}
  function sprite(){sc.forEach(function(c){c.classList.remove('on');});
    for(var y=0;y<8;y++)for(var x=0;x<4;x++)if(Math.random()<.5)(function(a,b){setTimeout(function(){sc[a].classList.add('on');sc[b].classList.add('on');},Math.random()*300);})(y*8+x,y*8+7-x);
    $$('#kitViz .fchip').forEach(function(f){f.style.transform='scale(1.08)';setTimeout(function(){f.style.transform='';},300);});}
  $('#kitViz').addEventListener('click',sprite);sprite();
  var L=window.outpixLogo,FIN=Object.keys(L.STYLES).filter(function(k){return !L.STYLES[k].premium}),fi=0,BOT=[{d:'M50 6a5 5 0 0 1 3 9v7h17a14 14 0 0 1 14 14v34a14 14 0 0 1-14 14H30a14 14 0 0 1-14-14V36a14 14 0 0 1 14-14h17v-7a5 5 0 0 1 3-9z'},{d:'M35 42a7 7 0 1 1 0 14a7 7 0 0 1 0-14z'},{d:'M65 42a7 7 0 1 1 0 14a7 7 0 0 1 0-14z'},{d:'M38 66h24v6H38z'}];
  function fin(){$('#logoArt').innerHTML=L.svg(BOT,FIN[fi]).replace('width="512" height="512">','width="100%" height="100%">')}
  $('#logoViz').addEventListener('click',function(){fi=(fi+1)%FIN.length;fin()});fin();
  var lines=['gm.','wagmi','we\'re so back','ser, pls','lfg','few understand','up only'],mi=0,face=$('#face'),bub=$('#bubble');
  $('#memeViz').addEventListener('click',function(){face.classList.remove('bounce');void face.offsetWidth;face.classList.add('bounce');bub.classList.add('swap');
    setTimeout(function(){mi=(mi+1)%lines.length;bub.textContent=lines[mi];bub.classList.remove('swap');},200);});
  var shapes=['<circle cx="12" cy="12" r="8" fill="#fff"/>','<rect x="4" y="4" width="16" height="16" fill="#fff"/>','<path d="M12 3l9 9-9 9-9-9z" fill="#fff"/>','<path d="M4 20L12 4l8 16z" fill="#fff"/>','<circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="3"/>','<path d="M5 12h14M12 5v14" stroke="#fff" stroke-width="3"/>'];
  var h='';for(var r=0;r<2;r++)for(i=0;i<8;i++)h+='<div class="fr"><svg width="24" height="24" viewBox="0 0 24 24">'+shapes[i%shapes.length]+'</svg></div>';$('#strip').innerHTML=h;
  var bars=$('#bars');for(i=0;i<28;i++){var b=document.createElement('i');b.style.animationDelay=(i*.07%1)+'s';bars.appendChild(b);}
  var filmViz=$('#filmViz'),playing=true,tc=$('#tc'),sec=0;
  setInterval(function(){if(playing){sec=(sec+1)%8;tc.textContent='0:0'+sec+' / 0:07';}},1000);
  filmViz.addEventListener('click',function(){playing=!playing;filmViz.classList.toggle('paused',!playing);$('#playKey').textContent=playing?'❚❚':'▶';$('#playKey').classList.toggle('on',playing);});
  var job=$('#job'),back=$('#back'),rcoin=$('#rcoin'),bal=25,rb=false;
  $('#refViz').addEventListener('click',function(){if(rb)return;rb=true;job.classList.add('fail');job.firstChild.innerHTML='✕ job failed';
    setTimeout(function(){rcoin.classList.remove('go');void rcoin.offsetWidth;rcoin.classList.add('go');},300);
    setTimeout(function(){bal+=0;back.textContent='+2 cr back · balance '+bal.toLocaleString('en-US')+' cr';back.classList.add('on');},1100);
    setTimeout(function(){job.classList.remove('fail');job.firstChild.innerHTML='<i class="spin"></i>mascot.png';back.classList.remove('on');rb=false;},2800);});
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
