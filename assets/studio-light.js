/* Three parallel tracks echo the registered monogram. Each trace lives on
   its own backdrop, below interactive elements and outside the tab order. */
'use strict';
(() => {
  const ns='http://www.w3.org/2000/svg';
  const svgNode=(kind,attrs)=>{
    const node=document.createElementNS(ns,kind);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    return node;
  };
  // The compact paths avoid the keyboard and the stacked controls. RTL
  // reflects only the artwork, leaving text and the owner's mark upright.
  const scenes=[
    {
      target:'#quote',height:620,tilt:1,
      path:'M-10 563 H411 Q634 563 634 358 V223 Q634 48 822 48 H1210',
      accent:'M-10 532 H350 Q470 532 493 478 M680 -5 V33 Q680 92 603 92 H484',
      compact:'M-5 11 H334 Q387 11 387 74 V546 Q387 608 334 608 H-5'
    },
    {
      target:'#contact .studio-contact',height:300,tilt:-1,
      path:'M217 -15 Q240 25 332 25 H532 Q650 25 650 134 V164 Q650 271 771 271 H1210',
      accent:'M490 -10 Q490 6 541 6 Q680 6 680 109 M621 222 Q633 295 771 295 H903',
      compact:'M278 -5 Q278 7 348 7 H1034 Q1156 7 1156 45 V248 Q1156 294 1018 294 H-10'
    }
  ];
  const compact=matchMedia('(max-width:960px)');
  const watcher='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    for(const entry of entries){
      entry.target.closest('section').classList.toggle('light-visible',entry.isIntersecting);
    }
  }):null;
  // All three strokes end at the same point on a normalized path.
  function signal(shape,attrs,variant){
    const group=svgNode('g',{class:'running-light '+variant});
    for(const part of ['glow','trail','head']){
      group.append(svgNode(shape,{...attrs,pathLength:100,class:'ray-'+part}));
    }
    return group;
  }
  for(const scene of scenes){
    const host=document.querySelector(scene.target);
    if(!host)continue;
    const group=host.closest('section');
    const layer=svgNode('svg',{class:'studio-light','aria-hidden':'true',focusable:'false',
      viewBox:'0 0 1200 '+scene.height,preserveAspectRatio:'none',fill:'none','stroke-linecap':'round'});
    layer.append(svgNode('path',{class:'studio-fine',d:scene.accent}));
    const tracks=['studio-rail','studio-rail','studio-guide'];
    const request=scene.target==='#quote';
    if(!request)tracks.push('studio-pulse studio-bloom','studio-pulse studio-tail','studio-pulse studio-core');
    const lights=request?['outer','inner','center'].map(kind=>signal('path',{},kind)):[];
    const paths=tracks.map(name=>svgNode('path',{class:name,pathLength:100}));
    function fit(){
      const narrow=request&&compact.matches;
      if(request)layer.setAttribute('viewBox','0 0 '+(narrow?400:1200)+' '+scene.height);
      const d=compact.matches?scene.compact:scene.path;
      for(const p of paths)p.setAttribute('d',d);
      // Translate each outer conductor toward its own side of the bend.
      const gap=narrow?5:compact.matches?12:9,sign=scene.tilt;
      paths[0].setAttribute('transform','translate('+gap+' '+sign*gap+')');
      paths[1].setAttribute('transform','translate('+-gap+' '+-sign*gap+')');
      lights.forEach((light,i)=>{
        light.setAttribute('transform',paths[i].getAttribute('transform')||'translate(0 0)');
        for(const beam of light.children)beam.setAttribute('d',d);
      });
    }
    fit();
    compact.addEventListener('change',fit);
    layer.append(...paths,...lights);
    host.append(layer);
    group.classList.add('light-ready');
    watcher?.observe(host);
  }

  // Same viewBox and meet alignment as the coverage.svg background.
  const map=document.querySelector('#sla .coverage-art');
  if(map){
    const overlay=svgNode('svg',{class:'network-flow',viewBox:'0 0 500 480',fill:'none','aria-hidden':'true',focusable:'false'});
    const routes=[
      'M288 90 253 110 222 180 270 211 211 267 245 392',
      'M245 392Q368 318 270 211L253 110',
      'M222 180Q406 157 288 90',
      'M253 110Q93 151 211 267L222 180'
    ];
    routes.forEach((d,i)=>{
      const track=svgNode('g',{class:'network-track'});
      track.style.setProperty('--phase',[-2.1,-5.6,-.3,-3.9][i]+'s');
      for(const name of ['aura','tail','tip']){
        track.append(svgNode('path',{d,pathLength:100,class:'beam-'+name}));
      }
      overlay.append(track);
    });
    for(const [cx,cy,delay] of [[288,90,0],[253,110,1],[222,180,2],[270,211,3],[211,267,4],[245,392,5]]){
      const ring=svgNode('circle',{cx,cy,r:9,class:'network-ring'});
      ring.style.setProperty('--phase',(-delay*.76)+'s');
      overlay.append(ring,svgNode('circle',{cx,cy,r:3.6,fill:'white'}));
    }
    map.append(overlay);
    watcher?.observe(map);
  }
  const plans=document.querySelector('#plans .grid-3');
  if(plans){
    for(const card of plans.querySelectorAll('.plan-card')){
      // A percentage rect follows the actual card size, including translated text.
      const frame=svgNode('svg',{class:'plan-flow','aria-hidden':'true',focusable:'false',fill:'none'});
      frame.append(signal('rect',{width:'100%',height:'100%'},'perimeter'));
      card.append(frame);
    }
    watcher?.observe(plans);
  }

  // Draw at CSS pixel scale so that the bends and tips stay round on phones.
  const bluePanels=document.querySelectorAll('main > :is(#services,#sla,.detail-process,.detail-related)');
  if(bluePanels.length && 'ResizeObserver' in window){
    const resize=new ResizeObserver(entries=>{
      for(const {target:panel} of entries){
        const w=panel.clientWidth,h=panel.clientHeight;
        if(!w||!h)continue;
        const layer=panel.querySelector(':scope > .blue-route');
        const narrow=w<760;
        const inset=narrow?6:13,gap=narrow?5:7;
        const elbow=narrow?14:32;
        const right=w-inset, bottom=h-inset;
        const turn=Math.round(w*(panel.id==='sla' ? .42 : .65));
        const rise=narrow?5:11;
        layer.replaceChildren();
        for(const offset of [0,gap]){
          const x=right-offset,y=bottom-offset,r=elbow-offset;
          const d='M-5 '+y+' H'+(turn-24)+' c24 0 24 -'+rise+' 48 -'+rise+
            ' H'+(x-r)+' q'+r+' 0 '+r+' -'+r+' V'+(inset+offset+r)+
            ' q0 -'+r+' -'+r+' -'+r+' H-5';
          layer.append(svgNode('path',{class:'blue-guide',d}),
            signal('path',{d},offset?'secondary':'primary'));
          if(!offset)layer.append(svgNode('circle',{class:'blue-node',cx:turn-24,cy:y,r:3}));
        }
      }
    });
    for(const panel of bluePanels){
      panel.classList.add('blue-panel');
      panel.append(svgNode('svg',{class:'blue-route','aria-hidden':'true',focusable:'false'}));
      resize.observe(panel);
      if(panel.id!=='sla')watcher?.observe(panel);
    }
  }
})();
