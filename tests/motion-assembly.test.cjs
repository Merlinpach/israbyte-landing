const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const css=read('assets/depth-motion.css');
const assembly=css.slice(css.indexOf('/* V1 Counterpoint:'));
const motions=read('assets/depth-motion.js');
const deck=read('assets/chapter-deck.js');
const story=require('../assets/chapter-story.js');
test('counterpoint moves real cut layers in opposite directions while plates and viewport stay registered',()=>{
 assert.match(assembly,/@supports \(translate:/);
 assert.match(assembly,/\(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)/);
 assert.match(assembly,/:not\(\[data-motion=off\]\):not\(\[data-motion=subtle\]\):not\(\[data-depth-off\]\)/);
 assert.match(read('assets/chapter-deck.css'),/overflow-y:hidden!important;scrollbar-gutter:stable;pointer-events:none/);
 assert.doesNotMatch(assembly,/\.depth-base\b|--assembly-direction|clip-path/);
 assert.match(assembly,/\.chapter-incoming :where\(\.hero-grid[^}]+#chapter-plan-tabs[^}]+--role-shift:54px/);
 assert.match(assembly,/--role-shift:-42px/);
 assert.match(assembly,/\.plan-card:nth-child\(2\)\{[^}]+--role-shift:-50px/);
 assert.match(assembly,/--role-shift:76px/);
 assert.match(assembly,/\.depth-plane\{\s*--cut-rest:var\(--assembly-middle\);--cut-shift:54px/);
 assert.match(assembly,/\.depth-plane:nth-child\(4\)\{\s*--cut-rest:var\(--assembly-late\);--cut-shift:-50px/);
 for(const n of [1,2,3])assert.match(assembly,new RegExp('\\.plan-card:nth-child\\('+n+'\\)'));
 assert.match(assembly,/\.depth-composite>:is\(\.depth-foreground,\.depth-shadow\)\{\s*translate:/);
 assert.match(assembly,/--assembly-strength:\.42/);
 assert.match(css,/\.depth-plane\{[^}]*transform:translate3d\(/);
 assert.match(motions,/plane\(3,2,\[image\('02-midground-left'\),led\(/);
});
test('fixed timeline has no simultaneous readable content and all cuts settle exactly',()=>{
 assert.equal(story.duration('normal'),1580);
 assert.equal(story.duration('subtle'),280);
 const start=story.timeline(0),end=story.timeline(1);
 for(const phase of ['early','middle','late','front']){
  assert.equal(start[phase],1);assert.equal(end[phase],0);
  let previous=1;
  for(let i=1;i<=100;i++){const rest=story.timeline(i/100)[phase];assert.ok(rest<=previous+1e-10);previous=rest;}
 }
 for(let i=0;i<=1000;i++){
  const p=story.timeline(i/1000);
  assert.ok(p.outInk===0||[p.inkEarly,p.inkMiddle,p.inkLate,p.inkFront].every(v=>v===0));
 }
 assert.equal(story.timeline(.29).plate,1);
 assert.equal(story.timeline(.30).front,1);
 assert.equal(story.timeline(.60).early,0);
 assert.ok(story.timeline(.60).middle>0&&story.timeline(.60).front>story.timeline(.60).late);
 assert.equal(story.timeline(.90).late,0);assert.ok(story.timeline(.90).front>0);
 assert.match(deck,/timed\(story.duration\(root.dataset.motion\)\)/);
 assert.doesNotMatch(deck,/paintProgress\(.*deltaY|paintProgress\(.*wheelAmount/);
});
test('interruption uses the same actual progress and never plays a second full transition',()=>{
 assert.equal(story.segmentDuration('normal',0,1),1580);
 for(const start of [.1,.3,.72,.95]){
  assert.ok(story.segmentDuration('normal',start,0)<1580);
  assert.equal(story.segmentProgress(start,0,0),start);
  assert.equal(story.segmentProgress(start,0,1),0);
  assert.equal(story.segmentProgress(start,1,0),start);
  assert.equal(story.segmentProgress(start,1,1),1);
  let prev=start;
  for(let i=1;i<=100;i++){const p=story.segmentProgress(start,0,i/100);assert.ok(p<=prev);prev=p;}
 }
 assert.equal(story.reversalTarget('services','plans',1,1,false,null,true),'plans');
 assert.equal(story.reversalTarget('services','plans',1,-1,false,null,true),null);
 assert.match(deck,/const from=pending.progress\?\?0/);
 assert.match(deck,/timed\(story.segmentDuration\(root.dataset.motion,from,to\),to\)/);
 assert.match(deck,/cancelAnimationFrame\(motionFrame\)/);
});
test('service-family motion pairs real cut shadows, opposing paths and suppresses conflicting replay',()=>{
 assert.match(css,/\.service-panel\.is-switching \.depth-composite img\{animation:none\}/);
 assert.match(assembly,/\.depth-composite>:is\(\.depth-foreground,\.depth-shadow\)\{\s*--tab-travel:38px;animation:depth-tab-assembly/);
 assert.match(assembly,/--tab-travel:-42px/);
 assert.match(assembly,/@keyframes depth-tab-assembly\{from\{translate:0 var\(--tab-travel\)\}to\{translate:0 0\}/);
 assert.match(motions,/if\(e.animationName==='depth-reveal'\).*classList.remove\('is-switching'\)/);
 assert.match(motions,/if\(!motionAllowed\(\)\|\|assembling\(\)\)/);
 assert.match(motions,/e.pointerType!=='mouse'\|\|assembling\(\)/);
});
