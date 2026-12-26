'use strict';
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=process.env.QA_OUT,base='http://127.0.0.1:4173/';
fs.mkdirSync(dir,{recursive:true});
let failed=0;
async function run(browser,engine,width,height,lang){
 const tag=engine+'-'+width+'-'+lang,phone=width<=760,errors=[];
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone,locale:lang,serviceWorkers:'block'});
 await ctx.addInitScript(l=>{
  localStorage.setItem('israbyte_lang',l);
  window.noises=[];
  const klass=window.AudioBufferSourceNode;
  if(klass){
   const orig=klass.prototype.start;
   klass.prototype.start=function(...args){
    const samples=this.buffer.getChannelData(0);
    const peak=samples.reduce((m,s)=>Math.max(m,Math.abs(s)),0);
    window.noises.push({time:performance.now(),duration:this.buffer.duration,peak});
    return orig.apply(this,args);
   };
  }
 },lang);
 const p=await ctx.newPage();p.setDefaultTimeout(6500);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.url())});
 const shot=key=>p.screenshot({path:path.join(dir,tag+'-'+key+'.png')});
 const wait=ms=>p.waitForTimeout(ms),click=s=>phone?p.locator(s).tap():p.locator(s).click();
 const ready=async id=>{
  if(phone){await p.waitForFunction(id=>location.hash==='#'+id,id);return wait(350)}
  await p.waitForFunction(id=>document.querySelector('#'+id+'.chapter-current:not([inert])')&&!document.querySelector('.chapter-incoming'),id);
 };
 const show=async id=>{
  if(phone)await click('header .menu-toggle');
  await click((phone?'#site-nav':'#chapter-dock')+' a[href="#'+id+'"]');
  await ready(id);
 };
 const button='#service-panel-1 .lamp-sound';
 try{
  await p.goto(base+'#services',{waitUntil:'domcontentloaded',timeout:22000});
  await ready('services');
  await p.waitForFunction(()=>document.querySelector('#service-panel-1 [data-layers-ready=true]'));
  const box=await p.locator(button).boundingBox();
  assert(box&&box.width>=44&&box.height>=44,'button size');
  assert.equal(await p.locator(button).getAttribute('aria-pressed'),'false');
  assert.deepEqual(await p.evaluate(()=>window.noises),[]);
  if(!phone){
    const marks=await p.evaluate(()=>{
      const i=document.querySelector('#services .service-brand img'),r=i.getBoundingClientRect(),h=document.querySelector('#services .section-head').getBoundingClientRect();
      return [i.naturalWidth,Number(getComputedStyle(i).opacity),Math.abs(r.width/r.height-i.naturalWidth/i.naturalHeight),r.right<=h.left||h.right<=r.left];
    });
    assert(marks[0]&&marks[1]>.95&&marks[2]<.03&&marks[3],JSON.stringify(marks));
  }
  await click(button);
  await p.waitForFunction(()=>document.querySelector('#service-panel-1 .lamp-sound[aria-pressed=true]'));
  await p.waitForFunction(()=>document.querySelector('#service-panel-1 .depth-b2b[data-light-state=lit]'));
  // Read the strength and its matching buffer in the very same animation frame.
  const sample=await p.waitForFunction(()=>{
    if(!document.querySelector('#service-panel-1 .depth-b2b[data-lamp-dip=true]'))return false;
    const levels=[...document.querySelectorAll('#service-panel-1 [data-light-zone]')].map(n=>+getComputedStyle(n).opacity);
    return levels[8]>.47?levels.concat([window.noises.slice()]):false;
  },null,{timeout:18500});
  const sensory=await sample.jsonValue();await sample.dispose();
  console.log('LAMP',tag,JSON.stringify(sensory));
  assert(sensory.slice(0,8).every(v=>v===0)&&sensory[8]>.1,'last lamp only');
  const events=sensory.at(-1);
  assert(events.some(n=>n.peak>0&&n.peak<.2&&n.duration>.8),'no synchronized buffer');
  await shot('services');
  await click(button);
  assert.equal(await p.locator(button).getAttribute('aria-pressed'),'false');
  await show('quote');
  for(const id of ['quote','contact']){
    if(id==='contact')await show(id);
    const q='#'+id;
    await p.waitForFunction(q=>document.querySelector(q+'.light-visible .studio-core')?.getAnimations().some(a=>a.playState==='running'),q);
    await wait(phone?1230:440);
    const info=await p.evaluate(q=>{
      const section=document.querySelector(q),art=section.querySelector('.studio-light'),r=art.getBoundingClientRect(),b=section.getBoundingClientRect();
      return [r.width,r.height,b.height,document.documentElement.scrollWidth-innerWidth,section.scrollWidth-section.clientWidth,getComputedStyle(art).pointerEvents,getComputedStyle(art.querySelector('.studio-core')).strokeDashoffset];
    },q);
    console.log('LIGHT',tag,id,JSON.stringify(info));assert(info[0]>180&&info[1]>140&&info[3]<2&&info[4]<2&&info[5]==='none');
    await shot(id);
    if(id==='quote'){
      await p.locator('#quote-details').focus();
      await p.waitForFunction(()=>getComputedStyle(document.querySelector('#quote .studio-core')).animationPlayState==='paused');
    }
  }
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>!document.querySelector('#contact .studio-core').getAnimations().length);
  await show('services');
  assert.equal(await p.locator(button).isVisible(),false);
  assert.equal(await p.evaluate(()=>window.noises.length),events.length);
  assert.equal(errors.length,0,JSON.stringify(errors));
  console.log('PASS',tag);
 }catch(e){failed++;console.log('FAIL',tag,e.stack?.slice(0,550),errors);await shot('fail').catch(()=>{});}
 finally{await ctx.close();}
}
(async()=>{
 for(const [name,engine] of Object.entries({chromium,webkit})){
  const b=await engine.launch();
  try{
    await Promise.all((name==='chromium'?[[1366,944,'ru'],[1728,930,'he'],[820,1024,'en']]:[[1280,720,'he'],[390,844,'ru']]).map(d=>run(b,name,...d)));
  }finally{await b.close()}
 }
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
