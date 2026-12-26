/* Original-brand disclosures and keyboard-accessible service explorer. */
'use strict';
(() => {
  const disclosures=[...document.querySelectorAll('[data-brand-disclosure]')];
  const portal=document.getElementById('brand-portal');
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  // Native disclosure semantics with a reversible visual transition. The menu stays
  // mounted during closing, so opening and closing use the same geometry.
  const states=new WeakMap();
  const phoneLayout=matchMedia('(max-width:760px)');
  const animated=item=>!(item===portal&&phoneLayout.matches)&&!motionPreference.matches&&document.documentElement.dataset.motion!=='off';
  const duration=item=>document.documentElement.dataset.motion==='subtle'?(item===portal?200:150):(item===portal?440:240);
  function setExpanded(item,open,instant=false){
    const state=states.get(item);if(!state)return;
    if(state.desired===open&&!instant)return;
    clearTimeout(state.timer);state.timer=0;state.desired=open;
    const summary=state.summary,nav=state.nav;
    summary.setAttribute('aria-expanded',String(open));
    if(open){
      state.nav.inert=false;state.nav.removeAttribute('aria-hidden');
      if(!item.open){item.open=true;if(animated(item)&&!instant)void nav.offsetWidth;}
      item.classList.add('is-expanded');
    }else{
      state.nav.inert=true;state.nav.setAttribute('aria-hidden','true');
      item.classList.remove('is-expanded');
      if(instant||!animated(item))item.open=false;
      else state.timer=setTimeout(()=>{if(!state.desired)item.open=false;state.timer=0;},duration(item));
    }
  }
  function closeOthers(current){disclosures.forEach(item=>{if(item!==current)setExpanded(item,false);});}
  disclosures.forEach((item,i)=>{
    const summary=item.querySelector('summary'), nav=item.querySelector('nav');
    if(!summary||!nav)return;
    item.classList.add('motion-disclosure');
    if(!nav.id)nav.id='brand-disclosure-menu-'+i;
    summary.setAttribute('aria-controls',nav.id);
    states.set(item,{summary,nav,desired:item.open,timer:0});
    setExpanded(item,item.open,true);
    summary.addEventListener('click',event=>{
      event.preventDefault();
      const state=states.get(item),open=!state.desired;
      if(open)closeOthers(item);
      setExpanded(item,open);
    });
    nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setExpanded(item,false)));
    item.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&states.get(item).desired){
        event.preventDefault();setExpanded(item,false);summary.focus({preventScroll:true});
      }
    });
  });
  document.addEventListener('click',event=>{
    for(const item of disclosures){
      if(states.get(item)?.desired&&!item.contains(event.target)&&!event.target.closest('[data-open-brand]'))setExpanded(item,false);
    }
  });
  document.querySelectorAll('[data-open-brand]').forEach(a=>a.addEventListener('click',()=>{
    if(portal){closeOthers(portal);setExpanded(portal,true);portal.querySelector('summary').focus({preventScroll:true});}
  }));
  function syncPortalMotion(){for(const item of disclosures){const state=states.get(item);if(state)setExpanded(item,phoneLayout.matches?false:state.desired,true);}}
  document.addEventListener('israbyte:appearance',syncPortalMotion);
  motionPreference.addEventListener?.('change',syncPortalMotion);
  phoneLayout.addEventListener?.('change',syncPortalMotion);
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
  let tabTimer=0, selectedIndex=-1;
  function select(index,animate=false){
    if(index<0||index>=tabs.length||index===selectedIndex)return;
    const previous=selectedIndex;selectedIndex=index;
    clearTimeout(tabTimer);
    tabs.forEach((tab,i)=>{
      const active=i===index;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
      const panel=panels[i];panel.hidden=!active;panel.classList.remove('is-switching');
      if(active){
        panel.classList.remove('reveal-wait');
        if(animate&&!motionPreference.matches&&!matchMedia('(forced-colors: active)').matches&&document.documentElement.dataset.motion!=='off')requestAnimationFrame(()=>{if(!panel.hidden){panel.classList.add('is-switching');tabTimer=setTimeout(()=>panel.classList.remove('is-switching'),document.documentElement.dataset.motion==='subtle'?300:1600);}});
      }
    });
    document.dispatchEvent(new CustomEvent('israbyte:service-tab',{detail:{index,previous}}));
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
  document.addEventListener('israbyte:select-service-tab',e=>select(e.detail.index,false));
  select(0);tablist.hidden=false;
  // Keep the original B2B desktop order, including its action row above the list.
  const b2bActions=panels[0].querySelector('.service-actions');
  if(b2bActions)panels[0].querySelector('.check-list')?.before(b2bActions);
  // One real link per panel, retaining its target, focus and translation binding.
  const placements=panels.map(panel=>{
    const actions=panel.querySelector('.service-actions'),art=panel.querySelector('.service-art');
    const details=actions?.querySelector('.service-details');
    return {actions,art,details,originalNext:details?.nextSibling};
  });
  function placeDetails(){
    for(const {actions,art,details,originalNext} of placements){
      if(!details||!art||details.classList.contains('service-quick-action')===phoneLayout.matches)continue;
      const focused=document.activeElement===details;
      details.classList.toggle('service-quick-action',phoneLayout.matches);
      if(phoneLayout.matches)art.before(details);
      else if(actions===b2bActions)b2bActions.prepend(details);
      else actions.insertBefore(details,originalNext);
      if(focused)details.focus({preventScroll:true});
    }
  }
  placeDetails();phoneLayout.addEventListener?.('change',placeDetails);
})();
