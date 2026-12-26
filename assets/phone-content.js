/* Phone-only presentation. The existing service selection, translations and
   destination links remain authoritative across language and orientation changes. */
'use strict';
(() => {
  const root=document.documentElement;
  const servicesLink=document.querySelector('#home .cta-group [data-i18n="hero_btn_plans"]');
  const stage=document.querySelector('#home .hero-brand-stage');
  if(!servicesLink||!stage)return;
  const desktopHref=servicesLink.getAttribute('href'), desktopKey=servicesLink.dataset.i18n;
  const tabs=[...document.querySelectorAll('#services [data-service-tab]')];
  const captions=['B2B','Hardware','B2C'];
  const labels=tabs.map((tab,i)=>{
    const label=document.createElement('bdi');
    label.dir='ltr';
    label.textContent=captions[i];
    return label;
  });
  let phone=false;
  function applyLayout(){
    const enabled=root.hasAttribute('data-phone-layout');
    if(enabled===phone)return;
    phone=enabled;
    const key=phone?'nav_services':desktopKey;
    servicesLink.setAttribute('href',phone?'#services':desktopHref);
    servicesLink.dataset.i18n=key;
    servicesLink.textContent=(translations[root.lang]||translations.he)[key];
    // Only the compact header opens navigation. The large emblem is artwork.
    stage.toggleAttribute('inert',phone);
    if(phone)stage.setAttribute('aria-hidden','true');
    else stage.removeAttribute('aria-hidden');
    tabs.forEach((tab,i)=>{
      if(phone){
        tab.append(labels[i]);
        tab.setAttribute('aria-describedby','service-title-'+tab.dataset.serviceTab);
      }else{
        labels[i].remove();
        tab.removeAttribute('aria-describedby');
      }
    });
  }
  applyLayout();
  new MutationObserver(applyLayout).observe(root,{attributes:true,attributeFilter:['data-phone-layout']});
})();
