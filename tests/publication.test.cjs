'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const handler=require('../api/editor');
const key='a'.repeat(64),main='a'.repeat(40),head='b'.repeat(40),host='admin.test';
const source=fs.readFileSync(__dirname+'/../assets/content.js','utf8');
const base=JSON.parse(source.slice(source.indexOf('{'),source.lastIndexOf('}')+1));
async function req(body,cookie='',origin='https://'+host){
 const r={method:'POST',headers:{host,origin,'content-type':'application/json',cookie},body};
 const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(s){this.body=JSON.parse(s);}};
 await handler(r,res);return res;
}
test('publication status is authenticated, fixed branches, exact commits and read-only; clean branch sync is fast-forward only',async()=>{
 const oldEnv={...process.env},oldFetch=global.fetch;
 let state='ahead',files=[{filename:'assets/content.js',status:'modified'}],deploy='success',calls=[],fallback=false;
 const reply=value=>({ok:true,json:async()=>value});
 global.fetch=async(url,opt)=>{
  const path=url.split('/repos/Merlinpach/israbyte-landing/')[1];assert.ok(path);
  calls.push({path,method:opt.method,body:opt.body,auth:opt.headers.Authorization});
  if(path==='git/ref/heads/main')return reply({object:{sha:main}});
  if(path==='git/ref/heads/content-review')return reply({object:{sha:state==='identical'?main:head}});
  if(path==='compare/'+main+'...'+head)return reply({status:state,ahead_by:state==='behind'?0:1,behind_by:state==='behind'?1:0,files:state==='behind'?[]:files});
  if(path==='commits/'+(state==='behind'||state==='identical'?main:head)+'/status'){
   if(fallback&&opt.headers.Authorization)return {ok:false,status:403};
   return reply({statuses:deploy==='unknown'?[]:[{context:'Vercel',state:deploy}]});
  }
  if(path.startsWith('pulls?'))return reply([{number:4,head:{sha:head,ref:'content-review',repo:{full_name:'Merlinpach/israbyte-landing'}},base:{ref:'main'}}]);
  if(path==='git/refs/heads/content-review'){assert.equal(opt.method,'PATCH');assert.deepEqual(JSON.parse(opt.body),{sha:main,force:false});return reply({object:{sha:main}});}
  if(path==='contents/assets/content.js?ref=content-review')return reply({type:'file',encoding:'base64',sha:head,content:Buffer.from(source).toString('base64')});
  assert.fail(path);
 };
 try{
  Object.assign(process.env,{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'admin-preview',ISRABYTE_ADMIN_KEY:key,ISRABYTE_GITHUB_TOKEN:'github_pat_mock_token'});
  assert.equal((await req({action:'publication-state'})).statusCode,401);
  assert.equal(calls.length,0);
  const cookie=(await req({action:'login',key})).headers['Set-Cookie'].split(';')[0];
  assert.equal((await req({action:'publication-state'},cookie,'https://evil.test')).statusCode,403);
  const r=await req({action:'publication-state',branch:'main',path:'anything'},cookie);
  assert.equal(r.statusCode,200);assert.deepEqual(r.body,{main,head,pending:true,deploy:'success',safe:true,commits:1,files:1,pull:4});
  assert.ok(calls.every(x=>x.method==='GET'));
  files=[{filename:'api/editor.js',status:'added'}];assert.equal((await req({action:'publication-state'},cookie)).body.safe,false);
  files=[{filename:'assets/appearance.js',status:'modified'}];deploy='pending';assert.equal((await req({action:'publication-state'},cookie)).body.deploy,'pending');
  fallback=true;assert.equal((await req({action:'publication-state'},cookie)).body.deploy,'pending');assert.ok(calls.some(x=>x.path.endsWith('/status')&&!x.auth));
  deploy='unknown';assert.equal((await req({action:'publication-state'},cookie)).body.deploy,'unknown');
  state='behind';deploy='success';const live=await req({action:'publication-state'},cookie);assert.equal(live.body.pending,false);assert.equal(live.body.deploy,'success');
  assert.ok(calls.every(x=>x.method==='GET'));
  const result=await req({action:'submit',base,content:base},cookie);assert.equal(result.statusCode,200);assert.ok(calls.some(x=>x.method==='PATCH'&&x.path==='git/refs/heads/content-review'));
  assert.equal((await req({action:'publish'},cookie)).statusCode,400);
 }finally{global.fetch=oldFetch;for(const k of ['VERCEL_ENV','VERCEL_GIT_COMMIT_REF','ISRABYTE_ADMIN_KEY','ISRABYTE_GITHUB_TOKEN'])oldEnv[k]===undefined?delete process.env[k]:process.env[k]=oldEnv[k];}
});
