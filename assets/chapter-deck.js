/* Israbyte V1: one invariant viewport stage, locally scrollable real chapters, layered motion. */
'use strict';
(() => {
  const root=document.documentElement, main=document.querySelector('main'), dock=document.getElementById('chapter-dock');
  const story=window.IsrabyteStory;if(!story)return;
  const footer=document.querySelector('footer'), header=document.querySelector('header');
  const ids=['home','services','plans','quote','contact'];
  const panels=new Map(ids.map(id=>[id,document.getElementById(id)]));
  if(!main||!dock||!footer||!header||ids.some(id=>panels.get(id)?.parentElement!==main))return;
  const details=new Map([...main.querySelectorAll(':scope > [data-detail-scene]')].map(el=>[el.dataset.detailScene,el]));
  for(const el of details.values())panels.set(el.id,el);
  const detailId=id=>panels.get(id)?.hasAttribute('data-detail-scene');
  const primaryId=id=>detailId(id)?'services':id;
  // Short navigation labels are UI chrome, not editable business content.
  const words={
    he:{labels:['בית','שירותים','מסלולים','בקשה','קשר'],nav:'מסכי האתר',previous:'המסך הקודם',next:'המסך הבא'},
    ru:{labels:['Главная','Услуги','Тарифы','Запрос','Связь'],nav:'Разделы сайта',previous:'Предыдущий экран',next:'Следующий экран'},
    en:{labels:['Home','Services','Plans','Request','Contact'],nav:'Site sections',previous:'Previous screen',next:'Next screen'}
  };
  const makeArrow=(glyph)=>{const b=document.createElement('button');b.type='button';b.className='chapter-arrow';const span=document.createElement('span');span.textContent=glyph;span.setAttribute('aria-hidden','true');b.append(span);return b;};
  const prev=makeArrow('‹'),next=makeArrow('›'),list=document.createElement('div');list.className='chapter-list';
  const links=new Map(ids.map(id=>{
    const a=document.createElement('a');a.href='#'+id;a.className='chapter-link';
    const line=document.createElement('span');line.className='chapter-indicator';line.setAttribute('aria-hidden','true');
    const label=document.createElement('span');label.className='chapter-label';a.append(line,label);return [id,a];
  }));
  dock.append(prev,list,next);
  let active=null,revision=0,pending=null,motionFrame=0,queued=null;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),phone=matchMedia('(max-width:640px)');
  const planGrid=panels.get('plans').querySelector('.grid-3');
  const planCards=planGrid?[...planGrid.querySelectorAll(':scope > .plan-card')]:[];
  const planTabs=document.createElement('div');planTabs.id='chapter-plan-tabs';planTabs.hidden=true;planTabs.setAttribute('role','tablist');
  const planWords={he:['GOLD','שעות','פרויקט'],ru:['GOLD','Часы','Проект'],en:['GOLD','Hours','Project']};
  let chosenPlan=0;
  const planButtons=planCards.map((card,i)=>{
    card.id='chapter-plan-'+i;
    const b=document.createElement('button');b.type='button';b.id='chapter-plan-tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls',card.id);
    b.addEventListener('click',()=>{chosenPlan=i;syncPlans();});
    b.addEventListener('keydown',e=>{
      let k=i;if(e.key==='ArrowRight')k+=(root.dir==='rtl'?-1:1);else if(e.key==='ArrowLeft')k+=(root.dir==='rtl'?1:-1);else if(e.key==='Home')k=0;else if(e.key==='End')k=planCards.length-1;else return;
      e.preventDefault();chosenPlan=(k+planCards.length)%planCards.length;syncPlans();planButtons[chosenPlan].focus();
    });
    planTabs.append(b);return b;
  });
  if(planCards.length===3)planGrid.before(planTabs);
  function syncPlans(){
    if(planCards.length!==3)return;
    const compact=phone.matches,t=planWords[root.lang]||planWords.he;
    planTabs.hidden=!compact;planTabs.setAttribute('aria-label',(words[root.lang]||words.he).labels[2]);
    planCards.forEach((card,i)=>{
      const selected=i===chosenPlan;const b=planButtons[i];b.textContent=t[i];b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;
      card.hidden=compact&&!selected;card.inert=card.hidden;
      if(compact){card.setAttribute('role','tabpanel');card.setAttribute('aria-labelledby',b.id);}
      else{card.removeAttribute('role');card.removeAttribute('aria-labelledby');}
    });
  }
  phone.addEventListener?.('change',syncPlans);
  const order=()=>[...main.children].filter(node=>ids.includes(node.id)&&panels.get(node.id)===node).map(node=>node.id);
  const sceneFor=target=>target?.closest('main > section.chapter-panel')?.id;
  const sectionByHash=hash=>{try{return document.getElementById(decodeURIComponent(hash.slice(1)));}catch(_){return null;}};
  const getTarget=()=>sectionByHash(location.hash)||panels.get('home');
  function syncDock(){
    syncPlans();
    const t=words[root.lang]||words.he,sequence=order(),primary=primaryId(active),index=sequence.indexOf(primary);
    const arriving=pending&&!pending.entry?primaryId(pending.reversing?active:sceneFor(pending.target)):null;
    dock.setAttribute('aria-label',t.nav);prev.setAttribute('aria-label',t.previous);next.setAttribute('aria-label',t.next);
    const navScene=pending&&!pending.entry&&!pending.reversing?sceneFor(pending.target):active,navIndex=sequence.indexOf(primaryId(navScene));
    prev.disabled=!detailId(navScene)&&navIndex<=0;next.disabled=navIndex>=sequence.length-1;
    for(const id of sequence){
      const a=links.get(id);a.querySelector('.chapter-label').textContent=t.labels[ids.indexOf(id)];
      if(id===primary)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
      a.toggleAttribute('data-chapter-arriving',arriving===id);a.toggleAttribute('data-chapter-leaving',!!arriving&&primary===id&&arriving!==id);
      if(list.children[sequence.indexOf(id)]!==a)list.append(a);
    }
    // Fix order after appearance changes without moving focus on ordinary language changes.
    if([...list.children].some((a,i)=>a!==links.get(sequence[i])))for(const id of sequence)list.append(links.get(id));
    document.querySelectorAll('#site-nav a').forEach(a=>{
      const id=sceneFor(sectionByHash(a.hash));
      if(id===primary && a.hash!=='#sla')a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    header.style.setProperty('--scroll-progress',((index+1)/sequence.length*100)+'%');
    if(typeof translations!=='undefined'){const dict=translations[root.lang]||translations.he;document.title=detailId(active)?(panels.get(active).querySelector('h2')?.textContent+' | Israbyte IT'):dict.title;}
  }
  function hideInactive(){
    for(const [id,panel] of panels){
      const current=id===active;
      panel.classList.toggle('chapter-current',current);
      panel.classList.remove('chapter-incoming','chapter-entry','chapter-outgoing');
      panel.hidden=!current;panel.inert=!current;
      if(current)panel.removeAttribute('aria-hidden');else panel.setAttribute('aria-hidden','true');
    }
  }
  function clearMotion(){
    pending=null;revision++;cancelAnimationFrame(motionFrame);motionFrame=0;
    delete root.dataset.chapterMotion;main.style.removeProperty('--chapter-edge-light');
    for(const panel of panels.values())for(const name of ['--depth-arrive','--depth-passage','--depth-depart','--assembly-time','--assembly-early','--assembly-middle','--assembly-late','--assembly-front','--assembly-ink-early','--assembly-ink-middle','--assembly-ink-late','--assembly-ink-front','--assembly-out-ink','--assembly-out-travel','--assembly-seam'])panel.style.removeProperty(name);
    hideInactive();
  }
  function focusAndScroll(target,focus,localMotion=false,landing="start"){
    const scene=panels.get(active);if(!scene)return;
    const nested=target&&target!==scene;
    const top=nested?scene.scrollTop+target.getBoundingClientRect().top-scene.getBoundingClientRect().top-12:landing==="end"?scene.scrollHeight-scene.clientHeight:0;
    scene.scrollTo({top:Math.max(0,top),behavior:localMotion&&nested&&canAnimate()?'smooth':'auto'});
    if(focus){
      const node=nested?(target.id==='brand-portal'?target.querySelector('summary'):target):scene.querySelector('h1,h2')||scene;
      if(!node)return;
      if(!node.hasAttribute('tabindex')&&!node.matches('a,button,summary,input,select,textarea')){
        node.setAttribute('tabindex','-1');node.addEventListener('blur',()=>node.removeAttribute('tabindex'),{once:true});
      }
      node.focus({preventScroll:true});
    }
  }
  function activate(target,focus,landing="start"){
    active=sceneFor(target);hideInactive();
    if(detailId(active))document.dispatchEvent(new CustomEvent('israbyte:select-service-tab',{detail:{index:[...details.values()].indexOf(panels.get(active))}}));
    panels.get(active).querySelectorAll('.reveal-wait').forEach(e=>e.classList.remove('reveal-wait'));
    syncDock();focusAndScroll(target,focus,false,landing);document.dispatchEvent(new CustomEvent('depth:scene',{detail:{id:active}}));
  }
  function canAnimate(){return active&&!reduced.matches&&root.dataset.motion!=='off'&&!document.hidden&&!matchMedia('(forced-colors: active)').matches;}
  function paintProgress(p){
    if(!pending)return;
    const phase=story.timeline(p),v=phase.progress;
    const incoming=panels.get(sceneFor(pending.target)),outgoing=panels.get(active);
    pending.progress=v;
    // Background never translates; only the registered layer roles move.
    incoming.style.setProperty('--depth-arrive',phase.plate.toFixed(4));
    incoming.style.setProperty('--assembly-time',v.toFixed(4));
    for(const key of ['early','middle','late','front'])incoming.style.setProperty('--assembly-'+key,phase[key].toFixed(4));
    for(const key of ['early','middle','late','front'])incoming.style.setProperty('--assembly-ink-'+key,phase['ink'+key[0].toUpperCase()+key.slice(1)].toFixed(4));
    incoming.style.setProperty('--assembly-seam',phase.seam.toFixed(4));
    main.style.setProperty('--chapter-edge-light',(phase.seam*.66).toFixed(4));
    if(!pending.entry){
      outgoing.style.setProperty('--assembly-out-ink',phase.outInk.toFixed(4));
      outgoing.style.setProperty('--assembly-out-travel',phase.outTravel.toFixed(4));
    }
    root.dataset.chapterMotion=v.toFixed(3);
  }
  function begin(target,focus,landing="start",direction=0){
    const id=sceneFor(target),incoming=panels.get(id),outgoing=panels.get(active);
    if(!incoming||!outgoing||id===active)return false;
    const inferred=order().indexOf(primaryId(id))-order().indexOf(primaryId(active));
    const travel=direction||Math.sign(inferred)||(detailId(active)&&!detailId(id)?-1:1);
    pending={target,focus,landing,direction:travel,forward:travel>0,progress:0,reversing:false};
    outgoing.classList.add('chapter-outgoing');outgoing.querySelectorAll('.is-switching').forEach(el=>el.classList.remove('is-switching'));
    incoming.hidden=false;incoming.inert=true;incoming.setAttribute('aria-hidden','true');
    incoming.classList.add('chapter-incoming');incoming.scrollTop=0;
    if(target!==incoming)incoming.scrollTop=Math.max(0,target.getBoundingClientRect().top-incoming.getBoundingClientRect().top-12);
    else if(landing==="end")incoming.scrollTop=incoming.scrollHeight-incoming.clientHeight;
    incoming.querySelectorAll('.reveal-wait,.is-switching').forEach(e=>e.classList.remove('reveal-wait','is-switching'));
    paintProgress(0);document.dispatchEvent(new Event('depth:busy'));syncDock();return true;
  }
  function drain(intent){
    if(intent)go(intent.target,intent.hash,intent.focus,intent.push,intent.landing,intent.direction,intent.kind);
    if(!pending)document.dispatchEvent(new Event('depth:idle'));
  }
  function complete(){
    if(!pending)return;
    if(pending.reversing){
      const restore=pending.returnIntent, nextIntent=queued;queued=null;
      // Keep the original real panel and its exact locally scrolled position.
      clearMotion();syncDock();
      if(restore?.kind==='explicit'&&!nextIntent)focusAndScroll(restore.target,restore.focus,false,restore.landing);
      document.dispatchEvent(new CustomEvent('depth:scene',{detail:{id:active}}));
      drain(nextIntent);return;
    }
    const {target,focus,landing}=pending, nextIntent=queued;queued=null;
    clearMotion();activate(target,focus&&!nextIntent,landing);drain(nextIntent);
  }
  function timed(duration,to=1){
    if(!pending)return;
    cancelAnimationFrame(motionFrame);
    const token=++revision,from=pending.progress??0;let start;
    pending.reversing=to===0;
    if(!duration){paintProgress(to);complete();return;}
    function tick(time){
      if(token!==revision||!pending)return;
      if(start===undefined)start=time;
      const t=clamp((time-start)/duration);
      paintProgress(story.segmentProgress(from,to,t));
      if(t<1)motionFrame=requestAnimationFrame(tick);else complete();
    }
    motionFrame=requestAnimationFrame(tick);
  }
  function retarget(to,intent){
    if(!pending||pending.entry)return;
    if(intent.push&&location.hash!==intent.hash)history.pushState(null,'',intent.hash);
    queued=null;
    if(to===0)pending.returnIntent=intent;
    else{pending.focus=intent.focus;pending.returnIntent=null;}
    const from=pending.progress??0;
    timed(story.segmentDuration(root.dataset.motion,from,to),to);
    if(pending)syncDock();
  }
  function show(target,{focus=false,motion=true,landing="start",direction=0}={}){
    const id=sceneFor(target);if(!id||!panels.has(id))return;
    if(pending)return;
    if(id===active){focusAndScroll(target,focus,motion,landing);return;}
    if(!motion||!canAnimate()||!begin(target,focus,landing,direction)){activate(target,focus,landing);return;}
    timed(story.duration(root.dataset.motion));
  }
  function go(target,hash,focus=true,push=true,landing="start",direction=0,kind="explicit"){
    if(!target||!sceneFor(target))return;
    if(root.dataset.languageMotion){
      if(kind==="scroll"&&queued?.kind==="explicit")return;
      queued={target,hash,focus,push,landing,direction,kind};return;
    }
    if(pending){
      if(kind==="scroll"&&queued?.kind==="explicit")return;
      const intent={target,hash,focus,push,landing,direction,kind};
      const id=sceneFor(target);
      if(!pending.entry&&id===active&&!pending.reversing){retarget(0,intent);return;}
      if(!pending.entry&&target===pending.target&&pending.reversing){retarget(1,intent);return;}
      if(!pending.entry&&id===active&&pending.reversing){if(push&&location.hash!==hash)history.pushState(null,"",hash);pending.returnIntent=intent;return;}
      if(target===pending.target&&!pending.reversing){if(kind==="explicit")queued=null;return;}
      // Other destinations still queue once; no same-direction momentum skip.
      queued=intent;return;
    }
    if(push&&location.hash!==hash)history.pushState(null,'',hash);
    show(target,{focus,landing,direction});
  }
  const adjacent=dir=>panels.get(story.nextChapter(order(),active,detailId(active),dir));
  const step=(delta,focus=true)=>{
    const base=pending&&!pending.entry&&!pending.reversing?sceneFor(pending.target):active;
    const target=panels.get(story.nextChapter(order(),base,detailId(base),delta));if(target)go(target,'#'+target.id,focus);
  };
  prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));
  // All input methods navigate the same stage. A complete transition has one independent 1580ms clock; a deliberate opposite
  // gesture reverses the current rendered progress, while momentum cannot skip screens.
  const wheelGate=story.createWheelGate();
  const isEditable=target=>target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  const blocked=target=>!!root.dataset.languageMotion||!!isEditable(target)||!!target?.closest?.('[data-brand-disclosure][open],.menu-open,[role="dialog"]');
  function nestedScroll(target){for(let node=target;node instanceof Element&&node!==main&&node!==document.body;node=node.parentElement){if(node.classList.contains('chapter-panel'))break;if(node.scrollHeight>node.clientHeight+2&&/auto|scroll/.test(getComputedStyle(node).overflowY))return true;}return false;}
  function atBoundary(dir){
    const scroller=panels.get(active);if(!scroller)return false;
    const max=scroller.scrollHeight-scroller.clientHeight;
    if(story.atScrollEdge(scroller.scrollTop,max,dir))return true;
    // Ignore only tiny decorative overflow, never a partially cut-off content box.
    if(pending||max>12)return false;
    const bounds=scroller.getBoundingClientRect();
    const content=[...scroller.children].filter(el=>!el.hidden&&!el.matches('[aria-hidden=true],canvas')&&!['absolute','fixed'].includes(getComputedStyle(el).position));
    const fits=content.length>0&&content.every(el=>{const r=el.getBoundingClientRect();return r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1;});
    return story.atScrollEdge(scroller.scrollTop,max,dir,2,fits);
  }
  function scrollTarget(dir){
    if(root.dataset.languageMotion)return null;
    if(pending){
      if(queued?.kind==="explicit")return null;
      const destination=story.reversalTarget(active,sceneFor(pending.target),pending.direction,dir,pending.entry,atBoundary(dir)?adjacent(dir)?.id:null,pending.reversing);
      return panels.get(destination)||null;
    }
    return atBoundary(dir)?adjacent(dir):null;
  }
  function requestScroll(dir,focus=false){
    const target=scrollTarget(dir);if(!target)return false;
    go(target,'#'+target.id,focus,true,dir<0?"end":"start",dir,"scroll");return true;
  }
  function wheelChapter(event){
    // A wheel event is valid even on hybrid devices whose primary pointer is
    // coarse. Keep pinch zoom, horizontal trackpad and modifier gestures native.
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!event.deltaY||Math.abs(event.deltaX)>=Math.abs(event.deltaY))return;
    const now=performance.now(),dir=Math.sign(event.deltaY),delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?Math.max(1,main.clientHeight):1);
    // Do not let an old focused form field freeze wheel navigation elsewhere.
    if(blocked(event.target)||nestedScroll(event.target)){wheelGate.sample(now,delta,false);if(pending&&main.contains(event.target)&&event.cancelable)event.preventDefault();return;}
    const target=scrollTarget(dir);
    const accepted=wheelGate.sample(now,delta,!!target);
    if((pending||target)&&event.cancelable)event.preventDefault();
    if(accepted)requestScroll(dir,panels.get(active)?.contains(document.activeElement)&&!isEditable(document.activeElement));
  }
  window.addEventListener('wheel',wheelChapter,{passive:false});
  // Touch uses native local scrolling until a gesture STARTS at an edge.
  // Own the first vertical move only at that edge so browsers do not cancel
  // the end event as a native overscroll. A fresh swipe is required after
  // reading to the bottom/top; horizontal swipes and multi-touch stay native.
  let touch=null;
  window.addEventListener('touchstart',e=>{
    if(e.touches.length!==1||blocked(e.target)||nestedScroll(e.target)||!(pending?main.contains(e.target):panels.get(active)?.contains(e.target))){touch=null;return;}
    const t=e.touches[0];touch={x:t.clientX,y:t.clientY,down:!!scrollTarget(1),up:!!scrollTarget(-1),scroll:panels.get(active).scrollTop,id:active,owned:0,native:false};
  },{passive:true});
  window.addEventListener('touchmove',e=>{
    const g=touch;if(!g||g.native)return;
    if(e.touches.length!==1||g.id!==active){touch=null;return;}
    const t=e.touches[0],dy=g.y-t.clientY,dx=t.clientX-g.x;
    if(g.owned){if(e.cancelable)e.preventDefault();return;}
    const dir=story.verticalIntent(dx,dy);
    if(!dir){if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*.65)g.native=true;return;}
    if(!(dir>0?g.down:g.up)||!scrollTarget(dir)||Math.abs(panels.get(active).scrollTop-g.scroll)>4){g.native=true;return;}
    g.owned=dir;if(e.cancelable)e.preventDefault();
  },{passive:false});
  window.addEventListener('touchend',e=>{
    const g=touch;touch=null;
    if(!g||g.native||g.id!==active||e.touches.length||!e.changedTouches.length)return;
    const t=e.changedTouches[0],dy=g.y-t.clientY,dx=t.clientX-g.x,dir=story.verticalIntent(dx,dy,68);
    if(!dir||(g.owned&&g.owned!==dir)||!(dir>0?g.down:g.up)||Math.abs(panels.get(active).scrollTop-g.scroll)>4||!scrollTarget(dir))return;
    if(e.cancelable)e.preventDefault();requestScroll(dir,false);
  },{passive:false});
  window.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||blocked(e.target)||nestedScroll(e.target))return;
    const page=e.key==='PageDown'||e.key==='PageUp';
    const dir=e.key==='PageDown'||e.key==='ArrowDown'?1:e.key==='PageUp'||e.key==='ArrowUp'?-1:0;
    if(!dir||(!page&&e.target.closest?.('button,a,summary,[role="tab"]')))return;
    e.preventDefault();
    if(e.repeat)return;
    if(requestScroll(dir,true))return;
    if(!pending)panels.get(active)?.scrollBy({top:dir*(page?main.clientHeight*.85:56),behavior:reduced.matches?'auto':'smooth'});
  });
  // Resolve the three canonical service routes into true drill-down chapters.
  // Their real URL remains in href for no-JS, new tabs, direct visits and SEO.
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const a=event.target.closest?.('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;
    const u=new URL(a.href,location.href);
    if(u.origin!==location.origin)return;
    const route=story.serviceRoute(u.pathname,u.search,u.hash);
    if(route&&details.has(route)){
      event.preventDefault();const target=details.get(route);go(target,'#'+target.id);return;
    }
    // Root-relative and fragment links both enter the same fixed-stage router.
    if(u.pathname!==location.pathname||(u.search!==location.search&&u.search!==''))return;
    const target=u.hash?sectionByHash(u.hash):(u.pathname==='/'||u.pathname===location.pathname)?panels.get('home'):null;
    if(!sceneFor(target))return;
    event.preventDefault();go(target,u.hash||'#home');
  });
  const restore=()=>{const target=getTarget();go(sceneFor(target)?target:panels.get('home'),location.hash||'#home',true,false);};
  window.addEventListener('popstate',restore);window.addEventListener('hashchange',restore);
  document.addEventListener('israbyte:appearance',()=>{if(pending&&root.dataset.motion==='off')complete();syncDock();});
  reduced.addEventListener?.('change',()=>{if(pending&&reduced.matches)complete();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)complete();});
  new MutationObserver(()=>{syncDock();if(!pending&&!root.dataset.languageMotion&&queued){const intent=queued;queued=null;go(intent.target,intent.hash,intent.focus,intent.push,intent.landing,intent.direction,intent.kind);}}).observe(root,{attributes:true,attributeFilter:['lang','dir','data-language-motion']});
  const measure=()=>{
    root.style.setProperty('--chapter-header',Math.ceil(header.getBoundingClientRect().height)+'px');
    root.style.setProperty('--chapter-dock',Math.ceil(dock.getBoundingClientRect().height)+'px');
    const v=window.visualViewport;
    const keyboardInset=v&&v.scale===1?Math.max(0,innerHeight-v.height-v.offsetTop):0;
    root.style.setProperty('--chapter-keyboard-inset',keyboardInset+'px');
    // In a short visual viewport, the dock would steal the last editable space.
    // Restore it as soon as the virtual keyboard closes or focus leaves a field.
    const editing=keyboardInset>80&&!!isEditable(document.activeElement)&&v.height<510;
    root.toggleAttribute('data-chapter-keyboard',editing);
  };
  if('ResizeObserver' in window){const observer=new ResizeObserver(measure);observer.observe(header);observer.observe(dock);}
  window.addEventListener('resize',measure,{passive:true});
  window.visualViewport?.addEventListener('resize',measure,{passive:true});
  window.visualViewport?.addEventListener('scroll',measure,{passive:true});
  document.addEventListener('focusin',measure);document.addEventListener('focusout',()=>requestAnimationFrame(measure));
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  // The contact scene includes the full legal footer, rather than revealing it
  // below the fixed dock. Without JavaScript it retains its original placement.
  panels.get('contact').append(footer);footer.setAttribute('role','contentinfo');footer.hidden=false;
  for(const panel of panels.values())panel.classList.add('chapter-panel');
  root.dataset.chapterDeck='on';dock.hidden=false;measure();
  const target=getTarget(),initial=sceneFor(target)?target:panels.get('home');
  show(initial,{motion:false});
  // A direct deep link (including canonical-page return) assembles in place
  // without an empty frame or temporarily displaying an unrelated chapter.
  const fromDetail=(()=>{try{return new URL(document.referrer).origin===location.origin&&/\/services\/(business|equipment|home)\/?$/.test(new URL(document.referrer).pathname);}catch(_){return false;}})();
  if((location.hash||fromDetail)&&canAnimate()){
    const panel=panels.get(active);panel.classList.add('chapter-incoming','chapter-entry');
    pending={target:initial,focus:false,landing:"start",direction:1,forward:true,entry:true,progress:0,reversing:false};paintProgress(0);document.dispatchEvent(new Event('depth:busy'));timed(story.duration(root.dataset.motion));
  }
})();
