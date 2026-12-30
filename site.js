// Shared bits for every page: sounds, the knot logo in the menu, the phone menu, the cart, player heads, FAQ sliding.

// ---- sounds: Minecraft's own, played with Web Audio ----
// Sfx.play('orb') plays /sounds/orb.ogg with a tiny random pitch, like in game. Sounds only follow
// something you did: browsers keep audio locked until your first click or key press, and anything
// not started by you (hovers, cards popping in) passes {ifUnlocked:true} so it stays silent until then.
// The speaker button in the top bar mutes everything, remembered in this browser.
window.Sfx=(function(){
  const AC=window.AudioContext||window.webkitAudioContext;
  let ctx=null,out=null,muted=false;const bufs={};
  try{muted=localStorage.getItem('tfm_mute')==='1'}catch{}
  function audio(){if(!AC)return null;if(!ctx){ctx=new AC({latencyHint:'interactive'});out=ctx.createGain();out.gain.value=.55;out.connect(ctx.destination)}return ctx}
  function load(n){const c=audio();if(!c)return Promise.reject();if(!bufs[n])bufs[n]=fetch('/sounds/'+n+'.ogg').then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b));return bufs[n]}
  // unlock on the first click or key press (the only moments a browser allows it)
  const unlock=()=>{const c=audio();if(c&&c.state==='suspended')c.resume()};
  ['pointerdown','keydown','touchstart'].forEach(t=>addEventListener(t,unlock,{capture:true,passive:true}));
  return{
    get muted(){return muted},
    setMuted(m){muted=m;try{localStorage.setItem('tfm_mute',m?'1':'0')}catch{}document.querySelectorAll('.snd').forEach(b=>{b.classList.toggle('off',m);b.setAttribute('aria-pressed',String(m));b.title=m?'Sound off':'Sound on'})},
    preload(names){(window.requestIdleCallback||setTimeout)(()=>names.forEach(n=>load(n).catch(()=>{})))},
    play(n,o={}){
      if(muted||!n)return;const c=audio();if(!c)return;
      if(o.ifUnlocked&&c.state!=='running')return;
      if(c.state==='suspended')c.resume();
      load(n).then(b=>{const src=c.createBufferSource(),g=c.createGain();src.buffer=b;
        src.playbackRate.value=(o.pitch||1)*(1+(Math.random()*2-1)*(o.jitter??.04));g.gain.value=o.vol??.6;
        src.connect(g).connect(out);src.start(c.currentTime+(o.delay||0))}).catch(()=>{});
    }
  };
})();
// a hover that makes a sound: once per hover, mouse and trackpad only (not taps), after the first click
window.sfxHover=(el,name,vol)=>{if(el&&matchMedia('(hover: hover) and (pointer: fine)').matches)el.addEventListener('mouseenter',()=>Sfx.play(name,{vol,ifUnlocked:true}))};
Sfx.preload(['click','toast_out']);
// play a CSS animation class again from the start, even if it is still on
window.replay=(el,cls)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)};

(function(){
  // the real knot logo (outline from knot-path.js)
  document.querySelectorAll('.navknot path').forEach(p=>p.setAttribute('d',window.KNOT_D||''));

  // phones: a menu button in the nav opens a panel with the same links (built from the nav, so it never drifts)
  const nav=document.querySelector('nav');
  if(nav){
    const btn=document.createElement('button');btn.type='button';btn.className='menu-btn';btn.setAttribute('aria-label','Menu');btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls','mnav');btn.innerHTML='<span></span><span></span>';
    // speaker button: sound on/off (remembered)
    const snd=document.createElement('button');snd.type='button';snd.className='snd';snd.dataset.sfx='own';snd.setAttribute('aria-label','Sound');
    snd.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="w" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="x" d="M16 9l6 6M22 9l-6 6"/></svg>';
    snd.addEventListener('click',()=>{const m=!Sfx.muted;Sfx.setMuted(m);if(!m)Sfx.play('click',{vol:.5})});
    nav.insertBefore(snd,nav.querySelector('a.cta'));
    btn.dataset.sfx='own';
    nav.appendChild(btn);
    const panel=document.createElement('div');panel.className='mnav';panel.id='mnav';
    panel.innerHTML=[...nav.querySelectorAll('a.l,a.cta')].map(a=>a.outerHTML).join('');
    document.body.appendChild(panel);
    const set=open=>{document.body.classList.toggle('menu-open',open);btn.setAttribute('aria-expanded',String(open))};
    btn.addEventListener('click',()=>{const open=!document.body.classList.contains('menu-open');set(open);Sfx.play(open?'toast_in':'toast_out',{vol:.45})});
    panel.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
    document.addEventListener('click',e=>{if(document.body.classList.contains('menu-open')&&!e.target.closest('nav,.mnav'))set(false)});
  }

  // computers: the Features link opens a menu with every tool (hover, or the down arrow key). Without it the link still works.
  const fl=nav&&nav.querySelector('a.l[href="/features"]');
  if(fl&&matchMedia('(hover: hover) and (pointer: fine)').matches){
    const m=document.createElement('div');m.className='mega';
    m.innerHTML=[['Paint editor','Free, effects with Pro'],['3D models','Built cube by cube'],['Skyboxes','Over 100 animated skies'],['Sounds','Trim, layer and record'],['Plugins','Your own tools, in Python'],['Upscale','16x to 32x, 64x or higher'],['Showcase','Boards as PNG, GIF or video'],['Themes','Make the app yours']].map(([n,d],i)=>'<a href="/features#f'+i+'">'+n+'<small>'+d+'</small></a>').join('');
    fl.after(m);
    let wait;const open=(on,ms)=>{clearTimeout(wait);wait=setTimeout(()=>m.classList.toggle('open',on),ms)};
    [fl,m].forEach(e=>{e.addEventListener('mouseenter',()=>open(true,80));e.addEventListener('mouseleave',()=>open(false,160))});
    fl.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();clearTimeout(wait);m.classList.add('open');m.firstChild.focus()}});
    m.addEventListener('keydown',e=>{if(e.key==='Escape'){fl.focus();open(false,0)}});
    m.addEventListener('focusout',e=>{if(!m.contains(e.relatedTarget))open(false,0)});
    m.addEventListener('click',()=>open(false,0));
  }

  // cart: kept in this browser only, one Pro at a time
  const KEY='tfm_cart';
  window.Cart={
    get(){try{const c=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(c)?c:[]}catch{return[]}},
    set(c){try{localStorage.setItem(KEY,JSON.stringify(c))}catch{}Cart.badge()},
    has(id){return Cart.get().some(x=>x.id===id)},
    add(id){if(!Cart.has(id))Cart.set([{id}])},
    remove(id){Cart.set(Cart.get().filter(x=>x.id!==id))},
    badge(){const n=Cart.get().length;document.querySelectorAll('.count').forEach(el=>{el.textContent=n;el.classList.toggle('on',n>0)})}
  };
  Cart.badge();

  // Pro's price, from price.js: [data-pro] shows it (struck-through full price first during a sale),
  // [data-pro="plain"] only the price to pay, [data-pro-end] when the sale ends. While a sale is on,
  // one banner at the top of the page (above the home headline) links to the Store. It all redraws itself the moment the sale ends.
  window.drawPrices=function(){
    const p=proPrice(),now=p.eur(p.price),bar=document.querySelector('.sale'),main=document.querySelector('main');
    if(bar&&!p.sale)bar.remove();
    if(p.sale&&!bar&&main&&!/^\/store(\.html)?$/.test(location.pathname)){
      const a=document.createElement('a');a.className='sale';a.href='/store';
      a.innerHTML='<b>SALE</b><span>Pro <span data-pro></span> <small>until '+p.endDate+'</small></span>';
      a.title='Sale ends '+p.endText;
      const h=document.querySelector('.hero .h1');h?h.before(a):main.prepend(a);sfxHover(a,'amethyst',.3);
    }
    document.querySelectorAll('[data-pro]').forEach(el=>{
      el.innerHTML=p.sale&&el.dataset.pro!=='plain'?'<s><span class="vh">was </span>'+p.eur(p.full)+'</s><span class="vh">, now</span> '+now:now;
    });
    document.querySelectorAll('[data-pro-end]').forEach(el=>{el.hidden=!p.sale;el.textContent='Sale price until '+p.endText});
  };
  drawPrices();
  const left=proPrice().ends-Date.now();
  if(proPrice().sale&&left<2**31-1)setTimeout(()=>{drawPrices();dispatchEvent(new Event('pricechange'))},left+50);

  // a Minecraft head from a 64x64 skin, cropped with CSS only (no canvas, so it also works
  // when the page is opened straight from the folder): the hat layer (40,8) drawn over the face (8,8)
  window.playerHead=(el,skin)=>{
    const w=el.getBoundingClientRect().width||el.offsetWidth||56,s=w*8;
    el.style.backgroundImage='url('+skin+'),url('+skin+')';
    el.style.backgroundSize=s+'px '+s+'px';
    el.style.backgroundPosition=(-5*w)+'px '+(-w)+'px,'+(-w)+'px '+(-w)+'px';
    el.style.backgroundRepeat='no-repeat';el.style.imageRendering='pixelated';
  };

  Sfx.setMuted(Sfx.muted); // draw the speaker button's state
  // Minecraft's button click on every button and link; going to another page of the site adds a
  // soft swoosh. It has to start on the click: the browser cuts a page's sounds off when it leaves.
  // Buttons with data-sfx="own" make their own sound instead (cart, copy, download...).
  document.addEventListener('click',e=>{
    const b=e.target.closest('button,.btn,a[href]');if(!b||b.disabled||b.closest('[data-sfx="own"]'))return;
    Sfx.play('click',{vol:.5});
    const a=b.closest('a[href]');
    if(a&&!a.target&&a.origin===location.origin&&(a.pathname!==location.pathname))Sfx.play('toast_out',{vol:.4});
  },true);
})();

// FAQ answers slide open and closed instead of snapping: animates the <details> height, and can be
// clicked again mid-way (it turns around from where it is). Works for lists drawn later too (Contact search).
document.addEventListener('click',e=>{
  const s=e.target.closest('.faq summary');if(!s)return;
  const d=s.parentElement,opening=!d.open||d.classList.contains('closing');
  Sfx.play(opening?'chest_open':'chest_close',{vol:.35});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  e.preventDefault();
  const start=d.offsetHeight;
  if(d._anim){d._anim.cancel();d._anim=null}
  d.classList.toggle('closing',!opening);
  let end;
  if(opening){d.open=true;end=d.offsetHeight}else{d.open=false;end=d.offsetHeight;d.open=true}
  d.style.overflow='hidden';
  const a=d.animate({height:[start+'px',end+'px']},{duration:350,easing:'cubic-bezier(.23,1,.32,1)'});d._anim=a;
  a.onfinish=()=>{d._anim=null;d.style.overflow='';if(!opening){d.open=false;d.classList.remove('closing')}};
});
