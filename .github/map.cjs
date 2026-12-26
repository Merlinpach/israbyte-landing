'use strict';
// Isolated, loopback-only rendering tests. Phone sizes use Playwright emulation.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=process.env.QA_OUT||'/tmp/isra-map',base='http://127.0.0.1:4173/';
fs.mkdirSync(dir,{recursive:true});
let failed=0;
const signals={plans:'#plans .plan-signal',sla:'#sla .map-signal'};
async function run(browser,engine,[width,height,lang]){
  const tag=engine+'-'+width+'-'+lang,phone=width<=760,errors=[];
  const ctx=await browser.newContext({viewport:{width,height},screen:{width,height},hasTouch:phone,
    isMobile:phone,locale:lang,serviceWorkers:'block',reducedMotion:'no-preference'});
  await ctx.addInitScript(l=>localStorage.setItem('israbyte_lang',l),lang);
  const p=await ctx.newPage();
  p.setDefaultTimeout(8500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.status()+' '+r.url())});
  const shot=key=>p.screenshot({path:path.join(dir,tag+'-'+key+'.png')});
  const click=s=>phone?p.locator(s).tap():p.locator(s).click();
  async function ready(id){
    await p.waitForFunction(id=>{
      const s=document.getElementById(id);
      if(!s||location.hash!=='#'+id||s.closest('[hidden],[inert]'))return false;
      if(innerWidth<=760){
        const r=s.getBoundingClientRect();
        return r.top<innerHeight*.35&&r.bottom>innerHeight*.25&&!document.querySelector('#site-nav.menu-open');
      }
      return s.classList.contains('chapter-current')&&!document.querySelector('.chapter-incoming')
        &&!document.documentElement.hasAttribute('data-chapter-motion');
    },id);
  }
  async function show(id){
    if(phone)await click('header .menu-toggle');
    await click((phone?'#site-nav':'#chapter-dock')+' a[href="#'+id+'"]');
    await ready(id);
  }
  async function revealMap(){
    if(phone)await p.locator('#sla .coverage').evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
    await p.waitForFunction(()=>{
      const r=document.querySelector('#sla .coverage').getBoundingClientRect();
      return r.top>=-1&&r.bottom<=innerHeight+1;
    });
  }
  // Track painted dash values across frames, including delayed or staggered paths.
  async function moving(id){
    await p.waitForFunction(id=>document.getElementById(id).classList.contains('signal-on'),id);
    const selector=signals[id];
    const first=await p.evaluate(selector=>[...document.querySelectorAll(selector+', '+selector+' path')]
      .map(n=>getComputedStyle(n).strokeDashoffset),selector);
    assert(first.length,'missing '+selector);
    await p.waitForFunction(({selector,first})=>[...document.querySelectorAll(selector+', '+selector+' path')].some((n,i)=>{
      const style=getComputedStyle(n),r=n.getBoundingClientRect();
      return (r.width>0||r.height>0)&&r.bottom>0&&r.top<innerHeight&&style.strokeDashoffset!==first[i];
    }),{selector,first},{timeout:12500});
    const blocked=await p.evaluate(selector=>[...document.querySelectorAll(selector+', '+selector+' path')]
      .filter(n=>getComputedStyle(n).pointerEvents!=='none').length,selector);
    assert.equal(blocked,0,selector+' can capture a tap');
  }
  async function stopped(id,mode){
    await p.waitForFunction(selector=>[...document.querySelectorAll(selector)].every(n=>
      !n.getAnimations({subtree:true}).some(a=>a.playState==='running')),signals[id],{timeout:4000});
    console.log('STOP',tag,id,mode);
  }
  async function bounds(id){
    const result=await p.evaluate(id=>{
      const s=document.getElementById(id),bounds=s.getBoundingClientRect(),problems=[];
      const selectors=id==='sla'?'.sla-info h2,.sla-item strong,.sla-item span,.sla-timing b,.sla-info .btn,figcaption':
        '.plan-card h3,.plan-desc,.plan-list li,.plan-actions .btn,.section-head h2';
      for(const el of s.querySelectorAll(selectors)){
        const r=el.getBoundingClientRect();
        if(!r.width||!r.height||r.left<bounds.left-2||r.right>bounds.right+2||el.scrollWidth>el.clientWidth+2)
          problems.push([el.textContent.trim().slice(0,40),r.left,r.right,el.scrollWidth-el.clientWidth]);
        if(el.matches('.btn')&&r.height<43.9)problems.push(['short button',r.height]);
      }
      return {lang:document.documentElement.lang,dir:document.documentElement.dir,
        docX:document.documentElement.scrollWidth-innerWidth,x:s.scrollWidth-s.clientWidth,
        y:s.scrollHeight-s.clientHeight,problems};
    },id);
    console.log('BOUNDS',tag,id,JSON.stringify(result));
    assert.equal(result.lang,lang);
    assert.equal(result.dir,lang==='he'?'rtl':'ltr');
    assert(result.x<=2&&result.docX<=2,'horizontal overflow '+id);
    if(width>=1200)assert(result.y<=2,'desktop chapter overflow '+id);
    assert.deepEqual(result.problems,[]);
  }
  try{
    await p.goto(base+'#plans',{waitUntil:'domcontentloaded',timeout:22000});
    await ready('plans');
    await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator('#plans .plan-card').count(),3);
    assert.equal(await p.locator('#plans .plan-actions a[href]').count(),6);
    await moving('plans');
    await shot('plans');
    await bounds('plans');
    await show('sla');
    if(phone)await shot('sla-heading');
    await revealMap();
    const art=p.locator('#sla .coverage-art svg.coverage-network');
    await art.waitFor({state:'visible'});
    const frame=await art.evaluate(el=>{
      const r=el.getBoundingClientRect(),b=el.closest('.coverage').getBoundingClientRect();
      return {viewBox:el.getAttribute('viewBox').trim().split(/[ ,]+/).map(Number),nodes:el.querySelectorAll('.map-node').length,
        events:getComputedStyle(el).pointerEvents,visibleW:Math.min(r.right,b.right)-Math.max(r.left,b.left),
        visibleH:Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)};
    });
    console.log('MAP',tag,JSON.stringify(frame));
    assert.deepEqual(frame.viewBox,[0,0,500,480]);
    assert.equal(frame.nodes,6);assert.equal(frame.events,'none');
    assert(frame.visibleW>=110&&frame.visibleH>=110,'map too small');
    await moving('sla');
    await p.waitForFunction(()=>[...document.querySelectorAll('.map-ring')].some(c=>Number(getComputedStyle(c).opacity)>.45));
    await shot('sla');
    const pause='#sla .coverage-control';
    const box=await p.locator(pause).boundingBox();
    assert(box.width>=44&&box.height>=44,'pause size');
    await click(pause);
    await stopped('sla','control');
    await click(pause);
    await moving('sla');
    await p.waitForTimeout(1250);
    await shot('sla-route');
    const privateTerms=await p.locator('main').innerText();
    assert(!/месяц|every 2 months|חודשיים/i.test(privateTerms),'maintenance frequency visible');
    assert.equal(await p.locator('[data-i18n="m3_label"],[data-i18n="m3_val"]').count(),0);
    if(lang==='he')assert.equal(await p.locator('#sla .sla-timing bdi[dir=ltr]').count(),2);
    await bounds('sla');
    // Check the actual service CTA, then leave both scenes fully out of view.
    await click('#sla .sla-info a[href="#quote"]');
    await ready('quote');
    await show('contact');
    for(const id of ['plans','sla'])await stopped(id,'offscreen');
    await p.emulateMedia({reducedMotion:'reduce'});
    for(const id of ['plans','sla']){
      await show(id);
      if(id==='sla'){await revealMap();await art.waitFor({state:'visible'});assert.equal(await p.locator(pause).isVisible(),false)}
      await p.waitForTimeout(300);
      await stopped(id,'reduced');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',tag);
  }catch(e){
    failed++;console.log('FAIL',tag,e.stack?.slice(0,750),errors);
    await shot('fail').catch(()=>{});
  }finally{await ctx.close()}
}
(async()=>{
  for(const [name,engine] of Object.entries({chromium,webkit})){
    const b=await engine.launch();
    try{
      const sizes=[[320,568,'ru'],[390,844,'he'],[1280,720,'ru'],[1440,900,'he'],
        name==='chromium'?[820,1024,'en']:[1366,768,'en']];
      // Bound parallelism so time-dependent assertions stay meaningful on small runners.
      for(let i=0;i<sizes.length;i+=3)await Promise.all(sizes.slice(i,i+3).map(size=>run(b,name,size)));
    }finally{await b.close()}
  }
  if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
