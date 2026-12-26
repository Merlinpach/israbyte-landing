'use strict';
(function(){
 const spec=window.IsrabyteAppearanceSpec,root=document.documentElement;
 if(!spec)return;
 const defaultState=spec.normalize(israbyteAppearance)||spec.defaults;
 const photoKeys=['businessImage','equipmentImage','homeImage'];
 const sectionEls=Object.fromEntries(spec.sections.map(id=>[id,document.getElementById(id)]));
 const main=document.querySelector('main'),contact=document.getElementById('contact');
 const nav=document.getElementById('site-nav');
 function cardPhoto(card,src){
  if(!card)return;
  const holder=card.querySelector('.service-art')||card;
  let img=holder.querySelector(':scope > .service-photo');
  if(!src){img?.remove();return;}
  if(!img){img=document.createElement('img');img.className='service-photo';img.alt='';img.loading='lazy';img.decoding='async';holder.prepend(img);}
  if(img.getAttribute('src')!==src)img.src=src;
 }
 function heroPhoto(src){
  const hero=document.querySelector('.hero');if(!hero)return;
  let img=hero.querySelector(':scope > .hero-photo');
  if(!src){img?.remove();hero.removeAttribute('data-photo');return;}
  if(!img){img=document.createElement('img');img.className='hero-photo';img.alt='';img.decoding='async';hero.prepend(img);}
  if(img.getAttribute('src')!==src)img.src=src;
  hero.dataset.photo='yes';
 }
 function apply(state){
  if(!spec.validate(state))return;
  const p=spec.palettes[state.palette],s=root.style;
  root.dataset.palette=state.palette;root.dataset.logoFace=state.logoFace;root.dataset.headerLogoFace=state.headerLogoFace;root.dataset.menuLogoFace=state.menuLogoFace;root.dataset.motion=state.motion;root.dataset.spacing=state.spacing;root.dataset.corners=state.corners;root.dataset.heroLayout=state.heroLayout;
  const horizontal=face=>'/assets/israbyte-brand-'+face+'.png';
  const changeImage=(selector,src)=>document.querySelectorAll(selector).forEach(img=>{if(img.getAttribute('src')!==src)img.src=src;});
  changeImage('.brand-trigger .brand-logo',horizontal(state.headerLogoFace));
  changeImage('.portal-logo-horizontal',horizontal(state.menuLogoFace));
  changeImage('.portal-logo-color','/assets/israbyte-brand-vertical-'+(state.logoFace==='white'?'color':state.logoFace)+'.png');
  for(const [name,v] of Object.entries({'--bg-dark':p.dark,'--bg-metallic':p.metal,'--bg-card':p.card,'--blue-primary':p.primary,'--blue-cyan':p.cyan,'--blue-gradient':'linear-gradient(135deg,'+p.primary+' 0%,'+p.cyan+' 100%)'})){s.setProperty(name,v);}
  s.setProperty('--border-glow','color-mix(in srgb, '+p.cyan+' 35%, transparent)');
  s.setProperty('--brand-palette-light',p.light);s.setProperty('--brand-palette-depth',p.depth);
  if(!document.body.dataset.servicePage){
   // Move real DOM nodes, preserving document reading and keyboard order.
   if(contact&&spec.sections.every(id=>sectionEls[id]?.parentElement===main)){
    const existing=Array.from(main.children).filter(x=>spec.sections.includes(x.id)).map(x=>x.id);
    if(JSON.stringify(existing)!==JSON.stringify(state.sectionOrder)){
     for(const id of state.sectionOrder){
      main.insertBefore(sectionEls[id],contact);
      if(id==='plans'&&document.getElementById('sla'))main.insertBefore(document.getElementById('sla'),contact);
     }
     if(nav){const links=Array.from(nav.querySelectorAll('a'));for(const id of state.sectionOrder)for(const a of links.filter(x=>x.getAttribute('href')==='#'+id||(id==='plans'&&x.getAttribute('href')==='#sla')))nav.appendChild(a);for(const a of links.filter(x=>x.getAttribute('href')==='#contact'))nav.appendChild(a);}
    }
   }
   heroPhoto(state.heroImage);
   document.querySelectorAll('#services .service-card').forEach((card,i)=>cardPhoto(card,state[photoKeys[i]]||''));
  }else{
   const i=['s1','s2','s3'].indexOf(document.body.dataset.servicePage);
   heroPhoto((i>=0&&state[photoKeys[i]])||state.heroImage);
  }
  if(state.motion==='off')document.querySelectorAll('.reveal-wait').forEach(el=>el.classList.remove('reveal-wait'));
  document.dispatchEvent(new Event('israbyte:appearance'));
 }
 apply(defaultState);
 if(window.self!==window.top&&new URLSearchParams(location.search).get('editorPreview')==='1'){
  window.addEventListener('message',event=>{
   if(event.origin===location.origin&&event.source===window.parent&&event.data?.type==='editor:appearance')apply(event.data.appearance);
  });
 }
})();
