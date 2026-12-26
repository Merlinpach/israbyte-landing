const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {languages,ui,scenarios,local,getTopics,mailLink,draftStore} = require('../assets/request-assistance.js');

const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const pages=['index.html','services/business/index.html','services/equipment/index.html','services/home/index.html'];

test('every existing category has complete, ready-to-edit he/ru/en topic presets',()=>{
  assert.deepEqual(Object.keys(scenarios),['s1_title','s2_title','s3_title','p1_title','p2_title','p3_title']);
  for(const entries of Object.values(scenarios)){
    assert.ok(entries.length>=2);
    assert.equal(entries[0][0],'general');
    assert.equal(new Set(entries.map(topic=>topic[0])).size,entries.length);
    for(const [id,label,message] of entries){
      assert.match(id,/^[a-z0-9]+$/);
      for(const lang of languages){
        assert.ok(local(label,lang).trim().length>0);
        assert.ok(local(message,lang).trim().length>10);
        assert.ok(local(message,lang).length<=600);
      }
    }
  }
  for(const lang of languages) assert.match(local(getTopics('s1_title').find(t=>t[0]==='office365')[2],lang),/Office 365/);
  assert.ok(getTopics('s3_title').some(t=>t[0]==='wifi'));
  assert.deepEqual(getTopics('__proto__'),[]);
  Object.values(ui).forEach(v=>languages.forEach(lang=>assert.ok(local(v,lang))));
});

test('language switch refreshes untouched drafts but keeps edited text, including blank drafts',()=>{
  const d=draftStore();
  assert.equal(d.select('a/office','original',''),'original');
  assert.equal(d.select('a/office','translation','original'),'translation');
  assert.equal(d.select('a/office','other language','my text'),'my text');
  assert.equal(d.select('b/wifi','wifi message','my text'),'wifi message');
  assert.equal(d.select('a/office','new template','wifi message'),'my text');
  assert.equal(d.select('b/wifi','wifi message',''),'wifi message');
  assert.equal(d.select('a/office','new template','wifi message'),'');
});

test('initial manually entered text is not replaced on first category choice',()=>{
  const d=draftStore();
  assert.equal(d.select('a/general','prepared','visitor text'),'visitor text');
  assert.equal(d.select('a/general','translated','visitor text'),'visitor text');
});

test('mailto preserves Unicode, encodes delimiters and newlines, and validates recipient',()=>{
  const recipient='pasha+test@israbyte.net';
  assert.equal(mailLink(recipient),'mailto:pasha%2Btest@israbyte.net');
  assert.equal(mailLink('pasha%test@israbyte.net'),'mailto:pasha%25test@israbyte.net');
  const link=mailLink(recipient,'Office 365\r\nBcc: nope','שלום & #\nРусский 😀');
  const params=new URLSearchParams(link.split('?')[1]);
  assert.equal(params.get('subject'),'Office 365 Bcc: nope');
  assert.equal(params.get('body'),'שלום & #\r\nРусский 😀');
  assert.equal(params.has('Bcc'),false);
  assert.equal(mailLink('attacker@x.test?bcc=other@x.test'),'mailto:pasha@israbyte.net');
  assert.doesNotThrow(()=>mailLink(recipient,'bad\uD800','end\uDC00'));
});

test('all public quote routes share topics, accessible labels and a no-JS fallback email link',()=>{
  for(const page of pages){
    const html=read(page);
    assert.match(html,/<label for="quote-topic"/);
    assert.match(html,/id="quote-topic" disabled aria-describedby="quote-topic-help"/);
    assert.match(html,/id="quote-details"[^>]*maxlength="600"/);
    assert.match(html,/id="quote-mail"[^>]*href="mailto:pasha@israbyte\.net"/);
    assert.match(html,/<button class="btn btn-wa" type="submit"/);
    assert.match(html,/request-assistance\.js" defer/);
    assert.match(html,/request-assistance\.css"/);
  }
  const js=read('assets/site.js');
  assert.match(js,/new CustomEvent\('israbyte:language'/);
  assert.match(js,/serviceSelect\.dispatchEvent\(new Event\('change'/);
  assert.match(js,/\[data-service\]/);
  assert.match(js,/url\.origin!==window\.location\.origin/);
});

test('request presets do not use storage, network sends, or unsafe HTML rendering',()=>{
  const js=read('assets/request-assistance.js');
  assert.doesNotMatch(js,/localStorage|sessionStorage|fetch\(|XMLHttpRequest|innerHTML\s?=/);
  assert.match(js,/new Option\(/);
});

test('all five direct WhatsApp links follow language and plan without losing Hebrew drafts',()=>{
  const vm=require('node:vm');
  const site=read('assets/site.js');
  const context=vm.createContext({URL});
  const {translations,updateWhatsApp}=vm.runInContext(read('assets/content.js')+'\n'+
    site.slice(site.indexOf('const initialWhatsApp'),site.indexOf('function setLanguage('))+
    '\n({translations,updateWhatsApp})',context);
  const links=[...read('index.html').matchAll(/data-contact="whatsapp" href="([^"]+)"/g)];
  assert.equal(links.length,5);
  links.forEach(([,href],i)=>{
    const plan=i>0&&i<4?'p'+i+'_title':null;
    const link={href,closest:()=>plan?{querySelector:()=>({dataset:{i18n:plan}})}:null};
    for(const lang of ['ru','en','he','en','ru','he']){
      const dict=translations[lang];
      updateWhatsApp(link,dict.ft_mobile,lang,dict);
      const url=new URL(link.href);
      assert.equal(url.origin,'https://wa.me');
      assert.equal(url.pathname,'/'+dict.ft_mobile.replace(/\D/g,''));
      if(lang==='he') assert.equal(link.href,new URL(href).href);
      else {
        const text=url.searchParams.get('text');
        assert.ok(text.startsWith(dict.quote_greeting));
        assert.ok(!/[\u0590-\u05ff]/.test(text));
        if(plan)assert.ok(text.includes(dict[plan]));
      }
    }
  });
});

test('service shortcuts share the existing editable drafts across the deck and standalone pages',()=>{
  const paths=require('../assets/service-paths.js');
  assert.deepEqual(Object.keys(paths),['s1','s2','s3']);
  for(const [key,path] of Object.entries(paths)){
    const category=key+'_title';
    const ids=path.links.map(link=>link[0]);
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(pages.includes('services/'+path.scene+'/index.html'));
    for (const lang of languages) {
      assert.ok(path.prompt[lang]);
      const drafts=draftStore();
      let text='';
      const saved=new Map();
      for(const [id,...labels] of path.links){
        assert.ok(local(labels,lang));
        const scenario=getTopics(category).find(item=>item[0]===id);
        assert.ok(scenario,category+' / '+id);
        const template=local(scenario[2],lang);
        text=drafts.select(category+'/'+id,template,text);
        assert.equal(text,template);
        text+=' + '+id;
        saved.set(id,text);
      }
      for (const id of ids) {
        text=drafts.select(category+'/'+id,'translated',text);
        assert.equal(text,saved.get(id));
      }
      if(lang!=='he')assert.equal(path[lang].length,4);
    }
  }
  for (const page of pages) {
    const html=read(page);
    assert.match(html,/service-paths\.css"/);
    assert.ok(html.indexOf('/assets/service-paths.js')>html.indexOf('/assets/request-assistance.js'));
  }
});
