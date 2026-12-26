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
 page.setDefaultTimeout(2800);page.setDefaultNavigationTimeout(14000);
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
  const rect=el=>{if(!shown(el))return null;const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(v=>Math.round(v*10)/10)};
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
  return {where,lang:root.lang,dir:root.dir,width:innerWidth,height:innerHeight,scrollWidth:Math.max(root.scrollWidth,document.body.scrollWidth),scrollY,
   section:location.hash,phone:root.hasAttribute('data-phone-layout'),header:rect(get('header')),logo:rect(get('header a.phone-home')),
   dock:rect(get('#chapter-dock')),menu:rect(get('#site-nav')),navLanguages:[...document.querySelectorAll('#site-nav .lang-btn')].filter(shown).length,
   desc:rect(desc),descText:desc?.textContent.trim().slice(0,100),whatsapp:rect(pick('#home [data-contact=whatsapp]')),decor:rect(get('#home .hero-brand-stage')),
   tabs:rect(get('#services .service-tabs')),active:visibleTab?.id,cta:rect(get(p+' .service-details')),art:rect(get(p+' .service-art')),summaryLogo:rect(get('#services .service-brand')),
   hardware:n===2?{matte:rect(hardware),indicator:rect(indicator),screen:rect(screen)}:undefined,targets,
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
  if(!phone)return;
  check(m.phone&&!m.dock&&inside(m.logo),prefix+'compact header and no dock');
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
    check(covers(m.hardware.indicator)&&covers(m.hardware.screen),prefix+'case LED and screen both inside crop');
   }
  }
 }
 try{
  ({context,page}=await prepare(browser,w,h,lang));
  page.on('pageerror',e=>item.pageErrors.push(shortError(e)));
  page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===base.origin)item.network.push([r.status(),new URL(r.url()).pathname]);});
  await load(page,lang);
  await pause(page,phone?500:1750);
  await shot('home');
  if(!phone){
   await page.locator(servicesMenu).first().click();
   await page.locator('#services.chapter-current').waitFor({state:'visible',timeout:4200});
   await attempt('B2B settles',()=>settleArt(page,1));
   await shot('services',1);
  }else{
   await opened(page);check(true,'first tap opened menu');
   await pause(page,230);await shot('menu');
   await goServices(page);check(true,'first selection navigates and closes');
   await pause(page,380);
   for(const [n,label] of [[1,'b2b'],[2,'hardware'],[3,'b2c']]){
    if(n!==1)await activate(page,n);
    await attempt(label+' layers settled',()=>settleArt(page,n));
    await shot(label,n);
   }
   await attempt('fast tap sequence B2B / B2C / Hardware, latest wins',async()=>{
    for(const n of [1,3,2])await tap(page,tab(n));
    await pause(page,180);
    if(!await page.locator(tab(2)+'[aria-selected=true]').count())throw Error('Hardware lost');
   });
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
    await tap(page,detail(2));
    await page.waitForFunction(()=>location.pathname.includes('/equipment')||location.hash.includes('detail-equipment'));
    await page.goBack({waitUntil:'domcontentloaded',timeout:5000});
    await page.waitForFunction(()=>document.querySelector('#service-tab-2[aria-selected=true]')&&document.querySelector('#services')?.getBoundingClientRect().top<innerHeight*.55,null,{timeout:2600});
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
   await attempt('direct #services route',async()=>{
    await load(page,lang,'services');
    await page.waitForFunction(()=>Math.abs(document.querySelector('#services').getBoundingClientRect().top)<innerHeight*.35,null,{timeout:2500});
   });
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
  await load(page,'ru');await pause(page,1100);
  await opened(page);await pause(page,700);
  await goServices(page);await pause(page,4000);
  await activate(page,2);await pause(page,3150);
  await activate(page,3);await pause(page,2200);
  await page.goBack({waitUntil:'domcontentloaded',timeout:5000});await pause(page,1250);
  report.video={status:'recorded',scope:'Chromium touch emulation, RU, 390x844, no audio'};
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
 const workers=Number(process.env.QA_WORKERS||4);
 try{await Promise.all(Array.from({length:Math.max(1,Math.min(workers,6))},async()=>{while(queue.length){const job=queue.shift();await job()}}))}
 finally{await Promise.all(browsers.map(b=>b.close().catch(()=>{})));report.finished=new Date().toISOString();save();}
 const passed=report.cases.filter(c=>c.ok).length,screens=report.cases.reduce((n,c)=>n+c.screenshots.length,0);
 console.log('SUMMARY '+passed+'/18 cases passed, '+screens+'/72 screenshots, video '+(report.video?.status||'missing')+', '+output+'/report.json');
 if(passed!==18||report.video?.status!=='recorded')process.exitCode=1;
})().catch(e=>{report.fatal=shortError(e);save();console.error(report.fatal);process.exitCode=1});
