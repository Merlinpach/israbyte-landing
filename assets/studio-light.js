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
      compact:'M-10 10 H1007 Q1160 10 1160 79 V538 Q1160 608 964 608 H-10'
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
  for(const scene of scenes){
    const host=document.querySelector(scene.target);
    if(!host)continue;
    const group=host.closest('section');
    const layer=svgNode('svg',{class:'studio-light','aria-hidden':'true',focusable:'false',
      viewBox:'0 0 1200 '+scene.height,preserveAspectRatio:'none',fill:'none','stroke-linecap':'round'});
    layer.append(svgNode('path',{class:'studio-fine',d:scene.accent}));
    const tracks=['studio-rail','studio-rail','studio-guide','studio-pulse studio-bloom','studio-pulse studio-tail','studio-pulse studio-core'];
    const paths=tracks.map(name=>svgNode('path',{class:name,pathLength:100}));
    function fit(){
      const d=compact.matches?scene.compact:scene.path;
      for(const p of paths)p.setAttribute('d',d);
      // Translate each outer conductor toward its own side of the bend.
      const gap=compact.matches?12:9,sign=scene.tilt;
      paths[0].setAttribute('transform','translate('+gap+' '+sign*gap+')');
      paths[1].setAttribute('transform','translate('+-gap+' '+-sign*gap+')');
    }
    fit();
    compact.addEventListener('change',fit);
    layer.append(...paths);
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
  if(plans)watcher?.observe(plans);
})();
