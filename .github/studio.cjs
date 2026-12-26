'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=process.env.QA_OUT || '/tmp/isra-studio', origin='http://127.0.0.1:4173';
fs.mkdirSync(out,{recursive:true});
const report={browser:'Chromium, loopback with project CSP, touch emulation on 390x844',cases:[]};
async function run(browser,lang,phone=false){
  const viewport=phone?{width:390,height:844}:{width:1280,height:720}, tag=lang+'-'+viewport.width;
  const c={lang,viewport,checks:[],issues:[],measurements:{},film:[],screens:[]};report.cases.push(c);
  const ctx=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,locale:lang,serviceWorkers:'block'});
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(r.request().method()==='GET'&&(u.origin===origin||['fonts.googleapis.com','fonts.gstatic.com'].includes(u.hostname)))return r.continue();
    return r.abort();
  });
  await ctx.addInitScript(l=>{
    localStorage.setItem('israbyte_lang',l);
    window.open=()=>null;
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[href]');if(a&&new URL(a.href).origin!==location.origin)e.preventDefault();
    },true);
  },lang);
  const p=await ctx.newPage();p.setDefaultTimeout(3900);
  const issue=(label,error)=>{const msg=label+' '+String(error.message||error).slice(0,220);c.issues.push(msg);console.log('ISSUE',tag,msg)};
  p.on('pageerror',e=>issue('pageerror',e));
  p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)issue('http',r.status()+' '+r.url())});
  const check=async(label,fn)=>{try{await fn();c.checks.push(label)}catch(e){issue(label,e)}};
  const L=s=>p.locator(s).first(), click=s=>phone?L(s).tap():L(s).click();
  const navLink=id=>(phone?'#site-nav':'header #chapter-dock')+' a[href="#'+id+'"]';
  // The inactive dots have small glyphs but the entire link should be usable.
  // Verify the displayed tooltip, not just the hidden accessible name.
  async function labelVisible(id,keyboard=false){
    await p.waitForFunction(({selector,keyboard})=>{
      const link=document.querySelector(selector),label=link?.querySelector('.chapter-label');
      if(!label||!label.textContent.trim()||(keyboard&&document.activeElement!==link))return false;
      const b=label.getBoundingClientRect();
      if(b.width<8||b.height<8||b.left<0||b.right>innerWidth||b.top<0||b.bottom>innerHeight)return false;
      for(let el=label;el;el=el.parentElement){
        const style=getComputedStyle(el);
        if(style.visibility!=='visible'||Number(style.opacity)<.85)return false;
        const r=el.getBoundingClientRect();
        if(style.overflowX!=='visible'&&(b.left<r.left-1||b.right>r.right+1))return false;
        if(style.overflowY!=='visible'&&(b.top<r.top-1||b.bottom>r.bottom+1))return false;
      }
      return true;
    },{selector:navLink(id),keyboard});
    const link=L(navLink(id)),label=(await link.locator('.chapter-label').textContent()).trim();
    assert.equal((await link.getAttribute('aria-label')||label).includes(label),true,'visible name in accessible label');
    if(id!=='sla')assert(({ru:/[а-я]/i,he:/[א-ת]/,en:/[a-z]/i})[lang].test(label),'localized label for '+id);
  }
  const section=async id=>{
    if(phone){await p.waitForFunction(id=>location.hash==='#'+id,id);await p.waitForTimeout(150);return}
    await p.waitForFunction(id=>document.querySelector('#'+id+'.chapter-current:not([inert])')&&!document.querySelector('.chapter-incoming')&&!document.documentElement.hasAttribute('data-chapter-motion'),id);
  };
  const visit=async id=>{
    if(phone)await click('.menu-toggle');
    await click(navLink(id));await section(id);
    if(phone)assert.equal(await L('.menu-toggle').getAttribute('aria-expanded'),'false');
  };
  async function inspect(id,name=id){
    await check('layout '+name,async()=>{
      const m=await p.evaluate(id=>{
        const box=id==='detail-home'&&document.body.dataset.servicePage?document.querySelector('.detail-hero'):document.getElementById(id);
        return {docX:document.documentElement.scrollWidth-innerWidth,x:box.scrollWidth-box.clientWidth,
          y:box.scrollHeight-box.clientHeight,height:box.clientHeight,focus:document.activeElement?.closest('main>section')?.id||document.activeElement.tagName};
      },id);
      c.measurements[name]=m;
      assert(m.height>0&&m.docX<=1&&m.x<=1,'no visible panel or horizontal overflow '+JSON.stringify(m));
      if(!phone&&!id.startsWith('detail-'))assert(m.y<=2,'extra vertical scroll '+m.y+'px');
    });
    if(lang==='ru'||phone||c.issues.length)await check('capture '+name,async()=>{
      const filename=tag+'-'+name+'.png';await p.screenshot({path:path.join(out,filename)});c.screens.push(filename);
    });
  }
  // Attach to the original element before the action. The browser's own clock
  // records the mid-flight state even when several contexts render in parallel.
  async function film(direction,action,id,selector) {
    await p.evaluate(()=>{
      const video=window.originalVideo ||= document.querySelector('#service-panel-3 .depth-repair video');
      window.midFrame=null;
      const observer=new MutationObserver(()=>{
        if(!document.querySelector('.shared-art'))return;
        observer.disconnect();
        setTimeout(()=>{window.midFrame={same:!!video&&video===document.querySelector('.shared-art video'),playing:!!video&&!video.paused,time:video?.currentTime,progress:document.documentElement.dataset.chapterMotion}},430);
      });
      observer.observe(document.querySelector('main'),{childList:true});
      setTimeout(()=>observer.disconnect(),2700);
    });
    await action();
    await section(id);
    const data=await p.evaluate(selector=>{
      const v=document.querySelector(selector);
      return {middle:window.midFrame,landed:!!v&&v===window.originalVideo,playing:!!v&&!v.paused,stale:document.querySelectorAll('.shared-art').length,
        focus:document.activeElement.closest('main>section')?.id};
    },selector);
    c.film.push({direction,...data});
    assert(data.middle?.same&&data.middle.playing&&data.landed&&data.playing&&!data.stale,JSON.stringify(data));
    if(direction==='open')assert.equal(data.focus,id);
  }
  try {
    await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:16000});
    await p.waitForFunction(l=>document.documentElement.lang===l&&document.querySelector('#service-tab-3[role=tab]'),lang);
    if(phone)await p.waitForTimeout(300);else await section('home');
    await inspect('home');
    await check('single header navigation',async()=>{
      assert.equal(await p.locator('#chapter-dock:visible').count(),phone?0:1);
      assert.equal(await p.locator('header .menu-toggle:visible').count(),phone?1:0);
      assert.equal(await p.locator('#site-nav:visible').count(),0);
      assert.equal(await p.locator('.chapter-arrow:visible').count(),0);
      if(phone)return;
      const links=p.locator('header #chapter-dock a.chapter-link:visible');
      assert.deepEqual(await links.evaluateAll(as=>as.map(a=>a.hash).sort()),['#contact','#home','#plans','#quote','#services','#sla']);
      assert(await links.evaluateAll(as=>as.every(a=>a.tabIndex===0)),'each section is a tab stop');
      await labelVisible('home');
    });
    if(!phone)await check('hover reveals localized section name',async()=>{
      await L(navLink('services')).hover();await labelVisible('services');
      const filename=tag+'-tooltip.png';await p.screenshot({path:path.join(out,filename)});c.screens.push(filename);
      await p.mouse.move(16,360);
    });
    await check('first navigation',()=>visit('services'));
    for(const n of [1,2,3]){
      await check('tab '+n,async()=>{
        if(n!==1)await click('#service-tab-'+n);
        assert.equal(await L('#service-tab-'+n).getAttribute('aria-selected'),'true');
      });
      if(lang==='ru'||phone)await p.waitForTimeout(n===1?3100:n===2?3650:1300);
      await inspect('services','services-'+n);
    }
    const openDetails=()=>click('#service-panel-3 .service-details');
    if(phone){
      await check('first tap opens canonical details',async()=>{
        await openDetails();await p.waitForURL('**/services/home/');
        await L('body[data-service-page="s3"] [data-request-topic="power"]').waitFor({state:'visible'});
      });
    }else{
      await check('playback',()=>p.waitForFunction(()=>document.querySelector('#service-panel-3 video.playing')?.currentTime>0));
      await check('continuous open',()=>film('open',openDetails,'detail-home','#detail-home .depth-repair video'));
    }
    await inspect('detail-home');
    if(!phone){
      await check('continuous Back',()=>film('back',()=>p.goBack(),'services','#service-panel-3 .depth-repair video'));
      await check('reopen details',async()=>{await openDetails();await section('detail-home')});
    }
    await check('shortcut to editable draft',async()=>{
      await click('[data-request-topic="power"]');await section('quote');
      assert.equal(await L('#quote-service').inputValue(),'s3_title');
      assert.equal(await L('#quote-topic').inputValue(),'power');
      const draft=await L('#quote-details').inputValue();
      assert(draft.length>20&&new URL(await L('#quote-mail').getAttribute('href')).searchParams.get('body').includes(draft));
    });
    await inspect('quote');
    const setLang=async dest=>{
      if(phone)await click('.menu-toggle');
      await click('header .lang-btn[data-lang="'+dest+'"]');
      await p.waitForFunction(l=>document.documentElement.lang===l&&!document.documentElement.hasAttribute('data-language-motion'),dest);
    };
    await check('preserve draft and topic on language switch',async()=>{
      await L('#quote-details').fill('Local QA only 365');
      await setLang(lang==='he'?'en':'he');
      assert.equal(await L('#quote-topic').inputValue(),'power');
      assert.equal(await L('#quote-details').inputValue(),'Local QA only 365');
      await setLang(lang);
    });
    if(phone){
      await check('Back from request',async()=>{
        await p.goBack();await p.waitForFunction(()=>!location.hash&&document.body.dataset.servicePage==='s3');
        await p.goBack();await section('services');
        assert.equal(await L('#service-tab-3').getAttribute('aria-selected'),'true');
      });
      if(new URL(p.url()).pathname!=='/')await p.goto(origin+'/',{waitUntil:'domcontentloaded'});
    }
    for(const id of ['plans','sla','contact']){
      await check('navigate '+id,()=>visit(id));await inspect(id);
    }
    await check('rapid links last selection wins',async()=>{
      for(const id of ['services','plans','sla']){
        if(phone)await click('.menu-toggle');
        await click(navLink(id));
      }
      await section('sla');assert.equal(new URL(p.url()).hash,'#sla');
      if(!phone)assert(await L('#sla').evaluate(el=>el.contains(document.activeElement)));
    });
    if(!phone)await check('Tab reveals request name and Enter focuses request',async()=>{
      await p.mouse.move(16,360);
      await L(navLink('sla')).focus();await p.keyboard.press('Tab');
      await labelVisible('quote',true);
      await p.keyboard.press('Enter');
      await p.waitForFunction(()=>document.querySelector('#quote:not([inert])')?.contains(document.activeElement));
      await section('quote');
      assert(await L('#quote').evaluate(el=>el.contains(document.activeElement)));
    });
  } catch(e) {issue('run',e)}
  finally {
    if(c.issues.length)await p.screenshot({path:path.join(out,tag+'-failure.png')}).catch(()=>{});
    console.log('STUDIO',tag,'checks',c.checks.length,'issues',c.issues.length,JSON.stringify(c.measurements));
    await ctx.close();
  }
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{await Promise.all([run(browser,'ru'),run(browser,'en'),run(browser,'he'),run(browser,'he',true)])}
  finally {fs.writeFileSync(path.join(out,'studio.json'),JSON.stringify(report,null,2));await browser.close()}
  if(report.cases.some(c=>c.issues.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
