/* Israbyte one-page scroll motion: native scrolling, reversible real-content masks. */
'use strict';
(()=>{
  const root=document.documentElement,main=document.querySelector('main'),header=document.querySelector('header');
  if(root.dataset.onePage!=='on'||!main||!header)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)');
  const clamp=n=>Math.max(0,Math.min(1,n));
  let activePair=null,frame=0,skip=null,boundaries=[],sectionCount=0,geometryDirty=true,measureFrame=0;
  let lastScroll=-Infinity,inkTimer=0,inkIdle=0,inkGeneration=0;
  const cachedInk=new Map();
  const svgNode=(name,attrs={})=>{const node=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;};
  const svg=svgNode('svg',{id:'onepage-mask-defs',width:0,height:0,'aria-hidden':'true',focusable:'false'});
  // A single circular aperture replaces the striped wipe. The original content is
  // still revealed, not a screenshot or a translated carousel.
  const defs=svgNode('defs'),clip=svgNode('clipPath',{id:'onepage-scene-clip',clipPathUnits:'userSpaceOnUse'});
  const shutters=svgNode('path',{d:''});clip.append(shutters);defs.append(clip);svg.append(defs);document.body.append(svg);
  const ink=[];
  function clearInk(){for(const {heading,img} of ink){heading.classList.remove('chapter-ink-hidden');img.style.removeProperty('transform');img.remove();}ink.length=0;}
  function cancelInkPreparation(){
    inkGeneration++;clearTimeout(inkTimer);inkTimer=0;
    if(inkIdle&&window.cancelIdleCallback)cancelIdleCallback(inkIdle);inkIdle=0;
    cachedInk.clear();
  }
  function activateInk(panel){
    const item=cachedInk.get(panel);
    if(!item||!item.img.complete||!item.img.naturalWidth)return;
    // The bitmap was prepared and decoded while idle; no canvas or layout work here.
    panel.append(item.img);item.img.hidden=false;item.heading.classList.add('chapter-ink-hidden');ink.push(item);
  }
  // Prepare actual DOM text runs, including wrapped and RTL lines, during idle time.
  // PNGs are displayed only during movement; semantic HTML is always retained.
  function rasterHeading(panel,generation){
    const heading=panel.querySelector('h1,h2');if(!heading||!heading.textContent.trim())return;
    const box=heading.getBoundingClientRect(),panelBox=panel.getBoundingClientRect();
    if(box.width<2||box.height<2)return;
    try{
      const pad=6,dpr=Math.min(3,Math.max(2,devicePixelRatio||1)),w=box.width+pad*2,h=box.height+pad*2;
      if(w*h*dpr*dpr>16000000)return;
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);
      const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;ctx.scale(canvas.width/w,canvas.height/h);ctx.translate(pad,pad);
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
      // Async PNG encoding and decoding are deliberately outside the scroll handler.
      canvas.toBlob(blob=>{
        if(!blob||generation!==inkGeneration)return;
        const reader=new FileReader();
        reader.onload=()=>{
          if(generation!==inkGeneration)return;
          img.onload=()=>{if(generation===inkGeneration)cachedInk.set(panel,{panel,heading,img});};
          img.src=reader.result;
        };
        reader.readAsDataURL(blob);
      },'image/png');
    }catch(_){/* Live HTML remains visible if a PNG cannot be produced. */}
  }

  const sections=()=>[...main.children].filter(n=>n.matches('section[id]'));
  const enabled=()=>!reduced.matches&&!forced.matches&&root.dataset.motion!=='off'&&!!window.CSS&&(CSS.supports('clip-path','url(#onepage-scene-clip)')||CSS.supports('-webkit-clip-path','url(#onepage-scene-clip)'));
  function reset(){
    if(!activePair)return;
    clearInk();
    for(const section of [activePair.outgoing,activePair.incoming]){
      section.classList.remove('onepage-outgoing','onepage-incoming');section.style.removeProperty('--onepage-shift');section.style.removeProperty('--onepage-out-top');
    }
    activePair=null;delete root.dataset.onepageTransition;
  }
  function prepareInk(){
    clearTimeout(inkTimer);
    // Wait until scrolling has settled, then process one heading per idle slice.
    // Fast scroll or low-end devices can simply use the original HTML headings.
    inkTimer=setTimeout(()=>{
      inkTimer=0;
      if(document.hidden||activePair||root.dataset.languageMotion||root.dataset.onepageMotion!=='on')return;
      if(performance.now()-lastScroll<220){prepareInk();return;}
      const next=sections().find(section=>!cachedInk.has(section)&&!prepared.has(section));
      if(!next)return;
      const generation=inkGeneration;
      const work=deadline=>{
        inkIdle=0;
        if(generation!==inkGeneration||activePair||performance.now()-lastScroll<220||document.hidden)return;
        if(deadline&&deadline.timeRemaining()<12){prepareInk();return;}
        prepared.add(next);rasterHeading(next,generation);prepareInk();
      };
      if(window.requestIdleCallback)inkIdle=requestIdleCallback(work);else work();
    },260);
  }
  const prepared=new Set();
  function invalidateInk(){cancelInkPreparation();prepared.clear();prepareInk();}
  function measure(){
    const hh=Math.ceil(header.getBoundingClientRect().height),h=Math.max(1,innerHeight-hh);
    root.style.setProperty('--onepage-header',hh+'px');root.style.setProperty('--onepage-stage',h+'px');
    // Preserve the deliberate slower 46% scroll runway.
    root.style.setProperty('--onepage-runway',Math.round(h*(root.dataset.motion==='subtle'?.2:.46))+'px');
    if(enabled())root.dataset.onepageMotion='on';else{delete root.dataset.onepageMotion;reset();skip=null;}
    geometryDirty=true;
  }
  function rebuildGeometry(){
    // Only on resize/reflow, not each animation frame: all distances are untransformed.
    const y=window.scrollY,hh=header.getBoundingClientRect().height,height=innerHeight,view=Math.max(1,height-hh),list=sections();
    const origin=main.getBoundingClientRect().top+y;sectionCount=list.length;
    boundaries=list.slice(1).map((incoming,i)=>{
      const outgoing=list[i],bottom=origin+outgoing.offsetTop+outgoing.offsetHeight,top=origin+incoming.offsetTop;
      const start=bottom-height,end=top-hh;
      return {outgoing,incoming,start,end,view,width:incoming.offsetWidth,outHeight:outgoing.offsetHeight};
    });
    geometryDirty=false;
  }
  function paint(p,width,height,rtl=false){
    // Portal-style iris: one path, mirrored origin, deterministic forward/reverse.
    let d='';
    if(p>=1)d=`M0 0H${width}V${height}H0Z`;
    else if(p>0){
      const cx=width*(rtl?.28:.72),cy=height*.46;
      const maxRadius=Math.hypot(Math.max(cx,width-cx),Math.max(cy,height-cy))+2;
      const r=maxRadius*(1-Math.pow(1-p,1.6));
      const left=(cx-r).toFixed(2),right=(cx+r).toFixed(2),y=cy.toFixed(2),radius=r.toFixed(2);
      d=`M${left} ${y}A${radius} ${radius} 0 1 0 ${right} ${y}A${radius} ${radius} 0 1 0 ${left} ${y}Z`;
    }
    shutters.setAttribute('d',d);
  }
  function render(){
    frame=0;
    if(root.dataset.onepageMotion!=='on'||document.hidden||root.dataset.languageMotion){reset();return;}
    if(geometryDirty)rebuildGeometry();
    const y=window.scrollY,pair=boundaries.find(({start,end})=>y>start+.5&&y<end-.5&&end>start);
    if(!pair){if(activePair){reset();prepareInk();}skip=null;return;}
    if(skip===pair.incoming)return;
    if(skip)skip=null;
    const {outgoing,incoming,start,end,view,width,outHeight}=pair;
    const changed=!activePair||activePair.incoming!==incoming||activePair.outgoing!==outgoing;
    const resized=activePair!==pair;
    if(changed){
      reset();activePair=pair;root.dataset.onepageTransition='on';
      outgoing.classList.add('onepage-outgoing');incoming.classList.add('onepage-incoming');
      activateInk(outgoing);activateInk(incoming);
    }
    // Reflow/toolbar resizing updates the active geometry without restarting the mask.
    if(resized){activePair=pair;outgoing.style.setProperty('--onepage-out-top',Math.max(0,outHeight-view)+'px');}
    outgoing.style.setProperty('--onepage-shift',(y-start)+'px');incoming.style.setProperty('--onepage-shift',(y-end)+'px');
    const progress=clamp((y-start)/(end-start));
    paint(progress,width,view,root.dir==='rtl');
    // Headings are independently composited bitmap layers when already decoded.
    // No layout reads, new bitmaps, or per-frame reconstruction.
    for(const item of ink){
      const offset=item.panel===incoming?(1-progress)*16:-progress*9;
      item.img.style.transform=`translate3d(0,${offset.toFixed(2)}px,0)`;
    }
  }
  function queue(){if(!frame)frame=requestAnimationFrame(render);}
  function onScroll(){lastScroll=performance.now();queue();if(!inkTimer&&!inkIdle&&prepared.size<sectionCount)prepareInk();}
  // ResizeObserver batches actual layout changes; scroll only consumes cached geometry.
  function remeasure(){
    if(measureFrame)return;
    measureFrame=requestAnimationFrame(()=>{
      measureFrame=0;clearInk();skip=null;measure();invalidateInk();queue();
    });
  }
  function layoutChanged(){geometryDirty=true;queue();}
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',remeasure,{passive:true});
  window.addEventListener('pageshow',remeasure);document.addEventListener('israbyte:appearance',remeasure);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else{queue();prepareInk();}});
  reduced.addEventListener?.('change',remeasure);forced.addEventListener?.('change',remeasure);
  new MutationObserver(()=>{reset();geometryDirty=true;invalidateInk();queue();}).observe(root,{attributes:true,attributeFilter:['lang','dir','data-language-motion']});
  if('ResizeObserver' in window){
    new ResizeObserver(remeasure).observe(header);
    const resizeObserver=new ResizeObserver(layoutChanged);
    for(const section of sections())resizeObserver.observe(section);
    resizeObserver.observe(main);
  }
  // No wheel/touch interception, artificial navigation, section hiding, or page reloads.
  // Keyboard focus is always allowed to expose the semantic element in its real layout.
  document.addEventListener('focusin',e=>{
    if(!activePair||!main.contains(e.target))return;
    const section=e.target.closest('main > section');if(section!==activePair.incoming&&section!==activePair.outgoing)return;
    skip=activePair.incoming;reset();
    const r=e.target.getBoundingClientRect();if(r.top<header.getBoundingClientRect().bottom||r.bottom>innerHeight)e.target.scrollIntoView({block:'center',behavior:'instant'});
  });
  measure();queue();document.fonts?.ready.then(()=>{geometryDirty=true;invalidateInk();queue();});
})();
