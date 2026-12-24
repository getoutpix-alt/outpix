(function(){
  var $=function(s){return document.querySelector(s)},$$=function(s){return document.querySelectorAll(s)};
  var t=$('#toast'),tm;
  $$('.soon').forEach(function(a){a.addEventListener('click',function(ev){ev.preventDefault();t.classList.add('on');clearTimeout(tm);tm=setTimeout(function(){t.classList.remove('on');},2200);});});
  var pages=['studio','pay','token','roadmap'],printed=false;
  function show(){var p=location.hash.slice(1);if(pages.indexOf(p)<0)p='studio';
    $$('.page').forEach(function(s){s.classList.toggle('on',s.id===p);});
    $$('.bnav a[data-p]').forEach(function(a){a.classList.toggle('on',a.dataset.p===p);});
    window.scrollTo(0,0);if(p==='studio'&&!printed){printed=true;setTimeout(printR,500);}}
  window.addEventListener('hashchange',show);
  var spr=$('#spr'),sc=[],i,c;for(i=0;i<64;i++){c=document.createElement('i');spr.appendChild(c);sc.push(c);}
  function sprite(){sc.forEach(function(c){c.classList.remove('on');});
    for(var y=0;y<8;y++)for(var x=0;x<4;x++)if(Math.random()<.5)(function(a,b){setTimeout(function(){sc[a].classList.add('on');sc[b].classList.add('on');},Math.random()*300);})(y*8+x,y*8+7-x);
    $$('#kitViz .fchip').forEach(function(f){f.style.transform='scale(1.08)';setTimeout(function(){f.style.transform='';},300);});}
  $('#kitViz').addEventListener('click',sprite);sprite();
  var labs=$$('.dial .lab'),needle=$('#needle'),hub=$('#hub'),di=0;
  function setDial(k){di=k;var l=labs[k],p=l.dataset.p.split('|');labs.forEach(function(x){x.classList.remove('on');});l.classList.add('on');
    needle.style.transform='translate(-50%,-100%) rotate('+l.dataset.a+'deg)';hub.innerHTML=p[0]+'<br>'+p[1];hub.classList.add('on');setTimeout(function(){hub.classList.remove('on');},250);}
  labs.forEach(function(l,k){l.addEventListener('click',function(e){e.stopPropagation();setDial(k);});});
  $('#dialViz').addEventListener('click',function(){setDial((di+1)%4);});
  var lines=['gm.','wagmi','we\'re so back','ser, pls','lfg','few understand','up only'],mi=0,face=$('#face'),bub=$('#bubble');
  $('#memeViz').addEventListener('click',function(){face.classList.remove('bounce');void face.offsetWidth;face.classList.add('bounce');bub.classList.add('swap');
    setTimeout(function(){mi=(mi+1)%lines.length;bub.textContent=lines[mi];bub.classList.remove('swap');},200);});
  var shapes=['<circle cx="12" cy="12" r="8" fill="#fff"/>','<rect x="4" y="4" width="16" height="16" fill="#fff"/>','<path d="M12 3l9 9-9 9-9-9z" fill="#fff"/>','<path d="M4 20L12 4l8 16z" fill="#fff"/>','<circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="3"/>','<path d="M5 12h14M12 5v14" stroke="#fff" stroke-width="3"/>'];
  var h='';for(var r=0;r<2;r++)for(i=0;i<8;i++)h+='<div class="fr"><svg width="24" height="24" viewBox="0 0 24 24">'+shapes[i%shapes.length]+'</svg></div>';$('#strip').innerHTML=h;
  var bars=$('#bars');for(i=0;i<28;i++){var b=document.createElement('i');b.style.animationDelay=(i*.07%1)+'s';bars.appendChild(b);}
  var filmViz=$('#filmViz'),playing=true,tc=$('#tc'),sec=0;
  setInterval(function(){if(playing){sec=(sec+1)%6;tc.textContent='0:0'+sec+' / 0:05';}},1000);
  filmViz.addEventListener('click',function(){playing=!playing;filmViz.classList.toggle('paused',!playing);$('#playKey').textContent=playing?'❚❚':'▶';$('#playKey').classList.toggle('on',playing);});
  var pkt=$('#pkt'),res=$('#res'),busy=false;
  $('#agentViz').addEventListener('click',function(){if(busy)return;busy=true;var end=(pkt.parentNode.offsetWidth-76)+'px',st='62px';
    res.className='res';res.textContent='→ POST /v1/outputs';pkt.style.transition='none';pkt.style.left=st;pkt.style.opacity=1;void pkt.offsetWidth;pkt.style.transition='';
    setTimeout(function(){pkt.style.left=end;},30);
    setTimeout(function(){res.textContent='← 402 · 0.50 USDG';pkt.style.left=st;},800);
    setTimeout(function(){res.textContent='→ pay via x402';pkt.style.left=end;},1600);
    setTimeout(function(){res.className='res ok';res.textContent='← 200 · output ready ✓';pkt.style.left=st;},2400);
    setTimeout(function(){pkt.style.opacity=0;busy=false;},3100);});
  var paper=$('#paper'),hash=$('#hash');
  function hex(n){var s='';for(var k=0;k<n;k++)s+='0123456789abcdef'[Math.random()*16|0];return s;}
  function printR(){paper.classList.remove('out','done');paper.style.transition='none';void paper.offsetWidth;paper.style.transition='';hash.textContent='0x'+hex(4)+'…'+hex(4);
    setTimeout(function(){paper.classList.add('out');},50);setTimeout(function(){paper.classList.add('done');},1500);}
  $('#rcptViz').addEventListener('click',printR);
  var usdR=$('#usdR');function tu(){var v=+usdR.value;$('#usd').textContent=v;$('#cr').textContent=(v*100).toLocaleString('en-US');$('#gauge').style.width=(v/500*100)+'%';}
  usdR.addEventListener('input',tu);tu();
  var bc=0,bb=0,coin=$('#coin');
  $('#burnViz').addEventListener('click',function(){bc+=1200;bb+=500;$('#bc').textContent=bc.toLocaleString('en-US');$('#bb').textContent=bb.toLocaleString('en-US');
    coin.classList.add('on');setTimeout(function(){coin.classList.remove('on');},200);
    for(var k=0;k<14;k++){var s=document.createElement('span');s.className='spark';s.style.left='50%';s.style.top='50%';
      s.style.setProperty('--x',(Math.random()*120-60)+'px');s.style.setProperty('--y',(-40-Math.random()*70)+'px');coin.appendChild(s);setTimeout(function(e){e.remove();},1000,s);}});
  var job=$('#job'),back=$('#back'),rcoin=$('#rcoin'),bal=1200,rb=false;
  $('#refViz').addEventListener('click',function(){if(rb)return;rb=true;job.classList.add('fail');job.firstChild.innerHTML='✕ job failed';
    setTimeout(function(){rcoin.classList.remove('go');void rcoin.offsetWidth;rcoin.classList.add('go');},300);
    setTimeout(function(){bal+=40;back.textContent='+40 cr back · balance '+bal.toLocaleString('en-US')+' cr';back.classList.add('on');},1100);
    setTimeout(function(){job.classList.remove('fail');job.firstChild.innerHTML='<i class="spin"></i>trailer.mp4';back.classList.remove('on');rb=false;},2800);});
  var tag=$('#tag');
  $$('#pchips .chip').forEach(function(c){c.addEventListener('click',function(){c.classList.toggle('on');var sum=0;$$('#pchips .chip.on').forEach(function(x){sum+=+x.dataset.c;});
    tag.innerHTML='$'+(sum/100).toFixed(2)+'<small>'+sum+' credits</small>';tag.classList.remove('kick');void tag.offsetWidth;tag.classList.add('kick');});});
  var steps=['0','50K','100K','500K','1M','5M','10M'],holdR=$('#holdR');
  function hold(){var v=+holdR.value;$('#holdV').textContent=steps[v];var best=null;$$('.tier').forEach(function(x){if(v>=+x.dataset.min)best=x;});$$('.tier').forEach(function(x){x.classList.toggle('act',x===best);});}
  holdR.addEventListener('input',hold);hold();
  var rt=$$('#rtabs .rtab'),rps=$$('.rp');
  rt.forEach(function(b,k){b.addEventListener('click',function(){rt.forEach(function(x,j){x.classList.toggle('on',j===k);rps[j].classList.toggle('on',j===k);});$('#rfill').style.width=((k+1)*25)+'%';});});
  show();
})();
