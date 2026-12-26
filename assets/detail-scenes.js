/* Drill-down chapters: the public service URLs remain real static fallbacks.
   The main deck uses the same translation dictionary and a single request form. */
'use strict';
(()=>{
  const main=document.querySelector('main');
  if(!main||!document.getElementById('chapter-dock'))return;
  const routes=[
    {id:'business',key:'s1',faq:'b',photo:'premium-server.webp'},
    {id:'equipment',key:'s2',faq:'e',photo:'service-equipment.webp'},
    {id:'home',key:'s3',faq:'h',photo:'depth/04-repair.webp'}
  ];
  const node=(tag,cls='',children=[])=>{const el=document.createElement(tag);if(cls)el.className=cls;el.append(...children);return el;};
  const tr=(tag,key,cls='')=>{const el=node(tag,cls);el.dataset.i18n=key;el.textContent=translations.he[key]||'';return el;};
  const link=(href,key,cls='')=>{const a=tr('a',key,cls);a.href=href;return a;};
  for(const [i,route] of routes.entries()){
    const {id,key,faq,photo}=route;
    const panel=node('section','detail-chapter section-dark');
    panel.id='detail-'+id;panel.dataset.detailScene=id;panel.hidden=true;
    panel.setAttribute('aria-labelledby',panel.id+'-title');
    const title=tr('h2',key+'_title');title.id=panel.id+'-title';
    const breadcrumb=node('nav','detail-breadcrumbs',[link('/','home'),node('span','',[' / ']),link('/#services','nav_services')]);
    breadcrumb.setAttribute('aria-label','Breadcrumb');
    const quote=link('/#quote','request','btn btn-wa');quote.dataset.service=key+'_title';
    const back=link('/#services','back','btn btn-outline');
    const copy=node('div','detail-copy',[breadcrumb,title,tr('p',key+'_desc'),node('div','cta-group',[quote,back])]);
    const art=node('div','detail-art');art.dataset.depthArt=String(i+1);art.setAttribute('aria-hidden','true');
    const image=node('img','service-default-photo');image.src='/assets/'+photo;image.alt='';image.decoding='async';art.append(image);
    const summary=node('div','detail-included',[tr('h3','included'),node('ul','detail-included-list',[1,2,3,4].map(n=>tr('li',key+'_li'+n)))]);
    const top=node('div','detail-top',[copy,node('div','detail-art-shell',[art,summary])]);
    const process=node('section','detail-process-compact',[tr('h3','process'),node('div','detail-steps',[1,2,3].map(n=>node('article','detail-step',[tr('h4','step'+n),tr('p','step'+n+'_desc')])) )]);
    const questions=node('section','detail-questions',[tr('h3','faq'),node('div','detail-faq-grid',[1,2].map(n=>node('details','',[node('summary','',[tr('span',faq+'q'+n)]),tr('p',faq+'a'+n)])))]);
    const related=node('div','detail-related-links',[tr('span','other'),...routes.filter(r=>r.id!==id).map(r=>link('/services/'+r.id+'/',r.key+'_title','detail-related-link'))]);
    panel.append(node('div','container detail-chapter-inner',[top,process,questions,related]));
    main.append(panel);
  }
})();
