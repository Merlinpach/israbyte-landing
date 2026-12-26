const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const js=read('assets/depth-motion.js'),css=read('assets/depth-motion.css'),tabs=read('assets/brand-experience.js'),site=read('assets/site.js'),brand=read('assets/brand-experience.css');
test('B2B local light reveals original registered pixels, never a secondary row',()=>{
 assert.match(js,/s.querySelectorAll\('\.depth-light'\).forEach\(el=>el.remove\(\)\)/);
 assert.match(js,/matte\(1600,900,'depth-registered b2b-matte'\)/);
 assert.match(js,/index\*65/);assert.match(css,/registered-light-unshade .42s/);
 assert.match(css,/\.depth-registered\)\{\s*transform:scale\(1\.026\)!important;translate:none!important;animation:none!important/);
 assert.match(css,/@keyframes registered-light-unshade\{from\{opacity:1\}to\{opacity:0\}\}/);
 assert.match(js,/s.dataset.layersReady='true';s.hidden=false/);
 assert.match(js,/s.hidden=true;art.append\(s\)/);
});
test('adaptive background is a real smaller WebP, and test URLs select exactly one variant',()=>{
 const file=name=>fs.readFileSync(path.join(__dirname,'../assets/depth',name));
 const original=file('02-deep-background.webp'),small=file('02-deep-background-mobile.webp');
 assert.equal(small.toString('ascii',0,4),'RIFF');assert.equal(small.toString('ascii',8,12),'WEBP');
 assert.ok(small.length<original.length*.2);
 assert.match(js,/compare==='adaptive'/);assert.match(js,/compare!=='original'/);
 assert.match(js,/1120w, \/assets\/depth\/02-deep-background.webp 1600w/);
});
test('hardware illumination is local, under 700 ms and only on a genuine activation',()=>{
 assert.match(js,/matte\(1100,619,'depth-registered hardware-matte'\)/);
 assert.match(js,/hardware-screen-dimmer/);assert.match(js,/hardware-power-led/);
 assert.match(css,/registered-screen-on .46s/);assert.match(css,/registered-indicator-on .26s ease-out .37s/);
 assert.match(tabs,/index===selectedIndex\)return/);
 assert.match(read('assets/light-lifecycle.js'),/if\(id===active\)return/);
 assert.match(js,/israbyte:service-tab',syncLocalLight/);
 assert.doesNotMatch(js,/israbyte:language.*syncLocalLight/);
});
test('B2B action is moved, not cloned, and remains a real link in mobile layout',()=>{
 assert.match(tabs,/art.before\(details\)/);assert.match(tabs,/b2bActions.prepend\(details\)/);
 assert.match(tabs,/if\(focused\)details.focus\(\{preventScroll:true\}\)/);
 assert.match(css,/\.service-quick-action\{[\s\S]*?min-height:48px/);
 assert.match(read('index.html'),/class="service-link service-details" href="\/services\/business\/"/);
});
test('services and mobile commit language atomically; shine has distinct physical directions, no infinite cycle',()=>{
 assert.match(site,/document.querySelector\('#services.chapter-current'\)\|\|matchMedia\('\(max-width:960px\)'\).matches/);
 assert.match(site,/setLanguage\(lang\);restore\(\);shineHeader\(from,lang\)/);
 assert.match(site,/setAttribute\('data-language-shine',document.documentElement.dir\)/);
 assert.match(site,/token!==shineGeneration/);
 assert.match(brand,/\[data-language-shine="ltr"\]::before\{animation:ib-glass-light-ltr .52s/);
 assert.match(brand,/\[data-language-shine="rtl"\]::before\{animation:ib-glass-light-rtl .52s/);
 assert.doesNotMatch(brand,/animation:ib-glass-light\s+.*infinite/);
 assert.match(brand,/::view-transition-old\(ib-header-live\)\{display:none\}/);
 assert.match(css,/prefers-reduced-motion:reduce\),\(forced-colors:active\)[\s\S]*?dimmer.*opacity:0!important/);
});
