/* Shared decorative orbit layer. No scroll handler, timers, network or storage. */
'use strict';
(()=>{
  const root=document.documentElement;
  // Home already has its original interactive portal; never duplicate or intercept it.
  const hosts=[...document.querySelectorAll(
    'main > section:not(#home), #services .service-brand, #services .service-art, #contact .cta-box'
  )];
  if(!hosts.length)return;
  const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target.classList.toggle('ib-orbit-active',entry.isIntersecting);
  },{threshold:0}):null;
  for(const host of hosts){
    if(host.querySelector(':scope > .ib-orbit-field'))continue;
    const field=document.createElement('span');field.className='ib-orbit-field';field.setAttribute('aria-hidden','true');
    const core=document.createElement('span');core.className='ib-orbit-core';
    for(const cls of ['ib-orbit-line','ib-orbit-line','ib-orbit-line','ib-orbit-sweep','ib-orbit-sweep ib-orbit-sweep-secondary']){
      const layer=document.createElement('span');layer.className=cls;core.append(layer);
    }
    field.append(core);host.classList.add('ib-orbit-host');host.prepend(field);observer?.observe(host);
  }
  // Without IntersectionObserver the field stays still (graceful fallback).
  const visibility=()=>{root.dataset.orbitPaused=String(document.hidden);};
  document.addEventListener('visibilitychange',visibility);visibility();
})();
