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
document.addEventListener('depth:scene',()=>{setPhase(1);aim(0,0)});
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
