/* Israbyte one-page scroll motion: native scrolling, reversible real-content masks. */
'use strict';
(()=>{
  const root=document.documentElement,main=document.querySelector('main'),header=document.querySelector('header');
  if(root.dataset.onePage!=='on'||!main||!header)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)');
  const clamp=n=>Math.max(0,Math.min(1,n));
  let activePair=null,revision=0,frame=0,skip=null;
  const svgNode=(name,attrs={})=>{const node=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;};
  const svg=svgNode('svg',{id:'onepage-mask-defs',width:0,height:0,'aria-hidden':'true',focusable:'false'});
  const defs=svgNode('defs'),mask=svgNode('mask',{id:'onepage-scene-mask',maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:0,y:0,'mask-type':'alpha'});
  const bands=Array.from({length:30},()=>svgNode('rect',{x:0,y:0,width:0,height:0,fill:'white'}));
  mask.append(...bands);defs.append(mask);svg.append(defs);document.body.append(svg);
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
      img.onload=()=>{if(token===revision&&activePair&&img.isConnected){img.hidden=false;heading.classList.add('chapter-ink-hidden');}};
      img.src=canvas.toDataURL('image/png');
    }catch(_){/* Live HTML remains visible if a PNG cannot be produced. */}
  }

  const sections=()=>[...main.children].filter(n=>n.matches('section[id]'));
  const enabled=()=>!reduced.matches&&!forced.matches&&root.dataset.motion!=='off'&&!!window.CSS&&(CSS.supports('mask-image','url(#onepage-scene-mask)')||CSS.supports('-webkit-mask-image','url(#onepage-scene-mask)'));
  function reset(){
    revision++;clearInk();
    if(activePair){for(const section of [activePair.outgoing,activePair.incoming]){section.classList.remove('onepage-outgoing','onepage-incoming');section.style.removeProperty('--onepage-shift');}activePair=null;}
    delete root.dataset.scrollMaskProgress;
  }
  function measure(){
    const hh=Math.ceil(header.getBoundingClientRect().height),h=Math.max(1,innerHeight-hh);
    root.style.setProperty('--onepage-header',hh+'px');root.style.setProperty('--onepage-stage',h+'px');
    // One viewport plus a 46% runway: a deliberately longer, slow scroll scrub.
    root.style.setProperty('--onepage-runway',Math.round(h*(root.dataset.motion==='subtle'?.2:.46))+'px');
    if(enabled())root.dataset.onepageMotion='on';else{delete root.dataset.onepageMotion;reset();skip=null;}
  }
  function paint(p,width,height){
    const unit=height/bands.length;mask.setAttribute('width',String(width));mask.setAttribute('height',String(height));
    bands.forEach((rect,i)=>{
      // Bottom-to-top stagger; increasing/decreasing native scroll gives the exact reverse.
      const rank=bands.length-1-i,local=clamp((p-rank*.48/(bands.length-1))/.52),eased=local*local*(3-2*local),h=eased*unit;
      rect.setAttribute('width',String(width));rect.setAttribute('height',String(h+(local===1?.75:0)));rect.setAttribute('y',String((i+.5)*unit-h/2-(local===1?.375:0)));
    });
    root.dataset.scrollMaskProgress=p.toFixed(3);
  }
  function locate(){
    const y=window.scrollY,hh=header.getBoundingClientRect().height,view=Math.max(1,innerHeight-hh),list=sections();
    // main is the offset parent. offsetTop/Height do not include our visual transform.
    const origin=main.getBoundingClientRect().top+y;
    for(let i=1;i<list.length;i++){
      const outgoing=list[i-1],incoming=list[i],bottom=origin+outgoing.offsetTop+outgoing.offsetHeight,top=origin+incoming.offsetTop;
      const start=bottom-innerHeight,end=top-hh;
      if(y>start+.5&&y<end-.5&&end>start){return {outgoing,incoming,start,end,y,view,width:incoming.offsetWidth};}
    }
    return null;
  }
  function render(){
    frame=0;
    if(root.dataset.onepageMotion!=='on'||document.hidden||root.dataset.languageMotion){reset();return;}
    const pair=locate();
    if(!pair){if(activePair)reset();skip=null;return;}
    if(skip===pair.incoming)return;
    if(skip)skip=null;
    const {outgoing,incoming,start,end,y,view,width}=pair;
    const changed=!activePair||activePair.incoming!==incoming;
    if(changed){reset();activePair=pair;outgoing.classList.add('onepage-outgoing');incoming.classList.add('onepage-incoming');}
    outgoing.style.setProperty('--onepage-shift',(y-start)+'px');incoming.style.setProperty('--onepage-shift',(y-end)+'px');
    paint(clamp((y-start)/(end-start)),width,view);
    if(changed){const token=revision;rasterHeading(outgoing,token);rasterHeading(incoming,token);}
  }
  function queue(){if(!frame)frame=requestAnimationFrame(render);}
  function remeasure(){reset();skip=null;measure();queue();}
  window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',remeasure,{passive:true});
  window.addEventListener('pageshow',remeasure);document.addEventListener('israbyte:appearance',remeasure);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else queue();});
  reduced.addEventListener?.('change',remeasure);forced.addEventListener?.('change',remeasure);
  new MutationObserver(()=>{reset();queue();}).observe(root,{attributes:true,attributeFilter:['lang','dir','data-language-motion']});
  if('ResizeObserver' in window)new ResizeObserver(()=>{remeasure();}).observe(header);
  // No wheel/touch interception, artificial navigation, section hiding, or page reloads.
  // Keyboard focus is always allowed to expose the semantic element in its real layout.
  document.addEventListener('focusin',e=>{
    if(!activePair||!main.contains(e.target))return;
    const section=e.target.closest('main > section');if(section!==activePair.incoming&&section!==activePair.outgoing)return;
    skip=activePair.incoming;reset();
    const r=e.target.getBoundingClientRect();if(r.top<header.getBoundingClientRect().bottom||r.bottom>innerHeight)e.target.scrollIntoView({block:'center',behavior:'instant'});
  });
  measure();queue();document.fonts?.ready.then(()=>{reset();queue();});
})();
