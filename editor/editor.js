
'use strict';
/* Local drafts, authenticated review submission. Production is never written directly. */
const LANGS=['he','ru','en'];
let baseline=JSON.parse(JSON.stringify(translations));
const clone=x=>JSON.parse(JSON.stringify(x));
const storageKey='israbyte_editor_v2_draft';
const schema='israbyte-content-draft-v1';
const sharedFields = {"ft_brand": "Israbyte IT | ישראבייט", "ft_mobile": "+972-54-2653361", "ft_office": "+972-8-3740325", "ft_email": "pasha@israbyte.net", "ft_telegram": "merlinpach", "ft_website": "www.israbyte.net", "ft_copyright": "© 2026 Israbyte IT. All rights reserved."};
function validContact(key,value){
 if(key==='ft_mobile'||key==='ft_office')return /^\+[1-9][0-9 ()-]{6,24}$/.test(value)&&/^\d{7,15}$/.test(value.replace(/\D/g,''));
 if(key==='ft_email')return /^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)&&value.length<=254;
 if(key==='ft_telegram')return /^[A-Za-z0-9_]{5,32}$/.test(value);
 return true;
}

function migrateDraft(value){
 if(!value||typeof value!=='object')return value;
 const copy=clone(value);
 for(const lang of LANGS)if(copy[lang]&&Object.keys(sharedFields).every(k=>!Object.hasOwn(copy[lang],k)))Object.assign(copy[lang],Object.fromEntries(Object.keys(sharedFields).map(k=>[k,baseline[lang][k]])));
 return copy;
}


function validateDraft(candidate,base,allowEmpty=false){
  if(!candidate || typeof candidate!=='object'||Array.isArray(candidate))return 'Неверный формат черновика.';
  if(Object.keys(candidate).length!==3)return 'В черновике должны быть три языка.';
  for(const lang of LANGS){
    const fields=candidate[lang],defaults=base[lang];
    if(!fields || typeof fields!=='object'||Array.isArray(fields)||Object.keys(fields).length!==Object.keys(defaults).length)return 'Неполный список полей: '+lang;
    for(const key of Object.keys(defaults)){
      if(!Object.prototype.hasOwnProperty.call(fields,key)||typeof fields[key]!=='string'||fields[key].length>2500)return 'Некорректное поле: '+lang+' / '+key;
      if(key==='dir'&&fields[key]!==defaults[key])return 'Направление языка изменить нельзя.';
      if(Object.hasOwn(sharedFields,key)&&(!allowEmpty&&(!validContact(key,fields[key])||fields[key]!==candidate.he[key])))return 'Проверьте контактное поле: '+key;
      if(!allowEmpty&&!fields[key].trim())return 'Заполните поле: '+lang+' / '+key;
    }
  }
  return '';
}
function countChanges(candidate,base){
  return LANGS.reduce((total,lang)=>total+Object.keys(base[lang]).filter(k=>k!=='dir'&&candidate[lang][k]!==base[lang][k]).length,0);
}
function serializeContent(candidate){
  return '/* Israbyte content dictionary – excluded from interaction logic. */\nconst translations = '+JSON.stringify(candidate,null,2)+';\n';
}

const groupSpecs=[
 {id:'main',title:'Главная страница',desc:'Заголовок, описание и навигация.',test:k=>/^(title$|nav_|hero_)/.test(k)},
 {id:'metrics',title:'Показатели на главной',desc:'Панель под первым экраном: название, статус и четыре пары «значение / подпись». Проверьте также условия SLA ниже.',test:k=>/^(card_|m[1-4]_)/.test(k)},
 {id:'services',title:'Услуги',desc:'Карточки, описания и перечни работ.',test:k=>/^(srv_|s[1-3]_)/.test(k)},
 {id:'plans',title:'Тарифы и форматы',desc:'SLA GOLD, банк часов и разовая работа. Цены по запросу.',test:k=>/^(pln_|p[1-3]_)/.test(k)},
 {id:'sla',title:'Условия SLA',desc:'Сроки реакции, график и география.',test:k=>/^sla[1-4]_/.test(k)},
 {id:'quote',title:'Форма и контакты',desc:'Тексты обращения, подписи и шаблон WhatsApp.',test:k=>/^(quote_|cta_)/.test(k)},
 {id:'pages',title:'Страницы услуг',desc:'Этапы выполнения и навигация страниц.',test:k=>/^(more$|home$|included$|process$|step[1-3](_desc)?$|other$|request$|back$|menu$|service_cta$)/.test(k)},
 {id:'faq',title:'Вопросы и ответы',desc:'FAQ для бизнеса, оборудования и частных клиентов.',test:k=>/^(faq$|[beh][qa][12]$)/.test(k)},
 {id:'footer',title:'Футер и реквизиты',desc:'Слоган и реквизиты на каждом языке. Общие контакты и подпись меняются сразу на трёх языках, включая ссылки и форму WhatsApp.',test:k=>/^ft_/.test(k)}
];
const keys=Object.keys(baseline.ru).filter(k=>k!=='dir');
const labels={
 title:'Заголовок вкладки браузера',nav_services:'Пункт меню «Услуги»',nav_plans:'Пункт меню «Тарифы»',nav_sla:'Пункт меню «SLA»',nav_contact:'Пункт меню «Контакты»',hero_badge:'Короткая строка над заголовком',hero_title_1:'Главный заголовок · первая строка',hero_title_2:'Главный заголовок · вторая строка',hero_desc:'Описание на первом экране',hero_btn_plans:'Кнопка тарифов',card_title:'Заголовок карточки обслуживания',card_status:'Статус обслуживания',srv_kicker:'Надзаголовок услуг',srv_title:'Заголовок раздела услуг',srv_subtitle:'Описание раздела услуг',pln_kicker:'Надзаголовок тарифов',pln_title:'Заголовок тарифов',pln_subtitle:'Описание тарифов',cta_title:'Заголовок блока контактов',cta_desc:'Описание блока контактов',ft_slogan:'Слоган в подвале',ft_reg:'Юридические реквизиты и адрес',ft_brand:'Название компании',ft_mobile:'Мобильный / WhatsApp (с кодом страны)',ft_office:'Телефон офиса (с кодом страны)',ft_email:'Электронная почта',ft_telegram:'Telegram — имя без @',ft_website:'Адрес сайта (подпись)',ft_copyright:'Нижняя подпись / copyright',menu:'Кнопка мобильного меню',service_cta:'Кнопка обсуждения услуги',more:'Кнопка подробностей',home:'Ссылка на главную',included:'Заголовок списка услуг',process:'Заголовок процесса работы',faq:'Заголовок FAQ',other:'Заголовок других услуг',request:'Кнопка заявки',back:'Кнопка «Все услуги»'
};
const quoteLabels={title:'Заголовок формы',desc:'Описание формы',privacy:'Пояснение конфиденциальности',service:'Название поля услуги',choose:'Текст выбора услуги',details:'Название поля описания',placeholder:'Пример описания',send:'Кнопка подготовки сообщения',greeting:'Приветствие сообщения',subject:'Подпись выбранной услуги',message:'Подпись деталей'};
function fieldLabel(key){
 if(labels[key])return labels[key];
 if(key.startsWith('quote_'))return quoteLabels[key.slice(6)]||key;
 let m=key.match(/^s([1-3])_(title|desc|li[1-4])$/);
 if(m)return ['','Бизнес','Оборудование','Частные клиенты'][+m[1]]+' · '+({title:'Название',desc:'Описание'}[m[2]]||'Пункт '+m[2].slice(2));
 m=key.match(/^p([1-3])_(tag|title|desc|li[1-4])$/);
 if(m)return ['','GOLD','Пакет часов','Разовый выезд / проект'][+m[1]]+' · '+({title:'Название',tag:'Метка',desc:'Описание'}[m[2]]||'Пункт '+m[2].slice(2));
 m=key.match(/^m([1-4])_(label|val)$/);
 if(m)return 'Показатель '+m[1]+' · '+(m[2]==='label'?'Подпись':'Значение');
 m=key.match(/^sla([1-4])_(t|d)$/);
 if(m)return 'SLA '+m[1]+' · '+(m[2]==='t'?'Значение':'Описание');
 m=key.match(/^step([1-3])(_desc)?$/);
 if(m)return 'Этап '+m[1]+' · '+(m[2]?'Описание':'Название');
 m=key.match(/^([beh])([qa])([12])$/);
 if(m)return ({b:'Бизнес',e:'Оборудование',h:'Частные клиенты'}[m[1]])+' · '+(m[2]==='q'?'Вопрос ':'Ответ ')+m[3];
 return key;
}
if(keys.some(k=>groupSpecs.filter(g=>g.test(k)).length!==1))throw new Error('Content grouping mismatch');

let draft=clone(baseline), currentLang='ru',currentGroup='main',mode='desktop';
let dirtyStorage=false, adminState='checking', adminBusy=false;
try{
 const raw=localStorage.getItem(storageKey);
 if(raw){const parsed=JSON.parse(raw);const oldBase=migrateDraft(parsed?.base),oldDraft=migrateDraft(parsed?.draft);if(!validateDraft(oldBase,baseline)&&!validateDraft(oldDraft,baseline,true)){baseline=clone(oldBase);draft=clone(oldDraft);}}
}catch(_){}
const by=id=>document.getElementById(id);
const list=by('field-list'), categories=by('categories'),frame=by('preview-frame');
const search=by('field-search'), pageSelect=by('preview-page');
let previewTimer=0;
function message(text,error=false){const e=by('action-status');e.textContent=text;e.classList.toggle('error',error);}
function setStatus(text){by('save-status').textContent=text;}
function saveDraft(){
 try{localStorage.setItem(storageKey,JSON.stringify({base:baseline,draft}));dirtyStorage=false;setStatus('Черновик сохранён');}
 catch(_){dirtyStorage=true;setStatus('Хранилище недоступно · скачайте файл');}
}
function postPreview(){if(frame.contentWindow)frame.contentWindow.postMessage({type:'editor:content',draft,lang:currentLang},location.origin);document.dispatchEvent(new Event('editor:preview'));}
function queuePreview(){clearTimeout(previewTimer);previewTimer=setTimeout(postPreview,110);}
function updateSummary(){
 by('change-count').textContent=countChanges(draft,baseline);
 const issue=validateDraft(draft,baseline);
 ['export-json','export-js','copy-js'].forEach(id=>{by(id).disabled=!!issue;});
 if(by('submit-review'))by('submit-review').disabled=adminState!=='authenticated'||adminBusy||!!issue||countChanges(draft,baseline)===0;
 if(issue){by('save-status').textContent='Проверьте заполнение и формат полей';}
 categories.querySelectorAll('button').forEach(button=>{
  const g=groupSpecs.find(x=>x.id===button.dataset.group);
  const n=keys.filter(k=>g.test(k)&&LANGS.some(l=>draft[l][k]!==baseline[l][k])).length;
  button.querySelector('small').textContent=n?String(n):'';
 });
}
function renderCategories(){
 categories.replaceChildren();
 for(const g of groupSpecs){
  const button=document.createElement('button');button.type='button';button.className='category-btn';button.dataset.group=g.id;button.setAttribute('aria-current',String(g.id===currentGroup));button.append(document.createTextNode(g.title));const badge=document.createElement('small');button.append(badge);
  button.addEventListener('click',()=>{document.getElementById('content-editor').hidden=false;document.getElementById('appearance-editor').hidden=true;document.getElementById('appearance-mode').setAttribute('aria-current','false');currentGroup=g.id;search.value='';renderCategories();renderFields();});categories.append(button);
 }
}
function renderFields(){
 list.replaceChildren();const g=groupSpecs.find(x=>x.id===currentGroup),q=search.value.trim().toLocaleLowerCase('ru');
 by('category-title').textContent=q?'Результаты поиска':g.title;
 by('category-description').textContent=q?'Поиск по всем разделам на выбранном языке.':g.desc;
 let visible=keys.filter(k=>q?[fieldLabel(k),k,draft[currentLang][k]].some(x=>x.toLowerCase().includes(q)):g.test(k));
 if(!q&&g.id==='metrics')visible=['card_title','card_status',...Array.from({length:4},(_,i)=>['m'+(i+1)+'_val','m'+(i+1)+'_label']).flat()];
 if(!q&&g.id==='footer')visible=['ft_brand','ft_slogan','ft_reg','ft_mobile','ft_office','ft_email','ft_telegram','ft_website','ft_copyright'];
 if(!visible.length){const empty=document.createElement('p');empty.textContent='Ничего не найдено.';list.append(empty);return;}
 for(const k of visible){
  const wrapper=document.createElement('div');wrapper.className='field';const head=document.createElement('div');head.className='field-head';
  const label=document.createElement('label');label.htmlFor='field-'+k;label.textContent=fieldLabel(k)+(Object.hasOwn(sharedFields,k)?' · все языки':'');const state=document.createElement('span');state.className='field-state';head.append(label,state);
  const helper=document.createElement('small');helper.textContent='Исходный текст: '+baseline[currentLang][k];
  const input=document.createElement('textarea');input.id='field-'+k;input.dataset.key=k;input.lang=currentLang;input.dir=Object.hasOwn(sharedFields,k)?'ltr':currentLang==='he'?'rtl':'ltr';input.value=draft[currentLang][k];input.maxLength=2500;input.rows=input.value.length>105?4:2;input.spellcheck=true;
  const tools=document.createElement('div');tools.className='field-tools';const length=document.createElement('span');const restore=document.createElement('button');restore.type='button';restore.textContent='Восстановить исходный';tools.append(length,restore);
  function fieldState(){
   const changed=draft[currentLang][k]!==baseline[currentLang][k];wrapper.classList.toggle('changed',changed);state.textContent=changed?'Изменено':'';input.setAttribute('aria-invalid',String(!input.value.trim()||!validContact(k,input.value)));length.textContent=input.value.length+' / 2500';
  }
  input.addEventListener('input',()=>{(Object.hasOwn(sharedFields,k)?LANGS:[currentLang]).forEach(l=>draft[l][k]=input.value);fieldState();saveDraft();updateSummary();queuePreview();});
  restore.addEventListener('click',()=>{input.value=baseline[currentLang][k];(Object.hasOwn(sharedFields,k)?LANGS:[currentLang]).forEach(l=>draft[l][k]=input.value);fieldState();saveDraft();updateSummary();queuePreview();});
  wrapper.append(head,helper,input,tools);list.append(wrapper);fieldState();
 }
 updateSummary();
}
document.querySelectorAll('.langs button').forEach(button=>button.addEventListener('click',()=>{currentLang=button.dataset.lang;updateLang();renderFields();postPreview();}));
function updateLang(){document.querySelectorAll('.langs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===currentLang)));}
search.addEventListener('input',renderFields);
by('save').addEventListener('click',()=>{saveDraft();updateSummary();message(dirtyStorage?'Черновик не удалось сохранить в браузере. Скачайте его.':'Черновик сохранён в этом браузере.',dirtyStorage);});
by('reset').addEventListener('click',()=>{if(!confirm('Сбросить все изменения черновика на трёх языках?'))return;draft=clone(baseline);saveDraft();renderFields();postPreview();message('Исходный контент восстановлен.');});
function download(name,content,mime){
 const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function checkedAction(fn){const issue=validateDraft(draft,baseline);if(issue){message(issue,true);return;}fn();}
by('export-json').addEventListener('click',()=>checkedAction(()=>{download('israbyte-content-draft.json',JSON.stringify({schema,content:draft},null,2),'application/json');message('Файл черновика подготовлен для передачи на проверку.');}));
by('export-js').addEventListener('click',()=>checkedAction(()=>{download('content.js',serializeContent(draft),'text/javascript');message('Файл content.js подготовлен. Используйте только тестовую ветку GitHub.');}));
by('copy-js').addEventListener('click',()=>checkedAction(async()=>{try{await navigator.clipboard.writeText(serializeContent(draft));message('Контент скопирован. Можно открыть GitHub и вставить его в тестовую ветку.');}catch(_){message('Не удалось скопировать. Используйте «Скачать content.js».',true);}}));
by('import-file').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>1000000)throw new Error('Файл слишком большой.');
  const parsed=JSON.parse(await file.text());
  if(parsed.schema!==schema)throw new Error('Выберите JSON-черновик, скачанный из этого редактора.');
  parsed.content=migrateDraft(parsed.content);const issue=validateDraft(parsed.content,baseline);if(issue)throw new Error(issue);
  if(countChanges(draft,baseline)>0&&!confirm('Заменить текущий черновик загруженным?'))return;
  draft=clone(parsed.content);saveDraft();renderFields();postPreview();message('Черновик загружен.');
 }catch(err){message(err.message||'Не удалось загрузить черновик.',true);}
 finally{e.target.value='';}
});
const pagePaths=['/','/services/business/','/services/equipment/','/services/home/'];
pageSelect.addEventListener('change',()=>{if(pagePaths.includes(pageSelect.value))frame.src=pageSelect.value+'?editorPreview=1';});
frame.addEventListener('load',postPreview);
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==frame.contentWindow)return;
 if(event.data?.type==='editor:ready'){if(pagePaths.includes(event.data.path))pageSelect.value=event.data.path;postPreview();}
 if(event.data?.type==='editor:notice')message(event.data.message);
});
function sizePreview(){
 const canvas=by('preview-canvas'),vp=by('preview-viewport');
 const selected=Number(by('preview-size').value),width=mode==='mobile'&&[320,360,390,430,768,820,1024].includes(selected)?selected:1200, available=Math.max(1,canvas.clientWidth-12),height=Math.max(1,canvas.clientHeight-12);
 const scale=Math.min(1,available/width);
 vp.style.width=Math.floor(width*scale)+'px';vp.style.height=height+'px';
 frame.style.width=width+'px';frame.style.height=Math.ceil(height/scale)+'px';frame.style.transform='scale('+scale+')';
 canvas.classList.toggle('mobile',mode==='mobile');
}
function switchMode(next){mode=next;by('desktop-mode').setAttribute('aria-pressed',String(mode==='desktop'));by('mobile-mode').setAttribute('aria-pressed',String(mode==='mobile'));by('preview-size').hidden=mode!=='mobile';sizePreview();}
by('desktop-mode').addEventListener('click',()=>switchMode('desktop'));
by('mobile-mode').addEventListener('click',()=>switchMode('mobile'));
by('preview-size').addEventListener('change',sizePreview);
function expandPreview(force){
 const panel=document.querySelector('.preview-panel'),button=by('expand-preview');
 const open=typeof force==='boolean'?force:!panel.classList.contains('expanded');
 panel.classList.toggle('expanded',open);button.setAttribute('aria-pressed',String(open));button.textContent=open?'Свернуть':'Развернуть';requestAnimationFrame(sizePreview);
}
by('expand-preview').addEventListener('click',()=>expandPreview());
document.addEventListener('keydown',e=>{if(e.key==='Escape')expandPreview(false);});
if('ResizeObserver' in window)new ResizeObserver(sizePreview).observe(by('preview-canvas'));else window.addEventListener('resize',sizePreview);
renderCategories();updateLang();renderFields();sizePreview();postPreview();


const adminMsg=(text,error=false)=>{by('admin-message').textContent=text;by('admin-message').classList.toggle('error',error);};
let releaseInfo=null,releaseLoading=false,releaseTimer=null,releaseGeneration=0,releaseAttempts=0;
const releaseCompareUrl='https://github.com/Merlinpach/israbyte-landing/compare/main...content-review?expand=1';
function releaseUrl(info){return Number.isSafeInteger(info?.pull)&&info.pull>0?'https://github.com/Merlinpach/israbyte-landing/pull/'+info.pull:releaseCompareUrl;}
function renderPublication(){
 const panel=by('publication-panel'),chip=by('publication-state'),detail=by('publication-detail'),publish=by('publication-publish'),manual=by('publication-manual');
 panel.hidden=adminState!=='authenticated';
 if(panel.hidden)return;
 by('publication-refresh').disabled=releaseLoading||adminBusy;
 publish.disabled=true;manual.hidden=true;
 let state='checking',label='Проверяем…',msg='Уточняем состояние тестовой и рабочей версий.';
 const r=releaseInfo;
 if(r){
  if(r.error){state='blocked';label='Статус недоступен';msg='Обновите статус или проверьте изменения в GitHub.';manual.hidden=false;}
  else if(!r.pending){
   if(r.deploy==='success'){state='live';label='Опубликовано';msg='Нет ожидающих публикации изменений. Рабочая версия подтверждена Vercel.';}
   else if(r.deploy==='pending'){state='pending';label='Сайт обновляется';msg='Изменения объединены. Дождитесь завершения production-деплоя.';}
   else if(r.deploy==='failure'||r.deploy==='error'){state='failed';label='Ошибка развёртывания';msg='GitHub обновлён, но Vercel сообщил об ошибке. Проверьте деплой.';manual.hidden=false;}
   else{state='checking';label='Нет новых изменений';msg='Нет изменений для публикации. Статус production-деплоя не подтверждён.';}
  }else if(!r.safe){state='blocked';label='Ручная проверка';msg='В ветке есть изменения вне редактора или ветки разошлись. Проверьте весь diff в GitHub.';manual.hidden=false;}
  else if(r.deploy==='success'){state='ready';label='Готово к публикации';msg='Посмотрите тестовый сайт и нажмите «Опубликовать». В GitHub '+(r.pull?'нажмите Merge pull request → Confirm merge.':'нажмите Create pull request → Merge pull request → Confirm merge.')+' Будут опубликованы все отправленные изменения текста и оформления.';publish.disabled=adminBusy||releaseLoading;}
  else if(r.deploy==='pending'){state='pending';label='Тестовый сайт обновляется';msg='Дождитесь готовности тестовой версии. Статус обновится автоматически.';}
  else if(r.deploy==='failure'||r.deploy==='error'){state='failed';label='Ошибка тестового сайта';msg='Публикация остановлена. Проверьте результат в GitHub/Vercel.';manual.hidden=false;}
  else{state='checking';label='Ожидаем статус Vercel';msg='Готовность тестовой версии пока не подтверждена. Обновите статус.';manual.hidden=false;}
  manual.href=releaseUrl(r);
 }
 chip.textContent=label;chip.dataset.state=state;detail.textContent=msg;
}
function stopPublicationChecks(){clearTimeout(releaseTimer);releaseTimer=null;releaseGeneration++;releaseLoading=false;releaseInfo=null;}
async function refreshPublication(reset=true){
 if(adminState!=='authenticated')return;
 clearTimeout(releaseTimer);releaseTimer=null;
 if(reset)releaseAttempts=0;
 const gen=++releaseGeneration;releaseLoading=true;renderPublication();
 try{const data=await adminRequest({action:'publication-state'});if(gen!==releaseGeneration||adminState!=='authenticated')return;releaseInfo=data;}
 catch(_){if(gen===releaseGeneration&&adminState==='authenticated')releaseInfo={error:true};}
 finally{
  if(gen===releaseGeneration){releaseLoading=false;renderPublication();
   if(adminState==='authenticated'&&releaseInfo&&!releaseInfo.error&&['pending','unknown'].includes(releaseInfo.deploy)&&releaseAttempts++<8)releaseTimer=setTimeout(()=>refreshPublication(false),8000);
  }
 }
}
by('publication-refresh').addEventListener('click',()=>refreshPublication());
by('publication-publish').addEventListener('click',()=>{
 if(by('publication-publish').disabled||!releaseInfo?.pending||!releaseInfo.safe||releaseInfo.deploy!=='success')return;
 const local=countChanges(draft,baseline)>0||Number(by('appearance-count').textContent||0)>0;
 if(local&&!confirm('В браузере есть неотправленные изменения. Опубликовать только то, что уже отправлено на проверку?'))return;
 window.open(releaseUrl(releaseInfo),'_blank','noopener,noreferrer');
});
window.addEventListener('focus',()=>{if(adminState==='authenticated'&&!releaseLoading&&!adminBusy)refreshPublication();});
function updateAdmin(state){
 adminState=state;
 const names={checking:'Проверка подключения…',disabled:'Публикация ещё не подключена',locked:'Публикация защищена',authenticated:'Вход выполнен'};
 const details={checking:'Проверяем доступ к серверу.',disabled:'Для отправки на GitHub требуется настройка ключа и токена на стороне Vercel. Локальный редактор работает.',locked:'Войдите с ключом администратора. Ключ не сохраняется в браузере.',authenticated:'Отправьте изменения на проверку, затем используйте панель публикации.'};
 by('admin-state').textContent=names[state]||names.disabled;
 by('admin-detail').textContent=details[state]||details.disabled;
 by('admin-login').hidden=state!=='locked';
 by('admin-controls').hidden=state!=='authenticated';
 by('admin-state').dataset.state=state;
 for(const id of ['load-review','logout'])by(id).disabled=adminBusy;
 by('admin-login').querySelector('button').disabled=adminBusy;
 updateSummary();
 if(state!=='authenticated')stopPublicationChecks();
 renderPublication();
 document.dispatchEvent(new Event('editor:admin'));
}
async function adminRequest(body){
 const resp=await fetch('/api/editor',{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 const data=await resp.json();
 if(resp.status===503){updateAdmin('disabled');throw Error(data.error||'Подключение ещё не настроено.');}
 if(resp.status===401){updateAdmin('locked');throw Error(data.error||'Необходимо войти.');}
 if(!resp.ok)throw Error(data.error||'Сервер не подтвердил операцию.');
 return data;
}
async function adminCheck(){try{const data=await adminRequest();updateAdmin(data.state==='authenticated'?'authenticated':'locked');if(adminState==='authenticated')refreshPublication();}catch(_){updateAdmin('disabled');}}
function setBusy(flag){adminBusy=flag;list.inert=flag;by('reset').disabled=flag;by('import-file').disabled=flag;updateAdmin(adminState);}
function acceptReviewContent(content){
 const issue=validateDraft(content,baseline);if(issue)throw Error('Получена несовместимая версия.');
 baseline=clone(content);draft=clone(content);saveDraft();renderFields();postPreview();
}
by('admin-login').addEventListener('submit',async e=>{
 e.preventDefault();if(adminBusy)return;
 const field=by('admin-key'),key=field.value.trim();field.value='';
 if(!/^[a-fA-F0-9]{64}$/.test(key)){adminMsg('Введите 64-символьный ключ доступа.',true);return;}
 setBusy(true);adminMsg('Проверяем ключ…');
 try{await adminRequest({action:'login',key});updateAdmin('authenticated');adminMsg('Вход выполнен.');refreshPublication();}
 catch(err){adminMsg(err.message,true);}
 finally{setBusy(false);}
});
by('logout').addEventListener('click',async()=>{
 if(adminBusy)return;setBusy(true);
 try{await adminRequest({action:'logout'});updateAdmin('locked');adminMsg('Вы вышли. Локальный черновик сохранён.');}
 catch(err){adminMsg(err.message,true);}
 finally{setBusy(false);}
});
by('load-review').addEventListener('click',async()=>{
 if(adminBusy||adminState!=='authenticated')return;
 if(countChanges(draft,baseline)&&!confirm('Заменить несохранённые правки версией из GitHub? Сначала можно скачать JSON.'))return;
 setBusy(true);adminMsg('Получаем актуальный контент…');
 try{const data=await adminRequest({action:'load'});acceptReviewContent(data.content);adminMsg('Версия проверки загружена.');message('Версия проверки загружена.');}
 catch(err){adminMsg(err.message,true);}
 finally{setBusy(false);}
});
by('submit-review').addEventListener('click',async()=>{
 if(adminBusy||adminState!=='authenticated')return;
 const issue=validateDraft(draft,baseline);if(issue){message(issue,true);return;}
 const n=countChanges(draft,baseline);if(!n)return;
 if(!confirm('Отправить '+n+' изменённых полей в ветку content-review? Основной сайт не изменится.'))return;
 // Snapshot the data; prevent accidental loss of edits made during the request.
 const submittedBase=clone(baseline),submitted=clone(draft);
 setBusy(true);message('Отправляем изменения на проверку…');
 try{
  const result=await adminRequest({action:'submit',base:submittedBase,content:submitted});
  const pending=clone(draft);
  acceptReviewContent(result.content);
  for(const l of LANGS)for(const k of keys)if(pending[l][k]!==submitted[l][k])draft[l][k]=pending[l][k];
  saveDraft();renderFields();postPreview();
  const target=by('review-result');target.hidden=false;target.replaceChildren();
  target.append(document.createTextNode(result.changed?'Изменения отправлены. Следите за статусом публикации в верхней панели.':'Эти изменения уже присутствуют в ветке проверки.'));
  message(result.changed?'Отправлено на проверку.':'Новых изменений в GitHub нет.');refreshPublication();
 }catch(err){message(err.message,true);}
 finally{setBusy(false);}
});
updateAdmin('checking');adminCheck();

