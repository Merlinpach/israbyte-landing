'use strict';
(()=>{
const root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const image=(file,cls='')=>{const i=document.createElement('img');i.src='/assets/depth/'+file+'.webp';i.alt='';i.decoding='async';i.className=cls;return i};
const stage=(cls='')=>{const d=document.createElement('div');d.className='depth-stage '+cls;d.setAttribute('aria-hidden','true');return d};
function readyImage(img){
 if(typeof img.decode==='function')return img.decode().then(()=>{if(!img.naturalWidth)throw new Error('Missing layer')});
 return new Promise((resolve,reject)=>{if(img.complete){img.naturalWidth?resolve():reject(new Error('Missing layer'));return;}img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true})});
}
function graphics(n,files){
 for(const [index,art] of [...document.querySelectorAll('#service-panel-'+n+' .service-art, [data-depth-art="'+n+'"]')].entries()){
  const s=stage('depth-composite');for(const f of files)s.append(index===0?f:f.cloneNode(true));
  s.hidden=true;art.append(s);
  Promise.all([...s.querySelectorAll('img')].map(readyImage)).then(()=>{s.hidden=false;art.querySelector('.service-default-photo')?.classList.add('depth-replaced')}).catch(()=>{s.remove()});
 }
}
function plane(dx,dy,files){const d=document.createElement('div');d.className='depth-plane';d.style.setProperty('--depth-dx',dx+'px');d.style.setProperty('--depth-dy',dy+'px');for(const f of files)d.append(f);return d}
const led=(name,z)=>{const i=image('02-led-'+name,'depth-led');i.dataset.zone=z;return i};
graphics(1,[image('02-deep-background','depth-base'),plane(-2,-1,[led('far','0'),image('02-ceiling-light','depth-light'),image('02-floor-reflection','depth-light')]),plane(3,2,[image('02-midground-left'),led('mid-left','1')]),plane(5,3,[image('02-midground-right'),led('mid-right','2')]),plane(8,4,[image('02-foreground'),led('near','3')])]);
graphics(2,[image('03-background','depth-base'),image('03-shadow','depth-shadow'),image('03-foreground','depth-foreground')]);
graphics(3,[image('04-background','depth-base'),image('04-foreground','depth-foreground')]);
for(const [selector,files] of [['#home',[['01-glint','depth-home-glint'],['01-rim-specular','depth-home-rim'],['01-signal-trace','depth-home-signal']]],['#plans',[['05-signal','']]],['#quote',[['06-reflection','']]],['#contact .cta-box',[['07-cta-glint','']]]]){
 const node=document.querySelector(selector);if(!node)continue;const layer=stage('depth-scene-light');for(const [f,c] of files)layer.append(image(f,c));node.prepend(layer);
}
const home=document.getElementById('home');const plate=document.createElement('div');plate.className='depth-home-plate';plate.setAttribute('aria-hidden','true');home?.prepend(plate);const g=document.createElement('div');g.className='depth-brandglint';g.setAttribute('aria-hidden','true');home?.querySelector('.hero-brand-stage')?.prepend(g);
// Chapter composition owns the camera and light clock while a transition is active.
const forcedColors=matchMedia('(forced-colors: active)');
const leds=[...document.querySelectorAll('.depth-led')],ledGroups=new WeakMap();
const servicePanels=[...document.querySelectorAll('#services .service-panel')];
const animatedScenes=new Set();
let px=0,py=0,goalX=0,goalY=0,frame=0,replay=0,manual=false,wasAssembling=false,motionScene=null;
const clamp=n=>Math.max(0,Math.min(1,n));
const motionAllowed=()=>!reduced.matches&&!forcedColors.matches&&root.dataset.motion!=='off'&&!root.hasAttribute('data-depth-off');
const assembling=()=>root.hasAttribute('data-chapter-motion');
const currentScene=()=>document.querySelector('.chapter-current')||root;
function scopeLeds(scene){
 if(scene===root)return leds;
 if(!ledGroups.has(scene))ledGroups.set(scene,[...scene.querySelectorAll('.depth-led')]);
 return ledGroups.get(scene);
}
function setPhase(p,scene=currentScene()){
 const progress=clamp(p),light=(.25+progress*.75).toFixed(4);
 if(scene.style.getPropertyValue('--depth-light')!==light)scene.style.setProperty('--depth-light',light);
 if(scene!==root)animatedScenes.add(scene);
 for(const e of scopeLeds(scene)){
  const n=+e.dataset.zone,illum=(.12+.88*clamp((progress-n*.17)/.42)).toFixed(3);
  if(e.style.getPropertyValue('--zone')!==illum)e.style.setProperty('--zone',illum);
 }
}
function restoreLights(){
 // Remove per-scene overrides only once the stage has committed/restored, never
 // while outgoing content is still visible. Root stays at full rest illumination.
 for(const scene of animatedScenes){
  setPhase(1,scene);scene.style.removeProperty('--depth-light');
 }
 animatedScenes.clear();
}
function snapParallax(){
 cancelAnimationFrame(frame);frame=0;px=py=goalX=goalY=0;
 root.style.setProperty('--depth-x','0');root.style.setProperty('--depth-y','0');
}
function tick(){
 frame=0;if(!motionAllowed()||assembling())return;
 px+=(goalX-px)*.12;py+=(goalY-py)*.12;
 if(Math.abs(goalX-px)+Math.abs(goalY-py)<=.008){px=goalX;py=goalY;}
 root.style.setProperty('--depth-x',px.toFixed(3));root.style.setProperty('--depth-y',py.toFixed(3));
 if(px!==goalX||py!==goalY)frame=requestAnimationFrame(tick);
}
function aim(x,y){if(!motionAllowed()||assembling())return;goalX=x;goalY=y;if(!frame)frame=requestAnimationFrame(tick);}
function stopReplay(){cancelAnimationFrame(replay);replay=0;manual=false;}
function clearTabSwitches(){for(const panel of servicePanels)panel.classList.remove('is-switching');}
document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||assembling())return;aim((e.clientX/innerWidth-.5)*2,(e.clientY/innerHeight-.5)*2)},{passive:true});
document.addEventListener('pointerleave',()=>aim(0,0),{passive:true});
const scrollPositions=new WeakMap();
document.querySelector('main')?.addEventListener('scroll',e=>{
 const scene=e.target;if(!scene.matches?.('.chapter-current')||manual||assembling()||!motionAllowed())return;
 const y=scene.scrollTop,max=Math.max(1,scene.scrollHeight-scene.clientHeight),prev=scrollPositions.get(scene)??y;
 scrollPositions.set(scene,y);setPhase(.45+.55*clamp(y/max),scene);aim(goalX,Math.max(-1,Math.min(1,(y-prev)/45)));
},{capture:true,passive:true});
document.addEventListener('depth:scene',()=>{
 stopReplay();snapParallax();clearTabSwitches();restoreLights();setPhase(1,currentScene());
});
document.addEventListener('depth:idle',()=>{if(!assembling())restoreLights();});
// Service tabs retain their own shorter reveal only while outside a chapter
// transition. A class set by a previously scheduled tab frame cannot restart it
// inside an entering/leaving scene, and no hidden panel keeps the old animation.
document.getElementById('services')?.addEventListener('animationend',e=>{
 if(e.animationName==='depth-reveal')e.target.closest('.service-panel')?.classList.remove('is-switching');
});
const tabObserver=new MutationObserver(records=>{
 if(!assembling())return;
 for(const {target} of records)if(target.classList.contains('is-switching'))target.classList.remove('is-switching');
});
for(const panel of servicePanels)tabObserver.observe(panel,{attributes:true,attributeFilter:['class']});
function replayScene(){
 stopReplay();if(!motionAllowed()||assembling()){setPhase(1,currentScene());return;}
 manual=true;let start;
 function run(t){
  replay=0;if(!motionAllowed()||assembling()){stopReplay();return;}
  if(start===undefined)start=t;
  const p=clamp((t-start)/1450);
  setPhase(p,currentScene());aim(Math.sin(p*Math.PI)*.56,Math.sin(p*Math.PI)*.32);
  if(p<1)replay=requestAnimationFrame(run);else{manual=false;snapParallax();restoreLights();}
 }
 replay=requestAnimationFrame(run);
}
function onChapterMotion(){
 if(!assembling()){
  if(wasAssembling){wasAssembling=false;motionScene=null;snapParallax();restoreLights();}
  return;
 }
 const incoming=document.querySelector('.chapter-incoming');
 if(!wasAssembling||incoming!==motionScene){
  stopReplay();snapParallax();clearTabSwitches();
  wasAssembling=true;motionScene=incoming;
 }
 const p=+root.dataset.chapterMotion;
 // Only paint the incoming layer stack. The outgoing one keeps its last local
 // light state, and a reverse timeline simply rewinds the very same LED phase.
 if(incoming&&motionAllowed()&&Number.isFinite(p))setPhase(p,incoming);
}
new MutationObserver(onChapterMotion).observe(root,{attributes:true,attributeFilter:['data-chapter-motion']});
function applyMotionPreference(){
 if(motionAllowed())return;
 stopReplay();snapParallax();restoreLights();setPhase(1,root);
}
document.addEventListener('israbyte:appearance',applyMotionPreference);
reduced.addEventListener?.('change',applyMotionPreference);
forcedColors.addEventListener?.('change',applyMotionPreference);
// Initialise once. A direct hash entry may already have begun inside the
// preceding chapter-deck script; honour its progress before the first paint.
setPhase(1,root);
if(assembling())onChapterMotion();else replayScene();
})();
