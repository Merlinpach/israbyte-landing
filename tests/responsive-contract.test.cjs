const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const pages=['index.html','services/business/index.html','services/equipment/index.html','services/home/index.html'];
test('all public pages declare the authored color scheme and load the responsive override last',()=>{
  for(const page of pages){
    const html=read(page);
    assert.match(html,/<meta name="color-scheme" content="only light">/);
    assert.ok(html.indexOf('/assets/mobile-compat.css')>html.indexOf('/assets/brand-experience.css'));
    assert.match(html,/<button class="menu-toggle"[^>]+aria-controls="site-nav"[^>]+aria-expanded="false"/);
    assert.match(html,/id="site-nav"/);
    assert.doesNotMatch(html,/\sstyle\s*=|<style\b/i);
  }
});
test('responsive CSS includes touch-friendly menus and non-masked fallbacks',()=>{
  const css=read('assets/mobile-compat.css');
  assert.match(css,/color-scheme:only light/);
  assert.match(css,/@supports not \(mask-composite:exclude\)/);
  assert.match(css,/@media\(prefers-color-scheme:dark\),\(hover:none\),\(pointer:coarse\)/);
  assert.match(css,/#brand-portal\[open\] \.portal-menu a:nth-child\(n\)\{\s*min-height:48px/);
  assert.match(css,/@media\(max-width:380px\)/);
  assert.match(css,/@media\(forced-colors:active\)/);
});
