'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const handler=require('../api/editor');
const src=fs.readFileSync(require('node:path').join(__dirname,'../assets/content.js'),'utf8');
const base=JSON.parse(src.slice(src.indexOf('{'),src.lastIndexOf('}')+1));
const clone=x=>JSON.parse(JSON.stringify(x));
const key='a'.repeat(64);
const host='admin.example.test';
async function request({method='POST',body={},cookie='',origin='https://'+host,headers={}}={}){
 const req={method,body,headers:{host,origin,'content-type':'application/json',cookie,...headers}};
 const response={headers:{},setHeader(k,v){this.headers[k]=v;},end(body){this.body=JSON.parse(body);}};
 await handler(req,response);return response;
}
test('fail closed, auth and review API security + conflict behavior',async()=>{
 const oldFetch=global.fetch;
 const oldNow=Date.now;
 const oldEnv={...process.env};
 let calls=[],current=clone(base),sha='1'.repeat(40);
 const mockFile=()=>({type:'file',encoding:'base64',sha,content:Buffer.from(src.slice(0,src.indexOf('{'))+JSON.stringify(current)+';').toString('base64')});
 global.fetch=async(url,opts)=>{
  calls.push({url,opts});
  assert.equal(opts.headers.Authorization,'Bearer github_pat_mock_token');
  if(opts.method==='GET'&&url.includes('/git/ref/heads/'))return {ok:true,json:async()=>({object:{sha:'a'.repeat(40)}})};
  assert.match(url,/^https:\/\/api\.github\.com\/repos\/Merlinpach\/israbyte-landing\/contents\/assets\/content\.js/);
  if(opts.method==='GET'){assert.match(url,/\?ref=content-review$/);return {ok:true,json:async()=>mockFile()};}
  const b=JSON.parse(opts.body);assert.equal(b.branch,'content-review');assert.equal(b.sha,sha);assert.ok(!Object.hasOwn(b,'path'));
  const raw=Buffer.from(b.content,'base64').toString('utf8');current=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));sha='2'.repeat(40);
  return {ok:true,json:async()=>({commit:{sha:'3'.repeat(40)}})};
 };
 try{
  process.env.VERCEL_ENV='production';process.env.VERCEL_GIT_COMMIT_REF='admin-preview';process.env.ISRABYTE_ADMIN_KEY=key;process.env.ISRABYTE_GITHUB_TOKEN='github_pat_mock_token';
  assert.equal((await request({method:'GET'})).statusCode,503);
  process.env.VERCEL_ENV='preview';process.env.VERCEL_GIT_COMMIT_REF='content-review';
  assert.equal((await request({method:'GET'})).statusCode,503);
  process.env.VERCEL_GIT_COMMIT_REF='admin-preview';
  assert.equal((await request({method:'GET'})).body.state,'locked');
  assert.equal((await request({body:{action:'login',key},origin:'https://evil.test'})).statusCode,403);
  assert.equal((await request({body:{action:'login',key:'b'.repeat(64)}})).statusCode,401);
  assert.equal((await request({body:{action:'submit',base,content:base}})).statusCode,401);
  assert.equal(calls.length,0);
  const logged=await request({body:{action:'login',key}});
  assert.equal(logged.body.state,'authenticated');
  assert.match(logged.headers['Set-Cookie'],/Secure; HttpOnly; SameSite=Strict/);
  const cookie=logged.headers['Set-Cookie'].split(';')[0];
  assert.equal((await request({method:'GET',cookie})).body.state,'authenticated');
  assert.equal((await request({method:'GET',cookie:cookie+'x'})).body.state,'locked');
  assert.equal((await request({cookie,body:{action:'load'}})).body.content.ru.hero_title_1,base.ru.hero_title_1);
  const draft=clone(base);draft.ru.hero_title_1='Тест <script> & שלום';
  current.en.hero_title_2='Concurrent unrelated edit';
  const committed=await request({cookie,body:{action:'submit',base,content:draft,path:'index.html',branch:'main'}});
  assert.equal(committed.statusCode,200);assert.equal(committed.body.changed,1);
  assert.equal(current.ru.hero_title_1,draft.ru.hero_title_1);assert.equal(current.en.hero_title_2,'Concurrent unrelated edit');
  assert.equal((await request({cookie,body:{action:'submit',base,content:draft}})).body.changed,0);
  const conflict=clone(base);conflict.ru.hero_title_1='Other edit';
  assert.equal((await request({cookie,body:{action:'submit',base,content:conflict}})).statusCode,409);
  const invalid=clone(draft);invalid.he.dir='ltr';
  assert.equal((await request({cookie,body:{action:'submit',base,content:invalid}})).statusCode,400);
  const invalidShared=clone(draft);invalidShared.ru.ft_mobile='+972-50-1234567';
  assert.equal((await request({cookie,body:{action:'submit',base,content:invalidShared}})).statusCode,400);
  const invalidDestination=clone(draft);for(const l of ['he','ru','en'])invalidDestination[l].ft_email='x@y.com?subject=bad';
  assert.equal((await request({cookie,body:{action:'submit',base,content:invalidDestination}})).statusCode,400);
  const invalid2=clone(draft);invalid2.en.title='';
  assert.equal((await request({cookie,body:{action:'submit',base,content:invalid2}})).statusCode,400);
  assert.equal(calls.filter(x=>x.opts.method==='PUT').length,1);
  assert.match((await request({cookie,body:{action:'logout'}})).headers['Set-Cookie'],/Max-Age=0/);
  Date.now=()=>oldNow()+1900*1000;
  assert.equal((await request({method:'GET',cookie})).body.state,'locked');
 }finally{global.fetch=oldFetch;Date.now=oldNow;for(const k of ['VERCEL_ENV','VERCEL_GIT_COMMIT_REF','ISRABYTE_ADMIN_KEY','ISRABYTE_GITHUB_TOKEN']){if(oldEnv[k]===undefined)delete process.env[k];else process.env[k]=oldEnv[k];}}
});

