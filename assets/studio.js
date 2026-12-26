/* Presentation only. Use the Israeli work week and local daylight saving time.
   "Open" follows the posted schedule, not live presence or public holidays. */
'use strict';
(() => {
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Asia/Jerusalem',weekday:'short',hour:'2-digit',hourCycle:'h23'
  });
  function inHours(now) {
    const {weekday,hour}=Object.fromEntries(clock.formatToParts(now).map(p=>[p.type,p.value]));
    return weekday!=='Sat' && Number(hour)>=9 && Number(hour)<(weekday==='Fri'?12:19);
  }
  if(typeof module==='object'&&module.exports){module.exports={inHours};return;}
  const labels={
    ru:{call:'Позвонить',office:'Офис',mail:'Почта',hours:'Часы работы в Израиле',timing:'Когда ждать ответа и выезда',talk:'Обсудить условия SLA',owner:'Павел Чечулин',closed:'Вне рабочих часов'},
    en:{call:'Call',office:'Office',mail:'Email',hours:'Business hours in Israel',timing:'Response and on-site visits',talk:'Discuss SLA terms',owner:'Pavel Chechulin',closed:'Outside business hours'},
    he:{call:'התקשרו',office:'משרד',mail:'דוא״ל',hours:'שעות פעילות בישראל',timing:'זמני תגובה והגעה',talk:'בירור תנאי השירות',owner:'פבל צ׳צ׳ולין',closed:'מחוץ לשעות הפעילות'}
  };
  const status=document.querySelector('#home .status-dot');
  const lang=()=>document.documentElement.lang;
  const refresh=()=>{
    const t=labels[lang()]||labels.he;
    for(const el of document.querySelectorAll('[data-studio]'))el.textContent=t[el.dataset.studio];
    if(!status)return;
    const dict=translations[lang()]||translations.he;
    const open=inHours(new Date());
    status.classList.toggle('off-hours',!open);
    const value=open?dict.card_status:t.closed;
    if(status.textContent!==value)status.textContent=value;
    status.title=[dict.sla3_t,dict.sla3_d].join(' · ');
  };
  refresh();
  document.addEventListener('israbyte:language',refresh);
  if(status){
    window.setInterval(()=>{if(!document.hidden)refresh();},60000);
    window.addEventListener('pageshow',refresh);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  }
  const ns='http://www.w3.org/2000/svg';
  function glyph(target,viewBox,paths,style){
    if(!target)return;
    const icon=document.createElementNS(ns,'svg');
    icon.setAttribute('class',style);icon.setAttribute('viewBox',viewBox);
    icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');
    for(const d of paths){
      const p=document.createElementNS(ns,'path');p.setAttribute('d',d);icon.append(p);
    }
    target.prepend(icon);
  }
  const platePaths=[
    ['M6 18 28 7l22 11-22 11z','M6 25l22 11 22-11','M6 32l22 11 22-11'],
    [Array.from({length:13},(_,i)=>'M'+(4+i*4)+' 36v-'+(i%3===0?21:10)).join(' '),'M4 12h24M28 8v8'],
    ['M7 17h24q5 0 5 5v6q0 5 5 5h8','M3 13h8v8H3zM23 13h8v8h-8zM45 29h8v8h-8z']
  ];
  document.querySelectorAll('#plans .plan-card').forEach((card,i)=>glyph(card,'0 0 56 48',platePaths[i],'studio-plan-art'));
  glyph(document.querySelector('label[for="quote-service"]'),'0 0 24 24',['M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z'],'studio-field-icon');
  glyph(document.querySelector('label[for="quote-topic"]'),'0 0 24 24',['M3 4h18v13H9l-5 4V4zm5 5h8m-8 4h5'],'studio-field-icon');
  glyph(document.querySelector('label[for="quote-details"]'),'0 0 24 24',['m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4'],'studio-field-icon');
  // The language switch replaces label text. Reinsert the existing node once.
  for(const icon of document.querySelectorAll('.studio-field-icon')){
    const label=icon.parentElement;
    new MutationObserver(()=>{if(!label.contains(icon))label.prepend(icon)}).observe(label,{childList:true});
  }
  const sla=document.getElementById('sla');
  if(sla && 'IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        sla.classList.add('coverage-arrival');observer.disconnect();
      }
    },{threshold:0.12});
    observer.observe(sla);
  }
})();
