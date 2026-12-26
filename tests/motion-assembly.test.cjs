const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const css=read('assets/depth-motion.css');
const assembly=css.slice(css.indexOf('/* V1 assembly:'),css.indexOf('/* LIGHT STUDY'));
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
test('four staggered phases settle independently to exact rest on the fixed clock',()=>{
 const story=require('../assets/chapter-story.js');
 const deck=read('assets/chapter-deck.js');
 assert.equal(story.duration('normal'),1580);
 assert.equal(story.duration('subtle'),280);
 assert.match(assembly,/--assembly-direction:1/);
 assert.match(deck,/timed\(story.duration\(root.dataset.motion\)\)/);
 const start=story.timeline(0),end=story.timeline(1);
 for(const phase of ['early','middle','late','front']){
  assert.equal(start[phase],1);assert.equal(end[phase],0);
  let previous=1;
  for(let i=1;i<=100;i++){const rest=story.timeline(i/100)[phase];assert.ok(rest<=previous+1e-10);previous=rest;}
 }
 assert.equal(story.timeline(.26).plate,1);
 assert.equal(story.timeline(.30).front,1);
 assert.equal(story.timeline(.60).early,0);
 assert.ok(story.timeline(.60).middle>0&&story.timeline(.60).front>story.timeline(.60).late);
 assert.equal(story.timeline(.95).late,0);assert.ok(story.timeline(.95).front>0);
 assert.match(deck,/story.reversalTarget\(active,sceneFor\(pending.target\),pending.direction,dir/);
 assert.doesNotMatch(deck,/paintProgress\(.*deltaY|paintProgress\(.*wheelAmount/);
});
test('service tab assembly keeps the cast shadow paired and does not restamp cut opacity',()=>{
 assert.match(css,/\.service-panel\.is-switching \.depth-composite img\{animation:none\}/);
 assert.match(assembly,/\.depth-composite>:is\(\.depth-foreground,\.depth-shadow\)\{\s*--tab-travel:128px;\s*animation:depth-tab-assembly/);
 assert.match(assembly,/@keyframes depth-tab-assembly\{\s*from\{translate:0 var\(--tab-travel\)\}\s*to\{translate:0 0\}/);
 assert.match(motions,/if\(e.animationName==='depth-reveal'\).*classList.remove\('is-switching'\)/);
 assert.match(motions,/if\(manual\)\{cancelAnimationFrame\(replay\)/);
 assert.match(motions,/e.pointerType!=='mouse'\|\|assembling\(\)/);
});
