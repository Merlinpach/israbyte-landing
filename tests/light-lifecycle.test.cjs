const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const create=require('../assets/light-lifecycle.js');
function fixture(){
 let on=true,seq=0;const frames=new Map(),history={1:[],2:[]};
 const light=create({enabled:()=>on,schedule:fn=>{frames.set(++seq,fn);return seq},cancel:id=>frames.delete(id)});
 light.register(1,s=>history[1].push(s));light.register(2,s=>history[2].push(s));
 return {light,history,last:id=>history[id].at(-1),paint(){const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());},disable(){on=false;light.settle();},enable(){on=true;}};
}
test('cold deep link: waiting before decode, waiting on first decoded frame, then exactly one rising light',()=>{
 const f=fixture();f.light.select(1);f.paint();assert.equal(f.last(1),'waiting');
 f.light.ready(1);assert.equal(f.last(1),'waiting');
 f.paint();assert.equal(f.last(1),'running');
 f.light.select(1);f.light.ready(1);f.paint();f.light.finish(1);
 assert.deepEqual(f.history[1],['waiting','running','lit']);
});
test('cached entry starts dim during incoming chapter: commit and language do not reset it',()=>{
 const f=fixture();f.light.ready(1);f.light.select(1);
 assert.equal(f.last(1),'waiting');f.paint();assert.equal(f.last(1),'running');
 f.light.select(1);f.light.finish(1);f.light.select(1);f.paint();
 assert.deepEqual(f.history[1],['waiting','running','lit']);
});
test('leave lit scene unchanged; genuine re-entry begins dim before becoming visible',()=>{
 const f=fixture();f.light.ready(1);f.light.select(1);f.paint();f.light.finish(1);
 f.light.select(null);assert.equal(f.last(1),'lit');
 f.light.select(1);assert.equal(f.last(1),'waiting');f.paint();f.light.finish(1);
 assert.deepEqual(f.history[1],['waiting','running','lit','waiting','running','lit']);
});
test('late decode while hidden does not start a light or affect the visible tab',()=>{
 const f=fixture();f.light.select(1);f.light.select(2);f.light.ready(1);f.paint();
 assert.equal(f.last(1),'waiting');assert.equal(f.last(2),'waiting');
 f.light.ready(2);f.paint();assert.equal(f.last(2),'running');f.light.finish(2);
 assert.deepEqual(f.history[1],['waiting']);assert.deepEqual(f.history[2],['waiting','running','lit']);
});
test('rapid tab switching cancels queued first paint and never runs stale entry',()=>{
 const f=fixture();f.light.ready(1);f.light.ready(2);
 f.light.select(1);f.light.select(2);f.light.select(1);f.paint();
 assert.deepEqual(f.history[1],['waiting','running']);assert.deepEqual(f.history[2],['waiting']);
});
test('reduced motion settles immediately; enabling does not replay until next visit',()=>{
 const f=fixture();f.light.ready(1);f.light.select(1);f.disable();f.paint();
 assert.equal(f.last(1),'lit');f.enable();f.light.select(1);f.paint();assert.equal(f.last(1),'lit');
 f.light.select(null);f.light.select(1);f.paint();assert.equal(f.last(1),'running');
});
test('settling an outgoing animation does not restart incoming one',()=>{
 const f=fixture();f.light.ready(1);f.light.ready(2);f.light.select(1);f.paint();
 f.light.select(2);f.paint();f.light.finish(1);
 assert.equal(f.last(1),'lit');assert.equal(f.last(2),'running');
});
test('first-paint contract: preload flag before depth CSS, waiting matte before reveal, incoming event, static fallback on failed decode',()=>{
 const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
 const html=read('index.html'),js=read('assets/depth-motion.js'),css=read('assets/depth-motion.css'),preload=read('assets/preload.js');
 assert.ok(html.indexOf('/assets/preload.js')<html.indexOf('/assets/depth-motion.css'));
 assert.ok(html.indexOf('/assets/light-lifecycle.js')<html.indexOf('/assets/depth-motion.js'));
 assert.match(preload,/setAttribute\('data-local-light-preparing'/);
 assert.match(css,/data-local-light-preparing[^\n]*service-default-photo[^\n]*\{\s*filter:brightness\(\.24\)/);
 assert.match(css,/data-light-state="waiting"\] \.b2b-dimmer\{opacity:1\}/);
 assert.match(css,/data-light-state="waiting"\] \.hardware-screen-dimmer\{opacity:\.95\}/);
 assert.match(css,/data-light-state="waiting"\] \.hardware-power-led\{opacity:0\}/);
 assert.match(js,/matches\('\.chapter-current,\.chapter-incoming'\)/);
 assert.match(js,/if\(local\)\{syncLocalLight\(\);light.ready\(n\);\}\s*s.dataset.layersReady='true';s.hidden=false/);
 assert.match(js,/Promise.race\(\[decoded,/);assert.match(js,/art.setAttribute\('data-light-fallback'/);
 assert.match(css,/\.service-default-photo\.depth-replaced\{opacity:0!important;animation:none!important\}/);
});

test('enable motion again before a late decode: a settled current visit never darkens',()=>{
 const f=fixture();f.light.select(1);f.disable();f.enable();f.light.ready(1);f.paint();
 assert.deepEqual(f.history[1],['waiting','lit']);
 f.light.select(null);f.light.select(1);f.paint();assert.equal(f.last(1),'running');
});

test('tab foreground/background change together; moving copy stays opaque',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../assets/depth-motion.css'),'utf8');
 assert.match(css,/\#services \.service-tab\{transition:border-color \.24s ease,box-shadow \.24s ease\}/);
 assert.match(css,/@keyframes depth-copy\{from\{opacity:1;transform:translateY\(clamp\(/);
 assert.doesNotMatch(css,/@keyframes depth-copy\{from\{opacity:\.48/);
});
