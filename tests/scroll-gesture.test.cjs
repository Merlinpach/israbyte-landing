const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const story=require('../assets/chapter-story.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const g=()=>story.createWheelGate();
test('one mouse notch starts a chapter, continuous same-direction momentum cannot skip it',()=>{
 const x=g();assert.equal(x.sample(0,120,true),true);
 for(let t=10;t<2000;t+=40)assert.equal(x.sample(t,100,t>1580),false);
 assert.equal(x.sample(2300,120,true),true);
});
test('opposite mouse direction starts immediately with no idle gap, including during assembly',()=>{
 const x=g();assert.equal(x.sample(0,-120,true),true);
 assert.equal(x.sample(100,120,true),true);
 assert.equal(x.sample(120,120,true),false);
 assert.equal(story.reversalTarget('plans','services',-1,1,false,null),'plans');
 assert.equal(story.reversalTarget('services','plans',1,-1,false,null),'services');
 assert.equal(story.reversalTarget('services','plans',1,1,false,null),null);
});
test('trackpad tiny recoil does not re-arm the old direction; a coherent reverse accumulates',()=>{
 const x=g();assert.equal(x.sample(0,48,true),true);
 assert.equal(x.sample(10,-5,true),false);
 assert.equal(x.sample(20,30,true),false);
 assert.equal(x.sample(30,-18,true),false);
 assert.equal(x.sample(40,-18,true),false);
 assert.equal(x.sample(50,-12,true),true);
 assert.equal(x.sample(60,-49,true),false);
});
test('small trackpad deltas accumulate, a fresh gesture returns after screen end or native reading',()=>{
 const x=g();
 assert.equal(x.sample(0,20,true),false);assert.equal(x.sample(30,20,true),false);assert.equal(x.sample(60,9,true),true);
 assert.equal(x.sample(400,95,false),false);assert.equal(x.sample(420,95,true),false);
 assert.equal(x.sample(700,95,true),true);
});
test('read inside long content first, then a distinct edge gesture can navigate',()=>{
 const x=g();assert.equal(x.sample(0,90,false),false);
 assert.equal(x.sample(70,90,true),false);
 assert.equal(x.sample(380,90,true),true);
 assert.equal(story.atScrollEdge(0,300,1),false);
 assert.equal(story.atScrollEdge(0,300,-1),true);
 assert.equal(story.atScrollEdge(299,300,1),true);
 assert.equal(story.atScrollEdge(-8,300,-1),true);
 assert.equal(story.atScrollEdge(0,0,1),true);
 assert.equal(story.atScrollEdge(0,0,-1),true);
});
test('touch gesture must be predominantly vertical and long enough; swipe direction is symmetric',()=>{
 assert.equal(story.verticalIntent(4,90,68),1);
 assert.equal(story.verticalIntent(-4,-90,68),-1);
 assert.equal(story.verticalIntent(70,90,68),0);
 assert.equal(story.verticalIntent(4,40,68),0);
 assert.equal(story.reversalTarget('home','home',1,1,true,'services'),'services');
});
test('explicit navigation takes precedence; wheel and touch share reversal and backwards use bottom edge',()=>{
 const js=read('assets/chapter-deck.js');
 assert.match(js,/queued\?\.kind==="explicit"/);
 assert.match(js,/requestScroll\(dir,panels.get\(active\)/);
 assert.match(js,/touchmove[\s\S]*?\{passive:false\}/);
 assert.match(js,/if\(e.cancelable\)e.preventDefault\(\);requestScroll\(dir,false\)/);
 assert.match(js,/dir<0\?"end":"start",dir,"scroll"/);
 assert.match(js,/landing==="end"\?scene.scrollHeight-scene.clientHeight:0/);
 assert.doesNotMatch(js,/wheelDesktop.matches|document.activeElement\?\.matches\('input,textarea/);
 assert.match(js,/e.key==='PageDown'\|\|e.key==='ArrowDown'/);
 assert.equal(story.duration('normal'),1580);
});
test('visual keyboard and touch viewport preserve the measured stage without hiding ordinary navigation',()=>{
 const js=read('assets/chapter-deck.js'),css=read('assets/chapter-deck.css');
 assert.match(js,/keyboardInset>80&&!!isEditable\(document.activeElement\)&&v.height<510/);
 assert.match(js,/toggleAttribute\('data-chapter-keyboard',editing\)/);
 assert.match(js,/visualViewport\?\.addEventListener\('resize',measure/);
 assert.match(css,/\[data-chapter-keyboard\] #chapter-dock\{display:none\}/);
 assert.match(css,/touch-action:auto/);
});
test('tiny decorative overflow does not create a dead notch, but real text overflow stays native',()=>{
 assert.equal(story.atScrollEdge(0,9,1,2,true),true);
 assert.equal(story.atScrollEdge(0,9,1,2,false),false);
 assert.equal(story.atScrollEdge(0,30,1,2,true),false);
 assert.equal(story.atScrollEdge(0,300,1,2,true),false);
 assert.match(read('assets/chapter-deck.js'),/if\(pending\|\|max>12\)return false/);
});
