const editorPreview = window.self !== window.top && new URLSearchParams(window.location.search).get('editorPreview') === '1';
    function setLanguage(lang) {
      if (!translations[lang]) lang = 'he';
      const dict = translations[lang];
      document.documentElement.lang = lang;
      document.documentElement.dir = dict.dir;
      const pageService = document.body.dataset.servicePage;
      document.title = pageService && dict[pageService+'_title'] ? dict[pageService+'_title']+' | Israbyte IT' : dict.title;

      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) el.textContent = dict[key];
      });

      const mobile=dict.ft_mobile||'+972-54-2653361',office=dict.ft_office||'+972-8-3740325';
      const tel=v=>'+'+v.replace(/\D/g,'');
      if(/^\+[1-9][0-9 ()-]{6,24}$/.test(mobile)&&/^\d{7,15}$/.test(mobile.replace(/\D/g,''))){
        document.querySelectorAll('[data-contact="ft_mobile"]').forEach(a=>a.href='tel:'+tel(mobile));
        document.querySelectorAll('[data-contact="whatsapp"]').forEach(a=>{const u=new URL(a.href);u.pathname='/'+mobile.replace(/\D/g,'');a.href=u.href;});
      }
      if(/^\+[1-9][0-9 ()-]{6,24}$/.test(office)&&/^\d{7,15}$/.test(office.replace(/\D/g,'')))document.querySelectorAll('[data-contact="ft_office"]').forEach(a=>a.href='tel:'+tel(office));
      if(/^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(dict.ft_email||''))document.querySelectorAll('[data-contact="ft_email"]').forEach(a=>a.href='mailto:'+dict.ft_email);
      if(/^[A-Za-z0-9_]{5,32}$/.test(dict.ft_telegram||''))document.querySelectorAll('[data-contact="telegram"]').forEach(a=>a.href='https://t.me/'+dict.ft_telegram);

      document.querySelectorAll('.lang-btn').forEach(btn => {
        const active = btn.getAttribute('data-lang') === lang;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        el.placeholder = dict[el.dataset.i18nPlaceholder] || '';
      });
      try {
        if (!editorPreview) localStorage.setItem('israbyte_lang', lang);
      } catch (e) {}
    }

    function detectInitialLanguage() {
      try {
        const saved = localStorage.getItem('israbyte_lang');
        if (saved && translations[saved]) return saved;
      } catch (e) {}

      const langs = navigator.languages || [navigator.language || 'he'];
      for (const l of langs) {
        const code = l.toLowerCase().slice(0, 2);
        if (code === 'he' || code === 'iw') return 'he';
        if (code === 'ru') return 'ru';
        if (code === 'en') return 'en';
      }
      return 'he';
    }

    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => setLanguage(btn.getAttribute('data-lang')));
    });

    setLanguage(detectInitialLanguage());
/* Accessible mobile navigation */
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.getElementById('site-nav');
function closeMenu() {
  navigation.classList.remove('menu-open');
  menuButton.setAttribute('aria-expanded','false');
}
menuButton.addEventListener('click', () => {
  const open = navigation.classList.toggle('menu-open');
  menuButton.setAttribute('aria-expanded',String(open));
});
navigation.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && navigation.classList.contains('menu-open')) { closeMenu(); menuButton.focus(); } });
document.addEventListener('click',e=>{ if(!navigation.contains(e.target)&&!menuButton.contains(e.target)) closeMenu(); });

/* Service selection and on-demand message. No backend or storage. */
const serviceSelect = document.getElementById('quote-service');
document.querySelectorAll('[data-service]').forEach(link=>link.addEventListener('click',()=>{serviceSelect.value=link.dataset.service;}));
document.getElementById('quote-form').addEventListener('submit', e=>{
  e.preventDefault();
  if(editorPreview){window.parent.postMessage({type:'editor:notice',message:'В предпросмотре отправка отключена.'},window.location.origin);return;}
  const dict=translations[document.documentElement.lang] || translations.he;
  const service=dict[serviceSelect.value];
  if(!service) { serviceSelect.reportValidity(); return; }
  const details=document.getElementById('quote-details').value.trim();
  const msg=[dict.quote_greeting,dict.quote_subject+': '+service,details?dict.quote_message+': '+details:''].filter(Boolean).join('\n');
  window.open('https://wa.me/'+(dict.ft_mobile||'+972-54-2653361').replace(/\D/g,'')+'?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');
});

/* Scroll and section navigation */
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
const motionOff=()=>motionPreference.matches||document.documentElement.dataset.motion==='off';
const anchorLinks=[...navigation.querySelectorAll('a[href^="#"]')];
const anchorSections=anchorLinks.map(link=>document.querySelector(link.getAttribute('href'))).filter(Boolean);
let scrollQueued=false;
function updateScroll(){
  const total=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
  document.querySelector('header').style.setProperty('--scroll-progress',Math.min(100,Math.max(0,window.scrollY/total*100))+'%');
  let current=null;
  [...anchorSections].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).forEach(s=>{if(s.getBoundingClientRect().top<=Math.max(130,window.innerHeight*.35))current=s;});
  anchorLinks.forEach(a=>{if(current&&a.getAttribute('href')==='#'+current.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  scrollQueued=false;
}
window.addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(updateScroll);}},{passive:true});
window.addEventListener('resize',updateScroll);
document.addEventListener('israbyte:appearance',updateScroll);
updateScroll();

/* Same-page links only: an eased, bounded journey, always interruptible by
   natural scrolling. Preserve hashes, keyboard navigation and reduced motion. */
let anchorFrame=0;
const cancelAnchor=()=>{if(anchorFrame)cancelAnimationFrame(anchorFrame);anchorFrame=0;};
for(const kind of ['wheel','touchstart','pointerdown'])window.addEventListener(kind,cancelAnchor,{passive:true});
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End','Escape',' '].includes(e.key))cancelAnchor();});
window.addEventListener('popstate',cancelAnchor);
function anchorDestination(target){
  const header=document.querySelector('header');
  const offset=(header?.getBoundingClientRect().height||0)+18;
  return Math.max(0,Math.min(document.documentElement.scrollHeight-window.innerHeight,window.scrollY+target.getBoundingClientRect().top-offset));
}
function finishAnchor(target,keyboard,alreadyFocused){
  if(keyboard&&!alreadyFocused){
    if(!target.hasAttribute('tabindex')){target.setAttribute('tabindex','-1');target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});}
    target.focus({preventScroll:true});
  }
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest?.('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;
  const url=new URL(a.href,location.href);
  if(url.origin!==location.origin||url.pathname!==location.pathname||url.search!==location.search||!url.hash)return;
  let target;try{target=document.getElementById(decodeURIComponent(url.hash.slice(1)));}catch(_){return;}if(!target)return;
  e.preventDefault();cancelAnchor();
  if(location.hash!==url.hash)history.pushState(null,'',url.hash);
  const keyboard=e.detail===0,alreadyFocused=a.hasAttribute('data-open-brand');
  const start=window.scrollY,dest=anchorDestination(target),delta=dest-start;
  if(motionOff()||Math.abs(delta)<3){window.scrollTo({top:dest,behavior:'instant'});finishAnchor(target,keyboard,alreadyFocused);return;}
  const subtle=document.documentElement.dataset.motion==='subtle';
  const duration=subtle?Math.min(340,200+Math.abs(delta)*.065):Math.min(720,320+Math.abs(delta)*.10);
  let started;
  function tick(time){
    if(started===undefined)started=time;
    const t=Math.min(1,(time-started)/duration),eased=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
    window.scrollTo({top:start+delta*eased,behavior:'instant'});
    if(t<1){anchorFrame=requestAnimationFrame(tick);}else{anchorFrame=0;finishAnchor(target,keyboard,alreadyFocused);}
  }
  anchorFrame=requestAnimationFrame(tick);
});
document.addEventListener('israbyte:appearance',cancelAnchor);
motionPreference.addEventListener?.('change',cancelAnchor);

if('IntersectionObserver' in window && !motionOff()){
  const revealObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('reveal-wait');entry.target.classList.add('reveal-in');revealObserver.unobserve(entry.target);}});
  },{threshold:.12});
  document.querySelectorAll('.section-head,.service-card,.plan-card,.sla-strip,.quote-form,.cta-box').forEach(el=>{
    if(el.getBoundingClientRect().top>window.innerHeight){el.classList.add('reveal-wait');revealObserver.observe(el);}
  });
}
/* Lightweight animated network, decorative only. Static for reduced motion. */
const canvas=document.querySelector('.network-canvas');
const ctx=canvas?.getContext('2d');
if(ctx){
  let width=0,height=0,visible=true,frame=0,points=[];
  const ratio=()=>Math.min(1.5,window.devicePixelRatio||1);
  function resizeNetwork(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    canvas.width=Math.round(width*ratio());canvas.height=Math.round(height*ratio());
    ctx.setTransform(ratio(),0,0,ratio(),0,0);
    const count=width<620?24:46;
    points=Array.from({length:count},(_,i)=>({x:((i*37.17+13)%100)/100*width,y:((i*61.83+7)%100)/100*height,phase:i*1.47}));
    if(motionOff() || !visible) drawNetwork(0);
  }
  function drawNetwork(t){
    ctx.clearRect(0,0,width,height);
    const motion=motionOff()?0:t/(document.documentElement.dataset.motion==='subtle'?3600:1800);
    const nodes=points.map(p=>({x:p.x+Math.cos(motion+p.phase)*15,y:p.y+Math.sin(motion*.73+p.phase)*13}));
    const maxDist=width<620?95:145;
    for(let i=0;i<nodes.length;i++){
      const p=nodes[i];
      for(let j=i+1;j<nodes.length;j++){
        const q=nodes[j], d=Math.hypot(p.x-q.x,p.y-q.y);
        if(d<maxDist){ctx.strokeStyle='rgba(0,194,255,'+((1-d/maxDist)*.26)+')';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
      }
      ctx.fillStyle=i%5===0?'rgba(0,194,255,.8)':'rgba(122,185,255,.35)';
      ctx.beginPath();ctx.arc(p.x,p.y,i%5===0?2.3:1.25,0,Math.PI*2);ctx.fill();
    }
  }
  let lastPaint=0;
  function animate(t){if(t-lastPaint>=32){drawNetwork(t);lastPaint=t;}frame=requestAnimationFrame(animate);}
  function syncNetwork(){
    if(frame){cancelAnimationFrame(frame);frame=0;}
    if(!motionOff()&&visible&&!document.hidden) frame=requestAnimationFrame(animate);
    else drawNetwork(0);
  }
  resizeNetwork();
  if('ResizeObserver' in window)new ResizeObserver(resizeNetwork).observe(canvas);else window.addEventListener('resize',resizeNetwork);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncNetwork();}).observe(canvas);
  document.addEventListener('visibilitychange',syncNetwork);
  motionPreference.addEventListener?.('change',syncNetwork);
  document.addEventListener('israbyte:appearance',syncNetwork);
  syncNetwork();
}

/* Preview channel is available only inside a same-origin editor iframe.
   It changes the in-memory dictionary, never a file or the production site. */
if (editorPreview) {
  const allowedLanguages = ['he','ru','en'];
  function validEditorDraft(draft) {
    return draft && allowedLanguages.every(lang => {
      const incoming=draft[lang], current=translations[lang];
      return incoming && Object.keys(incoming).length===Object.keys(current).length &&
        incoming.dir===current.dir &&
        Object.keys(current).every(k=>Object.prototype.hasOwnProperty.call(incoming,k)&&typeof incoming[k]==='string'&&incoming[k].length<=2500);
    });
  }
  window.addEventListener('message',event=>{
    if(event.origin!==window.location.origin||event.source!==window.parent||event.data?.type!=='editor:content')return;
    const {draft,lang}=event.data;
    if(!allowedLanguages.includes(lang)||!validEditorDraft(draft))return;
    for(const language of allowedLanguages) for(const key of Object.keys(translations[language])) if(key!=='dir') translations[language][key]=draft[language][key];
    setLanguage(lang);
  });
  document.addEventListener('click',event=>{
    const link=event.target.closest?.('a[href]');
    if(!link)return;
    const url=new URL(link.href,window.location.href);
    if(url.origin!==window.location.origin){
      event.preventDefault();
      window.parent.postMessage({type:'editor:notice',message:'Внешние ссылки отключены в предпросмотре.'},window.location.origin);
    }else if(url.pathname!==window.location.pathname||!url.searchParams.has('editorPreview')){
      event.preventDefault();
      url.searchParams.set('editorPreview','1');
      window.location.href=url.href;
    }
  });
  window.parent.postMessage({type:'editor:ready',path:window.location.pathname},window.location.origin);
}

