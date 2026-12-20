const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=(file)=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
test('deck enhances only the home page and all five panels remain static HTML',()=>{
  const html=read('index.html');
  for(const id of ['home','services','plans','quote','contact'])assert.match(html,new RegExp('<section id="'+id+'"'));
  assert.match(html,/<nav class="chapter-dock" id="chapter-dock"[^>]+hidden>/);
  assert.match(html,/<script src="\/assets\/chapter-deck.js" defer><\/script>/);
  assert.match(html,/<div id="sla"/);
  assert.doesNotMatch(html,/\sstyle\s*=|<style\b/i);
  for(const id of ['business','equipment','home'])assert.doesNotMatch(read('services/'+id+'/index.html'),/chapter-deck/);
});
test('deck keeps native overflow/touch, enables passive desktop edge navigation and respects reduced motion',()=>{
  const js=read('assets/chapter-deck.js'),css=read('assets/chapter-deck.css');
  assert.doesNotMatch(js,/addEventListener\(['"](?:touchmove|touchstart)/);
  assert.match(js,/addEventListener\('wheel',wheelChapter,\{passive:true\}\)/);
  assert.match(js,/if\(!atEdge\)\{wheelUsed=true;return;\}/);
  assert.match(js,/now-lastWheel>180/);
  assert.match(js,/event\.ctrlKey/);
  assert.match(js,/history\.pushState/);
  assert.match(js,/addEventListener\('popstate'/);
  assert.match(js,/panel\.inert=!current/);
  assert.match(js,/!reduced\.matches/);
  assert.match(css,/chapter-panel\[hidden\]/);
});

test('editorial deck scopes layouts to enhanced home and preserves editor choices',()=>{
  const css=read('assets/chapter-deck.css'), js=read('assets/chapter-deck.js');
  for(const variant of ['split','reverse'])assert.ok(css.includes('[data-hero-layout="'+variant+'"] #home .hero-grid'));
  for(const corner of ['sharp','soft'])assert.ok(css.includes('[data-corners="'+corner+'"]'));
  assert.match(css,/margin-inline-start:clamp\(-46px,-3\.2vw,-20px\)/);
  assert.match(css,/@media\(max-width:640px\)/);
  assert.match(js,/chapter-mask-gradient/);
  assert.match(js,/await Promise\.all\(animations\.map\(a=>a\.finished\)\);[\s\S]*?activate\(target,focus\);pending=null/);
  assert.match(js,/if\(token!==revision\)return/);
  assert.match(css,/#chapter-mask\[hidden\]\{display:none!important\}/);
  assert.match(css,/chapter-mask-band\{transform-box:fill-box/);
});
