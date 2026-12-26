/* Lightweight effects only. No third-party libraries, tracking or storage. */
'use strict';
(() => {
  const root=document.documentElement;
  const reveal=()=>{
    root.classList.remove('premium-loading');
    root.classList.add('premium-ready');
  };
  // On phones, expose the translated controls only after the later deferred
  // scripts have mounted the single header and moved the service links.
  // preload.js retains its 1.5 s fail-open guard for missing scripts.
  if(matchMedia('(max-width:760px)').matches && document.readyState!=='complete'){
    document.addEventListener('DOMContentLoaded',reveal,{once:true});
  }else reveal();
  const hero=document.querySelector('.hero');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const highMotion=()=>!reduce.matches&&root.dataset.motion!=='off'&&root.dataset.motion!=='subtle';
  const spotlight=[...document.querySelectorAll('.service-card,.plan-card,.hero-card,.detail-summary,.related-card')];
  for(const card of spotlight){
    card.classList.add('premium-spot');
    card.addEventListener('pointermove',e=>{
      if(!highMotion()||!fine.matches||e.pointerType==='touch')return;
      const r=card.getBoundingClientRect();
      card.style.setProperty('--spot-x',`${e.clientX-r.left}px`);
      card.style.setProperty('--spot-y',`${e.clientY-r.top}px`);
    },{passive:true});
  }
  // Stagger cards in DOM reading order. Existing IntersectionObserver handles landing sections.
  for(const group of document.querySelectorAll('.grid-3,.related-grid')){
    [...group.children].forEach((node,i)=>node.style.setProperty('--reveal-delay',`${Math.min(i,2)*65}ms`));
  }
  if('IntersectionObserver' in window&&!reduce.matches&&root.dataset.motion!=='off'){
    const io=new IntersectionObserver(entries=>{
      entries.forEach(({target,isIntersecting})=>{
        if(!isIntersecting)return;
        target.classList.remove('reveal-wait');
        target.classList.add('reveal-in');
        io.unobserve(target);
      });
    },{threshold:.08});
    for(const e of document.querySelectorAll('.step-card,.related-card,.faq-list')){
      if(e.getBoundingClientRect().top<=innerHeight)continue;
      e.classList.add('reveal-wait');io.observe(e);
    }
  }
  // A few pixels of depth while scrolling the first section, never on phones/reduced motion.
  let queued=false;
  function drift(){
    queued=false;
    if(!hero)return;
    if(!highMotion()||!fine.matches||innerWidth<961){hero.style.removeProperty('--hero-drift');return;}
    const r=hero.getBoundingClientRect();
    if(r.bottom<0)return;
    hero.style.setProperty('--hero-drift',`${Math.min(34,Math.max(0,-r.top)*.055)}px`);
  }
  function queue(){if(!queued){queued=true;requestAnimationFrame(drift);}}
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue,{passive:true});
  document.addEventListener('israbyte:appearance',queue);
  reduce.addEventListener?.('change',queue);
  queue();
})();

