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
test('deck keeps native scroll, handles hash history, hides inactive panels and respects reduced motion',()=>{
  const js=read('assets/chapter-deck.js'),css=read('assets/chapter-deck.css');
  assert.doesNotMatch(js,/addEventListener\(['"](?:wheel|touchmove|touchstart)/);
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
  assert.match(js,/opacity:0\.97/);
  assert.match(css,/chapter-panel\.chapter-outgoing\s*\{[\s\S]*?position:absolute!important/);
});
