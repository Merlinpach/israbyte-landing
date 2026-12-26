'use strict';
(()=>{
const root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const image=(file,cls='')=>{const i=document.createElement('img');
 i.alt='';i.decoding='async';i.className=cls;i.src='/assets/depth/'+file+'.webp';return i};
function adaptiveBackground(){
 const i=document.createElement('img');i.alt='';i.decoding='async';i.className='depth-base';
 const compare=new URLSearchParams(location.search).get('b2b-bg');
 if(compare==='adaptive'){i.src='/assets/depth/02-deep-background-mobile.webp';return i;}
 if(compare!=='original'){
  i.sizes='(max-width: 640px) 110vw, 1600px';
  i.srcset='/assets/depth/02-deep-background-mobile.webp 1120w, /assets/depth/02-deep-background.webp 1600w';
 }
 i.src='/assets/depth/02-deep-background.webp';return i;
}
// A source-sized SVG is a dimming matte, never a second light fixture.
const SVG_NS='http://www.w3.org/2000/svg';
function svgNode(name,attrs={}){
 const el=document.createElementNS(SVG_NS,name);
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));
 return el;
}
let matteId=0;
function matte(w,h,cls){
 const el=svgNode('svg',{viewBox:'0 0 '+w+' '+h,preserveAspectRatio:'xMidYMid slice',class:cls,'aria-hidden':'true',focusable:'false'});
 const defs=svgNode('defs');el.append(defs);
 const prefix='depth-matte-'+(++matteId)+'-';
 function ellipse(x,y,rx,ry,color,strength,name,soft=.55){
  const id=prefix+name,gradient=svgNode('radialGradient',{id});
  for(const [offset,opacity] of [[0,strength],[soft,strength],[1,0]])gradient.append(svgNode('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
  defs.append(gradient);return svgNode('ellipse',{cx:x,cy:y,rx,ry,fill:'url(#'+id+')'});
 }
 return {el,ellipse};
}
function serverMatte(){
 const {el,ellipse}=matte(1600,900,'depth-registered b2b-matte');
 // These are the existing lamps in the supplied 1600x900 base. The matte
 // reduces their luminance, then uncovers the original registered pixels.
 const lamps=[[720,126,118,37],[722,248,82,27],[722,310,63,19],[722,351,47,14],[722,379,38,12],[722,400,30,11],[722,419,26,10],[722,434,23,10],[722,446,21,10]];
 lamps.forEach(([x,y,rx,ry],index)=>{
  const zone=svgNode('g',{class:'b2b-dimmer','data-light-zone':index});
  zone.style.setProperty('--light-delay',(index*170)+'ms');
  zone.append(ellipse(x,y,rx,ry,'#02070d',.85,'lamp-'+index,.59));
  el.append(zone);
 });
 const floor=svgNode('g',{class:'b2b-dimmer b2b-floor-dimmer'});
 floor.style.setProperty('--light-delay','420ms');
 floor.append(ellipse(720,690,115,260,'#02070d',.57,'floor',.30));el.append(floor);
 // Fine contact shading just behind the supplied independent rack plates.
 const depth=svgNode('g',{class:'b2b-contact'});
 depth.append(ellipse(309,484,43,300,'#02060a',.40,'left-shadow',.19),
              ellipse(1184,459,42,361,'#02060a',.48,'right-shadow',.20),
              ellipse(1045,436,26,295,'#69c9f2',.08,'rim',.12),
              ellipse(1054,781,52,49,'#5ab8ef',.13,'rim-floor',.14));
 el.append(depth);return el;
}
function hardwareMatte(){
 const {el,ellipse}=matte(1100,619,'depth-registered hardware-matte');
 // Inside the monitor's existing bezel; no second image or moved object.
 el.append(svgNode('rect',{class:'hardware-screen-dimmer',x:374,y:97,width:522,height:246,rx:1,fill:'#010509'}));
 const led=svgNode('g',{class:'hardware-power-led'});
 led.append(ellipse(117,438,8,8,'#45caff',.48,'indicator',.08),svgNode('circle',{cx:117,cy:438,r:1.7,fill:'#a4e5ff'}));el.append(led);
 return el;
}
const stage=(cls='')=>{const d=document.createElement('div');d.className='depth-stage '+cls;d.setAttribute('aria-hidden','true');return d};
function readyImage(img){
 if(typeof img.decode==='function')return img.decode().then(()=>{if(!img.naturalWidth)throw new Error('Missing layer')});
 return new Promise((resolve,reject)=>{if(img.complete){img.naturalWidth?resolve():reject(new Error('Missing layer'));return;}img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true})});
}
const forced=matchMedia('(forced-colors: active)');
const localEnabled=()=>!reduced.matches&&!forced.matches&&!['off','subtle'].includes(root.dataset.motion)&&!root.hasAttribute('data-depth-off');
const light=window.IsrabyteLocalLight({enabled:localEnabled,schedule:requestAnimationFrame.bind(window),cancel:cancelAnimationFrame.bind(window)});
root.setAttribute('data-local-light-controller','');
const servicesSection=document.getElementById('services');
function syncLocalLight(){
 // Incoming is already visible during the 1580ms assembly. Start before
 // its first paint, not when chapter-current is committed at the end.
 const visible=servicesSection&&!servicesSection.hidden&&(root.dataset.chapterDeck!=='on'||servicesSection.matches('.chapter-current,.chapter-incoming'));
 const n=visible?[1,2].find(n=>!document.getElementById('service-panel-'+n)?.hidden):null;
 if(n&&root.hasAttribute('data-phone-layout')&&viewObserver){
  const rect=document.querySelector('#service-panel-'+n+' .service-art').getBoundingClientRect();
  if(rect.bottom<=60||rect.top>=innerHeight||!rect.height){light.select(null);return;}
 }
 light.select(n??null);
}
// On phones, wait until the actual art enters the viewport, not its heading.
const viewObserver='IntersectionObserver' in window?new IntersectionObserver(()=>{
 if(root.hasAttribute('data-phone-layout'))syncLocalLight();
},{rootMargin:'-60px 0px 0px 0px'}):null;
servicesSection?.querySelectorAll('.service-art').forEach(art=>viewObserver?.observe(art));
if(servicesSection)new MutationObserver(syncLocalLight).observe(servicesSection,{attributes:true,attributeFilter:['class','hidden']});
// The poster is the same take, with identical framing. No video request is
// made for a hidden tab or for visitors who prefer reduced motion.
function mountRepair(container){
 const video=document.createElement('video');
 video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;
 video.preload='none';video.disablePictureInPicture=true;
 video.setAttribute('aria-hidden','true');
 container.classList.add('depth-repair');container.append(video);
 if(!('IntersectionObserver' in window))return;
 let visible=false,requested=false,revision=0;
 const allowed=()=>visible&&localEnabled()&&!document.hidden&&!container.closest('[hidden]');
 const stop=()=>{
  requested=false;revision++;
  video.pause();video.classList.remove('playing');
 };
 function sync(){
  if(!allowed()){stop();return;}
  if(requested)return;
  if(!video.children.length){
   for(const [extension,type] of [['mp4','video/mp4'],['webm','video/webm']]){
    const source=document.createElement('source');
    source.type=type;source.src='/assets/depth/04-repair.'+extension;
    video.append(source);
   }
   // Start resource selection only after both formats are attached. In
   // WebKit a dynamic <source> can otherwise remain at HAVE_NOTHING.
   video.preload='auto';
   video.load();
  }
  requested=true;
  const token=++revision;
  video.play().catch(()=>{if(revision===token)stop();});
 }
 video.addEventListener('playing',()=>{
  if(allowed()&&requested)video.classList.add('playing');else stop();
 });
 video.addEventListener('error',stop);
 const observer=new IntersectionObserver(entries=>{
  const entry=entries[entries.length-1];
  visible=entry.isIntersecting&&entry.intersectionRatio>=.08;
  sync();
 },{rootMargin:'-60px 0px 0px 0px',threshold:[0,.08]});
 observer.observe(container);
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('israbyte:appearance',sync);
 document.addEventListener('israbyte:service-tab',sync);
 reduced.addEventListener('change',sync);forced.addEventListener('change',sync);
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',sync);
}
function graphics(n,files){
 for(const [index,art] of [...document.querySelectorAll('#service-panel-'+n+' .service-art, [data-depth-art="'+n+'"]')].entries()){
  const s=stage('depth-composite');for(const f of files)s.append(f.cloneNode(true));
  const local=art.closest('#service-panel-'+n)&&n<=2;
  if(local){
   s.classList.add(n===1?'depth-b2b':'depth-hardware');
   light.register(n,state=>{
    // Capture the viewing lead once for each visit. Never derive it from a
    // live chapter class in CSS: removing chapter-incoming must not seek or
    // restart the animation midway through an otherwise visible scene.
    if(state==='running')s.style.setProperty('--light-lead',servicesSection?.matches('.chapter-incoming')?'1300ms':'650ms');
    s.dataset.lightState=state;art.toggleAttribute('data-light-static',state==='lit');
   });
   if(n===1){
    
    // Do not paint a second ceiling/floor light image on the same scene.
    s.querySelectorAll('.depth-light').forEach(el=>el.remove());
    s.insertBefore(serverMatte(),s.children[1]);
   }else s.append(hardwareMatte());
  }
  if(n===3)mountRepair(s);
  s.hidden=true;art.append(s);
  let timeout;
  const decoded=Promise.all([...s.querySelectorAll('img')].map(readyImage));
  // A missing/stalled image must not leave a dim placeholder indefinitely,
  // and a late response must never switch a lit fallback back to darkness.
  const ready=local?Promise.race([decoded,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Layer timeout')),8000)})]):decoded;
  ready.then(()=>{
   clearTimeout(timeout);
   if(local){syncLocalLight();light.ready(n);}
   s.dataset.layersReady='true';s.hidden=false;art.querySelector('.service-default-photo')?.classList.add('depth-replaced');
  }).catch(()=>{
   clearTimeout(timeout);s.remove();
   if(local)art.setAttribute('data-light-fallback','');
  });
 }
}
function plane(dx,dy,files){const d=document.createElement('div');d.className='depth-plane';d.style.setProperty('--depth-dx',dx+'px');d.style.setProperty('--depth-dy',dy+'px');for(const f of files)d.append(f);return d}
const led=(name,z)=>{const i=image('02-led-'+name,'depth-led');i.dataset.zone=z;return i};
graphics(3,[image('04-repair','depth-foreground')]);
// Keep the original standalone desktop stills for the two other services.
if(document.body.dataset.servicePage&&!root.hasAttribute('data-phone-layout'))return;
graphics(1,[adaptiveBackground(),plane(-2,-1,[led('far','0'),image('02-ceiling-light','depth-light'),image('02-floor-reflection','depth-light')]),plane(3,2,[image('02-midground-left'),led('mid-left','1')]),plane(5,3,[image('02-midground-right'),led('mid-right','2')]),plane(8,4,[image('02-foreground'),led('near','3')])]);
graphics(2,[image('03-background','depth-base'),image('03-shadow','depth-shadow'),image('03-foreground','depth-foreground')]);

for(const [selector,files] of [['#home',[['01-glint','depth-home-glint'],['01-rim-specular','depth-home-rim'],['01-signal-trace','depth-home-signal']]],['#plans',[['05-signal','']]],['#quote',[['06-reflection','']]],['#contact .cta-box',[['07-cta-glint','']]]]){
 const node=document.querySelector(selector);if(!node)continue;const layer=stage('depth-scene-light');for(const [f,c] of files)layer.append(image(f,c));node.prepend(layer);
}
const home=document.getElementById('home');const plate=document.createElement('div');plate.className='depth-home-plate';plate.setAttribute('aria-hidden','true');home?.prepend(plate);const g=document.createElement('div');g.className='depth-brandglint';g.setAttribute('aria-hidden','true');home?.querySelector('.hero-brand-stage')?.prepend(g);
const leds=[...document.querySelectorAll('.depth-led')];
let px=0,py=0,goalX=0,goalY=0,frame=0,progress=1,replay=0,manual=false,off=false;
const clamp=n=>Math.max(0,Math.min(1,n));
const motionAllowed=()=>!off&&!reduced.matches&&root.dataset.motion!=='off';
const assembling=()=>root.hasAttribute('data-chapter-motion');
function setPhase(p){progress=clamp(p);root.style.setProperty('--depth-light',String(.25+progress*.75));leds.forEach(e=>{const n=+e.dataset.zone;const illum=.12+.88*clamp((progress-n*.17)/.42);e.style.setProperty('--zone',illum.toFixed(3))});}
function tick(){frame=0;if(!motionAllowed())return;px+=(goalX-px)*.12;py+=(goalY-py)*.12;root.style.setProperty('--depth-x',px.toFixed(3));root.style.setProperty('--depth-y',py.toFixed(3));if(Math.abs(goalX-px)+Math.abs(goalY-py)>.008)frame=requestAnimationFrame(tick);}
function aim(x,y){if(!motionAllowed())return;goalX=x;goalY=y;if(!frame)frame=requestAnimationFrame(tick);}
document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||assembling())return;aim((e.clientX/innerWidth-.5)*2,(e.clientY/innerHeight-.5)*2)},{passive:true});
document.addEventListener('pointerleave',()=>aim(0,0),{passive:true});
const scrollPositions=new WeakMap();
document.querySelector('main')?.addEventListener('scroll',e=>{
 const scene=e.target;if(!scene.matches?.('.chapter-current')||manual||assembling()||!motionAllowed())return;
 const y=scene.scrollTop,max=Math.max(1,scene.scrollHeight-scene.clientHeight),prev=scrollPositions.get(scene)??y;
 scrollPositions.set(scene,y);setPhase(.45+.55*clamp(y/max));aim(goalX,Math.max(-1,Math.min(1,(y-prev)/45)));
},{capture:true,passive:true});
document.addEventListener('depth:scene',()=>{setPhase(1);aim(0,0);syncLocalLight()});
document.addEventListener('israbyte:service-tab',syncLocalLight);
const settleIfDisabled=()=>{if(!localEnabled())light.settle();};
reduced.addEventListener?.('change',settleIfDisabled);
forced.addEventListener?.('change',settleIfDisabled);
document.addEventListener('israbyte:appearance',settleIfDisabled);
document.addEventListener('visibilitychange',()=>{if(document.hidden)light.settle();});
servicesSection?.addEventListener('animationend',e=>{
 if(e.target.classList.contains('b2b-floor-dimmer')&&e.animationName==='registered-light-unshade')light.finish(1);
 if(e.target.classList.contains('hardware-power-led')&&e.animationName==='registered-indicator-on')light.finish(2);
});
syncLocalLight();
// The tab controller marks an entering service as switching. Retire that
// class after its existing composite reveal so a later chapter visit does
// not replay a stale tab animation (without another timer).
document.getElementById('services')?.addEventListener('animationend',e=>{
 if(e.animationName==='depth-reveal')e.target.closest('.service-panel')?.classList.remove('is-switching');
});
function replayScene(){cancelAnimationFrame(replay);if(!motionAllowed()){setPhase(1);return;}manual=true;let start;function run(t){if(start===undefined)start=t;const p=clamp((t-start)/1450);setPhase(p);aim(Math.sin(p*Math.PI)*.56,Math.sin(p*Math.PI)*.32);if(p<1)replay=requestAnimationFrame(run);else{manual=false;aim(0,0)}}replay=requestAnimationFrame(run);}
// The first-frame welcome light must relinquish control if a visitor navigates
// before it has finished. Chapter progress remains the only assembly clock.
new MutationObserver(()=>{
 if(root.dataset.chapterMotion===undefined)return;
 if(manual){cancelAnimationFrame(replay);manual=false;}
 if(goalX||goalY)aim(0,0);
 const p=+root.dataset.chapterMotion;
 if(motionAllowed()&&Number.isFinite(p))setPhase(p);
}).observe(root,{attributes:true,attributeFilter:['data-chapter-motion']});
setPhase(1);replayScene();
})();
