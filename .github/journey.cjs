'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.QA_OUT||'/tmp/isra-journey',url='http://127.0.0.1:4173/';
fs.mkdirSync(out,{recursive:true});
const report={environment:'Loopback. Chromium emulation. All external contacts intercepted. No delivery.',cases:[]};
async function run(browser,lang){
 const phone=lang==='ru',c={lang,checks:[],errors:[],observed:[],screens:[]};report.cases.push(c);
 const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1280,height:720},hasTouch:phone,isMobile:phone,locale:lang,serviceWorkers:'block'});
 await ctx.route('**/*',r=>{
   const x=new URL(r.request().url());
   return ((x.origin===new URL(url).origin||['fonts.googleapis.com','fonts.gstatic.com'].includes(x.hostname))&&r.request().method()==='GET')?r.continue():r.abort();
 });
 await ctx.addInitScript(l=>{
  localStorage.setItem('israbyte_lang',l);
  window.targets=[];
  window.open=href=>{window.targets.push(href);return null};
  document.addEventListener('click',e=>{
   const a=e.target.closest('a[href]');
   if(a&&new URL(a.href).origin!==location.origin){e.preventDefault();window.targets.push(a.href)}
  },true);
 },lang);
 const p=await ctx.newPage();p.setDefaultTimeout(5500);
 p.on('pageerror',err=>c.errors.push(String(err).slice(0,200)));
 p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)c.errors.push(r.status()+' '+r.url())});
 const L=s=>p.locator(s).first();
 const click=async s=>phone?L(s).tap():L(s).click();
 const test=async(label,fn)=>{try{await fn();c.checks.push(label)}catch(e){c.errors.push(label+' '+e.message.slice(0,200));console.log('FAIL',lang,c.errors.at(-1))}};
 const sleep=ms=>p.waitForTimeout(ms);
 const shot=async key=>{
  const name='journey-'+lang+'-'+key+'.png';await p.screenshot({path:path.join(out,name)});c.screens.push(name);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
 };
 const chapter=async id=>{
  if(phone){await p.waitForFunction(s=>location.hash==='#'+s,id);await sleep(250);return}
  await p.waitForFunction(s=>document.querySelectorAll('.chapter-current').length===1&&document.querySelector('#'+s+'.chapter-current:not([inert])')&&!document.querySelector('.chapter-incoming'),id);
  const current=await p.locator('header #chapter-dock a.chapter-link[aria-current]:not([aria-current=false])').evaluateAll(links=>links.map(a=>a.hash));
  assert.deepEqual(current,['#'+(id.startsWith('detail-')?'services':id)],'one current header section for '+id);
 };
 const section=async id=>{
  if(phone)await click('.menu-toggle');
  await click((phone?'#site-nav':'header #chapter-dock')+' a[href="#'+id+'"]');await chapter(id);
 };
 const capture=async s=>{
  await p.evaluate(()=>window.targets.length=0);
  await click(s);
  const result=await p.evaluate(()=>window.targets.slice());
  assert.equal(result.length,1,'expected one intercepted contact click');
  return new URL(result[0]);
 };
 async function contacts(prefix){
  const wa=await capture(prefix+' [data-contact="whatsapp"]');
  const tg=await capture(prefix+' [data-contact="telegram"]');
  assert.equal(wa.origin+wa.pathname,'https://wa.me/972542653361');
  assert.equal(tg.origin+tg.pathname,'https://t.me/merlinpach');
  const msg=wa.searchParams.get('text')||'';
  assert(({ru:/[а-я]/i,he:/[א-ת]/,en:/^[^א-תа-я]*[a-z][^א-תа-я]*$/i})[lang].test(msg),'WhatsApp draft language mismatch');
  return msg;
 }
 try{
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:18000});
  await p.waitForFunction(l=>document.documentElement.lang===l&&document.querySelector('#service-tab-1[role=tab]'),lang);await sleep(phone?600:1900);
  await test('hero WA/TG',()=>contacts('#home'));
  if(!phone)await test('wheel forward, back, forward',async()=>{
   await p.mouse.move(45,360);
   for(const [dy,dest]of [[600,'services'],[-600,'home'],[600,'services']]){
    for(let k=0;k<3;k++){
     await p.mouse.wheel(0,dy);await sleep(330);
     if(await L('#'+dest+'.chapter-current,#'+dest+'.chapter-incoming').count())break;
    }
    await chapter(dest);c.observed.push(dest);
   }
  });
  await test('services link and B2C quote',async()=>{
   if(phone){await click('#home .cta-group a[href="#services"]');await chapter('services')}
   else await section('services');
   await click('#service-tab-3');await sleep(500);
   await click('#service-panel-3 a[data-service]');await chapter('quote');
   assert.equal(await L('#quote-service').inputValue(),'s3_title');
  });
  await test('all six categories and 29 topics, mail body and WhatsApp draft',async()=>{
   if(!phone&&!await L('#quote.chapter-current').count()){await click('#chapter-dock a[href="#quote"]');await chapter('quote')}
   const service=L('#quote-service'),topic=L('#quote-topic'),details=L('#quote-details');
   const texts=new Set();
   for(const cat of ['s1_title','s2_title','s3_title','p1_title','p2_title','p3_title']){
    await service.selectOption(cat);
    const keys=await topic.locator('option').evaluateAll(opts=>opts.map(o=>o.value));
    assert(keys.length>1);
    for(const key of keys){
     await topic.selectOption(key);const txt=await details.inputValue();
     assert(txt.length>18);texts.add(txt);
     const mail=new URL(await L('#quote-mail').getAttribute('href'));
     assert.equal(mail.pathname,'pasha@israbyte.net');
     assert(mail.searchParams.get('subject')&&mail.searchParams.get('body').includes(txt));
    }
   }
   c.topics=texts.size; assert.equal(texts.size,29);
   await service.selectOption('s1_title');await topic.selectOption('office365');
   assert.match(await details.inputValue(),/365/);
   await shot('quote');
   const msg='QA + Microsoft 365 & Wi-Fi #1';
   await details.fill(msg);await topic.selectOption('audit');await topic.selectOption('office365');
   assert.equal(await details.inputValue(),msg);
   const mail=await capture('#quote-mail'),wa=await capture('#quote-form button[type=submit]');
   assert.equal(wa.origin+wa.pathname,'https://wa.me/972542653361');
   assert.equal(mail.protocol,'mailto:');
   assert(wa.searchParams.get('text').includes(msg)&&mail.searchParams.get('body').includes(msg));
  });
  await test('plans',async()=>{await section('plans');await shot('plans');assert.equal(await p.locator('#plans .plan-card:visible').count(),3)});
  const plans=new Set();
  for(let i=0;i<3;i++)await test('plan WA/TG '+(i+1),async()=>{
   const msg=await contacts('#chapter-plan-'+i);assert(!plans.has(msg));plans.add(msg);
  });
  await test('SLA link',async()=>{await section('sla');await sleep(600);await shot('sla');assert(await L('#sla').evaluate(el=>el.getBoundingClientRect().top<innerHeight&&el.getBoundingClientRect().bottom>0))});
  await test('contacts',async()=>{await section('contact');await shot('contact');await contacts('#contact')});
  for(const [s,expected]of [['#contact .btn-mail','mailto:pasha@israbyte.net'],['footer [data-contact=ft_mobile]','tel:+972542653361'],['footer [data-contact=ft_office]','tel:+97283740325'],['footer [data-contact=ft_email]','mailto:pasha@israbyte.net']]){
   await test(s,async()=>assert.equal((await capture(s)).href,expected));
  }
  if(!phone)await test('header dots, detail, FAQ and Back',async()=>{
   await click('#chapter-dock a[href="#services"]');await chapter('services');
   await click('#service-tab-2');await sleep(500);await click('#service-panel-2 .service-details');await chapter('detail-equipment');
   await click('#detail-equipment summary');assert(await L('#detail-equipment details[open]').count());
   await p.goBack();await chapter('services');assert.equal(await L('#service-tab-2').getAttribute('aria-selected'),'true');
  });
  else await test('header home',async()=>{await click('.phone-home');await chapter('home');assert(await p.evaluate(()=>window.scrollY<100))});
 }catch(e){c.errors.push(e.message.slice(0,280))}finally{
  if(c.errors.length)await shot('diagnostic').catch(()=>{});
  await ctx.close();console.log('JOURNEY',lang,c.checks.length,c.errors);
 }
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{await Promise.all(['ru','en','he'].map(lang=>run(browser,lang)))}finally{await browser.close();fs.writeFileSync(path.join(out,'journey.json'),JSON.stringify(report,null,2))}
 if(report.cases.some(c=>c.errors.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
