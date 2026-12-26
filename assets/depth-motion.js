'use strict';
(()=>{
if(typeof module==='object'&&module.exports){module.exports={tubeDip,ballastSamples};return;}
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
 // Lamp 8 is the final tube at the corridor's vanishing point. Attenuate
 // its own pool and thin reflected stripe, not adjacent fixtures or racks.
 const falloff=svgNode('g',{class:'lamp-spill-dimmer',opacity:0});
 falloff.append(ellipse(722,461,67,47,'#00152c',.57,'last-halo',.08),
                ellipse(720,566,33,85,'#001a38',.65,'last-reflection',.09));
 el.append(falloff);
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
 // All four passes use the original photograph's coordinates. Reveal the
 // power lens first, then the LCD and finally its reflection on the desk.
 el.append(svgNode('rect',{class:'hardware-screen-dimmer',x:374,y:97,width:522,height:246,rx:1,fill:'#010509'}));
 const led=svgNode('g',{class:'hardware-power-led'});
 led.append(ellipse(117,438,11,11,'#45caff',.75,'indicator',.10),svgNode('circle',{cx:117,cy:438,r:2.6,fill:'#eafaff'}));el.append(led);
 const spill=svgNode('g',{class:'hardware-spill'});
 spill.append(ellipse(631,425,249,48,'#32aeff',.16,'stand',.1),
              ellipse(634,464,242,52,'#6ecaff',.21,'keys',.08),
              ellipse(634,510,202,8,'#5babff',.14,'key-edge',.05));
 el.append(spill);
 // The supplied white-on-black PNG is a luminance mask, so there is no
 // rectangular plate or font substitution on the monitor.
 const id='lcd-mark-'+matteId, area={x:511,y:193,width:248,height:53};
 const mask=svgNode('mask',{id,maskUnits:'userSpaceOnUse',...area});
 mask.append(svgNode('image',{href:'/assets/israbyte-brand-white.png',...area}));
 el.querySelector('defs').append(mask);
 el.append(svgNode('rect',{class:'hardware-signature',fill:'#eefaff',mask:'url(#'+id+')',...area}));
 return el;
}
const stage=(cls='')=>{const d=document.createElement('div');d.className='depth-stage '+cls;d.setAttribute('aria-hidden','true');return d};
function readyImage(img){
 // WebKit may cancel a pending decode when a responsive image changes source.
 // Only expose the completed, successfully loaded replacement layer.
 const loaded=()=>new Promise((resolve,reject)=>{
  const done=()=>{
   img.removeEventListener('load',done);img.removeEventListener('error',done);
   if(img.naturalWidth)resolve();else reject(new Error('Missing layer'));
  };
  if(img.complete)done();
  else {img.addEventListener('load',done);img.addEventListener('error',done);}
 });
 if(typeof img.decode!=='function')return loaded();
 return img.decode().catch(loaded).then(()=>{if(!img.naturalWidth)throw new Error('Missing layer')});
}
const forced=matchMedia('(forced-colors: active)');
const localEnabled=()=>!reduced.matches&&!forced.matches&&!['off','subtle'].includes(root.dataset.motion)&&!root.hasAttribute('data-depth-off');
const light=window.IsrabyteLocalLight({enabled:localEnabled,schedule:requestAnimationFrame.bind(window),cancel:cancelAnimationFrame.bind(window)});
root.setAttribute('data-local-light-controller','');
const servicesSection=document.getElementById('services');
const directArt=document.querySelector('.detail-route-art[data-depth-art]');
function syncLocalLight(){
 // Incoming is already visible during the 1580ms assembly. Start before
 // its first paint, not when chapter-current is committed at the end.
 const visible=servicesSection&&!servicesSection.hidden&&(root.dataset.chapterDeck!=='on'||servicesSection.matches('.chapter-current,.chapter-incoming'));
 // A drill-down reuses the service's live composite. Keep its identity even
 // while it travels between the two panels in the shared-art overlay.
 const detail=document.querySelector('main > [data-detail-scene].chapter-incoming')||
   (visible?null:document.querySelector('main > [data-detail-scene].chapter-current'));
 const n=+(directArt?.dataset.depthArt||detail?.querySelector('[data-depth-art]')?.dataset.depthArt||
   (visible&&[1,2].find(i=>!document.getElementById('service-panel-'+i)?.hidden)));
 if((n===1||n===2)&&root.hasAttribute('data-phone-layout')&&viewObserver){
  const rect=(directArt||document.querySelector('#service-panel-'+n+' .service-art')).getBoundingClientRect();
  if(rect.bottom<=60||rect.top>=innerHeight||!rect.height){light.select(null);return;}
  // Give the lamp run a visible lead on short displays. Do not re-arm it
  // while a small visible edge remains during a reverse scroll.
  if(Math.min(innerHeight,rect.bottom)-Math.max(60,rect.top)<rect.height*.24)return;
 }
 light.select(n===1||n===2?n:null);
}
// On phones, wait until the actual art enters the viewport, not its heading.
const viewObserver='IntersectionObserver' in window?new IntersectionObserver(()=>{
 if(root.hasAttribute('data-phone-layout'))syncLocalLight();
},{rootMargin:'-60px 0px 0px 0px',threshold:[0,.25]}):null;
servicesSection?.querySelectorAll('.service-art').forEach(art=>viewObserver?.observe(art));
if(directArt)viewObserver?.observe(directArt);
const panelObserver=new MutationObserver(syncLocalLight);
document.querySelectorAll('main > :is(#services,[data-detail-scene])').forEach(panel=>
 panelObserver.observe(panel,{attributes:true,attributeFilter:['class','hidden']}));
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
// Time in seconds. One shallow starter dip followed by an optional, shorter
// second dip. Artwork and the local Web Audio waveform use the same envelope.
function tubeDip(t,second){
 const pulse=(start,span)=>{
  const u=(t-start)/span;
  return u>0&&u<1?Math.sin(Math.PI*Math.pow(u,.72))**2:0;
 };
 return .96*pulse(.055,.196)+.77*pulse(second,.155);
}
function ballastSamples(samples,rate,second){
 // Quiet ballast hum (twice the local mains frequency), contact buzz and
 // brief relight ticks. A single finite mono buffer, no looping or network.
 const startup=second===0;
 function tick(age){return age>0&&age<.09?Math.exp(-age*65)*Math.min(1,age*800):0;}
 for(let i=0;i<samples.length;i++){
  const t=i/rate,phase=2*Math.PI*100*t;
  const dip=startup?0:tubeDip(t,second);
  const snap=startup?tick(t-.01)+.5*tick(t-.124):tick(t-.225)+.8*tick(t-second-.13);
  const hum=Math.sin(phase)+.55*Math.sin(2*phase)+.29*Math.sin(5*phase);
  const rasp=(Math.random()-.5)*2;
  const buzz=hum*(.014-.009*dip)+rasp*(.001+.009*dip)
             +snap*(.038*rasp+.025*Math.sin(phase*13.8));
  samples[i]=buzz*Math.min(1,t*62)*Math.min(1,(samples.length-1-i)/rate*4);
 }
}
function mountFluorescent(scene,overview,detail){
 if(!('IntersectionObserver' in window))return;
 const last=scene.querySelector('[data-light-zone="8"]'),spill=scene.querySelector('.lamp-spill-dimmer');
 const Audio=window.AudioContext||window.webkitAudioContext;
 const controls=[];
 const labels={
  ru:['Звук лампы','Включить звук лампы','Выключить звук лампы'],
  en:['Lamp sound','Turn lamp sound on','Turn lamp sound off'],
  he:['צליל המנורה','הפעלת צליל המנורה','השתקת צליל המנורה']
 };
 let context=null,source=null,timer=0,frame=0,visible=false,settled=false,started=false;
 let lastDip=-Infinity;
 function paint(){
  const words=labels[root.lang]||labels.he;
  for(const button of controls){
   button.hidden=!localEnabled();
   button.setAttribute('aria-label',words[0]);button.title=words[context?2:1];
   button.setAttribute('aria-pressed',String(!!context));
  }
 }
 function silence(){
  if(source){source.stop();source=null;}
 }
 function mute(){
  silence();
  if(context){context.close().catch(()=>{});context=null;}
  paint();
 }
 function onscreen(){
  return visible&&localEnabled()&&!document.hidden&&!scene.closest('[hidden],[inert]')&&
    !!scene.parentElement&&!scene.parentElement.querySelector(':scope > .service-photo');
 }
 function sound(second){
  if(!context||context.state!=='running'||!onscreen())return;
  try{
   silence();
   const rate=context.sampleRate,buffer=context.createBuffer(1,Math.round(rate*(second ? .91 : .53)),rate);
   ballastSamples(buffer.getChannelData(0),rate,second);
   const tone=context.createBufferSource();tone.buffer=buffer;tone.connect(context.destination);
   tone.onended=()=>{tone.disconnect();if(source===tone)source=null;};
   source=tone;tone.start();
  }catch{mute();}
 }
 function starter(){
  if(started||!context||!onscreen())return;
  started=true;sound(0);
 }
 async function toggle(){
  if(context){mute();return;}
  if(!localEnabled())return;
  let audio;
  try{
   audio=context=new Audio();paint();
   await audio.resume();
   if(audio!==context)return;
   if(settled&&performance.now()-lastDip>2000){clearTimeout(timer);timer=setTimeout(dip,420);}
   else if(scene.dataset.lightState==='running')starter();
   else sound(0);
  }catch{if(audio===context)mute();}
 }
 // The artwork is decorative and moves between hosts. Place the controls
 // outside its aria-hidden tree so they retain focus and a 44px hit area.
 if(Audio)for(const host of [overview,detail].filter(Boolean)){
  const button=document.createElement('button');
  button.type='button';button.className='lamp-sound';
  const icon=svgNode('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
  icon.append(svgNode('path',{d:'M3 9h4l5-4v14l-5-4H3z'}),
              svgNode('path',{class:'lamp-silent',d:'M16 10l5 5m0-5-5 5'}),
              svgNode('path',{class:'lamp-audible',d:'M16 9q3 3 0 6m2-9q6 6 0 12'}));
  button.append(icon);button.addEventListener('click',toggle);
  host.removeAttribute('aria-hidden');host.append(button);controls.push(button);
 }
 function reset(){
  cancelAnimationFrame(frame);frame=0;
  last.style.removeProperty('opacity');spill.setAttribute('opacity','0');delete scene.dataset.lampDip;
 }
 function dip(){
  if(!onscreen()||scene.dataset.lightState!=='lit'){sync();return;}
  const second=.33+Math.random()*.17;
  sound(second);
  const start=performance.now();lastDip=start;scene.dataset.lampDip='true';
  function update(now){
   const t=(now-start)/1000;
   if(t>=second+.155){
    reset();timer=setTimeout(dip,9000+Math.random()*6800);return;
   }
   const alpha=tubeDip(t,second).toFixed(3);
   last.style.opacity=alpha;spill.setAttribute('opacity',alpha);
   frame=requestAnimationFrame(update);
  }
  frame=requestAnimationFrame(update);
 }
 function sync(){
  if(!localEnabled()&&context)mute();
  const active=onscreen();
  if(!active||scene.dataset.lightState==='waiting'){silence();started=false;}
  const lit=active&&scene.dataset.lightState==='lit';
  if(lit===settled)return;
  settled=lit;clearTimeout(timer);reset();
  if(lit)timer=setTimeout(dip,610);
 }
 scene.addEventListener('animationstart',e=>{
  if(e.animationName==='registered-light-unshade'&&e.target.dataset.lightZone==='0')starter();
 });
 new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:['data-light-state']});
 const observer=new IntersectionObserver(entries=>{
  const entry=entries[entries.length-1];
  visible=entry.isIntersecting&&entry.intersectionRatio>=.45;sync();
 },{threshold:[0,.45]});
 observer.observe(scene);
 document.addEventListener('israbyte:language',paint);
 document.addEventListener('israbyte:service-tab',sync);
 document.addEventListener('depth:scene',sync);
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',()=>{visible=false;sync();mute();});
 window.addEventListener('pageshow',()=>{observer.unobserve(scene);observer.observe(scene);});
 const mode=()=>{sync();paint();};
 document.addEventListener('israbyte:appearance',mode);
 reduced.addEventListener('change',mode);forced.addEventListener('change',mode);
 paint();
}
function graphics(n,files){
 const art=document.querySelector('#service-panel-'+n+' .service-art')||document.querySelector('.detail-route-art[data-depth-art="'+n+'"]');
 if(!art)return;
 const partner=document.querySelector('.detail-art[data-depth-art="'+n+'"]');
 const s=stage('depth-composite');for(const f of files)s.append(f.cloneNode(true));
 const local=n<=2;
 if(local){
  s.classList.add(n===1?'depth-b2b':'depth-hardware');
  light.register(n,state=>{
   // Capture the viewing lead once for each visit. Never derive it from a
   // live chapter class in CSS: removing chapter-incoming must not seek or
   // restart the animation midway through an otherwise visible scene.
   if(state==='running')s.style.setProperty('--light-lead',servicesSection?.matches('.chapter-incoming')?'1300ms':'650ms');
   s.dataset.lightState=state;art.toggleAttribute('data-light-static',state==='lit');
   partner?.toggleAttribute('data-light-static',state==='lit');
  });
  s.addEventListener('animationend',e=>{
   if(n===1&&e.target.classList.contains('b2b-floor-dimmer')&&e.animationName==='registered-light-unshade')light.finish(1);
   if(n===2&&e.target.classList.contains('hardware-signature')&&e.animationName==='registered-indicator-on')light.finish(2);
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
  partner?.querySelector('.service-default-photo')?.classList.add('depth-replaced');
  if(n===1)mountFluorescent(s,art,partner);
 }).catch(()=>{
  clearTimeout(timeout);s.remove();
  if(local)art.setAttribute('data-light-fallback','');
  if(local)partner?.setAttribute('data-light-fallback','');
 });
}
function plane(dx,dy,files){const d=document.createElement('div');d.className='depth-plane';d.style.setProperty('--depth-dx',dx+'px');d.style.setProperty('--depth-dy',dy+'px');for(const f of files)d.append(f);return d}
const led=(name,z)=>{const i=image('02-led-'+name,'depth-led');i.dataset.zone=z;return i};
const needed=n=>!directArt||+directArt.dataset.depthArt===n;
if(needed(3))graphics(3,[image('04-repair','depth-foreground')]);
if(needed(1))graphics(1,[adaptiveBackground(),plane(-2,-1,[led('far','0'),image('02-ceiling-light','depth-light'),image('02-floor-reflection','depth-light')]),plane(3,2,[image('02-midground-left'),led('mid-left','1')]),plane(5,3,[image('02-midground-right'),led('mid-right','2')]),plane(8,4,[image('02-foreground'),led('near','3')])]);
if(needed(2))graphics(2,[image('03-background','depth-base'),image('03-shadow','depth-shadow'),image('03-foreground','depth-foreground')]);
document.dispatchEvent(new Event('depth:mounted'));

for(const [selector,files] of [['#home',[['01-glint','depth-home-glint'],['01-rim-specular','depth-home-rim'],['01-signal-trace','depth-home-signal']]],['#plans',[['05-signal','']]],['#quote',[['06-reflection','']]],['#contact .cta-box',[['07-cta-glint','']]]]){
 const node=document.querySelector(selector);if(!node)continue;const layer=stage('depth-scene-light');for(const [f,c] of files)layer.append(image(f,c));node.prepend(layer);
}
const home=document.getElementById('home');const plate=document.createElement('div');plate.className='depth-home-plate';plate.setAttribute('aria-hidden','true');home?.prepend(plate);const g=document.createElement('div');g.className='depth-brandglint';g.setAttribute('aria-hidden','true');home?.querySelector('.hero-brand-stage')?.prepend(g);
// Follow the actual emblem and action, including RTL, reversed hero layouts
// and the single-column phone grid. No per-frame geometry reads.
function mountSignal(){
 const grid=home?.querySelector('.hero-grid'),disc=grid?.querySelector('.portal-logo-disc'),action=grid?.querySelector('.btn-wa');
 if(!disc||!action||!('ResizeObserver' in window))return;
 const svg=svgNode('svg',{class:'depth-action-trace','aria-hidden':'true',focusable:'false'});
 const beam=svgNode('path',{pathLength:100,fill:'none','stroke-linecap':'round'});
 svg.append(beam);grid.append(svg);
 function fit(){
  if(home.hidden)return;
  const box=grid.getBoundingClientRect(),from=disc.getBoundingClientRect(),to=action.getBoundingClientRect();
  const x=from.x-box.x+from.width/2,y=from.y-box.y+from.height/2;
  const tx=to.x-box.x+to.width/2,ty=to.bottom-box.y;
  const sign=x>tx?1:-1;
  // On wide layouts travel just beneath the secondary buttons. On
  // phones, follow the natural gap between them back up to WhatsApp.
  const path=Math.abs(x-tx)<100
    ?'M'+x+' '+y+' L'+tx+' '+ty
    :'M'+x+' '+y+' Q'+x+' '+(ty+10)+' '+(x-130*sign)+' '+(ty+10)+' H'+(tx+25*sign)+' Q'+tx+' '+(ty+10)+' '+tx+' '+ty;
  beam.setAttribute('d',path);
 }
 const sizing=new ResizeObserver(fit);
 for(const item of [grid,disc,action])sizing.observe(item);
 document.addEventListener('depth:scene',fit);
 document.addEventListener('israbyte:language',fit);
}
mountSignal();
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
