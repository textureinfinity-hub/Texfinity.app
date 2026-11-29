// Privacy and Terms: an "On this page" list built from the headings, highlighting the section you're reading.
(function(){
  const hs=[...document.querySelectorAll('#body h2')],toc=document.getElementById('toc');
  hs.forEach((h,i)=>{h.id='s'+i;const a=document.createElement('a');a.href='#s'+i;a.textContent=h.textContent;toc.appendChild(a)});
  const links=[...toc.querySelectorAll('a')];
  const mark=()=>{let cur=0;hs.forEach((h,i)=>{if(h.getBoundingClientRect().top<140)cur=i});links.forEach((a,i)=>a.classList.toggle('on',i===cur))};
  addEventListener('scroll',mark,{passive:true});mark();
})();
