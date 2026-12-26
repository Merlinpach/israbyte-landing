/* Normal document history on phones. The desktop chapter router is suspended. */
'use strict';
(()=>{
  const root=document.documentElement, phone=matchMedia('(max-width:760px)');
  const nav=document.getElementById('site-nav'), button=document.querySelector('header .menu-toggle');
  const disclosure=document.querySelector('header .brand-disclosure'), languages=document.querySelector('header .lang-switcher');
  const onLanding=!!document.getElementById('home');
  if(!nav||!button||!languages||!disclosure)return;
  const home=document.createElement('a');
  home.className='phone-home brand-trigger';home.href=onLanding?'#home':'/';
  home.append(disclosure.querySelector('.brand-logo').cloneNode());
  const request=document.createElement('a');
  request.href='#quote';request.dataset.i18n='request';
  const labels={ru:['Разделы сайта','Язык'],en:['Site sections','Language'],he:['מסכי האתר','שפה']};
  const oldLabels=[nav.getAttribute('aria-label'),languages.getAttribute('aria-label')];
  function localize(){
    const text=translations[root.lang]||translations.he;
    const [navName,langName]=phone.matches?labels[root.lang]||labels.he:oldLabels;
    nav.setAttribute('aria-label',navName);languages.setAttribute('aria-label',langName);
    home.setAttribute('aria-label','IsraByte · '+text.home);request.textContent=text.request;
  }
  function layout(){
    if(!phone.matches&&!root.hasAttribute('data-phone-layout'))return;
    cancelAnchor();closeMenu();
    root.toggleAttribute('data-phone-layout',phone.matches);
    if(phone.matches){
      disclosure.before(home);button.after(nav);
      nav.querySelector('[data-i18n="nav_contact"]').before(request);nav.append(languages);
    }else{
      home.remove();request.remove();button.before(nav);button.after(languages);
    }
    localize();
  }
  nav.addEventListener('click',e=>{
    if(!phone.matches||!e.target.closest('a,button'))return;
    closeMenu();
    if(e.target.closest('.lang-btn'))button.focus({preventScroll:true});
  });
  document.addEventListener('israbyte:language',localize);
  document.addEventListener('focusin',e=>{
    if(phone.matches&&!nav.contains(e.target)&&!button.contains(e.target))closeMenu();
  });
  // Keep the original focusable href, including the no-JS service pages.
  const tabs=[...document.querySelectorAll('#services [data-service-tab]')];
  const index=()=>tabs.findIndex(t=>t.getAttribute('aria-selected')==='true');
  function remember(){
    if(!phone.matches||!onLanding||index()<0)return;
    const hash=location.hash.replace(/^(#service-(?:tab|panel|title)-)[123]$/,(_,prefix)=>prefix+(index()+1));
    if(history.state?.serviceIndex!==index()||hash!==location.hash)
      history.replaceState({...history.state,serviceIndex:index()},'',hash||location.href);
  }
  function restore(){
    if(!phone.matches)return;
    closeMenu();
    if(!onLanding)return;
    const legacy=location.hash.match(/^#detail-(business|equipment|home)(?:-title)?$/);
    if(legacy){location.replace('/services/'+legacy[1]+'/');return;}
    const direct=location.hash.match(/^#service-(?:tab|panel|title)-([123])$/);
    const selected=direct?Number(direct[1])-1:history.state?.serviceIndex;
    if(Number.isInteger(selected)&&tabs[selected])
      document.dispatchEvent(new CustomEvent('israbyte:select-service-tab',{detail:{index:selected}}));
    remember();
  }
  document.addEventListener('israbyte:service-tab',remember);
  window.addEventListener('popstate',restore);
  window.addEventListener('hashchange',restore);
  window.addEventListener('pageshow',e=>{
    if(!phone.matches||!e.persisted)return;
    // A service page can have changed language while this page was in bfcache.
    const preferred=detectInitialLanguage();if(preferred!==root.lang)switchLanguage(preferred);
    restore();
  });
  layout();restore();
  phone.addEventListener('change',()=>{layout();restore()});
})();
