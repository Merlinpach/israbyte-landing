/* Original Israbyte chapter deck. No wheel hijacking, clones, dependencies or data collection. */
'use strict';
(() => {
  const root=document.documentElement, main=document.querySelector('main'), dock=document.getElementById('chapter-dock');
  const footer=document.querySelector('footer'), header=document.querySelector('header');
  const ids=['home','services','plans','quote','contact'];
  const panels=new Map(ids.map(id=>[id,document.getElementById(id)]));
  if(!main||!dock||!footer||!header||ids.some(id=>panels.get(id)?.parentElement!==main))return;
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
  let active=null,animations=[],revision=0;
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
  const order=()=>[...main.children].filter(node=>panels.get(node.id)===node).map(node=>node.id);
  const sceneFor=target=>target?.closest('main > section.chapter-panel')?.id;
  const sectionByHash=hash=>{try{return document.getElementById(decodeURIComponent(hash.slice(1)));}catch(_){return null;}};
  const getTarget=()=>sectionByHash(location.hash)||panels.get('home');
  function syncDock(){
    syncPlans();
    const t=words[root.lang]||words.he,sequence=order(),index=sequence.indexOf(active);
    dock.setAttribute('aria-label',t.nav);prev.setAttribute('aria-label',t.previous);next.setAttribute('aria-label',t.next);
    prev.disabled=index<=0;next.disabled=index>=sequence.length-1;
    for(const id of sequence){
      const a=links.get(id);a.querySelector('.chapter-label').textContent=t.labels[ids.indexOf(id)];
      if(id===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
      if(list.children[sequence.indexOf(id)]!==a)list.append(a);
    }
    // Fix order after appearance changes without moving focus on ordinary language changes.
    if([...list.children].some((a,i)=>a!==links.get(sequence[i])))for(const id of sequence)list.append(links.get(id));
    document.querySelectorAll('#site-nav a').forEach(a=>{
      const id=sceneFor(sectionByHash(a.hash));
      if(id===active && a.hash!=='#sla')a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    header.style.setProperty('--scroll-progress',((index+1)/sequence.length*100)+'%');
  }
  function hideInactive(){
    for(const [id,panel] of panels){
      const current=id===active;panel.classList.toggle('chapter-current',current);
      panel.classList.remove('chapter-outgoing');panel.hidden=!current;panel.inert=!current;
      if(current)panel.removeAttribute('aria-hidden');else panel.setAttribute('aria-hidden','true');
    }
    footer.hidden=active!=='contact';
  }
  function clearMotion(){
    revision++;for(const a of animations)a.cancel();animations=[];hideInactive();
  }
  function focusAndScroll(target,focus){
    const scene=panels.get(active);if(!scene)return;
    const nested=target&&target!==scene;
    if(nested){
      const top=window.scrollY+target.getBoundingClientRect().top-header.getBoundingClientRect().height-12;
      window.scrollTo({top:Math.max(0,top),behavior:'instant'});
    }else window.scrollTo({top:0,behavior:'instant'});
    if(focus){
      const node=nested?(target.id==='brand-portal'?target.querySelector('summary'):target):scene.querySelector('h1,h2')||scene;
      if(!node)return;
      if(!node.hasAttribute('tabindex')&&!node.matches('a,button,summary,input,select,textarea')){
        node.setAttribute('tabindex','-1');node.addEventListener('blur',()=>node.removeAttribute('tabindex'),{once:true});
      }
      node.focus({preventScroll:true});
    }
  }
  function show(target,{focus=false,motion=true}={}){
    const id=sceneFor(target);if(!id||!panels.has(id))return;
    if(id===active){focusAndScroll(target,focus);return;}
    const previous=active,old=panels.get(previous),incoming=panels.get(id);
    const forward=order().indexOf(id)>order().indexOf(previous);
    clearMotion();active=id;hideInactive();
    incoming.querySelectorAll('.reveal-wait').forEach(e=>e.classList.remove('reveal-wait'));
    syncDock();focusAndScroll(target,focus);
    const canAnimate=old&&motion&&!reduced.matches&&root.dataset.motion!=='off'&&typeof incoming.animate==='function';
    if(!canAnimate)return;
    old.hidden=false;old.inert=true;old.setAttribute('aria-hidden','true');old.classList.add('chapter-outgoing');
    const token=revision,compact=phone.matches||root.dataset.motion==='subtle';
    const duration=compact?260:520,offset=compact?16:70,drift=forward?offset:-offset;
    const ease='cubic-bezier(.22,.74,.18,1)';
    animations=[
      old.animate([{transform:'translateY(0) scale(1)',opacity:1},{transform:'translateY('+(-drift*.27)+'px) scale(.965)',opacity:0.25}],{duration,easing:ease,fill:'both'}),
      incoming.animate([{transform:'translateY('+drift+'px) scale(.985)',opacity:compact?.65:.3},{transform:'translateY(0) scale(1)',opacity:1}],{duration,easing:ease,fill:'both'})
    ];
    Promise.allSettled(animations.map(a=>a.finished)).then(()=>{if(token===revision)clearMotion();});
  }
  function go(target,hash,focus=true){
    if(!target||!sceneFor(target))return;
    if(location.hash!==hash)history.pushState(null,'',hash);
    show(target,{focus});
  }
  const step=delta=>{const sequence=order(),id=sequence[sequence.indexOf(active)+delta];if(id)go(panels.get(id),'#'+id);};
  prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));
  // Leave all real deep links, service routes, mail, phone and WhatsApp intact.
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const a=event.target.closest?.('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;
    const u=new URL(a.href,location.href);
    if(u.origin!==location.origin||u.pathname!==location.pathname||u.search!==location.search)return;
    const target=u.hash?sectionByHash(u.hash):a.matches('.brand-menu a[href="/"]')?panels.get('home'):null;
    if(!sceneFor(target))return;
    event.preventDefault();go(target,u.hash||'#home');
  });
  const restore=()=>show(getTarget(),{focus:true});
  window.addEventListener('popstate',restore);window.addEventListener('hashchange',restore);
  document.addEventListener('israbyte:appearance',()=>{clearMotion();syncDock();});
  reduced.addEventListener?.('change',()=>clearMotion());
  new MutationObserver(syncDock).observe(root,{attributes:true,attributeFilter:['lang','dir']});
  const measure=()=>{
    root.style.setProperty('--chapter-header',Math.ceil(header.getBoundingClientRect().height)+'px');
    root.style.setProperty('--chapter-dock',Math.ceil(dock.getBoundingClientRect().height)+'px');
  };
  if('ResizeObserver' in window){const observer=new ResizeObserver(measure);observer.observe(header);observer.observe(dock);}
  window.addEventListener('resize',measure,{passive:true});
  for(const panel of panels.values())panel.classList.add('chapter-panel');
  root.dataset.chapterDeck='on';dock.hidden=false;measure();
  show(getTarget(),{motion:false}); 
})();
