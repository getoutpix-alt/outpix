// "Launch on Pons" panel on the Create page. create.js calls mount() with the current launch.
(function(){
  var ST={},CFG=null,API='/api/launch',PF='https://ponsfamily.com/launchpad';
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
  function cfg(){return CFG||(CFG=fetch(API).then(function(r){return r.json()}).catch(function(){CFG=null;return {open:false,down:true,pairs:['ETH']}}))}
  function tidy(s){return String(s||'').normalize('NFKD').replace(/[^A-Za-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim().slice(0,32).trim()}
  async function post(body){var A=window.outpixAuth;if(!A||!A.authenticated){A&&A.login&&A.login();throw new Error('Connect first, then try again.')}
    var r=await fetch(API,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+await A.getToken()},body:JSON.stringify(body)}),d=await r.json().catch(function(){return {}});
    if(!r.ok){var e=new Error(d.error||'Something went wrong. Try again.');e.token=d.token;e.retry=d.retry;throw e}return d}

  function mount(el,ctx){
    var s=ST[ctx.id]||(ST[ctx.id]={open:false,name:'',sym:'',from:'',pair:'ETH',x:'',web:'',tg:'',mode:'',key:'',pay:'',agree:false,conf:'',step:'form',msg:'',body:null,img:'',token:ctx.token||''});
    if(ctx.token&&!s.token)s.token=ctx.token;
    var src=ctx.name+'|'+ctx.ticker;var fresh=s.from!==src;if(fresh&&(s.step==='form'||s.step==='ready')){s.step='form';s.body=null;s.msg='';s.from=src;s.name=tidy(ctx.name);s.sym=String(ctx.ticker||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase().slice(0,10)}
    var again=!fresh&&s.el===el&&el.firstChild;s.el=el;
    if(s.sig!==ctx.sig){s.sig=ctx.sig;if(s.step==='ready'){s.step='form';s.body=null;s.msg='The logo changed. Check the launch again.'}if(s.step==='form')s.img=''}
    function $(q){return s.el.querySelector(q)}
    function live(){s.el.className='ob wide plc live';s.el.innerHTML='<div class="plh"><div><b>$'+esc(s.sym)+' is live on Pons</b><span class="plca">'+esc(s.token)+'</span></div><div class="plb"><button class="btn btn-o btn-sm" data-plc="ca">Copy contract</button><a class="btn btn-w btn-sm" href="'+PF+'/'+esc(s.token)+'" target="_blank" rel="noopener">Open on Pons</a></div></div><p class="plfee" hidden></p>';
      fetch(API+'?id='+encodeURIComponent(ctx.id)).then(function(r){return r.json()}).then(function(d){var p=$('.plfee');if(!p||!d.fees)return;p.hidden=false;p.textContent=d.fees.moved?'Creator fees and controls are now with '+d.fees.to+', confirmed onchain.':'Creator fees will be moved to '+d.fees.to+'. Outpix does this by hand, so it can take a while. This line changes once it is confirmed onchain.'}).catch(function(e){console.error('fee status',e)})}
    function draw(){
      if(s.token)return live();
      s.el.className='ob wide plc';
      if(!s.open){s.el.innerHTML='<div class="plh"><div><b>Launch on Pons</b><span>Take this token live on Robinhood Chain. Pons pays the gas and the launch fee.</span></div><button class="btn btn-w btn-sm" data-plc="open">Set up launch</button></div>';return}
      s.el.innerHTML='<div class="plh"><div><b>Launch on Pons</b><span>Check every detail first. A launch cannot be taken back.</span></div><button class="cpy" data-plc="close">Close</button></div>'+
        '<div class="plg"><div class="plimg">'+(s.img?'<img src="'+s.img+'" alt="Logo for this launch">':'')+'</div><div class="plf">'+
        '<label><span class="lbl">Name</span><input data-plf="name" maxlength="32" value="'+esc(s.name)+'"></label><label><span class="lbl">Ticker</span><input data-plf="sym" maxlength="10" value="'+esc(s.sym)+'" autocapitalize="characters"></label>'+
        '<label><span class="lbl">Traded against</span><select data-plf="pair"></select></label><label><span class="lbl">X <span class="opt">optional</span></span><input data-plf="x" maxlength="60" placeholder="@yourhandle" value="'+esc(s.x)+'"></label>'+
        '<label><span class="lbl">Website <span class="opt">optional</span></span><input data-plf="web" maxlength="120" placeholder="yoursite.xyz" value="'+esc(s.web)+'" inputmode="url"></label><label><span class="lbl">Telegram <span class="opt">optional</span></span><input data-plf="tg" maxlength="60" placeholder="t.me/yourgroup" value="'+esc(s.tg)+'"></label></div></div>'+
        '<fieldset class="plm"><legend class="lbl">Who receives the creator fees?</legend><p>Pons takes a 1% fee on every trade and pays 70% of it to the creator wallet.</p>'+
        '<label class="plo"><input type="radio" name="plmode" value="own"'+(s.mode==='own'?' checked':'')+'><span><b>Me, with my own Pons key</b><i>Fees and creator controls belong to the wallet that made the key.</i></span></label>'+
        '<label class="plo" data-ox hidden><input type="radio" name="plmode" value="outpix"'+(s.mode==='outpix'?' checked':'')+'><span><b>Me, launched by Outpix without a key</b><i>Outpix launches it, then moves the creator fees and controls to your wallet by hand. Until then they belong to the Outpix wallet.</i><i data-oxw></i></span></label></fieldset>'+
        '<div class="plk"'+(s.mode==='own'?'':' hidden')+'><label><span class="lbl">Your Pons API key</span><input data-plf="key" type="password" autocomplete="off" spellcheck="false" placeholder="pons_live_…" value="'+esc(s.key)+'"></label><p>Make one on <a href="'+PF+'" target="_blank" rel="noopener">ponsfamily.com</a> after you sign in with your wallet. We pass it to Pons for this launch and never save it. Never paste a private key or seed phrase here.</p></div>'+
        '<div class="plk plw"'+(s.mode==='outpix'?'':' hidden')+'><label><span class="lbl">Your wallet for the creator fees</span><input data-plf="pay" maxlength="42" autocomplete="off" spellcheck="false" placeholder="0x\u2026" value="'+esc(s.pay)+'"></label><p class="plad"></p><p>Your public address on Robinhood Chain. Check every character, because we cannot take the fees back from a wrong address. Fees already paid out before the move stay with the Outpix wallet.</p></div>'+
      '<label class="pla"><input type="checkbox" data-plf="agree"'+(s.agree?' checked':'')+'><span>I understand this makes a real token that cannot be undone, and I have the right to use this name and logo.</span></label>'+
        '<div class="plz" role="group" aria-label="Final check before launch" hidden></div>'+
        '<div class="plb"><button class="btn btn-o" data-plc="back" hidden>Go back and edit</button><button class="btn btn-w" data-plc="go"></button><span class="plmsg" role="status"></span></div>'+
        '<p class="plnote">There is no opening buy. Pons charges a high tax on buys in the first 3 seconds, so wait a moment before you buy. Pons has no description field in this launch, so post your listing text on X. Outpix is independent and not run by Pons.</p>';
      cfg().then(function(c){var p=$('[data-plf=pair]');if(!p)return;p.innerHTML=c.pairs.map(function(k){return '<option'+(k===s.pair?' selected':'')+'>'+esc(k)+'</option>'}).join('');
        var o=$('[data-ox]');if(c.outpix)o.hidden=false;else if(s.mode==='outpix'){s.mode='';paint()}if(c.wallet)$('[data-oxw]').textContent='Outpix wallet '+c.wallet.slice(0,6)+'\u2026'+c.wallet.slice(-4)+'. '+c.perDay+' launch a day.';
        if(c.open&&c.full&&s.step==='form'&&!s.msg){s.msg="Pons has used up today's free launch budget. Launches open again after 00:00 UTC.";paint()}
        if(!c.open&&s.step==='form'){s.msg=c.down?'Could not reach Pons. Try again in a minute.':'Pons is not taking API launches right now. Try again later.';paint()}});
      paint();pic()}
    function pic(){if(!s.img)ctx.image().then(function(u){s.img=u;var b=$('.plimg');if(b&&u)b.innerHTML='<img src="'+u+'" alt="Logo for this launch">'}).catch(function(){});
    }
    function sure(){return !!s.sym&&s.conf===s.sym}
    // last step: show what is about to become real, and ask for the ticker so one stray tap never launches a token
    function final(){var z=$('.plz'),on=s.step==='ready'||s.step==='sending';if(!z)return;$('[data-plc=back]').hidden=s.step!=='ready';if(z.hidden===!on)return;z.hidden=!on;if(!on){z.innerHTML='';return}
      var to=s.mode==='own'?'The wallet that made your Pons key':s.pay.trim();
      z.innerHTML='<b>This is the real launch</b><p>Once you launch, the token is public on Robinhood Chain and nobody can delete it or rename it. You do not need this step to share to the gallery or join the weekly challenge.</p>'+
        '<dl><div><dt>Token</dt><dd>'+esc(s.name)+' ($'+esc(s.sym)+')</dd></div><div><dt>Traded against</dt><dd>'+esc(s.pair)+'</dd></div><div><dt>Creator fees go to</dt><dd class="plw2">'+esc(to)+'</dd></div></dl>'+
        '<label><span class="lbl">Type '+esc(s.sym)+' to launch</span><input data-plt maxlength="11" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(s.conf)+'"></label>'}
    function paint(){var g=$('[data-plc=go]');if(!g)return;final();var busy=s.step==='checking'||s.step==='sending'||s.step==='waiting';
      g.disabled=busy||(s.step==='ready'&&!sure());g.textContent=s.step==='checking'?'Checking\u2026':s.step==='sending'?'Sending\u2026':s.step==='waiting'?'Launching\u2026':s.step==='ready'?'Launch $'+s.sym+' now':'Check launch';
      $('.plmsg').textContent=s.msg;$('.plmsg').classList.toggle('ok',!s.bad&&(s.step==='ready'||s.step==='waiting'));var k=$('.plk'),w=$('.plw');if(k)k.hidden=s.mode!=='own';if(w){w.hidden=s.mode!=='outpix';if(s.mode==='outpix'&&!s.pay&&!s.payEd&&window.outpixWallet){s.pay=window.outpixWallet;$('[data-plf=pay]').value=s.pay}var ad=$('.plad');ad.textContent=/^0x[0-9a-fA-F]{40}$/.test(s.pay.trim())?s.pay.trim():''}
      s.el.querySelectorAll('input,select').forEach(function(i){i.disabled=busy})}
    function reset(){if(s.step==='ready'){s.step='form';s.body=null}s.conf='';s.bad=false;s.msg=''}
    async function check(){
      if(!s.mode){s.msg='Choose who receives the creator fees.';return paint()}
      if(s.mode==='own'&&!/^pons_live_/.test(s.key.trim())){s.msg='Paste your Pons API key. It starts with pons_live_';return paint()}
      if(s.mode==='outpix'&&!/^0x[0-9a-fA-F]{40}$/.test(s.pay.trim())){s.msg='Enter your wallet address. It starts with 0x and has 42 characters.';return paint()}
    if(!s.agree){s.msg='Tick the box to confirm you understand.';return paint()}
      s.step='checking';s.conf='';s.msg='';paint();
      try{s.img=await ctx.image();if(!s.img)throw new Error('Pick a logo first.');var bx=$('.plimg');if(bx)bx.innerHTML='<img src="'+s.img+'" alt="Logo for this launch">';
        s.body={id:ctx.id,mode:s.mode,key:s.mode==='own'?s.key.trim():undefined,payout:s.mode==='outpix'?s.pay.trim():undefined,name:s.name,symbol:s.sym,pair:s.pair,image:s.img,socials:{twitter:s.x,website:s.web,telegram:s.tg}};
        await post(Object.assign({action:'check'},s.body));s.step='ready';s.bad=false;s.msg='Pons accepted the details. Nothing is live yet.';paint();var z=$('.plz');z&&z.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
      catch(e){if(e.token){s.token=e.token;return draw()}s.step='form';s.msg=e.message}
      paint()}
    async function launch(){
      if(!sure())return;
      s.step='sending';s.bad=false;s.msg='';paint();
      try{var d=await post(Object.assign({action:'launch',agree:true,confirm:s.conf},s.body));s.step='waiting';s.msg='In line at Pons. Keep this page open.';paint();wait(d.launch,d.wait,0)}
      catch(e){if(e.token){s.token=e.token;return draw()}s.step='ready';s.bad=true;s.msg=e.message;paint()}}
    async function wait(l,ms,n){
      await new Promise(function(r){setTimeout(r,ms||2000)});
      try{var d=await post({action:'poll',id:ctx.id,launch:l,mode:s.mode,key:s.body.key});
        if(d.token){s.token=d.token;s.key='';s.body=null;document.dispatchEvent(new CustomEvent('outpix:live',{detail:{id:ctx.id,token:d.token}}));return draw()}
        if(d.error){s.step='form';s.msg=d.error;return paint()}
        s.msg=d.held?'Gas is high, so Pons is holding the launch. Keep this page open.':d.status==='submitted'?'Sent to Robinhood Chain. Almost there.':'In line at Pons. Keep this page open.';paint();
        if(n<120)return wait(l,d.wait,n+1)}
      catch(e){if(n<120&&(e.retry||n<5))return wait(l,4000,n+1)}
      s.step='ready';s.bad=true;s.conf='';s.msg='Still waiting for Pons. Look at your launches on ponsfamily.com before you try again.';paint()}
    s.el.onclick=function(e){var b=e.target.closest('[data-plc]');if(!b)return;var p=b.dataset.plc;
      if(p==='open'){s.open=true;draw()}else if(p==='back'){reset();paint();var f=$('[data-plf=name]');f&&f.focus()}else if(p==='close'){s.open=false;draw()}else if(p==='ca'){navigator.clipboard&&navigator.clipboard.writeText(s.token);b.textContent='Copied'}
      else if(p==='go'){if(s.step==='ready')launch();else if(s.step==='form')check()}};
    s.el.oninput=s.el.onchange=function(e){var i=e.target;if('plt' in i.dataset){s.conf=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'');return paint()}if(i.name==='plmode'){s.mode=i.value;reset();return paint()}var f=i.dataset&&i.dataset.plf;if(!f)return;var v=i.type==='checkbox'?i.checked:i.value;if(s[f]===v)return;
      if(f==='sym'){v=v.toUpperCase().replace(/[^A-Z0-9]/g,'');if(i.value!==v)i.value=v}s[f]=v;if(f==='pay')s.payEd=true;reset();paint()};
    if(again&&!s.token){if(s.open){paint();pic()}}else draw();
  }
  window.outpixPons={mount:mount};
})();
