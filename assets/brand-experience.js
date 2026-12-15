/* Original-brand disclosures and keyboard-accessible service explorer. */
'use strict';
(() => {
  const disclosures=[...document.querySelectorAll('[data-brand-disclosure]')];
  const portal=document.getElementById('brand-portal');
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  const stageClasses=['portal-diving','portal-arrive','portal-returning','portal-resurfacing'];
  let stageTimer=0,stageBusy=false,stageTarget=false;
  const animated=()=>!motionPreference.matches&&!['off','subtle'].includes(document.documentElement.dataset.motion);
  const clearStage=()=>{clearTimeout(stageTimer);stageTimer=0;stageBusy=false;portal?.classList.remove(...stageClasses);};
  function setPortal(open,instant=false){
    if(!portal)return;
    if(instant||!animated()){
      clearStage();portal.open=open;return;
    }
    if(stageBusy){
      if(stageTarget===open)return;
      // A new keyboard/outside action can always cancel an in-progress transition.
      clearStage();
    }
    if(portal.open===open)return;
    stageBusy=true;stageTarget=open;
    portal.classList.add(open?'portal-diving':'portal-returning');
    stageTimer=setTimeout(()=>{
      portal.classList.remove(open?'portal-diving':'portal-returning');
      portal.open=open;
      portal.classList.add(open?'portal-arrive':'portal-resurfacing');
      stageTimer=setTimeout(clearStage,open?570:490);
    },open?280:340);
  }
  const closeDisclosure=(item,instant=false)=>{if(item===portal)setPortal(false,instant);else item.open=false;};
  const closeOthers=(current)=>disclosures.forEach(item=>{if(item!==current)closeDisclosure(item,true);});
  disclosures.forEach(item=>{
    if(item===portal){
      item.querySelector('summary').addEventListener('click',event=>{
        event.preventDefault();if(stageBusy)return;
        if(!item.open)closeOthers(item);
        setPortal(!item.open);
      });
    }
    item.addEventListener('toggle',()=>{if(item.open)closeOthers(item);});
    item.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>closeDisclosure(item,true)));
    item.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&(item.open||(item===portal&&stageBusy))){event.preventDefault();closeDisclosure(item);item.querySelector('summary').focus();}
    });
  });
  document.addEventListener('click',event=>disclosures.forEach(item=>{
    if((item.open||(item===portal&&stageBusy&&stageTarget))&&!item.contains(event.target)&&!event.target.closest('[data-open-brand]'))closeDisclosure(item);
  }));
  document.querySelectorAll('[data-open-brand]').forEach(a=>a.addEventListener('click',()=>{
    if(portal){closeOthers(portal);setPortal(true);portal.querySelector('summary').focus({preventScroll:true});}
  }));
  function syncPortalMotion(){if(stageBusy&&!animated())setPortal(stageTarget,true);}
  document.addEventListener('israbyte:appearance',syncPortalMotion);
  motionPreference.addEventListener?.('change',syncPortalMotion);
  // Smooth, limited pointer parallax for decorative tracks only. Never affects text,
  // the clickable logo itself or the accessibility layout.
  const hero=document.querySelector('.hero-home'), root=document.documentElement;
  if(hero){
    const fine=matchMedia('(hover: hover) and (pointer: fine)');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let targetX=0,targetY=0,x=0,y=0,frame=0;
    const enabled=()=>fine.matches&&!reduced.matches&&root.dataset.motion!=='off'&&root.dataset.motion!=='subtle';
    function paint(){
      frame=0;
      x+=(targetX-x)*.10;y+=(targetY-y)*.10;
      hero.style.setProperty('--trace-x',x.toFixed(2)+'px');
      hero.style.setProperty('--trace-y',y.toFixed(2)+'px');
      if(Math.abs(targetX-x)+Math.abs(targetY-y)>.15)frame=requestAnimationFrame(paint);
    }
    const queue=()=>{if(!frame)frame=requestAnimationFrame(paint);};
    function reset(){
      targetX=targetY=0;
      if(enabled())queue();
      else{if(frame)cancelAnimationFrame(frame);frame=0;x=y=0;hero.style.removeProperty('--trace-x');hero.style.removeProperty('--trace-y');}
    }
    hero.addEventListener('pointermove',event=>{
      if(!enabled()||event.pointerType==='touch')return;
      const rect=hero.getBoundingClientRect();
      targetX=Math.max(-22,Math.min(22,(event.clientX-rect.left-rect.width/2)/rect.width*44));
      targetY=Math.max(-16,Math.min(16,(event.clientY-rect.top-rect.height/2)/rect.height*32));
      queue();
    },{passive:true});
    hero.addEventListener('pointerleave',reset,{passive:true});
    document.addEventListener('israbyte:appearance',reset);
    fine.addEventListener?.('change',reset);reduced.addEventListener?.('change',reset);
  }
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
