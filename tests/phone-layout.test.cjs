const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('the shared phone bar runs on landing and canonical detail routes',()=>{
 for(const file of ['index.html','services/business/index.html','services/equipment/index.html','services/home/index.html']){
  const html=read(file);
  assert.match(html,/assets\/phone-nav.css/);
  assert.match(html,/assets\/site.js[\s\S]*assets\/phone-nav.js/);
  assert.match(html,/assets\/light-lifecycle.js[\s\S]*assets\/depth-motion.js/);
 }
 for(const file of ['phone-nav','brand-experience','chapter-deck'])
  assert.match(read('assets/'+file+'.js'),/max-width:760px/);
});
test('repair playback is local, silent and has an independent static fallback',()=>{
 for(const ext of ['webp','mp4','webm']){
  const media=fs.readFileSync(path.join(__dirname,'../assets/depth/04-repair.'+ext));
  assert.ok(media.length>1000);
  if(ext==='mp4')assert.ok(media.includes('vide')&&!media.includes('soun'));
  if(ext==='webm')assert.ok(media.includes('V_VP9')&&!media.includes('A_OPUS'));
 }
 const csp=JSON.parse(read('vercel.json')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
 assert.match(csp,/media-src 'self';/);
 const js=read('assets/depth-motion.js');
 assert.match(js,/visible&&localEnabled\(\)&&!document.hidden/);
 assert.match(js,/video\.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true/);
 assert.match(js,/if\(!allowed\(\)\)\{stop\(\);return;\}[\s\S]*video.append\(source\)/);
});
