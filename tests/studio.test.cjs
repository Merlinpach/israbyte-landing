'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const {inHours}=require('../assets/studio.js');
test('Israel weekly hours, start included, end excluded; winter and summer offsets',()=>{
 for(const [date,expected] of [
   ['2026-12-27T06:59',false],['2026-12-27T07:00',true],['2026-12-27T16:59',true],['2026-12-27T17:00',false],
   ['2026-12-25T09:59',true],['2026-12-25T10:00',false],['2026-12-26T09:15',false],
   ['2026-07-02T06:00',true],['2026-07-02T16:00',false],['2026-07-03T09:00',false]
 ]) assert.equal(inHours(new Date(date+':00Z')),expected,date);
});
test('SLA is independent, preserves times and carries a request for GOLD',()=>{
 const html=read('index.html'), sla=html.split('<section id="sla"')[1].split('</section>')[0];
 assert.match(html,/<section id="plans"[\s\S]*?<\/section>\s*<section id="sla"/);
 for(const k of ['sla1_t','sla2_t','sla3_t','sla3_d','sla4_t'])assert.ok(sla.includes('data-i18n="'+k+'"'));
 assert.doesNotMatch(html,/data-i18n="m3_(label|val)"|אחת לחודשיים/);
 assert.equal((html.match(/class="metric-item"/g)||[]).length,3);
 const checks=read('assets/content.js').match(/"p1_li2":.*/g);
 assert.equal(checks.length,3);
 for(const row of checks)assert.doesNotMatch(row,/месяц|month|חודש/iu);
 assert.match(sla,/href="#quote" data-service="p1_title"/);
 assert.match(read('assets/studio.css'),/coverage.svg/);
 assert.doesNotMatch(read('assets/coverage.svg'),/https?:\/\/(?!www.w3.org)|<script/);
});
test('four entry points share local assets and have distinct phone and WhatsApp links',()=>{
 for(const page of ['index.html','services/home/index.html','services/business/index.html','services/equipment/index.html']){
  const html=read(page), footer=html.split('<footer>')[1];
  for(const name of ['service-paths.js','service-paths.css','studio.js','studio.css']){
   assert.equal(html.split('/assets/'+name).length,2,page+' '+name);
   assert.ok(read('assets/'+name).length>100);
  }
  assert.match(footer,/href="tel:\+972542653361" data-contact="ft_mobile"/);
  assert.match(footer,/data-contact="whatsapp"[^>]*href="https:\/\/wa.me\/972542653361"/);
  assert.doesNotMatch(footer,/Mobile \/ WhatsApp/);
 }
});

test('a reduced-motion deep link cannot inherit a delayed visibility transition',()=>{
 const loading=read('assets/phone-nav.css').match(/html\.premium-loading body\s*\{([^}]+)\}/)[1];
 assert.match(loading,/pointer-events:none/);assert.doesNotMatch(loading,/visibility:hidden/);
 assert.match(read('assets/site.css'),/@media\(prefers-reduced-motion:reduce\)[^{]*\{[\s\S]*?\*,\*::before,\*::after\s*\{[^}]*transition:none!important/);
});
