/* Original-brand disclosures and keyboard-accessible service explorer. */
'use strict';
(() => {
  const disclosures=[...document.querySelectorAll('[data-brand-disclosure]')];
  const closeOthers=(current)=>disclosures.forEach(item=>{if(item!==current)item.open=false;});
  disclosures.forEach(item=>{
    item.addEventListener('toggle',()=>{if(item.open)closeOthers(item);});
    item.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{item.open=false;}));
    item.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&item.open){event.preventDefault();item.open=false;item.querySelector('summary').focus();}
    });
  });
  document.addEventListener('click',event=>disclosures.forEach(item=>{
    if(item.open&&!item.contains(event.target)&&!event.target.closest('[data-open-brand]'))item.open=false;
  }));
  document.querySelectorAll('[data-open-brand]').forEach(a=>a.addEventListener('click',()=>{
    const portal=document.getElementById('brand-portal');if(portal){portal.open=true;portal.querySelector('summary').focus({preventScroll:true});}
  }));
  const tablist=document.querySelector('.service-tabs');
  const tabs=[...document.querySelectorAll('[data-service-tab]')];
  const panels=[...document.querySelectorAll('[data-service-panel]')];
  if(!tablist||tabs.length!==panels.length||!tabs.length)return;
  tablist.setAttribute('role','tablist');
  tabs.forEach(tab=>tab.setAttribute('role','tab'));
  panels.forEach((panel,i)=>{panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tabs[i].id);});
  function select(index,animate=false){
    if(index<0||index>=tabs.length)return;
    tabs.forEach((tab,i)=>{
      const active=i===index;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
      const panel=panels[i];panel.hidden=!active;panel.classList.remove('is-switching');
      if(active){
        panel.classList.remove('reveal-wait');
        if(animate)requestAnimationFrame(()=>{if(!panel.hidden)panel.classList.add('is-switching');});
      }
    });
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>select(i,true));
    tab.addEventListener('keydown',event=>{
      let next=i;
      const rtl=document.documentElement.dir==='rtl';
      if(event.key==='ArrowRight')next=(i+(rtl?-1:1)+tabs.length)%tabs.length;
      else if(event.key==='ArrowLeft')next=(i+(rtl?1:-1)+tabs.length)%tabs.length;
      else if(event.key==='ArrowDown')next=(i+1)%tabs.length;
      else if(event.key==='ArrowUp')next=(i-1+tabs.length)%tabs.length;
      else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;
      event.preventDefault();select(next,true);tabs[next].focus();
    });
  });
  select(0);tablist.hidden=false;
})();
