'use strict';
const crypto = require('node:crypto');
const appearance = require('../assets/appearance-spec.js');
const KEYS = ["dir","title","nav_services","nav_plans","nav_sla","nav_contact","hero_badge","hero_title_1","hero_title_2","hero_desc","hero_btn_plans","card_title","card_status","m1_label","m1_val","m2_label","m2_val","m3_label","m3_val","m4_label","m4_val","srv_kicker","srv_title","srv_subtitle","s1_title","s1_desc","s1_li1","s1_li2","s1_li3","s1_li4","s2_title","s2_desc","s2_li1","s2_li2","s2_li3","s2_li4","s3_title","s3_desc","s3_li1","s3_li2","s3_li3","s3_li4","pln_kicker","pln_title","pln_subtitle","p1_tag","p1_title","p1_desc","p1_li1","p1_li2","p1_li3","p1_li4","p2_tag","p2_title","p2_desc","p2_li1","p2_li2","p2_li3","p2_li4","p3_tag","p3_title","p3_desc","p3_li1","p3_li2","p3_li3","p3_li4","sla1_t","sla1_d","sla2_t","sla2_d","sla3_t","sla3_d","sla4_t","sla4_d","cta_title","cta_desc","ft_slogan","ft_reg","menu","service_cta","quote_title","quote_desc","quote_privacy","quote_service","quote_choose","quote_details","quote_placeholder","quote_send","quote_greeting","quote_subject","quote_message","more","home","included","process","step1","step1_desc","step2","step2_desc","step3","step3_desc","faq","other","request","back","bq1","ba1","bq2","ba2","eq1","ea1","eq2","ea2","hq1","ha1","hq2","ha2"];
const sharedFields = {"ft_brand": "Israbyte IT | ישראבייט", "ft_mobile": "+972-54-2653361", "ft_office": "+972-8-3740325", "ft_email": "pasha@israbyte.net", "ft_telegram": "merlinpach", "ft_website": "www.israbyte.net", "ft_copyright": "© 2026 Israbyte IT. All rights reserved."};
KEYS.push(...Object.keys(sharedFields));
function validContact(key,value){
 if(key==='ft_mobile'||key==='ft_office')return /^\+[1-9][0-9 ()-]{6,24}$/.test(value)&&/^\d{7,15}$/.test(value.replace(/\D/g,''));
 if(key==='ft_email')return /^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)&&value.length<=254;
 if(key==='ft_telegram')return /^[A-Za-z0-9_]{5,32}$/.test(value);
 return true;
}

const REPO = 'Merlinpach/israbyte-landing';
const BRANCH = 'content-review';
const PRODUCTION = 'main';
const FILE = 'assets/content.js';
const APPEARANCE_FILE = 'assets/appearance.js';
const LANGS = ['he','ru','en'];
const COOKIE = '__Host-israbyte_admin';
const TTL = 1800;
const PREFIX = '/* Israbyte content dictionary – excluded from interaction logic. */\nconst translations = ';
const MAX_BODY = 1500000;

function config(){
 const key=process.env.ISRABYTE_ADMIN_KEY, token=process.env.ISRABYTE_GITHUB_TOKEN;
 // Explicit deployment guard: secrets must never enable publishing on main or other branches.
 return process.env.VERCEL_ENV==='preview' && process.env.VERCEL_GIT_COMMIT_REF==='admin-preview'
  && typeof key==='string' && /^[a-fA-F0-9]{64}$/.test(key) && typeof token==='string' && token.startsWith('github_pat_')
  ? {key,token}:null;
}
function digest(str){return crypto.createHash('sha256').update(str,'utf8').digest();}
function equal(a,b){return crypto.timingSafeEqual(digest(a),digest(b));}
function signature(payload,key){return crypto.createHmac('sha256',key).update('israbyte-admin-v1:'+payload).digest('base64url');}
function issueSession(key,now=Math.floor(Date.now()/1000)){
 const payload=String(now+TTL)+'.'+crypto.randomBytes(24).toString('base64url');
 return payload+'.'+signature(payload,key);
}
function verifySession(cookie,key,now=Math.floor(Date.now()/1000)){
 if(typeof cookie!=='string'||cookie.length>200)return false;
 const [exp,nonce,sig,...rest]=cookie.split('.');
 if(rest.length||!/^\d{10}$/.test(exp||'')||!/^[\w-]{32}$/.test(nonce||'')||!/^[\w-]{43}$/.test(sig||''))return false;
 const ts=Number(exp);return ts>now&&ts<=now+TTL&&equal(sig,signature(exp+'.'+nonce,key));
}
function cookieValue(req){
 const parts=String(req.headers.cookie||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));
 return parts.length===1?parts[0].slice(COOKIE.length+1):'';
}
function setCookie(res,value,age){res.setHeader('Set-Cookie',COOKIE+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age);}
function validOrigin(req){
 const host=req.headers.host, origin=req.headers.origin;
 return typeof host==='string' && /^[a-zA-Z0-9.-]+(?::\d+)?$/.test(host) && origin==='https://'+host
 && (!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin');
}
function validateContent(c){
 if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).length!==3)return false;
 for(const l of LANGS){
  const f=c[l];
  if(!f||typeof f!=='object'||Array.isArray(f)||Object.keys(f).length!==KEYS.length)return false;
  for(const k of KEYS){
   if(!Object.hasOwn(f,k)||typeof f[k]!=='string'||!f[k].trim()||f[k].length>2500)return false;
   if(Object.hasOwn(sharedFields,k)&&(!validContact(k,f[k])||f[k]!==c.he[k]))return false;
   if(k==='dir'&&f[k]!== (l==='he'?'rtl':'ltr'))return false;
  }
 }
 return true;
}
function parseContent(src){
 if(typeof src!=='string'||!src.startsWith(PREFIX)||!src.trimEnd().endsWith(';'))throw Error('format');
 const v=JSON.parse(src.trimEnd().slice(PREFIX.length,-1));for(const l of LANGS)if(v?.[l]&&Object.keys(sharedFields).every(k=>!Object.hasOwn(v[l],k)))Object.assign(v[l],sharedFields);if(!validateContent(v))throw Error('schema');return v;
}
function serialize(c){
 // Only data, not arbitrary JavaScript; external script is also safe from literal HTML closing tags.
 return PREFIX+JSON.stringify(c,null,2).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';\n';
}
function merge(base,draft,current){
 const next=JSON.parse(JSON.stringify(current)),conflicts=[];let changed=0;
 for(const lang of LANGS)for(const key of KEYS){
  if(key==='dir'||draft[lang][key]===base[lang][key])continue;
  if(current[lang][key]!==base[lang][key]&&current[lang][key]!==draft[lang][key]){conflicts.push(lang+' / '+key);continue;}
  if(current[lang][key]!==draft[lang][key]){next[lang][key]=draft[lang][key];changed++;}
 }
 return {next,conflicts,changed};
}
async function github(token,method,path,body){
 const response=await fetch('https://api.github.com/repos/'+REPO+'/'+path,{
  method,headers:{...(token?{Authorization:'Bearer '+token}:{}),Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Israbyte-Editor'},
  ...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(15000)
 });
 if(!response.ok){const e=Error('github');e.status=response.status;throw e;}
 return await response.json();
}
const validSha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
async function branchHeads(token){
 const [live,review]=await Promise.all([PRODUCTION,BRANCH].map(branch=>github(token,'GET','git/ref/heads/'+branch)));
 const main=live?.object?.sha,head=review?.object?.sha;
 if(!validSha(main)||!validSha(head))throw Error('refs');
 return {main,head};
}
async function branchComparison(token){
 const refs=await branchHeads(token);
 const comparison=refs.main===refs.head?{status:'identical',ahead_by:0,behind_by:0,files:[]}:await github(token,'GET','compare/'+refs.main+'...'+refs.head);
 if(!['identical','ahead','behind','diverged'].includes(comparison.status)||!Number.isSafeInteger(comparison.ahead_by)||!Number.isSafeInteger(comparison.behind_by)||!Array.isArray(comparison.files))throw Error('compare');
 return {...refs,comparison};
}
// When a PR was merged in GitHub, a clean review branch may be behind main.
// Fast-forward only: GitHub rejects this update if another editor has since
// added new commits. Never reset or overwrite a review draft.
async function ensureReviewBase(token){
 const {main,comparison}=await branchComparison(token);
 if(comparison.status==='behind'&&comparison.ahead_by===0){
  await github(token,'PATCH','git/refs/heads/'+BRANCH,{sha:main,force:false});
 }
}
async function optionalPublicRead(token,path){
 try{return await github(token,'GET',path);}catch(e){
  // This repository is public; commit statuses / PRs can be read without
  // expanding a fine-grained token's write permissions.
  if(e.status===403||e.status===404){try{return await github(null,'GET',path);}catch(_){return null;}}
  return null;
 }
}
async function releaseState(token){
 const {main,head,comparison}=await branchComparison(token);
 const pending=comparison.ahead_by>0;
 const target=pending?head:main;
 const [status,pulls]=await Promise.all([
  optionalPublicRead(token,'commits/'+target+'/status'),
  pending?optionalPublicRead(token,'pulls?state=open&base=main&head=Merlinpach%3Acontent-review&per_page=20'):Promise.resolve([])
 ]);
 const vercel=Array.isArray(status?.statuses)?status.statuses.find(s=>s.context==='Vercel'):null;
 const deploy=['success','pending','failure','error'].includes(vercel?.state)?vercel.state:'unknown';
 const onlyEditorFiles=comparison.files.length>0&&comparison.files.every(f=>[FILE,APPEARANCE_FILE].includes(f.filename)&&f.status==='modified');
 const safe=pending&&comparison.status==='ahead'&&onlyEditorFiles;
 const pull=Array.isArray(pulls)?pulls.find(p=>Number.isSafeInteger(p.number)&&p.number>0&&p.head?.sha===head&&p.base?.ref===PRODUCTION&&p.head?.ref===BRANCH&&p.head?.repo?.full_name?.toLowerCase()===REPO.toLowerCase()):null;
 return {main,head,pending,deploy,safe,commits:comparison.ahead_by,files:comparison.files.length,pull:pull?.number||null};
}
async function getReview(token,file=FILE,parse=parseContent){
 const f=await github(token,'GET','contents/'+file+'?ref='+BRANCH);
 if(f.type!=='file'||f.encoding!=='base64'||typeof f.sha!=='string'||typeof f.content!=='string')throw Error('format');
 return {sha:f.sha,content:parse(Buffer.from(f.content,'base64').toString('utf8'))};
}
function send(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(data));}
function bodyOf(req){
 if(typeof req.body==='string'){if(Buffer.byteLength(req.body)>MAX_BODY)throw Error('size');return JSON.parse(req.body);}
 if(!req.body||typeof req.body!=='object'||Array.isArray(req.body)||Buffer.byteLength(JSON.stringify(req.body))>MAX_BODY)throw Error('body');
 return req.body;
}
async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
 res.setHeader('Referrer-Policy','no-referrer');
 const cfg=config();
 if(!cfg)return send(res,503,{state:'disabled',error:'Подключение ещё не настроено.'});
 const signedIn=verifySession(cookieValue(req),cfg.key);
 if(req.method==='GET')return send(res,200,{state:signedIn?'authenticated':'locked'});
 if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return send(res,405,{error:'Метод недоступен.'});}
 if(!validOrigin(req)||!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(res,403,{error:'Запрос отклонён.'});
 let b;try{b=bodyOf(req);}catch(_){return send(res,400,{error:'Неверный формат запроса.'});}
 if(!b||typeof b!=='object'||Array.isArray(b))return send(res,400,{error:'Неверный формат запроса.'});
 if(b.action==='login'){
  if(typeof b.key!=='string'||!(/^[a-fA-F0-9]{64}$/.test(b.key))||!equal(b.key,cfg.key))return send(res,401,{error:'Неверный ключ доступа.'});
  setCookie(res,issueSession(cfg.key),TTL);return send(res,200,{state:'authenticated'});
 }
 if(b.action==='logout'){setCookie(res,'',0);return send(res,200,{state:'locked'});}
 if(!signedIn)return send(res,401,{error:'Войдите в редактор.'});
 try{
  if(b.action==='publication-state')return send(res,200,await releaseState(cfg.token));
  if(b.action==='load-appearance'){
   const current=await getReview(cfg.token,APPEARANCE_FILE,appearance.parse);return send(res,200,{appearance:current.content,sha:current.sha});
  }
  if(b.action==='submit-appearance'){
   if(!appearance.validate(b.base)||!appearance.validate(b.appearance))return send(res,400,{error:'Оформление не прошло проверку.'});
   await ensureReviewBase(cfg.token);
   const current=await getReview(cfg.token,APPEARANCE_FILE,appearance.parse);
   const {next,conflicts,changed}=appearance.merge(b.base,b.appearance,current.content);
   if(conflicts.length)return send(res,409,{error:'Есть конфликт оформления. Загрузите версию проверки: '+conflicts.join(', ')});
   if(!changed)return send(res,200,{changed:0,appearance:current.content});
   const saved=await github(cfg.token,'PUT','contents/'+APPEARANCE_FILE,{message:'Review site appearance from Israbyte editor',content:Buffer.from(appearance.serialize(next),'utf8').toString('base64'),sha:current.sha,branch:BRANCH});
   const commit=saved.commit?.sha;if(typeof commit!=='string'||!/^\w{40}$/.test(commit))throw Error('response');
   return send(res,200,{changed,appearance:next,commit});
  }
  if(b.action==='load'){const current=await getReview(cfg.token);return send(res,200,{content:current.content,sha:current.sha});}
  if(b.action!=='submit'||!validateContent(b.base)||!validateContent(b.content))return send(res,400,{error:'Черновик не прошёл проверку.'});
  await ensureReviewBase(cfg.token);
  const current=await getReview(cfg.token),{next,conflicts,changed}=merge(b.base,b.content,current.content);
  if(conflicts.length)return send(res,409,{error:'В этих полях уже есть другие изменения. Скачайте черновик и загрузите актуальную версию перед повтором: '+conflicts.join(', ').slice(0,500)});
  if(!changed)return send(res,200,{changed:0,content:current.content});
  // Only this fixed repository, file and review branch are writable through this endpoint.
  const saved=await github(cfg.token,'PUT','contents/'+FILE,{message:'Review site content from Israbyte editor',content:Buffer.from(serialize(next),'utf8').toString('base64'),sha:current.sha,branch:BRANCH});
  const commit=saved.commit?.sha;
  if(typeof commit!=='string'||!/^\w{40}$/.test(commit))throw Error('response');
  return send(res,200,{changed,content:next,commit});
 }catch(e){
  return send(res,e.status===409||e.status===422?409:502,{error:e.status===409||e.status===422?'Версия изменилась. Повторите загрузку и проверьте черновик.':'GitHub не подтвердил операцию. Проверьте подключение и версию в ветке проверки перед повтором.'});
 }
}
module.exports=handler;

