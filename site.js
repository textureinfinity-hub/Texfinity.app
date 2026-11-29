// Shared bits for every page: the knot logo in the menu, the phone menu, the cart, player heads, the button click, FAQ sliding.
(function(){
  // the real knot logo (outline from knot-path.js)
  document.querySelectorAll('.navknot path').forEach(p=>p.setAttribute('d',window.KNOT_D||''));

  // phones: a menu button in the nav opens a panel with the same links (built from the nav, so it never drifts)
  const nav=document.querySelector('nav');
  if(nav){
    const btn=document.createElement('button');btn.type='button';btn.className='menu-btn';btn.setAttribute('aria-label','Menu');btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls','mnav');btn.innerHTML='<span></span><span></span>';
    nav.appendChild(btn);
    const panel=document.createElement('div');panel.className='mnav';panel.id='mnav';
    panel.innerHTML=[...nav.querySelectorAll('a.l,a.cta')].map(a=>a.outerHTML).join('');
    document.body.appendChild(panel);
    const set=open=>{document.body.classList.toggle('menu-open',open);btn.setAttribute('aria-expanded',String(open))};
    btn.addEventListener('click',()=>set(!document.body.classList.contains('menu-open')));
    panel.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
    document.addEventListener('click',e=>{if(document.body.classList.contains('menu-open')&&!e.target.closest('nav,.mnav'))set(false)});
  }

  // cart: kept in this browser only (like the real site), one Pro at a time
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

  // a Minecraft head from a 64x64 skin, cropped with CSS only (no canvas, so it also works
  // when the page is opened straight from the folder): the hat layer (40,8) drawn over the face (8,8)
  window.playerHead=(el,skin)=>{
    const w=el.getBoundingClientRect().width||el.offsetWidth||56,s=w*8;
    el.style.backgroundImage='url('+skin+'),url('+skin+')';
    el.style.backgroundSize=s+'px '+s+'px';
    el.style.backgroundPosition=(-5*w)+'px '+(-w)+'px,'+(-w)+'px '+(-w)+'px';
    el.style.backgroundRepeat='no-repeat';el.style.imageRendering='pixelated';
  };

  // Minecraft's button click on every button
  const snd=new Audio('/sounds/click.ogg');
  document.addEventListener('click',e=>{const b=e.target.closest('button,.btn,nav a.cta');if(b&&!b.disabled){const c=snd.cloneNode();c.volume=.5;c.play().catch(()=>{})}},true);
})();


// FAQ answers slide open and closed instead of snapping: animates the <details> height, and can be
// clicked again mid-way (it turns around from where it is). Works for lists drawn later too (Contact search).
document.addEventListener('click',e=>{
  const s=e.target.closest('.faq summary');if(!s)return;
  const d=s.parentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  e.preventDefault();
  const start=d.offsetHeight,opening=!d.open||d.classList.contains('closing');
  if(d._anim){d._anim.cancel();d._anim=null}
  d.classList.toggle('closing',!opening);
  let end;
  if(opening){d.open=true;end=d.offsetHeight}else{d.open=false;end=d.offsetHeight;d.open=true}
  d.style.overflow='hidden';
  const a=d.animate({height:[start+'px',end+'px']},{duration:350,easing:'cubic-bezier(.23,1,.32,1)'});d._anim=a;
  a.onfinish=()=>{d._anim=null;d.style.overflow='';if(!opening){d.open=false;d.classList.remove('closing')}};
});
