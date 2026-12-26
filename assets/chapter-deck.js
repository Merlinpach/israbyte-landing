/* Israbyte V1: one invariant viewport stage, locally scrollable real chapters, layered motion. */
'use strict';
(() => {
  const root=document.documentElement, main=document.querySelector('main'), dock=document.getElementById('chapter-dock');
  const documentMode=matchMedia('(max-width:760px)');
  const story=window.IsrabyteStory;if(!story)return;
  const footer=document.querySelector('footer'), header=document.querySelector('header');
  const ids=['home','services','plans','sla','quote','contact'];
  const panels=new Map(ids.map(id=>[id,document.getElementById(id)]));
  if(!main||!dock||!footer||!header||ids.some(id=>panels.get(id)?.parentElement!==main))return;
  const details=new Map([...main.querySelectorAll(':scope > [data-detail-scene]')].map(el=>[el.dataset.detailScene,el]));
  for(const el of details.values())panels.set(el.id,el);
  const detailId=id=>panels.get(id)?.hasAttribute('data-detail-scene');
  const primaryId=id=>detailId(id)?'services':id;
  // Short navigation labels are UI chrome, not editable business content.
  const words={
    he:{labels:['בית','שירותים','מסלולים','SLA','בקשה','קשר'],nav:'מסכי האתר',previous:'המסך הקודם',next:'המסך הבא'},
    ru:{labels:['Главная','Услуги','Тарифы','SLA','Запрос','Контакты'],nav:'Разделы сайта',previous:'Предыдущий экран',next:'Следующий экран'},
    en:{labels:['Home','Services','Plans','SLA','Request','Contact'],nav:'Site sections',previous:'Previous screen',next:'Next screen'}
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
    const compact=phone.matches&&!documentMode.matches,t=planWords[root.lang]||planWords.he;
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
    if(documentMode.matches)return;
    syncPlans();
    const t=words[root.lang]||words.he,sequence=order(),destination=pending?sceneFor(pending.target):active,primary=primaryId(destination),index=sequence.indexOf(primary);
    dock.setAttribute('aria-label',t.nav);prev.setAttribute('aria-label',t.previous);next.setAttribute('aria-label',t.next);
    prev.disabled=!detailId(destination)&&index<=0;next.disabled=index>=sequence.length-1;
    for(const id of sequence){
      const a=links.get(id);a.querySelector('.chapter-label').textContent=t.labels[ids.indexOf(id)];
      if(id===primary)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
      if(list.children[sequence.indexOf(id)]!==a)list.append(a);
    }
    // Fix order after appearance changes without moving focus on ordinary language changes.
    if([...list.children].some((a,i)=>a!==links.get(sequence[i])))for(const id of sequence)list.append(links.get(id));
    document.querySelectorAll('#site-nav a').forEach(a=>{
      const id=sceneFor(sectionByHash(a.hash));
      if(id===primary)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    header.style.setProperty('--scroll-progress',((index+1)/sequence.length*100)+'%');
    if(typeof translations!=='undefined'){const dict=translations[root.lang]||translations.he;document.title=detailId(active)?(panels.get(active).querySelector('h2')?.textContent+' | Israbyte IT'):dict.title;}
  }
  function hideInactive(){
    for(const [id,panel] of panels){
      const current=id===active;
      panel.classList.toggle('chapter-current',current);
      panel.classList.remove('chapter-incoming','chapter-entry');
      panel.hidden=!current;panel.inert=!current;
      if(current)panel.removeAttribute('aria-hidden');else panel.setAttribute('aria-hidden','true');
    }
  }
  function clearMotion(){
    landArtwork();
    pending=null;revision++;cancelAnimationFrame(motionFrame);motionFrame=0;
    delete root.dataset.chapterMotion;
    for(const panel of panels.values())for(const name of ['--control-rest','--depth-arrive','--depth-passage','--depth-depart','--assembly-time','--assembly-early','--assembly-middle','--assembly-late','--assembly-front'])panel.style.removeProperty(name);
    hideInactive();
  }
  function focusAndScroll(target,focus,localMotion=false,landing="start"){
    const scene=panels.get(active);if(!scene)return;
    const nested=target&&target!==scene;
    const top=nested?scene.scrollTop+target.getBoundingClientRect().top-scene.getBoundingClientRect().top-12:landing==="end"?scene.scrollHeight-scene.clientHeight:0;
    scene.scrollTo({top:Math.max(0,top),behavior:localMotion&&nested&&canAnimate()?'smooth':'auto'});
    if(focus)focusTarget(scene,target);
  }
  function focusTarget(scene,target){
      const node=target!==scene?(target.id==='brand-portal'?target.querySelector('summary'):target):scene.querySelector('h1,h2')||scene;
      if(!node)return;
      if(!node.hasAttribute('tabindex')&&!node.matches('a,button,summary,input,select,textarea')){
        node.setAttribute('tabindex','-1');node.addEventListener('blur',()=>node.removeAttribute('tabindex'),{once:true});
      }
      node.focus({preventScroll:true});
  }
  function activate(target,focus,landing="start"){
    active=sceneFor(target);hideInactive();seatArtwork(active);
    if(detailId(active))document.dispatchEvent(new CustomEvent('israbyte:select-service-tab',{detail:{index:[...details.values()].indexOf(panels.get(active))}}));
    panels.get(active).querySelectorAll('.reveal-wait').forEach(e=>e.classList.remove('reveal-wait'));
    syncDock();focusAndScroll(target,focus,false,landing);document.dispatchEvent(new CustomEvent('depth:scene',{detail:{id:active}}));
  }
  function canAnimate(){return active&&!reduced.matches&&root.dataset.motion!=='off'&&!document.hidden&&!matchMedia('(forced-colors: active)').matches;}
  // One live composite per service. Transfer the actual registered planes and
  // silent movie, never a second video or a screenshot of the previous frame.
  const artPairs=[...details.values()].map((panel,i)=>({
    id:panel.id,
    overview:document.querySelector('#service-panel-'+(i+1)+' .service-art'),
    detail:panel.querySelector('.detail-art')
  })).filter(pair=>pair.overview&&pair.detail);
  function moveComposite(node,host){
    if(!node||node.parentElement===host)return;
    if(typeof host.moveBefore==='function'){
      host.moveBefore(node,null);
      return;
    }
    // Legacy DOM moves can restart CSS timelines or pause a playing film.
    const clocks=new Map((node.getAnimations?.({subtree:true})||[])
      .filter(a=>a.animationName&&a.currentTime!=null)
      .map(a=>[a.effect?.target,[a.animationName,a.currentTime]]));
    const film=node.querySelector('video.playing'),playing=film&&!film.paused;
    host.append(node);
    if(clocks.size)for(const animation of node.getAnimations({subtree:true})){
      const previous=clocks.get(animation.effect?.target);
      if(previous&&previous[0]===animation.animationName)animation.currentTime=previous[1];
    }
    if(playing&&!document.hidden&&!host.closest('[hidden]')&&canAnimate())
      film.play().catch(()=>{if(film.paused)film.classList.remove('playing');});
  }
  function seatArtwork(id){
    for(const {id:key,overview,detail} of artPairs){
      const node=overview.querySelector('.depth-composite')||detail.querySelector('.depth-composite');
      moveComposite(node,id===key?detail:overview);
    }
  }
  document.addEventListener('depth:mounted',()=>seatArtwork(pending?sceneFor(pending.target):active));
  function carryArtwork(from,to,origin){
    const returning=to==='services';
    const pair=artPairs.find(item=>item.id===(returning?from:to));
    if(!pair)return;
    const source=returning?pair.detail:pair.overview,destination=returning?pair.overview:pair.detail;
    const node=source.querySelector('.depth-composite');
    if(!node)return;
    if(!returning&&from!=='services'){moveComposite(node,destination);return;}
    const a=origin?.rect||source.getBoundingClientRect(),b=destination.getBoundingClientRect(),stage=main.getBoundingClientRect();
    if(node.hidden||!a.width||!b.width||a.bottom<=stage.top||a.top>=stage.bottom||
       b.bottom<=stage.top||b.top>=stage.bottom||root.dataset.motion==='subtle'||
       root.hasAttribute('data-depth-off')||pair.overview.querySelector('.service-photo')){
      moveComposite(node,destination);return;
    }
    // The entire camera aperture moves. object-fit:cover preserves perspective
    // across the two aspect ratios, in either reading direction.
    const shell=document.createElement('div');
    shell.className='shared-art';shell.setAttribute('aria-hidden','true');
    main.append(shell);
    pending.flight={shell,node,destination,a,b,stage,returning,startRadius:origin?.radius??(returning?0:24)};
    moveComposite(node,shell);
  }
  function landArtwork(){
    const flight=pending?.flight;if(!flight)return;
    pending.flight=null;
    moveComposite(flight.node,flight.destination);
    flight.shell.remove();
  }
  function paintArtwork(progress){
    if(!pending.flight)return;
    const {shell,a,b,stage,returning,startRadius}=pending.flight;
    const t=clamp(progress/.72);
    if(t>=1){landArtwork();return;}
    const e=t*t*(3-2*t),lift=Math.sin(e*Math.PI);
    const mix=(x,y)=>x+(y-x)*e;
    const width=mix(a.width,b.width),height=mix(a.height,b.height);
    const x=mix(a.left,b.left)-stage.left,y=mix(a.top,b.top)-stage.top-lift*8;
    const style=shell.style;
    style.transform='translate3d('+x+'px,'+y+'px,0)';
    style.width=width+'px';style.height=height+'px';
    const bottomRadius=Math.round(mix(startRadius,returning?24:0))+'px';
    style.borderRadius='var(--editorial-radius) var(--editorial-radius) '+bottomRadius+' '+bottomRadius;
    style.setProperty('--lift',lift.toFixed(3));
  }
  // A changed tab, resize or local reading takes priority over a moving frame.
  document.addEventListener('israbyte:service-tab',landArtwork);
  main.addEventListener('scroll',e=>{
    if(pending?.flight&&pending.flight.destination.closest('.chapter-panel')===e.target&&
       Math.abs(e.target.scrollTop-pending.scrollTop)>1)landArtwork();
  },{capture:true,passive:true});
  window.addEventListener('resize',landArtwork,{passive:true});
  function paintProgress(p){
    if(!pending)return;
    const phase=story.timeline(p),v=phase.progress,eased=phase.eased,dir=pending.forward?1:-1;
    const incoming=panels.get(sceneFor(pending.target)),outgoing=panels.get(pending.from||active);
    const response=clamp(v/.24);
    incoming.style.setProperty('--control-rest',(1-response*response*(3-2*response)).toFixed(4));
    paintArtwork(v);
    // The static plate arrives first. Separate cuts then settle by fixed time windows.
    incoming.style.setProperty('--depth-arrive',(root.dataset.motion==='subtle'?eased:phase.plate).toFixed(4));
    incoming.style.setProperty('--assembly-time',v.toFixed(4));
    incoming.style.setProperty('--assembly-early',phase.early.toFixed(4));
    incoming.style.setProperty('--assembly-middle',phase.middle.toFixed(4));
    incoming.style.setProperty('--assembly-late',phase.late.toFixed(4));
    incoming.style.setProperty('--assembly-front',phase.front.toFixed(4));
    incoming.style.setProperty('--depth-passage',((1-eased)*dir).toFixed(4));
    outgoing.style.setProperty('--depth-depart',(pending.entry?0:eased).toFixed(4));
    if(!pending.entry&&!outgoing.hidden&&root.dataset.motion!=='subtle'&&phase.plate===1)outgoing.hidden=true;
    root.dataset.chapterMotion=v.toFixed(3);
  }
  function begin(target,focus,landing="start",direction=0,origin){
    const id=sceneFor(target),incoming=panels.get(id),outgoing=panels.get(active);
    if(!incoming||!outgoing||id===active)return false;
    const inferred=order().indexOf(primaryId(id))-order().indexOf(primaryId(active));
    const travel=direction||Math.sign(inferred)||(detailId(active)&&!detailId(id)?-1:1);
    pending={target,focus,landing,direction:travel,forward:travel>0,from:active};
    outgoing.inert=true;
    incoming.hidden=false;incoming.inert=true;incoming.setAttribute('aria-hidden','true');
    incoming.classList.add('chapter-incoming');incoming.scrollTop=0;
    if(target!==incoming)incoming.scrollTop=Math.max(0,target.getBoundingClientRect().top-incoming.getBoundingClientRect().top-12);
    else if(landing==="end")incoming.scrollTop=incoming.scrollHeight-incoming.clientHeight;
    incoming.querySelectorAll('.reveal-wait').forEach(e=>e.classList.remove('reveal-wait'));
    pending.scrollTop=incoming.scrollTop;
    carryArtwork(active,id,origin);
    paintProgress(0);syncDock();return true;
  }
  // The new interface owns focus and scroll as soon as its plate is legible.
  // Only decorative layers continue for the remainder of the 1580 ms clock.
  function handoff(){
    if(!pending||pending.ready)return;
    const {target,focus,from}=pending;
    pending.ready=true;
    if(!pending.entry){
      const previous=panels.get(from);
      previous.classList.remove('chapter-current');previous.setAttribute('aria-hidden','true');
      active=sceneFor(target);
      const current=panels.get(active);
      current.inert=false;current.removeAttribute('aria-hidden');current.classList.add('chapter-current');
      if(detailId(active))document.dispatchEvent(new CustomEvent('israbyte:select-service-tab',{detail:{index:[...details.values()].indexOf(current)}}));
      if(focus)focusTarget(current,target);
      syncDock();
    }
  }
  function complete(){
    if(!pending)return;
    handoff();
    const nextIntent=queued;queued=null;
    // A mid-flight reversal should leave from the actual camera position,
    // rather than jumping to the endpoint before carrying the camera back.
    const shell=pending.flight?.shell;
    if(shell&&nextIntent&&sceneFor(nextIntent.target)===pending.from){
      const origin={rect:shell.getBoundingClientRect(),radius:parseFloat(shell.style.borderBottomLeftRadius)};
      clearMotion();seatArtwork(active);
      if(nextIntent.push&&location.hash!==nextIntent.hash)history.pushState(null,'',nextIntent.hash);
      show(nextIntent.target,{...nextIntent,origin});
      if(!pending)document.dispatchEvent(new Event('depth:idle'));
      return;
    }
    // No second focus or scroll reset after the reader starts interacting.
    clearMotion();seatArtwork(active);
    document.dispatchEvent(new CustomEvent('depth:scene',{detail:{id:active}}));
    if(nextIntent)go(nextIntent.target,nextIntent.hash,nextIntent.focus,nextIntent.push,nextIntent.landing,nextIntent.direction,nextIntent.kind);
    if(!pending)document.dispatchEvent(new Event('depth:idle'));
  }
  function timed(duration){
    if(!pending)return;const token=revision;let start;
    function tick(time){
      if(token!==revision||!pending)return;
      if(start===undefined)start=time;
      const t=clamp((time-start)/duration);paintProgress(t);
      if(t>=.12||pending.entry)handoff();
      if(t<1&&!(pending.ready&&queued))motionFrame=requestAnimationFrame(tick);else complete();
    }
    motionFrame=requestAnimationFrame(tick);
  }
  function show(target,{focus=false,motion=true,landing="start",direction=0,origin}={}){
    const id=sceneFor(target);if(!id||!panels.has(id))return;
    if(pending)return;
    if(id===active){focusAndScroll(target,focus,motion,landing);return;}
    if(!motion||!canAnimate()||!begin(target,focus,landing,direction,origin)){activate(target,focus,landing);return;}
    timed(story.duration(root.dataset.motion));
  }
  function go(target,hash,focus=true,push=true,landing="start",direction=0,kind="explicit"){
    if(!target||!sceneFor(target))return;
    if(pending||root.dataset.languageMotion){
      // Explicit navigation/history takes precedence over a queued scroll reversal.
      // Coalesce until handoff, then let the new request supersede ornament.
      if(kind==="scroll"&&queued?.kind==="explicit")return;
      queued=pending?.target===target?null:{target,hash,focus,push,landing,direction,kind};
      if(pending?.ready&&queued)complete();
      return;
    }
    if(push&&location.hash!==hash)history.pushState(null,'',hash);
    show(target,{focus,landing,direction});
  }
  const adjacent=dir=>panels.get(story.nextChapter(order(),active,detailId(active),dir));
  const step=(delta,focus=true)=>{
    const id=pending?sceneFor(pending.target):active;
    const target=panels.get(story.nextChapter(order(),id,detailId(id),delta));
    if(target)go(target,'#'+target.id,focus);
  };
  prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));
  // The normal 1580ms scene timing is independent of wheel speed.
  // A fresh intent can interrupt it. Momentum never advances a second time.
  const wheelGate=story.createWheelGate();
  const isEditable=target=>target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  const blocked=target=>!!root.dataset.languageMotion||!!isEditable(target)||!!target?.closest?.('[data-brand-disclosure][open],.menu-open,[role="dialog"]');
  function nestedScroll(target){for(let node=target;node instanceof Element&&node!==main&&node!==document.body;node=node.parentElement){if(node.classList.contains('chapter-panel'))break;if(node.scrollHeight>node.clientHeight+2&&/auto|scroll/.test(getComputedStyle(node).overflowY))return true;}return false;}
  function atBoundary(dir){const scroller=panels.get(active);return !!scroller&&story.atScrollEdge(scroller.scrollTop,scroller.scrollHeight-scroller.clientHeight,dir);}
  function scrollTarget(dir){
    if(root.dataset.languageMotion)return null;
    if(pending&&!pending.ready){
      if(queued?.kind==="explicit")return null;
      const destination=story.reversalTarget(active,sceneFor(pending.target),pending.direction,dir,pending.entry,atBoundary(dir)?adjacent(dir)?.id:null);
      return panels.get(destination)||null;
    }
    return atBoundary(dir)?adjacent(dir):null;
  }
  function requestScroll(dir,focus=false){
    const target=scrollTarget(dir);if(!target)return false;
    go(target,'#'+target.id,focus,true,dir<0?"end":"start",dir,"scroll");return true;
  }
  function wheelChapter(event){
    if(documentMode.matches)return;
    // A wheel event is valid even on hybrid devices whose primary pointer is
    // coarse. Keep pinch zoom, horizontal trackpad and modifier gestures native.
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!event.deltaY||Math.abs(event.deltaX)>=Math.abs(event.deltaY))return;
    const now=performance.now(),dir=Math.sign(event.deltaY),delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?Math.max(1,main.clientHeight):1);
    // Do not let an old focused form field freeze wheel navigation elsewhere.
    if(blocked(event.target)||nestedScroll(event.target)){wheelGate.sample(now,delta,false);return;}
    const target=scrollTarget(dir);
    const accepted=wheelGate.sample(now,delta,!!target);
    if(((pending&&!pending.ready)||target)&&event.cancelable)event.preventDefault();
    if(accepted)requestScroll(dir,panels.get(active)?.contains(document.activeElement)&&!isEditable(document.activeElement));
  }
  window.addEventListener('wheel',wheelChapter,{passive:false});
  // Touch uses native local scrolling until a gesture STARTS at an edge.
  // Own the first vertical move only at that edge so browsers do not cancel
  // the end event as a native overscroll. A fresh swipe is required after
  // reading to the bottom/top; horizontal swipes and multi-touch stay native.
  let touch=null;
  window.addEventListener('touchstart',e=>{
    if(documentMode.matches)return;
    if(e.touches.length!==1||blocked(e.target)||nestedScroll(e.target)||!panels.get(active)?.contains(e.target)){touch=null;return;}
    const t=e.touches[0];touch={x:t.clientX,y:t.clientY,down:!!scrollTarget(1),up:!!scrollTarget(-1),scroll:panels.get(active).scrollTop,id:active,owned:0,native:false};
  },{passive:true});
  window.addEventListener('touchmove',e=>{
    if(documentMode.matches)return;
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
    if(documentMode.matches)return;
    const g=touch;touch=null;
    if(!g||g.native||g.id!==active||e.touches.length||!e.changedTouches.length)return;
    const t=e.changedTouches[0],dy=g.y-t.clientY,dx=t.clientX-g.x,dir=story.verticalIntent(dx,dy,68);
    if(!dir||(g.owned&&g.owned!==dir)||!(dir>0?g.down:g.up)||Math.abs(panels.get(active).scrollTop-g.scroll)>4||!scrollTarget(dir))return;
    if(e.cancelable)e.preventDefault();requestScroll(dir,false);
  },{passive:false});
  window.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
  document.addEventListener('keydown',e=>{
    if(documentMode.matches)return;
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||blocked(e.target)||nestedScroll(e.target))return;
    const page=e.key==='PageDown'||e.key==='PageUp';
    const dir=e.key==='PageDown'||e.key==='ArrowDown'?1:e.key==='PageUp'||e.key==='ArrowUp'?-1:0;
    if(!dir||(!page&&e.target.closest?.('button,a,summary,[role="tab"]')))return;
    e.preventDefault();
    if(e.repeat)return;
    if(requestScroll(dir,true))return;
    if(!pending||pending.ready)panels.get(active)?.scrollBy({top:dir*(page?main.clientHeight*.85:56),behavior:reduced.matches?'auto':'smooth'});
  });
  // Resolve the three canonical service routes into true drill-down chapters.
  // Their real URL remains in href for no-JS, new tabs, direct visits and SEO.
  document.addEventListener('click',event=>{
    if(documentMode.matches)return;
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
  const restore=()=>{if(documentMode.matches)return;const target=getTarget();go(sceneFor(target)?target:panels.get('home'),location.hash||'#home',true,false);};
  window.addEventListener('popstate',restore);window.addEventListener('hashchange',restore);
  document.addEventListener('israbyte:appearance',()=>{if(pending&&root.dataset.motion==='off')complete();syncDock();});
  reduced.addEventListener?.('change',()=>{if(pending&&reduced.matches)complete();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)complete();});
  new MutationObserver(()=>{syncDock();if(!pending&&!root.dataset.languageMotion&&queued){const intent=queued;queued=null;go(intent.target,intent.hash,intent.focus,intent.push,intent.landing,intent.direction,intent.kind);}}).observe(root,{attributes:true,attributeFilter:['lang','dir','data-language-motion']});
  const measure=()=>{
    if(documentMode.matches)return;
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
  function switchStage(event){
    if('scrollRestoration' in history)history.scrollRestoration=documentMode.matches?'auto':'manual';
    if(documentMode.matches){
      if(root.dataset.chapterDeck!=='on')return;
      const current=panels.get(primaryId(pending?sceneFor(pending.target):active));
      queued=touch=null;clearMotion();active=null;seatArtwork(null);
      delete root.dataset.chapterDeck;delete root.dataset.chapterKeyboard;
      dock.hidden=true;main.after(footer);syncPlans();
      for(const [id,panel] of panels){
        panel.classList.remove('chapter-panel','chapter-current','chapter-incoming','chapter-entry');
        panel.hidden=detailId(id);panel.inert=false;panel.removeAttribute('aria-hidden');
      }
      if(current)current.scrollIntoView({block:'start',behavior:'instant'});
      document.dispatchEvent(new Event('depth:scene'));
      return;
    }
    const reading=event&&window.scrollY>0?order().map(id=>panels.get(id)).find(p=>p.getBoundingClientRect().bottom>header.offsetHeight+24):null;
    // The contact scene includes the full legal footer, rather than revealing it
    // below the fixed dock. Without JavaScript it retains its original placement.
    panels.get('contact').append(footer);footer.setAttribute('role','contentinfo');footer.hidden=false;
    for(const panel of panels.values())panel.classList.add('chapter-panel');
    root.dataset.chapterDeck='on';dock.hidden=false;measure();
    const target=reading||getTarget(),initial=sceneFor(target)?target:panels.get('home');
    show(initial,{motion:false});
    // A direct deep link (including canonical-page return) assembles in place
    // without an empty frame or temporarily displaying an unrelated chapter.
    const fromDetail=(()=>{try{return new URL(document.referrer).origin===location.origin&&/\/services\/(business|equipment|home)\/?$/.test(new URL(document.referrer).pathname);}catch(_){return false;}})();
    if((location.hash||fromDetail)&&canAnimate()){
      const panel=panels.get(active);panel.classList.add('chapter-incoming','chapter-entry');
      pending={target:initial,focus:false,landing:"start",direction:1,forward:true,entry:true,ready:true};paintProgress(0);timed(story.duration(root.dataset.motion));
    }
  }
  switchStage();documentMode.addEventListener('change',switchStage);
})();
