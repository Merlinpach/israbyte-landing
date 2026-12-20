/* Original Israbyte motion study: actual incoming scene, SVG alpha mask, PNG typography.
   No wheel hijacking, animation libraries or external requests. */
'use strict';
(()=>{
const stage=document.querySelector('.stage'),track=document.querySelector('.scroll-track');
const scenes=[...document.querySelectorAll('.scene')],steps=[...document.querySelectorAll('[data-go]')];
const mask=document.querySelector('#scene-mask'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const count=30,rects=Array.from({length:count},(_,i)=>{const r=document.createElementNS('http://www.w3.org/2000/svg','rect');r.setAttribute('x','0');r.setAttribute('width','1');r.setAttribute('fill','white');r.setAttribute('y',String((i+.5)/count));r.setAttribute('height','0');mask.append(r);return r;});
const ui={ru:['Прокрутите, чтобы перейти дальше','Следующий экран','Главная','Услуги','Оборудование','Дом','Вернуться к началу'],en:['Scroll to explore','Next screen','Home','Services','Hardware','Home support','Back to start'],he:['גללו כדי להמשיך','המסך הבא','בית','שירותים','ציוד','תמיכה ביתית','חזרה להתחלה']};
let lang='ru', current=0,frame=0;const clamp=x=>Math.max(0,Math.min(1,x));
function extent(){return Math.max(1,track.offsetHeight-stage.offsetHeight);}
function value(){const p=clamp(window.scrollY/extent())*(scenes.length-1),n=Math.round(p);return Math.abs(p-n)<.004?n:p;}
function go(i){window.scrollTo({top:extent()*i/(scenes.length-1),behavior:reduced.matches?'instant':'smooth'});}
// Rasterize the real heading as transparent PNG at the current layout resolution.
// The semantic heading remains intact, with accessible text and a fallback if PNG generation fails.
function rasterize(scene){const holder=scene.querySelector('.headline'),heading=holder.querySelector('h1,h2'),img=holder.querySelector('img');if(!holder.clientWidth||!heading.clientHeight)return;
const box=heading.getBoundingClientRect(),style=getComputedStyle(heading),node=heading.firstChild;if(!node||node.nodeType!==3)return;
const canvas=document.createElement('canvas'),dpr=Math.min(3,Math.max(2,devicePixelRatio||1));canvas.width=Math.ceil(box.width*dpr);canvas.height=Math.ceil(box.height*dpr);const ctx=canvas.getContext('2d');if(!ctx)return;
ctx.scale(canvas.width/box.width,canvas.height/box.height);ctx.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;ctx.fillStyle=style.color;ctx.direction=style.direction;ctx.textAlign=style.direction==='rtl'?'right':'left';ctx.textBaseline='alphabetic';
const range=document.createRange(),lines=[];let index=0;for(const char of node.textContent){range.setStart(node,index);index+=char.length;range.setEnd(node,index);const r=range.getBoundingClientRect();if(!r.height)continue;let line=lines.find(l=>Math.abs(l.top-r.top)<3);if(!line){line={text:'',top:r.top,bottom:r.bottom,left:Infinity,right:-Infinity};lines.push(line);}line.text+=char;if(char.trim()&&r.width){line.left=Math.min(line.left,r.left);line.right=Math.max(line.right,r.right);}}

const m=ctx.measureText('Hg'),asc=m.fontBoundingBoxAscent||parseFloat(style.fontSize)*.8,desc=m.fontBoundingBoxDescent||parseFloat(style.fontSize)*.2;
for(const l of lines){if(!Number.isFinite(l.left))continue;const baseline=(l.top+l.bottom)/2-box.top+(asc-desc)/2;ctx.fillText(l.text.trim(),style.direction==='rtl'?l.right-box.left:l.left-box.left,baseline);}
img.onload=()=>{holder.classList.add('has-png');img.hidden=false;};img.onerror=()=>{holder.classList.remove('has-png');img.hidden=true;};img.src=canvas.toDataURL('image/png');}
function render(){frame=0;const p=value(),base=Math.min(scenes.length-1,Math.floor(p)),fraction=p-base;current=Math.min(scenes.length-1,Math.round(p));const upper=base+1;
scenes.forEach((s,i)=>{const visible=reduced.matches?i===current:i===base||(i===upper&&fraction>.00001);const wasHidden=s.hidden;s.hidden=!visible;s.classList.toggle('incoming',!reduced.matches&&i===upper&&visible);s.inert=i!==current;s.setAttribute('aria-hidden',String(i!==current));if(visible&&wasHidden)rasterize(s);});
// Thirty horizontal slits expand from their own centers, staggered from bottom to top.
for(let i=0;i<count;i++){const local=clamp((fraction-((count-1-i)/(count-1))*.48)/.52),eased=local*local*(3-2*local),h=eased/count;rects[i].setAttribute('height',String(h));rects[i].setAttribute('y',String((i+.5)/count-h/2));}
steps.forEach((b,i)=>{if(i===current)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});document.querySelector('.progress i').style.transform=`scaleX(${p/(scenes.length-1)})`;const next=document.querySelector('.next');next.textContent=current===scenes.length-1?'↑':'↓';next.setAttribute('aria-label',ui[lang][current===scenes.length-1?6:1]);stage.dataset.progress=String(p.toFixed(3));}
function schedule(){if(!frame)frame=requestAnimationFrame(render);}
function setLanguage(l){lang=l;const t=translations[l];document.documentElement.lang=l;document.documentElement.dir=t.dir;document.querySelectorAll('[data-key]').forEach(el=>{el.textContent=el.dataset.key.split('+').map(k=>t[k]||'').join(' ');});document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===l)));document.querySelector('#hint').textContent=ui[l][0];steps.forEach((b,i)=>b.setAttribute('aria-label',ui[l][i+2]));scenes.forEach(s=>{s.querySelector('.headline').classList.remove('has-png');s.querySelector('.text-png').hidden=true;if(!s.hidden)rasterize(s);});render();}
steps.forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.go))));document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>setLanguage(b.dataset.lang)));document.querySelector('.next').addEventListener('click',()=>go(current===scenes.length-1?0:current+1));window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',()=>{scenes.filter(s=>!s.hidden).forEach(rasterize);schedule();});reduced.addEventListener('change',schedule);setLanguage('ru');document.fonts.ready.then(()=>scenes.filter(s=>!s.hidden).forEach(rasterize));
})();
