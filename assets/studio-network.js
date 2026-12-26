/* Light on the original coverage artwork. Coordinates belong to the artwork,
   never to the page direction, a geocoder or a live location feed. */
'use strict';
(() => {
  const hubs = [[288,90],[253,110],[222,180],[270,211],[211,267],[245,392]];
  // Close the loop using the existing dashed return arcs in coverage.svg.
  const legs = [[1],[2],[3],[4],[5],[3,368,318],[1],[4,93,151],[2],[0,406,157]];
  function route() {
    let d='M'+hubs[0].join(' '), length=0, from=hubs[0];
    const arrivals=[{index:0,at:0}];
    for (const [index,x,y] of legs) {
      const to=hubs[index];
      if (x===undefined) {
        d+='L'+to.join(' ');
        length+=Math.hypot(to[0]-from[0],to[1]-from[1]);
      } else {
        d+='Q'+[x,y,...to].join(' ');
        // A short, one-time measurement also works while this chapter is hidden.
        let prev=from;
        for(let i=1;i<=32;i++){
          const t=i/32,u=1-t;
          const a=u*u*from[0]+2*u*t*x+t*t*to[0], b=u*u*from[1]+2*u*t*y+t*t*to[1];
          length+=Math.hypot(a-prev[0],b-prev[1]);
          prev=[a,b];
        }
      }
      if(index!==0)arrivals.push({index,at:length});
      from=to;
    }
    return {d,arrivals:arrivals.map(({index,at})=>({index,phase:at/length}))};
  }
  if (typeof module==='object' && module.exports){module.exports={route,hubs};return;}
  const plans=document.getElementById('plans'),sla=document.getElementById('sla');
  if(!plans||!sla)return;
  const root=document.documentElement, art=sla.querySelector('.coverage-art');
  const svg=(name,attrs)=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    return el;
  };
  const layer=(cls,viewBox,ratio='xMidYMid meet')=>svg('svg',{
    class:cls,viewBox,preserveAspectRatio:ratio,fill:'none','aria-hidden':true,focusable:'false'
  });
  const path=(d,cls)=>svg('path',{d,class:cls,pathLength:100});
  // Monogram rails in the free space beyond the headline. Each light appears
  // on the upper bevel of the corresponding card, clear of all its text.
  const rail=layer('plan-circuit','0 0 360 98','xMaxYMid meet');
  for(const [i,d] of [
    'M8 74H109Q143 74 158 51T209 28H298',
    'M14 83H114Q148 83 163 60T214 37H320',
    'M20 92H119Q153 92 168 69T219 46H342'
  ].entries()){
    const track=svg('g',{class:'plan-track'});
    track.append(path(d,'rail-line'),path(d,'rail-light'),
      svg('circle',{cx:298+i*22,cy:28+i*9,r:3,class:'rail-pin'}));
    rail.append(track);
  }
  plans.querySelector('.section-head').append(rail);
  const cards=[...plans.querySelectorAll('.plan-card')];
  for(const card of cards){
    const cap=layer('plan-cap','0 0 360 12','none');
    const d='M8 1H352';
    cap.append(path(d,'plan-signal plan-haze'),path(d,'plan-signal plan-tip'));
    card.append(cap);
  }
  const ruler=layer('timing-rail','0 0 500 14','none');
  ruler.append(path('M0 11H500','timing-tail'),path('M0 11H500','timing-head'));
  sla.querySelector('.sla-response').append(ruler);
  const map=layer('coverage-network','0 0 500 480');
  const {d,arrivals}=route();
  map.append(path(d,'map-signal map-plume'),path(d,'map-signal map-streak'),path(d,'map-signal map-tip'));
  const nodes=hubs.map(([x,y])=>svg('g',{class:'map-node',transform:'translate('+x+' '+y+')'}));
  for(const {index,phase} of arrivals){
    const ping=svg('g',{class:'map-ping'});
    ping.style.setProperty('--phase',phase.toFixed(6));
    ping.append(svg('circle',{r:13,class:'map-aura'}),svg('circle',{r:8,class:'map-ring'}));
    nodes[index].append(ping);
  }
  map.append(...nodes);
  art.append(map);
  // Numeric spans need LTR isolation inside Hebrew, not a reversed clock range.
  function isolateHours(){
    if(root.dir!=='rtl')return;
    for(const el of document.querySelectorAll('[data-i18n="sla3_t"],[data-i18n="sla3_d"]')){
      const text=el.textContent, hours=/\d{1,2}:\d{2}\s*[–—-]\s*\d{1,2}:\d{2}/.exec(text);
      if(!hours||el.querySelector('bdi'))continue;
      const range=document.createElement('bdi');range.dir='ltr';range.textContent=hours[0];
      el.replaceChildren(text.slice(0,hours.index),range,text.slice(hours.index+hours[0].length));
    }
  }
  isolateHours();
  document.addEventListener('israbyte:language',isolateHours);
  if(!('IntersectionObserver' in window))return;
  const control=document.createElement('button');
  control.type='button';control.className='coverage-control';
  const icon=layer('coverage-symbol','0 0 24 24');
  icon.append(path('M9 6V18M15 6V18','pause-symbol'),path('M8 5L19 12 8 19Z','play-symbol'));
  control.append(icon);
  const labels={
    ru:['Приостановить анимацию карты','Продолжить анимацию карты'],
    he:['השהיית הנפשת המפה','המשך הנפשת המפה'],
    en:['Pause map animation','Resume map animation']
  };
  function label(){
    control.title=(labels[root.lang]||labels.he)[Number(sla.classList.contains('map-paused'))];
    control.setAttribute('aria-label',control.title);
  }
  control.addEventListener('click',()=>{sla.classList.toggle('map-paused');label();});
  document.addEventListener('israbyte:language',label);
  label();
  sla.querySelector('.coverage').append(control);
  const info=sla.querySelector('.sla-response'),figure=art.parentElement;
  const inView=new Set();
  function sync(){
    const visible=node=>!document.hidden&&inView.has(node);
    plans.classList.toggle('signal-on',visible(plans));
    for(const card of cards)card.classList.toggle('cap-on',visible(card));
    sla.classList.toggle('signal-on',visible(figure));
    sla.classList.toggle('info-on',visible(info));
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting&&entry.intersectionRatio>=.08)inView.add(entry.target);
      else inView.delete(entry.target);
    }
    sync();
  },{threshold:[0,.08]});
  for(const el of [plans,...cards,figure,info])observer.observe(el);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
})();
