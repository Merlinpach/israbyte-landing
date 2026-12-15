'use strict';
(function(){
 const spec=window.IsrabyteAppearanceSpec;
 if(!spec)return;
 const localKey='israbyte_appearance_draft_v1';
 let base=spec.normalize(israbyteAppearance)||spec.copy(spec.defaults),draft=spec.copy(base),busy=false,photoBusy=false;
 try{const saved=JSON.parse(localStorage.getItem(localKey)||'null');const oldBase=spec.normalize(saved?.base),oldDraft=spec.normalize(saved?.draft);if(oldBase&&oldDraft){base=oldBase;draft=oldDraft;}}catch(_){}
 const $=id=>document.getElementById(id);
 const contentPanel=$('content-editor'),panel=$('appearance-editor'),mode=$('appearance-mode'),submit=$('submit-appearance'),load=$('load-appearance');
 const controls={'logo-face':'logoFace','header-logo-face':'headerLogoFace','menu-logo-face':'menuLogoFace','hero-layout':'heroLayout',spacing:'spacing',corners:'corners',motion:'motion'};
 const names={services:'Услуги',plans:'Тарифы и SLA',quote:'Форма заявки'};
 const photos={heroImage:'Фон первого экрана',businessImage:'IT-поддержка бизнеса',equipmentImage:'Компьютеры и оборудование',homeImage:'Частные клиенты'};
 function report(message,error=false){$('appearance-status').textContent=message;$('appearance-status').classList.toggle('error',error);}
 function post(){const f=$('preview-frame');if(f.contentWindow)f.contentWindow.postMessage({type:'editor:appearance',appearance:draft},location.origin);}
 function store(){
  try{localStorage.setItem(localKey,JSON.stringify({base,draft}));return true;}
  catch(_){report('Не удалось сохранить оформление в браузере. Скачайте JSON.',true);return false;}
 }
 function summary(){
  const n=spec.changes(base,draft);
  $('appearance-count').textContent=n?String(n):'';
  const ready=$('admin-state').dataset.state==='authenticated'&&!adminBusy&&!busy&&!photoBusy;
  submit.disabled=!ready||n===0;load.disabled=!ready;
  $('reset-appearance').disabled=busy||photoBusy;$('import-appearance').disabled=busy||photoBusy;
  panel.querySelectorAll('select,input[type=file],button[data-palette],button[data-shift],button[data-photo-remove]').forEach(x=>{if(!x.dataset.shift)x.disabled=busy||photoBusy;else x.disabled=busy||photoBusy||x.dataset.edge==='true';});
 }
 function renderLogoPreviews(){for(const host of document.querySelectorAll('[data-logo-preview]')){const key=controls[host.dataset.logoPreview],face=draft[key];host.dataset.face=face;host.querySelector('img').src='/assets/israbyte-brand-'+face+'.png';}}
 function changed(){renderLogoPreviews();if(panel.querySelector('.palette-swatches'))panel.querySelectorAll('.palette-swatches').forEach(s=>s.dataset.face=draft.logoFace);if(!spec.validate(draft)){report('Некорректные настройки оформления.',true);return;}const saved=store();if(saved)report('Черновик оформления сохранён в браузере.');summary();post();}
 function switchPanel(){
  contentPanel.hidden=true;panel.hidden=false;mode.setAttribute('aria-current','true');
  $('categories').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current','false'));
  render();post();
 }
 mode.addEventListener('click',switchPanel);
 function renderPalettes(){
  const host=$('palette-options');host.replaceChildren();
  Object.entries(spec.palettes).forEach(([k,p])=>{
   const b=document.createElement('button');b.type='button';b.className='palette-option';b.dataset.palette=k;b.setAttribute('aria-pressed',String(draft.palette===k));
   const swatches=document.createElement('span');swatches.className='palette-swatches';
   swatches.style.setProperty('--sample-dark',p.dark);
   swatches.style.setProperty('--sample-primary',p.primary);
   swatches.style.setProperty('--sample-cyan',p.cyan);
   swatches.style.setProperty('--sample-light',p.light);swatches.style.setProperty('--sample-depth',p.depth);
   swatches.dataset.face=draft.logoFace;
   const orbit=document.createElement('span');orbit.className='palette-sample-orbit';
   const light=document.createElement('span');light.className='palette-sample-light';swatches.append(orbit,light);
   const title=document.createElement('span');title.textContent=p.label;b.append(swatches,title);
   b.addEventListener('click',()=>{draft.palette=k;renderPalettes();changed();});
   host.append(b);
  });
 }
 function renderOrder(){
  const host=$('section-order');host.replaceChildren();
  draft.sectionOrder.forEach((id,i)=>{
   const row=document.createElement('div');row.className='order-row';
   const title=document.createElement('span');title.textContent=names[id];row.append(title);
   for(const [dir,label,offset] of [['up','Выше',-1],['down','Ниже',1]]){
    const b=document.createElement('button');b.type='button';b.className='button';b.textContent=label;b.dataset.shift=dir;b.setAttribute('aria-label',names[id]+' — '+label);
    const next=i+offset;b.dataset.edge=String(next<0||next>=draft.sectionOrder.length);b.disabled=b.dataset.edge==='true';
    b.addEventListener('click',()=>{[draft.sectionOrder[i],draft.sectionOrder[next]]=[draft.sectionOrder[next],draft.sectionOrder[i]];renderOrder();changed();});row.append(b);
   }
   host.append(row);
  });
 }
 async function readPhoto(file,key){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('Выберите JPEG, PNG или WebP не более 12 МБ.');
  const img=await createImageBitmap(file);
  try{
   if(!img.width||!img.height||img.width*img.height>60000000)throw Error('Слишком большое изображение.');
   const target=key==='heroImage'?1600:800;
   let factor=Math.min(1,target/Math.max(img.width,img.height));
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   if(!ctx)throw Error('Обработка изображения недоступна.');
   for(let resize=0;resize<5;resize++){
    canvas.width=Math.max(1,Math.round(img.width*factor));canvas.height=Math.max(1,Math.round(img.height*factor));
    ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    for(const quality of [.86,.72,.58,.45,.32]){
     const candidate=canvas.toDataURL('image/jpeg',quality);
     if(spec.validate({...draft,[key]:candidate}))return candidate;
    }
    factor*=.72;
   }
   throw Error('Не получилось сжать фото до допустимого размера.');
  }finally{img.close();}
 }
 function renderPhotos(){
  const host=$('photo-controls');host.replaceChildren();
  for(const [key,label] of Object.entries(photos)){
   const row=document.createElement('div');row.className='photo-row';
   const thumbnail=document.createElement('div');thumbnail.className='photo-thumb';
   if(draft[key]){const img=document.createElement('img');img.src=draft[key];img.alt='';thumbnail.append(img);}
   else {thumbnail.textContent='Без фото';}
   const info=document.createElement('div');info.className='photo-info';
   const title=document.createElement('strong');title.textContent=label;info.append(title);
   const actions=document.createElement('div');actions.className='photo-actions';
   const select=document.createElement('label');select.className='button file-button';select.textContent=draft[key]?'Заменить фото':'Выбрать фото';select.htmlFor='upload-'+key;
   const input=document.createElement('input');input.type='file';input.id='upload-'+key;input.accept='image/jpeg,image/png,image/webp';input.hidden=true;
   input.addEventListener('change',async()=>{
    const file=input.files[0];if(!file||busy||photoBusy)return;
    photoBusy=true;summary();report('Обрабатываем фото…');
    try{const out=await readPhoto(file,key);draft[key]=out;renderPhotos();changed();}
    catch(e){report(e.message||'Не удалось обработать фото.',true);}
    finally{input.value='';photoBusy=false;summary();}
   });
   actions.append(select,input);
   if(draft[key]){const remove=document.createElement('button');remove.type='button';remove.className='button';remove.dataset.photoRemove=key;remove.textContent='Убрать';remove.addEventListener('click',()=>{draft[key]='';renderPhotos();changed();});actions.append(remove);}
   info.append(actions);row.append(thumbnail,info);host.append(row);
  }
 }
 function render(){
  renderPalettes();renderOrder();renderPhotos();for(const [id,k] of Object.entries(controls))$(id).value=draft[k];renderLogoPreviews();summary();
 }
 for(const [id,k] of Object.entries(controls))$(id).addEventListener('change',()=>{draft[k]=$(id).value;changed();});
 $('reset-appearance').addEventListener('click',()=>{if(busy||photoBusy||!confirm('Восстановить исходный стиль Israbyte? Текстовые черновики не изменятся.'))return;draft=spec.copy(spec.defaults);render();changed();});
 $('export-appearance').addEventListener('click',()=>{download('israbyte-appearance-draft.json',JSON.stringify({schema:'israbyte-appearance-v1',appearance:draft},null,2),'application/json');report('Файл оформления подготовлен.');});
 $('import-appearance').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f||busy||photoBusy)return;
  try{if(f.size>800000)throw Error('Файл слишком большой.');const data=JSON.parse(await f.text());const imported=spec.normalize(data.appearance);if(data.schema!=='israbyte-appearance-v1'||!imported)throw Error('Некорректный JSON оформления.');
   if(spec.changes(base,draft)&&!confirm('Заменить текущий черновик оформления?'))return;
   draft=spec.copy(imported);render();changed();
  }catch(e){report(e.message,true);}finally{$('import-appearance').value='';}
 });
 function take(v){if(!spec.validate(v))throw Error('Получена несовместимая версия оформления.');base=spec.copy(v);draft=spec.copy(v);store();render();post();}
 function setVisualBusy(flag){busy=flag;setBusy(flag);summary();}
 load.addEventListener('click',async()=>{
  if(load.disabled)return;
  if(spec.changes(base,draft)&&!confirm('Заменить черновик оформления версией проверки?'))return;
  setVisualBusy(true);report('Загружаем оформление…');
  try{const r=await adminRequest({action:'load-appearance'});take(r.appearance);report('Версия оформления загружена.');}
  catch(e){report(e.message,true);}finally{setVisualBusy(false);}
 });
 submit.addEventListener('click',async()=>{
  if(submit.disabled)return;
  const n=spec.changes(base,draft);if(!confirm('Отправить '+n+' настроек оформления в content-review? Основной сайт не изменится.'))return;
  setVisualBusy(true);report('Отправляем оформление…');
  try{
   const r=await adminRequest({action:'submit-appearance',base,appearance:draft});
   take(r.appearance);const target=$('appearance-result');target.hidden=false;target.replaceChildren();
   target.append(document.createTextNode(r.changed?'Оформление записано в тестовую ветку. ':'Изменения уже присутствуют. '));
   const link=document.createElement('a');link.target='_blank';link.rel='noopener noreferrer';link.textContent='Открыть в GitHub';link.href='https://github.com/Merlinpach/israbyte-landing/'+(/^[a-f0-9]{40}$/.test(r.commit||'')?'commit/'+r.commit:'tree/content-review');target.append(link);
   report('Оформление готово к проверке, не в production.');
  }catch(e){report(e.message,true);}finally{setVisualBusy(false);}
 });
 document.addEventListener('editor:preview',post);
 document.addEventListener('editor:admin',summary);
 $('preview-frame').addEventListener('load',post);
 window.addEventListener('message',event=>{if(event.origin===location.origin&&event.source===$('preview-frame').contentWindow&&event.data?.type==='editor:ready')post();});
 render();post();
})();
