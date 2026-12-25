const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const story=require('../assets/chapter-story.js');
test('only known canonical service links map into drill-downs; real URLs remain present',()=>{
 const html=read('index.html'),deck=read('assets/chapter-deck.js'),details=read('assets/detail-scenes.js');
 for(const id of ['business','equipment','home']){
  assert.equal(story.serviceRoute('/services/'+id+'/'),id);
  assert.equal(story.serviceRoute('/services/'+id),id);
  assert.equal(story.serviceRoute('/services/'+id+'/','?utm=x'),null);
  assert.equal(story.serviceRoute('/services/'+id+'/','','#quote'),null);
  assert.ok(html.includes('href="/services/'+id+'/"'));
  const canonical=read('services/'+id+'/index.html');
  assert.ok(canonical.includes('https://israbyte.net/services/'+id+'/'));
  assert.match(canonical,/class="detail-route-art" data-depth-art="[123]"/);
  assert.match(canonical,/src="\/assets\/depth-motion.js"/);
 }
 assert.equal(story.serviceRoute('/services/unknown/'),null);
 assert.equal(story.serviceRoute('/editor/'),null);
 assert.match(deck,/if\(u.origin!==location.origin\)return/);
 assert.match(deck,/if\(route&&details.has\(route\)\)/);
 assert.match(deck,/event.preventDefault\(\);const target=details.get\(route\);go\(target,'#'\+target.id\)/);
 assert.match(details,/quote.dataset.service=key\+'_title'/);
 assert.doesNotMatch(details,/innerHTML|fetch\(|localStorage|quote-form/);
 assert.ok(html.indexOf('/assets/detail-scenes.js')<html.indexOf('/assets/site.js'));
 assert.ok(html.indexOf('/assets/chapter-story.js')<html.indexOf('/assets/chapter-deck.js'));
});
test('drill-downs are branches, not extra unsolicited scroll stops',()=>{
 const order=['home','services','plans','quote','contact'];
 assert.equal(story.nextChapter(order,'home',false,1),'services');
 assert.equal(story.nextChapter(order,'services',false,1),'plans');
 assert.equal(story.nextChapter(order,'detail-equipment',true,-1),'services');
 assert.equal(story.nextChapter(order,'detail-equipment',true,1),'plans');
 assert.equal(story.nextChapter(order,'contact',false,1),null);
 assert.equal(story.nextChapter(order,'home',false,-1),null);
});
test('history and explicit links reverse the same story or queue other destinations',()=>{
 const deck=read('assets/chapter-deck.js');
 assert.match(deck,/if\(root.dataset.languageMotion\)/);
 assert.match(deck,/if\(pending\)\{/);
 assert.match(deck,/id===active&&!pending.reversing\)\{retarget\(0,intent\)/);
 assert.match(deck,/target===pending.target&&pending.reversing\)\{retarget\(1,intent\)/);
 assert.match(deck,/queued=intent;return;/);
 assert.match(deck,/if\(intent\)go\(intent.target,intent.hash,intent.focus,intent.push,intent.landing,intent.direction,intent.kind\)/);
 assert.match(deck,/location.hash\|\|'#home',true,false/);
 assert.match(deck,/if\(push&&location.hash!==hash\)history.pushState/);
 assert.match(deck,/window.addEventListener\('popstate',restore\)/);
 assert.match(deck,/if\(pending\)return;/);
 assert.match(read('assets/site.js'),/if\(root.hasAttribute\('data-chapter-motion'\)\)\{afterChapterLanguage=lang;return;/);
});

test('header menus are not clipped by a header-height root and nested detail sections are compact',()=>{
 const css=read('assets/chapter-deck.css'),details=read('assets/detail-scenes.css');
 assert.match(css,/height:100%;min-height:100%;\s*overflow:hidden/);
 assert.match(css,/header \.brand-menu\{max-height:calc\(100dvh/);
 assert.match(details,/\.detail-chapter :is\(\.detail-process-compact,\.detail-questions\)\{padding:0;margin:0\}/);
});
