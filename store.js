// The Store page: draws the cart and the checkout (the rules are in checkout.js) and plays their sounds.
const items=document.getElementById('items'),total=document.getElementById('total'),add=document.getElementById('addPro');
const KNOT='<svg viewBox="140 730 1720 520" aria-hidden="true"><path fill="#fff" fill-rule="evenodd" d="'+window.KNOT_D+'"/></svg>';
const KOFI_URL='https://ko-fi.com/texfinity';
const PRO_API=['localhost','127.0.0.1'].includes(location.hostname)?'http://localhost:8787':'https://api.texfinity.app';
const checkout=createCheckout({cart:Cart,save:accountServer(PRO_API)});
// count the total up or down to its new value, with a little bump at the end
const eur=proPrice().eur;
let shown=null,countSfx=false; // countSfx: this count comes from pressing Add, so it ticks and levels up
function countTo(v){
  if(shown===null||matchMedia('(prefers-reduced-motion: reduce)').matches){shown=v;total.textContent=eur(v);return}
  if(v===shown)return;const from=shown,t0=performance.now();shown=v;
  const sfx=countSfx;countSfx=false;let last=from;
  (function f(now){const p=Math.min(1,(now-t0)/600),e=1-Math.pow(1-p,3),cur=Math.round((from+(v-from)*e)*100)/100;total.textContent=eur(cur);
    if(sfx&&cur-last>=4){last=cur;Sfx.play('hat',{vol:.18,pitch:1+cur/30,jitter:0})}
    if(p<1)requestAnimationFrame(f);else{replay(total,'bump');if(sfx)Sfx.play('levelup',{vol:.4})}})(t0);
}
function render(){
  const inCart=Cart.has('pro');
  items.innerHTML=inCart
    ?'<div class="item"><div class="mini">'+KNOT+'</div><div>Texfinity Pro<small>One payment · yours for good</small></div><div style="text-align:right"><span data-pro></span><br><button class="rm" id="rm">Remove</button></div></div>'
    :'<div class="empty"><b>Your cart is empty</b>Add Pro to unlock everything.</div>';
  drawPrices();
  countTo(inCart?checkout.PRICE:0);
  add.textContent=inCart?'In your cart':'Add to cart';add.disabled=inCart;
  syncPay();
  if(!inCart)startOver();
  const rm=document.getElementById('rm');if(rm)rm.onclick=()=>{Cart.remove('pro');render()};
}
add.onclick=()=>{Sfx.play('orb',{vol:.5});countSfx=true;Cart.add('pro');render()}; // picking up an XP orb

// ---- checkout ----
const $=id=>document.getElementById(id);
const pay=$('pay'),email=$('email'),err=$('err'),dc=$('discord'),dErr=$('dErr'),dlg=$('kofi');
function syncPay(){pay.disabled=checkout.busy||!Cart.has('pro');pay.textContent=checkout.busy?'One moment…':'Pay with Ko-fi'}
// a wrong entry shakes its box (restarted each time, so it shakes again on every try) and the villager says no
const flag=(el,bad)=>{if(!bad){el.classList.remove('bad');return}replay(el,'bad');Sfx.play('villager_no',{vol:.5})};
const fail=(el,box,msg)=>{box.textContent=msg;flag(el,true);el.focus()};
email.addEventListener('blur',()=>{err.textContent=checkout.emailError(email.value);flag(email,!!err.textContent)});
email.addEventListener('input',()=>{err.textContent='';flag(email,false)});
dc.addEventListener('blur',()=>{dErr.textContent=checkout.discordError(dc.value);flag(dc,!!dErr.textContent)});
dc.addEventListener('input',()=>{dErr.textContent='';flag(dc,false)});

function copyOrder(){try{navigator.clipboard.writeText(checkout.orderText()).catch(()=>{})}catch{}}
function showStage(){
  const paid=checkout.stage==='paid';$('checkout').hidden=paid;$('next').hidden=!paid;$('cartTitle').textContent=paid?'NEXT STEPS':'YOUR CART';
  if(!paid)return;
  $('nEmail').textContent=checkout.email;$('nAva').textContent=(checkout.email[0]||'T').toUpperCase();
  $('nRole').textContent=checkout.roleSaved?'Discord role: @'+checkout.discord:'';
  $('nNote').textContent=(checkout.roleSaved?'The Pro role goes to @'+checkout.discord+' once your payment arrives. Not in our Discord yet? Join and you get it within 10 minutes. ':'')
    +'No email after 10 minutes, or paid with a different email? Open a ticket on our Discord with your Ko-fi receipt and we’ll sort it out.'+(checkout.roleSaved?'':' That’s also where you get the Pro role.');
}
function startOver(){checkout.restart();showStage()}
pay.onclick=async()=>{
  const sent=checkout.submit(email.value,dc.value);syncPay();
  const r=await sent;syncPay();
  if(r.error)return r.field==='email'?fail(email,err,r.error):fail(dc,dErr,r.error);
  if(!r.ready)return; // Pro was removed while we waited
  $('kEmail').textContent=checkout.email;
  $('kRole').textContent=checkout.roleSaved?'Our bot gives it to @'+checkout.discord+' automatically. Not in discord.gg/texfinity yet? Join any time in the next 30 days and you get it within 10 minutes.'
    :'Open a ticket on discord.gg/texfinity. It’s also where to go if anything goes wrong.';
  $('kAgree').checked=false;$('kOk').disabled=true;
  dlg.showModal();$('kAgree').focus();Sfx.play('chest_open',{vol:.35});
};
$('kAgree').onchange=e=>{$('kOk').disabled=!e.target.checked;Sfx.play('wood_click',{vol:.5})};
$('kCancel').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()}); // a click on the dark backdrop closes it
$('kOk').onclick=()=>{
  if(!$('kAgree').checked)return;
  Sfx.play('levelup',{vol:.35});
  copyOrder();window.open(KOFI_URL,'_blank','noopener');dlg.close();checkout.paid();showStage();
};
$('kofiAgain').onclick=()=>window.open(KOFI_URL,'_blank','noopener');
$('copyOrder').onclick=()=>{copyOrder();Sfx.play('bundle',{vol:.6});const b=$('copyOrder');b.textContent='Copied ✓';setTimeout(()=>b.textContent='Copy my order',1600)};
$('newOrder').onclick=startOver;
sfxHover(document.querySelector('.product'),'amethyst',.35);
Sfx.preload(['orb','hat','levelup','villager_no','chest_open','wood_click','bundle','amethyst']);
addEventListener('pricechange',render); // the sale ended while the page was open
render();
