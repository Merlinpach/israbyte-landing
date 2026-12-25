const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const css=read('assets/depth-motion.css');
const assembly=css.slice(css.indexOf('/* V1 assembly:'));
const motions=read('assets/depth-motion.js');
test('independent assembly preserves the chapter and background registration',()=>{
 assert.match(assembly,/@supports \(translate:/);
 assert.match(assembly,/\(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)/);
 assert.match(assembly,/:not\(\[data-motion=off\]\):not\(\[data-motion=subtle\]\):not\(\[data-depth-off\]\)/);
 assert.match(assembly,/overflow-y:hidden!important/);
 assert.doesNotMatch(assembly,/(?:[;{]\s*|^\s*)(?:height|width|position|inset|margin|padding|clip-path|mask):/m);
 assert.doesNotMatch(assembly,/\.depth-base\b/);
 for(const n of [1,2,3])assert.match(assembly,new RegExp('\\.plan-card:nth-child\\('+n+'\\)'));
 for(const n of [2,4,5])assert.match(assembly,new RegExp('\\.depth-plane:nth-child\\('+n+'\\)'));
 assert.match(assembly,/\.depth-composite>:is\(\.depth-foreground,\.depth-shadow\)\{\s*translate:/);
 assert.match(assembly,/--assembly-strength:\.48/);
 assert.match(css,/\.depth-plane\{[^}]*transform:translate3d\(/);
 assert.match(motions,/plane\(3,2,\[image\('02-midground-left'\),led\(/);
});
test('incoming offsets and alpha converge exactly to registered rest in either direction',()=>{
 const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi));
 const smooth=x=>x*x*(3-2*x);
 const formulas=[
  ['early',/.66 - var\(--depth-arrive,1\)\) \* 1.515152/,p=>smooth(clamp((.66-p)*1.515152))],
  ['middle',/.84 - var\(--depth-arrive,1\)\) \* 1.190476/,p=>smooth(clamp((.84-p)*1.190476))],
  ['late',/1 - var\(--depth-arrive,1\)/,p=>clamp(1-p)],
 ];
 assert.match(assembly,/--assembly-direction:clamp\(-1,calc\(var\(--depth-passage,0\) \* 100\),1\)/);
 for (const [phase,pattern,remaining] of formulas){
  assert.match(assembly,pattern,phase);
  for(const dir of [1,-1]){
   const offset=p=>clamp((1-p)*dir*100,-1,1)*remaining(p)*72;
   assert.ok(dir*offset(.2)>0,phase);
   assert.equal(Math.abs(offset(1)),0,phase);
   assert.equal(1-remaining(1)*.22,1,phase);
   for(let i=1;i<=100;i++)assert.ok(Math.abs(offset(i/100))<=Math.abs(offset((i-1)/100))+1e-10,phase);
  }
 }
 assert.ok(formulas[0][2](.7)===0&&formulas[1][2](.7)>0&&formulas[2][2](.7)>formulas[1][2](.7));
});
test('service tab assembly keeps the cast shadow paired and does not restamp cut opacity',()=>{
 assert.match(css,/\.service-panel\.is-switching \.depth-composite img\{animation:none\}/);
 assert.match(assembly,/\.depth-composite>:is\(\.depth-foreground,\.depth-shadow\)\{\s*--tab-travel:40px;\s*animation:depth-tab-assembly/);
 assert.match(assembly,/@keyframes depth-tab-assembly\{\s*from\{translate:0 var\(--tab-travel\)\}\s*to\{translate:0 0\}/);
 assert.match(motions,/if\(e.animationName==='depth-reveal'\).*classList.remove\('is-switching'\)/);
 assert.match(motions,/if\(manual\)\{cancelAnimationFrame\(replay\)/);
});
