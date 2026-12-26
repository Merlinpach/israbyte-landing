const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
test('V1 has actual chapter content, service tab navigation and HTML text',()=>{
 const html=read('index.html');
 for(const id of ['home','services','plans','quote','contact'])assert.match(html,new RegExp('<section id="'+id+'"'));
 assert.match(html,/id="chapter-dock"/);
 assert.equal((html.match(/data-service-tab="[123]"/g)||[]).length,3);
 assert.equal((html.match(/id="service-panel-[123]"/g)||[]).length,3);
 assert.match(html,/id="quote-form"/);assert.match(html,/<footer>/);
 assert.doesNotMatch(html,/noindex|depth-review\.js|depth-review\.css|\sstyle\s*=|<style\b/i);
});
test('V1 uses depth planes without a geometric full-screen transition',()=>{
 const js=read('assets/chapter-deck.js'),css=read('assets/depth-motion.css'),motion=read('assets/depth-motion.js');
 assert.match(js,/function paintProgress\(p\)/);
 assert.match(css,/chapter-panel\.chapter-incoming[^}]*mask:none;-webkit-mask:none/);
 assert.doesNotMatch(js+css,/clip-path:\s*ellipse|--depth-clip-origin|onepage-scene-clip/);
 assert.match(motion,/plane\(3,2/);assert.match(motion,/plane\(5,3/);assert.match(motion,/plane\(8,4/);
 assert.match(js,/prefers-reduced-motion: reduce/);
 assert.match(motion,/prefers-reduced-motion: reduce/);
 assert.match(motion,/Promise\.all\(/);
 assert.match(motion,/\.catch\(\(\)=>\{\s*clearTimeout\(timeout\);s\.remove\(\)/);
 assert.doesNotMatch(motion,/review-launch|review-panel|review-export|navigator\.clipboard|localStorage|MediaRecorder/);
});
test('all original V1 graphic layers are shipped; logo and service photos remain local',()=>{
 const dir=path.join(root,'assets','depth');const files=fs.readdirSync(dir);
 assert.equal(files.filter(f=>f.endsWith('.webp')&&!['02-deep-background-mobile.webp','04-repair.webp'].includes(f)).length,22);
 for(const f of ['01-dark-plate.webp','02-deep-background.webp','02-midground-left.webp','02-midground-right.webp','02-foreground.webp','03-background.webp','04-background.webp','07-cta-glint.webp'])assert.ok(fs.statSync(path.join(dir,f)).size>0,f);
 for(const f of ['assets/israbyte-brand-gradient.png','assets/premium-server.webp','assets/service-equipment.webp','assets/service-home.webp'])assert.ok(fs.existsSync(path.join(root,f)),f);
});
test('stable deck shares one fixed stage and prevents whole-document overflow',()=>{
 const css=read('assets/chapter-deck.css'),js=read('assets/chapter-deck.js');
 assert.match(css,/position:fixed;inset-inline:clamp/);
 assert.match(css,/grid-template: minmax\(0,1fr\) \/ minmax\(0,1fr\)/);
 assert.match(css,/grid-area:1\/1;position:relative/);
 assert.match(css,/overflow-y:auto!important;overscroll-behavior:contain/);
 assert.match(js,/scroller=panels.get\(active\)/);
 assert.match(js,/const wheelGate=story.createWheelGate\(\)/);
 assert.match(js,/wheelGate.sample\(now,delta,!!target\)/);
 assert.match(js,/panels.get\('contact'\).append\(footer\)/);
 assert.doesNotMatch(js,/window\.scrollTo|scrubTo\(|chapter-scene-mask|canvas\.toDataURL/);
 assert.match(read('assets/site.js'),/chapter\.scrollTop=Math\.min\(scroll/);
});
