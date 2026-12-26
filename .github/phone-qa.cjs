'use strict';
// Run with NODE_PATH pointing to a Playwright installation and browsers installed.
// This is isolated from the static website. All input is confined to the test URL.
// DPR 1 viewport emulation is explicitly not evidence from physical devices.
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const base = new URL(process.env.TEST_URL || 'http://127.0.0.1:4173/');
const output = path.resolve(process.env.QA_OUT || '/tmp/israbyte-output');
const engines = {chromium, webkit};
const devices = [[320,568],[390,844],[1280,720]];
const languages = ['ru','en','he'];
const report = {url:base.origin+base.pathname,started:new Date().toISOString(),scope:'Playwright desktop and touch viewport emulation, DPR 1. No physical phones.',cases:[],engineVersions:{},video:null};
fs.mkdirSync(output,{recursive:true});
const shortError = err => String(err.message || err).split('\n').slice(0,2).join(' ').slice(0,300);
const save = () => fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
const pause = (page,ms)=>page.waitForTimeout(ms);
const pair = (w,h)=>w+'x'+h;
const tab = n=>'#service-tab-'+n;
const panel = n=>'#service-panel-'+n;
const detail = n=>panel(n)+' .service-details';
const servicesMenu = '#site-nav a[href$="#services"]';
const desktopServices = 'header #chapter-dock a.chapter-link[href="#services"]';
const repair = '#service-panel-3 .service-art video';
const settings = (w,h,lang) => ({
 viewport:{width:w,height:h},screen:{width:w,height:h},
 locale:{ru:'ru-RU',en:'en-US',he:'he-IL'}[lang],
 hasTouch:w<=760,isMobile:w<=760,deviceScaleFactor:1,colorScheme:'light',
 reducedMotion:'no-preference',ignoreHTTPSErrors:false,
});
async function prepare(browser,w,h,lang,video=false){
 const opts=settings(w,h,lang);
 if(video)opts.recordVideo={dir:path.join(output,'recording'),size:{width:w,height:h}};
 const context=await browser.newContext(opts);
 await context.addInitScript(l=>{try{if(!localStorage.getItem('israbyte_lang'))localStorage.setItem('israbyte_lang',l)}catch{}},lang);
 const page=await context.newPage();
 page.setDefaultTimeout(5600);page.setDefaultNavigationTimeout(14000);
 return {context,page};
}
async function load(page,lang,hash=''){
 const url=new URL(base);url.hash=hash;
 const res=await page.goto(url.href,{waitUntil:'domcontentloaded'});
 if(!res||!res.ok())throw Error('HTTP '+res?.status());
 if(new URL(page.url()).origin !== base.origin)throw Error('Unexpected destination, check TEST_URL');
 await page.waitForFunction(l=>document.documentElement.lang===l&&document.querySelector('#service-tab-1[role="tab"]'),lang);
 await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2500))]));
}
async function tap(page,selector){
 // Hit the element's visual center only once. Never force-click hidden controls.
 const loc=page.locator(selector).first();await loc.waitFor({state:'visible'});
 const box=await loc.boundingBox();if(!box)throw Error('Missing target '+selector);
 const x=box.x+box.width/2,y=box.y+box.height/2,{width:w,height:h}=page.viewportSize();
 if(x<0||x>=w||y<0||y>=h)throw Error('Target outside viewport '+selector+' '+JSON.stringify(box));
 await page.touchscreen.tap(x,y);
}
async function opened(page){
 await tap(page,'.menu-toggle');
 await page.locator('#site-nav.menu-open').waitFor({state:'visible',timeout:1200});
}
async function closed(page){
 await page.waitForFunction(()=>!document.querySelector('#site-nav.menu-open')&&document.querySelector('.menu-toggle')?.getAttribute('aria-expanded')==='false',null,{timeout:1000});
}
async function goServices(page){
 await tap(page,servicesMenu);
 await closed(page);
 await page.waitForFunction(()=>{
  const t=document.querySelector('#services');
  if(!t||!t.getClientRects().length)return false;
  return t.getBoundingClientRect().top<innerHeight*.33 && t.getBoundingClientRect().bottom>innerHeight*.25;
 },null,{timeout:2200});
}
async function activate(page,n){
 await tap(page,tab(n));
 await page.waitForFunction(i=>document.getElementById('service-tab-'+i)?.getAttribute('aria-selected')==='true'&&!document.getElementById('service-panel-'+i)?.hidden,n,{timeout:1000});
}
async function playing(page){
 // Do not call play() here. The site must start playback on its own.
 try{
  const state=await page.waitForFunction(selector=>{
   const v=document.querySelector(selector);if(!v)return false;
   const r=v.getBoundingClientRect();
   if(v.paused||v.ended||v.readyState<2||v.currentTime<.08||!v.videoWidth||!v.muted||!v.loop||!v.playsInline||v.playbackRate!==1)return false;
   if(!r.width||!r.height||r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)return false;
   for(let el=v;el;el=el.parentElement){
    const s=getComputedStyle(el);
    if(s.visibility!=='visible'||Number(s.opacity)<.9)return false;
   }
   return {src:new URL(v.currentSrc).pathname,time:v.currentTime,duration:v.duration,width:v.videoWidth,height:v.videoHeight};
  },repair,{timeout:7000});
  return await state.jsonValue();
 }catch(e){
  const diagnostic=await page.evaluate(selector=>{
   const v=document.querySelector(selector);
   return v?{ready:v.readyState,network:v.networkState,src:v.currentSrc,error:v.error?.message||v.error?.code,paused:v.paused,time:v.currentTime,opacity:getComputedStyle(v).opacity,mp4:v.canPlayType('video/mp4; codecs="avc1.42E01E"'),webm:v.canPlayType('video/webm; codecs="vp9"')}:'missing video';
  },repair);
  throw Error('B2C playback '+JSON.stringify(diagnostic)+' '+shortError(e));
 }
}
async function paused(page){
 await page.waitForFunction(selector=>document.querySelector(selector)?.paused===true,repair,{timeout:1600});
}
async function watchLoops(page){
 // Observe two natural wraps, requiring forward playback after each one.
 return page.evaluate(selector=>new Promise((resolve,reject)=>{
  const v=document.querySelector(selector),wraps=[];
  let last=v.currentTime,waiting=false,timeout;
  function deadline(){
   clearTimeout(timeout);
   timeout=setTimeout(()=>{clearInterval(sample);reject(Error('B2C loop timeout at '+v.currentTime+' of '+v.duration))},7000);
  }
  const sample=setInterval(()=>{
   const now=v.currentTime;
   if(!waiting&&last>v.duration*.65&&now<v.duration*.35&&last>now){
    wraps.push([last,now]);waiting=true;
   }
   if(waiting&&now>last&&now>.10&&!v.paused&&!v.ended&&v.loop&&v.muted&&v.playbackRate===1){
    waiting=false;
    if(wraps.length===2){clearTimeout(timeout);clearInterval(sample);resolve(wraps);return;}
    deadline();
   }
   last=now;
  },40);
  deadline();
 }),repair);
}
async function settleArt(page,n){
 if(n<3)await page.waitForFunction(i=>{
   const el=document.querySelector('#service-panel-'+i+' .depth-composite');
   return el?.dataset.layersReady==='true'&&el.dataset.lightState==='lit';
 },n,{timeout:6800});
 else {
   await page.locator('#service-panel-3 .depth-composite[data-layers-ready="true"]').waitFor({state:'visible',timeout:4200});
   await page.waitForFunction(()=>!document.querySelector('#service-panel-3.is-switching'),null,{timeout:2500});
 }
}
async function measure(page,where,n=0){
 return page.evaluate(({where,n})=>{
  const root=document.documentElement;
  const shown=el=>el&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&Number(getComputedStyle(el).opacity)>.01;
  const geometry=el=>{if(!el)return null;const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(v=>Math.round(v*10)/10)};
  const rect=el=>shown(el)?geometry(el):null;
  const get=sel=>document.querySelector(sel);
  const pick=sel=>[...document.querySelectorAll(sel)].find(shown);
  const note=el=>el?.getAttribute('id')||el?.getAttribute('href')?.slice(0,70)||String(el?.className).slice(0,70);
  const sel=where==='menu'?'header .menu-toggle, header .phone-home, #site-nav a, #site-nav button':
    where==='home'?'header .menu-toggle,header a.phone-home,#home .cta-group a':
    '#services .service-tab, #service-panel-'+n+' .service-details,header .menu-toggle, header a.phone-home';
  const targets=[...document.querySelectorAll(sel)].filter(shown).map(el=>{
    const b=el.getBoundingClientRect();
    const x=b.left+b.width*.5,y=b.top+b.height*.5;
    return {id:note(el),width:+b.width.toFixed(1),height:+b.height.toFixed(1),hit:x>=0&&x<innerWidth&&y>=0&&y<innerHeight?el.contains(document.elementFromPoint(x,y)):null};
  });
  const p='#service-panel-'+n,hardware=get('#service-panel-2 .hardware-matte'),indicator=get('#service-panel-2 .hardware-power-led'),screen=get('#service-panel-2 .hardware-screen-dimmer');
  const desc=pick('#home [data-i18n="hero_desc"],#home .phone-intro,#home .phone-description,#home [data-mobile-description]')||pick('#home .hero-grid p,#home .badge');
  const visibleTab=pick('#services .service-tab[aria-selected=true]');
  const points=[...document.querySelectorAll('header #chapter-dock a.chapter-link')].filter(shown).map(a=>{
   const b=a.getBoundingClientRect(),center=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
   return {hash:a.hash,box:geometry(a),current:a.hasAttribute('aria-current')&&a.getAttribute('aria-current')!=='false',
    hit:!!center&&a.contains(center),tab:a.tabIndex};
  });
  return {where,lang:root.lang,dir:root.dir,width:innerWidth,height:innerHeight,scrollWidth:Math.max(root.scrollWidth,document.body.scrollWidth),scrollY,
   section:location.hash,phone:root.hasAttribute('data-phone-layout'),header:rect(get('header')),logo:rect(get('header a.phone-home')),
   points,toggle:rect(pick('header .menu-toggle')),brandMenu:rect(pick('header .brand-disclosure')),
   dock:rect(get('#chapter-dock')),menu:rect(get('#site-nav')),navLanguages:[...document.querySelectorAll('#site-nav .lang-btn')].filter(shown).length,
   desc:rect(desc),descText:desc?.textContent.trim().slice(0,100),whatsapp:rect(pick('#home [data-contact=whatsapp]')),decor:rect(get('#home .hero-brand-stage')),
   tabs:rect(get('#services .service-tabs')),active:visibleTab?.id,cta:rect(get(p+' .service-details')),art:rect(get(p+' .service-art')),summaryLogo:rect(get('#services .service-brand')),
   // The rect overlays the LCD. It must become transparent when the LCD lights up.
   hardware:n===2?{matte:rect(hardware),indicator:rect(indicator),screen:geometry(screen),
    ledOpacity:indicator&&Number(getComputedStyle(indicator).opacity),
    dimmerOpacity:screen&&Number(getComputedStyle(screen).opacity)}:undefined,targets,
   broken:[...document.querySelectorAll('img')].filter(i=>i.complete&&!i.naturalWidth&&shown(i)).map(i=>i.getAttribute('src')).slice(0,5)};
 },{where,n});
}
async function runCase(browser,name,w,h,lang){
 const phone=w<=760,id=[name,pair(w,h),lang].join('-');
 const item={id,checks:[],failures:[],screenshots:[],measurements:[],pageErrors:[],network:[]};report.cases.push(item);
 let context,page;
 const check=(ok,label)=>{item.checks.push({label,ok:Boolean(ok)});if(!ok)item.failures.push(label)};
 const attempt=async(label,fn)=>{try{await fn();check(true,label);return true}catch(e){check(false,label+' — '+shortError(e));return false}};
 async function shot(where,n=0){
  const file=id+'-'+where+'.png';
  await page.screenshot({path:path.join(output,file),fullPage:false,timeout:7500});
  item.screenshots.push(file);
  const m=await measure(page,where,n);item.measurements.push(m);
  const inside=(r,ceiling=0)=>r&&r[0]>=-1&&r[1]>=ceiling-1&&r[2]<=w+1&&r[3]<=h+1;
  const prefix=where+' ';
  check(m.width===w&&m.height===h,prefix+'CSS viewport');
  check(m.lang===lang&&m.dir===(lang==='he'?'rtl':'ltr'),prefix+'language / text direction');
  check(m.scrollWidth<=w,prefix+'no horizontal overflow');
  check(!m.broken.length,prefix+'no broken visible assets');
  if(!phone){
   check(!m.phone&&inside(m.dock)&&!m.menu&&!m.toggle&&m.points.length===6&&m.header&&m.dock[3]<=m.header[3]+1,prefix+'single desktop navigation inside header');
   check(m.points.filter(t=>t.current).length===1&&m.points.some(t=>t.current&&t.hash==='#'+where),prefix+'one current chapter');
   check(m.points.every(t=>inside(t.box)&&t.hit&&t.tab===0&&t.box[2]-t.box[0]>=43.9&&t.box[3]-t.box[1]>=43.9),prefix+'unobstructed 44px keyboard-accessible links');
   return;
  }
  check(m.phone&&!m.dock&&!m.points.length&&inside(m.logo)&&inside(m.toggle)&&!m.brandMenu,prefix+'compact header and no dock or duplicate logo menu');
  check(Boolean(m.menu)===(where==='menu'),prefix+'only the explicitly opened mobile menu is visible');
  const short=m.targets.filter(t=>t.width<43.95||t.height<43.95);
  check(!short.length,prefix+'44px controls'+(short.length?' '+short.map(t=>t.id+' '+t.width+'x'+t.height).join(', '):''));
  const blocked=m.targets.filter(t=>t.hit===false);
  check(blocked.length===0,prefix+'unobstructed tap centers'+(blocked.length?' '+blocked.map(t=>t.id).join(', '):''));
  if(where==='home'){
   check(inside(m.desc)&&m.descText?.length>8,prefix+'description visible');
   check(inside(m.whatsapp),prefix+'WhatsApp visible');
   check(m.decor&&m.whatsapp&&m.decor[1]>=m.whatsapp[3]-1,prefix+'decor follows action');
  }else if(where==='menu'){
   check(m.navLanguages===3&&inside(m.menu),prefix+'language controls, menu fit');
  }else{
   const ceiling=m.header?.[3]||0;
   check(!m.summaryLogo,prefix+'no repeated brand mark');
   check(m.active==='service-tab-'+n&&inside(m.tabs,ceiling),prefix+'selected tab group in viewport');
   check(inside(m.cta,ceiling)&&m.art&&m.cta[3]<=m.art[1]+1,prefix+'details in viewport before scene');
   if(n===2){
    const covers=r=>m.art&&r&&r[0]>=m.art[0]-1&&r[1]>=m.art[1]-1&&r[2]<=m.art[2]+1&&r[3]<=m.art[3]+1;
    const {indicator,screen,ledOpacity,dimmerOpacity}=m.hardware;
    check(covers(screen)&&inside(screen,ceiling)&&screen[2]>screen[0]&&screen[3]>screen[1]&&dimmerOpacity===0,prefix+'LCD unobscured, inside scene and viewport');
    check(covers(indicator)&&inside(indicator,ceiling)&&ledOpacity>.5,prefix+'case LED lit, inside scene and viewport');
    const [x,y,x2,y2]=m.art||[],[l,t,r,b]=indicator||[];
    const offset=Math.hypot((l+r)/2-x-(x2-x)*117/1100,(t+b)/2-y-(y2-y)*438/619);
    m.hardware.ledOffsetPx=+offset.toFixed(2);
    check(offset<=1,prefix+'LED center within 1px of case switch');
   }
  }
 }
 try{
  ({context,page}=await prepare(browser,w,h,lang));
  page.on('pageerror',e=>item.pageErrors.push(shortError(e)));
  page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===base.origin)item.network.push([r.status(),new URL(r.url()).pathname]);});
  page.on('requestfailed',r=>{if(new URL(r.url()).origin===base.origin) console.log('ABORT',item.id,new URL(r.url()).pathname,r.failure()?.errorText);});
  page.on('response',r=>{if(r.url().includes('04-repair.')&&!r.url().includes('webp'))console.log('MEDIA',item.id,r.status(),r.headers()['content-range'],r.headers()['content-type']);});
  await load(page,lang);
  await pause(page,phone?500:1750);
  await shot('home');
  if(!phone){
   await page.locator(desktopServices).click();
   await page.locator('#services.chapter-current').waitFor({state:'visible',timeout:4200});
   await attempt('B2B settles',()=>settleArt(page,1));
   await shot('services',1);
   await attempt('desktop B2C plays muted inline when active',async()=>{
    await page.locator(tab(3)).click();
    item.repair=await playing(page);
   });
   await attempt('desktop B2C pauses when returning to B2B',async()=>{
    await page.locator(tab(1)).click();
    await paused(page);
   });
  }else{
   await opened(page);check(true,'first tap opened menu');
   await pause(page,230);await shot('menu');
   await goServices(page);check(true,'first selection navigates and closes');
   await pause(page,380);
   for(const [n,label] of [[1,'b2b'],[2,'hardware'],[3,'b2c']]){
    if(n!==1)await activate(page,n);
    await attempt(label+' layers settled',()=>settleArt(page,n));
    if(n===3)await attempt('B2C plays muted inline on screen',async()=>{item.repair=await playing(page)});
    await shot(label,n);
   }
   await attempt('B2C pauses off screen and resumes on return',async()=>{
    const top=await page.evaluate(()=>window.scrollY);
    try{
     await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
     await page.waitForFunction(()=>document.querySelector('#service-panel-3 .service-art')?.getBoundingClientRect().top>=innerHeight);
     await paused(page);
    }finally{
     await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),top);
    }
    await playing(page);
   });
   await attempt('fast tap sequence B2B / B2C / Hardware, latest wins',async()=>{
    for(const n of [1,3,2])await tap(page,tab(n));
    await pause(page,180);
    if(!await page.locator(tab(2)+'[aria-selected=true]').count())throw Error('Hardware lost');
   });
   await attempt('B2C remains paused after rapid tab changes',()=>paused(page));
   await attempt('language switch retains Hardware and closes menu',async()=>{
    const next=lang==='he'?'ru':'he';
    await opened(page);await pause(page,180);
    await tap(page,'#site-nav .lang-btn[data-lang="'+next+'"]');
    await closed(page);
    await page.waitForFunction(l=>document.documentElement.lang===l&&document.querySelector('#service-tab-2[aria-selected=true]'),next);
    await opened(page);await pause(page,180);await tap(page,'#site-nav .lang-btn[data-lang="'+lang+'"]');await closed(page);
    await page.waitForFunction(l=>document.documentElement.lang===l&&document.querySelector('#service-tab-2[aria-selected=true]'),lang);
   });
   await attempt('details link and browser Back return to selected Hardware',async()=>{
    const origin=page.url();
    await tap(page,detail(2));
    await page.waitForURL(/\/services\/equipment\/?(?:[?#].*)?$/,{waitUntil:'domcontentloaded',timeout:5000});
    await page.locator('body[data-service-page="s2"]').waitFor({state:'visible'});
    await page.goBack({waitUntil:'domcontentloaded',timeout:5000});
    await page.waitForFunction(url=>location.href===url&&document.querySelector('#service-tab-2[aria-selected=true]')&&Math.abs(document.querySelector('#services').getBoundingClientRect().top)<innerHeight*.35,origin,{timeout:2600});
   });
   await attempt('fast menu transitions end on latest section',async()=>{
    for(const id of ['plans','services']){
      await opened(page);await pause(page,100);
      await tap(page,'#site-nav a[href$="#'+id+'"]');
      await closed(page);
    }
    await page.waitForFunction(()=>location.hash==='#services'&&Math.abs(document.querySelector('#services').getBoundingClientRect().top)<innerHeight*.35,null,{timeout:2200});
   });
   await attempt('header logo returns home on first tap',async()=>{
    await tap(page,'header a.phone-home');
    await page.waitForFunction(()=>window.scrollY<30&&(!location.hash||location.hash==='#home'),null,{timeout:2000});
   });
   // A fragment navigation on the existing page has no HTTP response.
   // Start from about:blank so this really exercises a pasted URL.
   const direct=await context.newPage();
   direct.setDefaultTimeout(3000);direct.setDefaultNavigationTimeout(12000);
   direct.on('pageerror',e=>item.pageErrors.push(shortError(e)));
   await direct.emulateMedia({reducedMotion:'reduce'});
   if(await attempt('direct #services route',async()=>{
    await load(direct,lang,'services');
    await direct.waitForFunction(()=>location.hash==='#services'&&Math.abs(document.querySelector('#services').getBoundingClientRect().top)<innerHeight*.35);
   })){
    await attempt('native document scroll down and back up',async()=>{
     const start=await direct.evaluate(()=>window.scrollY);
     await direct.evaluate(()=>window.scrollBy(0,115));
     await direct.waitForFunction(y=>window.scrollY>y+100&&document.querySelector('#services').scrollTop===0,start);
     await direct.evaluate(y=>window.scrollTo(0,y),start);
     await direct.waitForFunction(y=>Math.abs(window.scrollY-y)<=1,start);
    });
    await attempt('reduced motion: static lighting and still B2C',async()=>{
     for(const n of [1,2,3]){
      if(n>1)await activate(direct,n);
      try { await direct.locator(panel(n)+' .depth-composite[data-layers-ready=true]').waitFor({state:'visible'}); }
      catch(e) {
       const detail=await direct.evaluate(n=>[n,location.hash,history.state,document.querySelector('#service-tab-'+n).getAttribute('aria-selected'),...Array.from(document.querySelectorAll('.service-art'),a=>[a.hasAttribute('data-light-fallback'),a.querySelector('.depth-composite')?.dataset.layersReady,a.getBoundingClientRect().width, Array.from(a.querySelectorAll('img')).filter(i=>!i.naturalWidth).map(i=>i.src)])],n);
       console.log('DIAG',id,JSON.stringify(detail));throw Error('Missing scene '+JSON.stringify(detail));
      }
      const ok=await direct.evaluate(i=>{
       const art=document.querySelector('#service-panel-'+i+' .depth-composite');
       if(!matchMedia('(prefers-reduced-motion:reduce)').matches)return false;
       if(i===3){
        const v=document.querySelector('#service-panel-3 .service-art video');
        const still=art.querySelector('.depth-foreground');
        return v&&v.paused&&!v.currentSrc&&!v.getAttribute('src')&&!v.querySelector('source[src]')
         &&(!v.getClientRects().length||getComputedStyle(v).visibility==='hidden'||Number(getComputedStyle(v).opacity)===0)
         &&still?.naturalWidth>0&&still.getClientRects().length>0&&Number(getComputedStyle(still).opacity)>.5
         &&!art.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getTiming().iterations===Infinity);
       }
       const dimmers=[...art.querySelectorAll('.b2b-dimmer,.hardware-screen-dimmer')];
       const led=art.querySelector('.hardware-power-led');
       return art.dataset.lightState==='lit'&&dimmers.length>0&&dimmers.every(d=>Number(getComputedStyle(d).opacity)===0&&!d.getAnimations().length)
        &&(i===1||led&&Number(getComputedStyle(led).opacity)>.5&&!led.getAnimations().length);
      },n);
      if(!ok)throw Error('Panel '+n);
     }
    });
    await attempt('Hardware hash link and browser Back restore B2C',async()=>{
     await direct.evaluate(()=>{location.hash='#service-tab-2'});
     await direct.waitForFunction(()=>location.hash==='#service-tab-2'&&document.querySelector('#service-tab-2[aria-selected=true]'));
     await direct.goBack({waitUntil:'domcontentloaded',timeout:4500});
     await direct.waitForFunction(()=>location.hash==='#services'&&document.querySelector('#service-tab-3[aria-selected=true]')&&Math.abs(document.querySelector('#services').getBoundingClientRect().top)<innerHeight*.35);
    });
   }
   await direct.close();
  }
 }catch(err){
  item.failures.push(shortError(err));
  if(page)await page.screenshot({path:path.join(output,id+'-failure.png'),timeout:2500}).catch(()=>{});
 }finally{
  if(context)await context.close().catch(()=>{});
  if(item.pageErrors.length)item.failures.push('uncaught page error '+item.pageErrors[0]);
  if(item.network.length)item.failures.push('same-origin HTTP errors '+JSON.stringify(item.network.slice(0,4)));
  item.ok=!item.failures.length;save();
  console.log((item.ok?'PASS ':'FAIL ')+id+' '+item.screenshots.length+' images '+item.checks.length+' checks '+item.failures.slice(0,5).join(' | '));
 }
}
async function record(browser){
 let page,context,clip;
 try{
  ({page,context}=await prepare(browser,390,844,'ru',true));clip=page.video();
  const start=Date.now();
  await load(page,'ru');await pause(page,950);
  await opened(page);await pause(page,650);
  await goServices(page);await pause(page,3650);
  await activate(page,2);await pause(page,2850);
  await activate(page,3);
  const video=await playing(page),wraps=await watchLoops(page);
  await pause(page,Math.max(280,16400-(Date.now()-start)));
  await page.goBack({waitUntil:'domcontentloaded',timeout:5000});await pause(page,1100);
  report.video={status:'recorded',scope:'Chromium touch emulation, RU, 390x844, no audio',video,wraps,elapsedMs:Date.now()-start};
 }catch(e){report.video={status:'failed',error:shortError(e)}}
 finally{
  if(context)await context.close().catch(()=>{});
  if(clip){try{const file='chromium-390x844-ru-transitions.webm';await clip.saveAs(path.join(output,file));await clip.delete();report.video.file=file;}catch(e){report.video={status:'failed',error:shortError(e)}}}
  console.log('VIDEO',JSON.stringify(report.video));save();
 }
}
(async()=>{
 const queue=[],browsers=[];
 for(const name of Object.keys(engines)){
  try{
   const browser=await engines[name].launch({headless:true});browsers.push(browser);report.engineVersions[name]=browser.version();
   for(const [w,h]of devices)for(const lang of languages)queue.push(()=>runCase(browser,name,w,h,lang));
   if(name==='chromium')queue.unshift(()=>record(browser));
  }catch(e){report.engineVersions[name]='ERROR '+shortError(e);console.error(name,report.engineVersions[name]);}
 }
 const workers=Number(process.env.QA_WORKERS||3);
 try{await Promise.all(Array.from({length:Math.max(1,Math.min(workers,6))},async()=>{while(queue.length){const job=queue.shift();await job()}}))}
 finally{await Promise.all(browsers.map(b=>b.close().catch(()=>{})));report.finished=new Date().toISOString();save();}
 const passed=report.cases.filter(c=>c.ok).length,screens=report.cases.reduce((n,c)=>n+c.screenshots.length,0);
 console.log('SUMMARY '+passed+'/18 cases passed, '+screens+'/72 screenshots, video '+(report.video?.status||'missing')+', '+output+'/report.json');
 if(passed!==18||report.video?.status!=='recorded')process.exitCode=1;
})().catch(e=>{report.fatal=shortError(e);save();console.error(report.fatal);process.exitCode=1});
