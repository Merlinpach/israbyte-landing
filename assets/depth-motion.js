'use strict';
/* Depth & Light V2 — scene-local registered composites, no full-screen mask.
   Original V1 content, layout, navigation and logos stay authoritative. */
(()=>{
 const root=document.documentElement, scenes=window.IsrabyteDepthV2;
 if(!Array.isArray(scenes)||!scenes.length)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover:hover) and (pointer:fine)');
 const compact=matchMedia('(max-width: 760px)');
 const forced=matchMedia('(forced-colors: active)');
 const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const mode=()=>reduced.matches||forced.matches||root.dataset.motion==='off'||document.hidden?'off':root.dataset.motion==='subtle'?'subtle':'full';
 const states=new Map();
 const image=(file,cls='')=>{const i=new Image();i.src=file;i.alt='';i.decoding='async';i.className=cls;i.setAttribute('aria-hidden','true');i.draggable=false;return i};
 const stage=cls=>{const n=document.createElement('div');n.className='depth-stage '+cls;n.setAttribute('aria-hidden','true');return n};
 const readyImage=img=>typeof img.decode==='function'?img.decode().then(()=>{if(!img.naturalWidth)throw Error('layer missing')}):new Promise((resolve,reject)=>{if(img.complete){img.naturalWidth?resolve():reject(Error('layer missing'));return}img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true})});
 const original=art=>art.querySelector('.service-default-photo');
 const custom=art=>art.querySelector('.service-photo');
 // Video is opt-in via a local video with a source in markup. Never fetch or play it off-screen.
 const repairVideo=document.querySelector('#service-panel-3 .service-motion-video');
 function syncRepairVideo(){
  if(!repairVideo)return;
  const panel=repairVideo.closest('[data-service-panel]'),art=repairVideo.closest('.service-art');
  const visible=mode()!=='off'&&!compact.matches&&panel&&!panel.hidden&&panel.closest('#services.chapter-current')&&!custom(art);
  if(!visible){repairVideo.pause();repairVideo.classList.remove('is-playing');return;}
  if(!repairVideo.getAttribute('src')&&repairVideo.dataset.src)repairVideo.src=repairVideo.dataset.src;
  repairVideo.play().then(()=>{if(!repairVideo.paused)repairVideo.classList.add('is-playing')}).catch(()=>repairVideo.classList.remove('is-playing'));
 }
 repairVideo?.addEventListener('error',()=>repairVideo.classList.remove('is-playing'));

 function fallback(s){
  s.stage?.remove();s.stage=null;s.world=null;s.ready=false;s.loading=false;s.art.classList.remove('v2-composed');
  original(s.art)?.classList.remove('depth-replaced');
 }
 function syncCustom(s){
  // Custom editor photos are not covered by a composite registered to another photo.
  const ok=!custom(s.art)&&original(s.art)?.getAttribute('src')==='/assets/'+s.scene.source;
  if(!ok){fallback(s);return false}
  return true;
 }
 function layout(s){
  if(!s.world)return;
  const w=s.art.clientWidth,h=s.art.clientHeight;
  if(!w||!h)return;
  // Full source on narrow screens; desktop respects the V1 crop.
  const fit=(compact.matches?Math.min:Math.max)(w/s.scene.w,h/s.scene.h);
  const scale=fit*(compact.matches?1:1.025);
  s.world.style.width=(s.scene.w*scale)+'px';s.world.style.height=(s.scene.h*scale)+'px';
  s.world.style.setProperty('--v2-scale',String(scale));s.scale=scale;
 }
 function init(s){
  if(!s||s.ready||s.loading||s.failed||!syncCustom(s)||mode()==='off'||compact.matches)return;
  s.loading=true;
  const layerStage=stage('depth-composite v2-composite');layerStage.hidden=true;
  const world=document.createElement('div');world.className='v2-world';layerStage.append(world);
  for(const l of s.scene.layers){
   const holder=document.createElement('div');holder.className='v2-slice';holder.dataset.layer=l.id;
   const [x,y,w,h]=l.rect,css=holder.style;
   css.left=100*x/s.scene.w+'%';css.top=100*y/s.scene.h+'%';css.width=100*w/s.scene.w+'%';css.height=100*h/s.scene.h+'%';
   css.setProperty('--v2-dx',l.dx);css.setProperty('--v2-dy',l.dy);
   const src='/assets/depth-v2/'+l.file;
   const img=image(src,'v2-registered');holder.append(img);
   if(l.baseOpacity===0){holder.classList.add('v2-light');holder.dataset.effect=l.effect}
   if(l.effect==='led'){
    const led=image(src,'v2-led-glow');led.dataset.zone=l.zone;holder.append(led);
   }
   world.append(holder);
  }
  s.stage=layerStage;s.world=world;s.art.append(layerStage);layout(s);
  Promise.all([...world.querySelectorAll('img')].map(readyImage)).then(()=>{
   if(s.stage!==layerStage||!syncCustom(s))return;
   s.ready=true;s.loading=false;layout(s);layerStage.hidden=false;s.art.classList.add('v2-composed');
   // Keep the decoded original underneath the composite; never expose an empty art frame.
   original(s.art)?.classList.remove('depth-replaced');render(s);
  }).catch(()=>{if(s.stage===layerStage){s.failed=true;fallback(s)}});
 }
 scenes.forEach((scene,index)=>{
  const panel=document.getElementById('service-panel-'+(index+1)),art=panel?.querySelector('.service-art');
  if(!art)return;
  const s={panel,art,scene,stage:null,world:null,ready:false,loading:false,failed:false,x:0,goal:0,phase:1,lastWritten:null,scale:1};
  states.set(panel,s);
  const still=original(art);if(still)readyImage(still).catch(()=>{});
  if('ResizeObserver'in window)new ResizeObserver(()=>layout(s)).observe(art);
  new MutationObserver(()=>{if(!syncCustom(s))return;if(isVisible(s.panel))init(s)}).observe(art,{childList:true,subtree:false});
 });
 const photoActive=()=>[...states.values()].find(s=>!s.panel.hidden);
 const currentChapter=()=>document.querySelector('main>.chapter-current')?.id||'home';
 const isVisible=panel=>!panel.hidden&&!!panel.closest('#services.chapter-current,#services.chapter-incoming');
 let activeService=null,sceneId=currentChapter(),frame=0,started=0,x=0,targetX=0,phase=1,transition=false,phaseStart=1,phaseEnd=1;
 const home=document.getElementById('home');
 if(home){const plate=stage('depth-home-plate');home.prepend(plate);const glow=stage('depth-brandglint');home.querySelector('.hero-brand-stage')?.prepend(glow);
  const light=stage('depth-scene-light');for(const [f,c] of [['01-glint','depth-home-glint'],['01-rim-specular','depth-home-rim'],['01-signal-trace','depth-home-signal']])light.append(image('/assets/depth/'+f+'.webp',c));home.prepend(light);
 }
 // Existing V1 masks stay on their intended surfaces, never cross interactive text.
 for(const [selector,name,cls] of [['#sla','05-signal','v2-sla-light'],['#quote .quote-form','06-reflection','v2-quote-light'],['#contact .cta-box','07-cta-glint','v2-contact-light']]){
  const node=document.querySelector(selector);if(!node)continue;
  const light=stage('v2-surface-light '+cls);light.append(image('/assets/depth/'+name+'.webp'));node.prepend(light);
 }
 function setSurface(p){
  const a=ease(p),settle=ease((p-.56)/.44);
  root.style.setProperty('--depth-light',String(.44+.56*a));
  root.style.setProperty('--v2-pulse',String(Math.sin(Math.PI*settle)));
  root.style.setProperty('--v2-surface-phase',String(settle));
 }
 function render(s){
  if(!s?.world||!s.ready)return;
  const scale=s.scale||1;
  const coeff=mode()==='subtle'?.5:1;
  const pos=mode()==='off'?0:clamp(s.x,-1,1)*coeff;
  const light=mode()==='off'?1:s.phase;
  // CSS transforms only; shadows, reflections and LEDs have their parent's exact coefficients.
  const signature=pos.toFixed(3)+','+light.toFixed(3)+','+scale.toFixed(3);
  if(signature===s.lastWritten)return;s.lastWritten=signature;
  const style=s.world.style;style.setProperty('--v2-offset',String(pos*scale));style.setProperty('--v2-phase',String(light));
  // Camera approach is distinct per physical scene and returns to the original registration.
  const lens=s.scene.id==='02-b2b'?.055:s.scene.id==='03-equipment'?.032:.020;
  style.setProperty('--v2-lens',String(1+(mode()==='off'?0:lens*Math.sin(Math.PI*light)*coeff)));
  style.setProperty('--v2-ceiling',String(.05+.26*ease(light/.5)));
  style.setProperty('--v2-floor',String(.04+.23*ease((light-.22)/.62)));
  style.setProperty('--v2-screen',String(.06+.45*Math.sin(Math.PI*ease((light-.15)/.85))));
  style.setProperty('--v2-window',String(.07+.26*ease(light)));
  style.setProperty('--v2-router',String(.08+.48*Math.sin(Math.PI*ease((light-.25)/.75))));
  for(let z=0;z<3;z++)style.setProperty('--v2-led-'+z,String(.055+.33*Math.sin(Math.PI*ease((light-z*.15)/.49))));
 }
 function queue(){if(!frame&&mode()!=='off')frame=requestAnimationFrame(tick)}
 function tick(t){
  frame=0;if(mode()==='off'){reset();return}
  const duration=mode()==='subtle'?520:1200;
  const p=started?clamp((t-started)/duration):1;
  if(!transition)phase=phaseStart+(phaseEnd-phaseStart)*ease(p);
  const entry=started&&!transition?Math.sin(Math.PI*p)*.72:0;
  x+=(targetX-x)*.13;
  setSurface(phase);
  if(activeService){
   activeService.x=clamp(x+entry,-1,1);activeService.phase=phase;render(activeService);
  }
  if((started&&p<1)||Math.abs(targetX-x)>.004)queue();else started=0;
 }
 function reset(){
  cancelAnimationFrame(frame);frame=0;started=0;transition=false;phase=1;phaseStart=phaseEnd=1;x=targetX=0;setSurface(1);
  for(const s of states.values()){
   s.x=0;s.phase=1;render(s);
   if(mode()==='off'||compact.matches)fallback(s);
  }
 }
 function enqueueEntrance(id,service=null,startAt=0){
  sceneId=id;activeService=id==='services'?(service||photoActive()):null;
  if(activeService){
   for(const item of states.values()){const still=original(item.art);if(still)still.loading='eager'}
   init(activeService);
  }
  x=targetX=0;started=performance.now();phase=phaseStart=startAt;phaseEnd=1;transition=false;setSurface(phase);queue();
 }
 function syncScene(){
  syncRepairVideo();
  if(mode()==='off'){reset();return}
  const id=currentChapter(),s=id==='services'?photoActive():null;
  if(sceneId!==id||s!==activeService)enqueueEntrance(id,s);
  else if(s)init(s);
 }
 for(const s of states.values()){
  new MutationObserver(()=>{if(!s.panel.hidden&&currentChapter()==='services')syncScene()}).observe(s.panel,{attributes:true,attributeFilter:['hidden']});
  s.art.addEventListener('pointermove',event=>{
   if(event.pointerType!=='mouse'||!fine.matches||compact.matches||mode()==='off'||activeService!==s||transition)return;
   const r=s.art.getBoundingClientRect();targetX=clamp((event.clientX-r.left)/Math.max(1,r.width)*2-1,-1,1)*.78;queue();
  },{passive:true});
  s.art.addEventListener('pointerleave',()=>{targetX=0;queue()},{passive:true});
 }
 // The chapter engine provides real gesture progress in both directions.
 // Decode before swapping to layers; an ordinary image always remains until all are ready.
 new MutationObserver(()=>{
  if(mode()==='off'){reset();return}
  const incoming=document.querySelector('main>.chapter-incoming'),raw=Number(root.dataset.chapterMotion);
  if(root.dataset.chapterMotion===undefined||!incoming||!Number.isFinite(raw)){
   if(transition){transition=false;syncScene();if(currentChapter()===sceneId){phase=1;setSurface(1)}}
   return;
  }
  transition=true;phase=clamp(raw);started=0;setSurface(phase);
  const service=incoming.id==='services'?photoActive():null;
  if(service){
   activeService=service;
   const passage=Number(incoming.style.getPropertyValue('--depth-passage'))||0;
   service.x=clamp(Math.sin(Math.PI*phase)*Math.sign(passage)*.95,-1,1);
   service.phase=phase;render(service);
  }
 }).observe(root,{attributes:true,attributeFilter:['data-chapter-motion']});
 document.addEventListener('depth:scene',event=>{
  syncRepairVideo();
  const id=event.detail?.id||currentChapter();
  enqueueEntrance(id,null,id==='services'?.33:.22);
 });
 document.addEventListener('israbyte:appearance',()=>{for(const s of states.values())s.failed=false;reset();syncScene()});
 for(const mq of [reduced,fine,compact,forced])mq.addEventListener?.('change',()=>{reset();syncScene()});
 document.addEventListener('visibilitychange',()=>{reset();syncRepairVideo();if(!document.hidden)syncScene()});
 // Initial scene selection works on direct deep links and with the existing touch navigation.
 syncScene();
 if(currentChapter()==='home'&&mode()!=='off'){
  enqueueEntrance('home',null,.25);
  // Prepare only the first service in idle time. The other scenes load on demand.
  const warm=()=>{if(currentChapter()==='home'&&mode()!=='off')init(states.values().next().value)};
  if('requestIdleCallback'in window)requestIdleCallback(warm,{timeout:1400});else setTimeout(warm,800);
 }
})();
