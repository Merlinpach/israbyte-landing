/* Original Israbyte chapter deck. Native overflow, scroll-scrubbed SVG scene mask and transient PNG headings. */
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
  let active=null,revision=0,pending=null,motionFrame=0;
  const clamp=n=>Math.max(0,Math.min(1,n));
  // The mask reveals the real incoming DOM chapter, not a coloured curtain.
  // A zero-size SVG defines 30 alpha slits in viewport-local pixel coordinates.
  const svgNode=(name,attrs={})=>{const node=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;};
  const svg=svgNode('svg',{id:'chapter-mask-defs',width:0,height:0,'aria-hidden':'true',focusable:'false'});
  const defs=svgNode('defs'),mask=svgNode('mask',{id:'chapter-scene-mask',maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:0,y:0,'mask-type':'alpha'});
  const bands=Array.from({length:30},()=>svgNode('rect',{x:0,y:0,width:0,height:0,fill:'white'}));
  mask.append(...bands);defs.append(mask);svg.append(defs);document.body.append(svg);
  const backdrop=document.createElement('div');backdrop.className='chapter-stage-backdrop';backdrop.hidden=true;backdrop.setAttribute('aria-hidden','true');main.append(backdrop);
  const ink=[];
  function clearInk(){for(const {heading,img} of ink){heading.classList.remove('chapter-ink-hidden');img.remove();}ink.length=0;}
  // Draw each actual DOM text run, including wrapped and RTL lines, to a transparent
  // PNG. Only during movement; the semantic HTML is always retained and restored.
  function rasterHeading(panel,token){
    const heading=panel.querySelector('h1,h2');if(!heading||!heading.textContent.trim())return;
    const box=heading.getBoundingClientRect(),panelBox=panel.getBoundingClientRect();
    if(box.width<2||box.height<2||box.bottom<0||box.top>innerHeight)return;
    try{
      const pad=6,dpr=Math.min(3,Math.max(2,devicePixelRatio||1)),w=box.width+pad*2,h=box.height+pad*2;
      if(w*h*dpr*dpr>16000000)return;
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);
      const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(canvas.width/w,canvas.height/h);ctx.translate(pad,pad);
      ctx.textBaseline='alphabetic';const walker=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT),range=document.createRange();let node,drawn=0;
      while((node=walker.nextNode())){
        if(!node.textContent.trim())continue;
        const style=getComputedStyle(node.parentElement),lines=[];let index=0;
        for(const char of node.textContent){range.setStart(node,index);index+=char.length;range.setEnd(node,index);const r=range.getBoundingClientRect();if(!r.height)continue;let l=lines.find(v=>Math.abs(v.top-r.top)<3);if(!l){l={text:'',top:r.top,bottom:r.bottom,left:Infinity,right:-Infinity};lines.push(l);}l.text+=char;if(char.trim()&&r.width){l.left=Math.min(l.left,r.left);l.right=Math.max(l.right,r.right);}}
        ctx.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;ctx.direction=style.direction;ctx.textAlign=style.direction==='rtl'?'right':'left';
        if('letterSpacing' in ctx)ctx.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
        const m=ctx.measureText('Hg'),asc=m.fontBoundingBoxAscent||parseFloat(style.fontSize)*.8,desc=m.fontBoundingBoxDescent||parseFloat(style.fontSize)*.2;
        const gradient=node.parentElement.matches('.gradient-text');
        for(const l of lines){if(!Number.isFinite(l.left)||!l.text.trim())continue;
          if(gradient){const g=ctx.createLinearGradient(l.left-box.left,0,l.right-box.left,0),rs=getComputedStyle(root);g.addColorStop(0,rs.getPropertyValue('--brand-glow').trim()||'#90D5F5');g.addColorStop(.53,rs.getPropertyValue('--blue-cyan').trim()||'#00C2FF');g.addColorStop(1,rs.getPropertyValue('--brand-glow').trim()||'#90D5F5');ctx.fillStyle=g;}else ctx.fillStyle=style.color;
          ctx.fillText(l.text.trim(),style.direction==='rtl'?l.right-box.left:l.left-box.left,(l.top+l.bottom)/2-box.top+(asc-desc)/2,Math.max(1,l.right-l.left+1));drawn++;
        }
      }
      if(!drawn)return;
      const img=document.createElement('img');img.className='chapter-ink';img.alt='';img.setAttribute('aria-hidden','true');img.hidden=true;
      const border=getComputedStyle(panel);img.style.left=(box.left-panelBox.left-parseFloat(border.borderLeftWidth)-pad)+'px';img.style.top=(box.top-panelBox.top-parseFloat(border.borderTopWidth)-pad)+'px';img.style.width=w+'px';img.style.height=h+'px';
      ink.push({heading,img});panel.append(img);
      img.onload=()=>{if(token===revision&&pending&&img.isConnected){img.hidden=false;heading.classList.add('chapter-ink-hidden');}};
      img.src=canvas.toDataURL('image/png');
    }catch(_){/* Live HTML remains visible if a PNG cannot be produced. */}
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),phone=matchMedia('(max-width:640px)');
  const wheelDesktop=matchMedia('(min-width:961px) and (hover:hover) and (pointer:fine)');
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
      panel.classList.remove('chapter-outgoing','chapter-incoming');panel.hidden=!current;panel.inert=!current;
      if(current)panel.removeAttribute('aria-hidden');else panel.setAttribute('aria-hidden','true');
    }
    footer.hidden=active!=='contact';
  }
  function clearMotion(commitPending=false){
    const interrupted=pending;pending=null;revision++;cancelAnimationFrame(motionFrame);motionFrame=0;clearInk();backdrop.hidden=true;
    delete root.dataset.chapterMotion;
    for(const panel of panels.values())for(const name of ['--depth-arrive','--depth-passage','--depth-depart'])panel.style.removeProperty(name);
    if(commitPending&&interrupted){if(interrupted.scrub&&location.hash!==interrupted.hash)history.pushState(null,'',interrupted.hash);activate(interrupted.target,interrupted.focus);}
    else hideInactive();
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
  function activate(target,focus){
    active=sceneFor(target);hideInactive();
    panels.get(active).querySelectorAll('.reveal-wait').forEach(e=>e.classList.remove('reveal-wait'));
    syncDock();focusAndScroll(target,focus);document.dispatchEvent(new CustomEvent('depth:scene',{detail:{id:active}}));
  }
  function canAnimate(){return active&&!reduced.matches&&root.dataset.motion!=='off'&&!document.hidden&&!matchMedia('(forced-colors: active)').matches&&!!window.CSS&&(CSS.supports('mask-image','url(#chapter-scene-mask)')||CSS.supports('-webkit-mask-image','url(#chapter-scene-mask)'));}
  function paintProgress(p){
    if(!pending)return;pending.progress=clamp(p);
    const v=pending.progress, eased=v*v*(3-2*v), dir=pending.forward?1:-1;
    const incoming=panels.get(sceneFor(pending.target)), outgoing=panels.get(active);
    incoming.style.setProperty('--depth-arrive',eased.toFixed(4));
    incoming.style.setProperty('--depth-passage',((1-eased)*dir).toFixed(4));
    outgoing.style.setProperty('--depth-depart',eased.toFixed(4));
    root.dataset.chapterMotion=v.toFixed(3);
  }
  function begin(target,focus,scrub=false){
    const id=sceneFor(target),incoming=panels.get(id),outgoing=panels.get(active);
    if(!incoming||!outgoing||id===active)return false;
    const bounds=main.getBoundingClientRect(),headerHeight=header.getBoundingClientRect().bottom,top=Math.max(0,headerHeight)+ (phone.matches?6:8),width=bounds.width,height=Math.max(1,innerHeight-top);
    if(width<1||height<1)return false;
    const forward=order().indexOf(id)>order().indexOf(active);
    pending={target,focus,scrub,hash:'#'+id,progress:0,goal:0,width,height,forward,startScroll:window.scrollY};
    main.style.setProperty('--chapter-stage-left',bounds.left+'px');main.style.setProperty('--chapter-stage-top',top+'px');main.style.setProperty('--chapter-stage-width',width+'px');main.style.setProperty('--chapter-stage-height',height+'px');
    mask.setAttribute('width',String(width));mask.setAttribute('height',String(height));paintProgress(0);
    backdrop.hidden=false;incoming.hidden=false;incoming.classList.add('chapter-incoming');incoming.inert=true;incoming.setAttribute('aria-hidden','true');
    incoming.querySelectorAll('.reveal-wait').forEach(e=>e.classList.remove('reveal-wait'));
    // Headings remain live HTML; depth is driven by the independent graphic layers.
    return true;
  }
  function complete(){
    if(!pending)return;const {target,focus,scrub,hash}=pending;
    if(scrub&&location.hash!==hash)history.pushState(null,'',hash);
    clearMotion();activate(target,focus);
  }
  function timed(goal,duration){
    if(!pending)return;cancelAnimationFrame(motionFrame);const token=revision,from=pending.progress;let start;
    function tick(time){if(token!==revision||!pending)return;if(start===undefined)start=time;const t=clamp((time-start)/Math.max(1,duration));paintProgress(from+(goal-from)*t);if(t<1)motionFrame=requestAnimationFrame(tick);else if(goal===1)complete();else clearMotion();}
    motionFrame=requestAnimationFrame(tick);
  }
  function scrubTo(goal){
    if(!pending)return;pending.goal=clamp(goal);if(motionFrame)return;const token=revision;
    function tick(){motionFrame=0;if(token!==revision||!pending)return;const difference=pending.goal-pending.progress;const p=Math.abs(difference)<.004?pending.goal:pending.progress+difference*.28;paintProgress(p);
      if(p===1){complete();return;}if(p===0&&pending.goal===0){clearMotion();return;}if(p!==pending.goal)motionFrame=requestAnimationFrame(tick);
    }
    motionFrame=requestAnimationFrame(tick);
  }
  function show(target,{focus=false,motion=true}={}){
    const id=sceneFor(target);if(!id||!panels.has(id))return;
    if(pending?.target===target&&!pending.scrub)return;
    clearMotion();
    if(id===active){focusAndScroll(target,focus);return;}
    if(!motion||!canAnimate()||!begin(target,focus)){activate(target,focus);return;}
    timed(1,root.dataset.motion==='subtle'?280:840);
  }
  function go(target,hash,focus=true){
    if(!target||!sceneFor(target))return;
    if(location.hash!==hash)history.pushState(null,'',hash);
    show(target,{focus});
  }
  const step=(delta,focus=true)=>{const sequence=order(),id=sequence[sequence.indexOf(active)+delta];if(id)go(panels.get(id),'#'+id,focus);};
  prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));
  // Native scrolling inside tall chapters; only an edge gesture scrubs the mask.
  // Wheel cancellation is limited to a transition, never to zoom, controls, or reading.
  let lastWheel=-Infinity,wheelAmount=0,wheelDir=0,wheelUsed=false,wheelTimer=0;
  const settleWheel=()=>{clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{if(pending?.scrub)timed(pending.goal>.16?1:0,Math.max(180,580*(1-pending.progress)));},220);};
  const blocked=target=>root.dataset.languageMotion||target.closest?.('input,textarea,select,[contenteditable],details[open],.menu-open,[role="dialog"]')||document.activeElement?.matches('input,textarea,select,[contenteditable]')||target.closest?.('#depth-review');
  function nestedScroll(target){for(let node=target;node instanceof Element&&node!==document.body&&node!==root;node=node.parentElement){if(node.scrollHeight>node.clientHeight+2&&/auto|scroll/.test(getComputedStyle(node).overflowY))return true;}return false;}
  function atBoundary(dir){
    const scroller=document.scrollingElement;if(!scroller)return false;
    if(dir<0)return scroller.scrollTop<=2;
    const scene=panels.get(active),dockTop=dock.getBoundingClientRect().top;
    // Do not force scrolling through decorative bottom spacing on a fitting desktop chapter.
    if(wheelDesktop.matches&&active!=='contact'&&scene&&scene.getBoundingClientRect().bottom<=dockTop+3)return true;
    return scroller.scrollTop>=scroller.scrollHeight-scroller.clientHeight-2;
  }
  const adjacent=dir=>panels.get(order()[order().indexOf(active)+dir]);
  const scrubDistance=()=>Math.max(280,Math.min(720,innerHeight*.66));
  function wheelChapter(event){
    if(!wheelDesktop.matches||event.ctrlKey||event.metaKey||event.shiftKey||!event.deltaY||Math.abs(event.deltaX)>=Math.abs(event.deltaY))return;
    const now=performance.now();if(now-lastWheel>180){wheelAmount=0;wheelDir=0;wheelUsed=false;}lastWheel=now;
    if(blocked(event.target)||nestedScroll(event.target)){if(pending?.scrub)clearMotion();wheelUsed=true;return;}
    const dir=Math.sign(event.deltaY),delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    if(pending){if(!pending.scrub)return;if(event.cancelable)event.preventDefault();scrubTo(pending.goal+delta*(pending.forward?1:-1)/scrubDistance());settleWheel();wheelUsed=true;return;}
    if(wheelUsed)return;
    const atEdge=atBoundary(dir);if(!atEdge){wheelAmount=0;wheelDir=dir;return;}
    if(!adjacent(dir))return;
    if(wheelDir!==dir){wheelAmount=0;wheelDir=dir;}wheelAmount+=Math.abs(delta);if(wheelAmount<48)return;
    wheelUsed=true;const target=adjacent(dir),focus=panels.get(active)?.contains(document.activeElement);
    if(canAnimate()&&begin(target,focus,true)){if(event.cancelable)event.preventDefault();scrubTo(wheelAmount/scrubDistance());settleWheel();}
    else step(dir,focus);
  }
  window.addEventListener('wheel',wheelChapter,{passive:false});
  // Touch keeps native scrolling in tall chapters. A swipe that starts at a real
  // edge reveals the next scene; releasing settles or restores the existing scene.
  let touch=null;
  window.addEventListener('touchstart',e=>{
    if(e.touches.length!==1||blocked(e.target)||nestedScroll(e.target)||pending){touch=null;return;}
    const t=e.touches[0];touch={x:t.clientX,y:t.clientY,down:atBoundary(1),up:atBoundary(-1),scroll:window.scrollY,started:false};
  },{passive:true});
  window.addEventListener('touchmove',e=>{
    if(!touch||e.touches.length!==1)return;
    const t=e.touches[0],dy=touch.y-t.clientY,dx=touch.x-t.clientX,dir=Math.sign(dy);
    if(!touch.started){if(Math.abs(dy)<32)return;if(Math.abs(dx)>=Math.abs(dy)||!(dir>0?touch.down:touch.up)||!atBoundary(dir)||Math.abs(window.scrollY-touch.scroll)>3){touch=null;return;}
      const target=adjacent(dir);if(!target){touch=null;return;}if(!canAnimate()){touch=null;step(dir,false);return;}if(!begin(target,false,true)){touch=null;return;}touch.started=true;
    }
    if(pending?.scrub){pending.goal=clamp(dy*(pending.forward?1:-1)/Math.max(180,innerHeight*.42));paintProgress(pending.goal);}
  },{passive:true});
  const endTouch=()=>{if(touch?.started&&pending?.scrub)timed(pending.progress>.18?1:0,Math.max(100,360*(1-pending.progress)));touch=null;};
  window.addEventListener('touchend',endTouch,{passive:true});window.addEventListener('touchcancel',()=>{if(touch?.started&&pending?.scrub)clearMotion();touch=null;},{passive:true});
  window.addEventListener('scroll',()=>{if(pending?.scrub&&Math.abs(window.scrollY-pending.startScroll)>4){clearMotion();touch=null;}},{passive:true});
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
  document.addEventListener('israbyte:appearance',()=>{clearMotion(true);syncDock();});
  reduced.addEventListener?.('change',()=>clearMotion(true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)clearMotion(true);});
  new MutationObserver(()=>{if(pending)clearMotion(true);syncDock();}).observe(root,{attributes:true,attributeFilter:['lang','dir']});
  const measure=()=>{
    root.style.setProperty('--chapter-header',Math.ceil(header.getBoundingClientRect().height)+'px');
    root.style.setProperty('--chapter-dock',Math.ceil(dock.getBoundingClientRect().height)+'px');
  };
  if('ResizeObserver' in window){const observer=new ResizeObserver(measure);observer.observe(header);observer.observe(dock);}
  window.addEventListener('resize',()=>{if(pending)clearMotion(true);measure();},{passive:true});
  for(const panel of panels.values())panel.classList.add('chapter-panel');
  root.dataset.chapterDeck='on';dock.hidden=false;measure();
  show(getTarget(),{motion:false}); 
})();

