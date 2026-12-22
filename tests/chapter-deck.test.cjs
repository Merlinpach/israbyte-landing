const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
test('V2 preserves V1 chapter content and service tab navigation in HTML',()=>{
 const html=read('index.html');
 for(const id of ['home','services','plans','quote','contact'])assert.match(html,new RegExp('<section id="'+id+'"'));
 assert.match(html,/id="chapter-dock"/);
 assert.equal((html.match(/data-service-tab="[123]"/g)||[]).length,3);
 assert.equal((html.match(/id="service-panel-[123]"/g)||[]).length,3);
 assert.match(html,/id="quote-form"/);assert.match(html,/<footer>/);
 assert.doesNotMatch(html,/depth-review\.js|depth-review\.css|\sstyle\s*=|<style\b/i);
 assert.ok(html.indexOf('depth-v2-scenes.js')<html.indexOf('depth-motion.js'));
});
test('V2 retains continuous layered chapters without full-screen geometric wipes',()=>{
 const js=read('assets/chapter-deck.js'),css=read('assets/depth-motion.css'),motion=read('assets/depth-motion.js');
 assert.match(js,/function paintProgress\(p\)/);
 assert.match(css,/chapter-panel\.chapter-incoming[^}]*mask:none;-webkit-mask:none/);
 assert.doesNotMatch(js+css,/clip-path:\s*ellipse|--depth-clip-origin|onepage-scene-clip/);
 assert.match(motion,/Promise\.all\(/);assert.match(motion,/\.catch\(\(\)=>\{/);
 assert.match(motion,/prefers-reduced-motion: reduce/);assert.match(motion,/data-chapter-motion/);
 assert.match(motion,/custom\(s\.art\)/);assert.match(motion,/compact\.matches/);
 assert.doesNotMatch(motion,/review-launch|review-panel|review-export|navigator\.clipboard|localStorage|MediaRecorder/);
});
test('38 registered visible layers have valid rects, capped motion, exact parent binding and existing assets',()=>{
 const code=read('assets/depth-v2-scenes.js');
 const scenes=JSON.parse(code.split('window.IsrabyteDepthV2 = ')[1].trim().replace(/;$/,''));
 assert.equal(scenes.length,3);assert.equal(scenes.reduce((n,s)=>n+s.layers.length,0),38);
 for(const s of scenes){
  const map=new Map(s.layers.map(l=>[l.id,l]));
  assert.ok(fs.existsSync(path.join(root,'assets',s.source)));
  for(const l of s.layers){
   const [x,y,w,h]=l.rect;assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=s.w&&y+h<=s.h);
   assert.ok(Math.abs(l.dx)<=5.4&&Math.abs(l.dy)<=2.7);
   if(l.parent){const parent=map.get(l.parent);assert.ok(parent,l.parent);assert.equal(l.dx,parent.dx);assert.equal(l.dy,parent.dy);}
   assert.ok(fs.statSync(path.join(root,'assets','depth-v2',l.file)).size>0);
  }
 }
});
