'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const spec=require('../assets/appearance-spec'),handler=require('../api/editor');
const copy=spec.copy;
test('appearance schema and field merges',()=>{
 const x=copy(spec.defaults);
 assert.ok(spec.validate(x));
 assert.equal(Object.keys(spec.palettes).length,6);
 const custom={...x,logoFace:'black',headerLogoFace:'white',menuLogoFace:'gradient'};
 assert.ok(spec.validate(custom));
 assert.equal(spec.normalize({...custom,palette:'noir'}).logoFace,'black');
 assert.equal(spec.merge(x,custom,{...x,palette:'steel'}).next.palette,'steel');
 assert.equal(spec.merge(x,custom,{...x,palette:'steel'}).next.headerLogoFace,'white');
 const legacy=copy(x);delete legacy.logoFace;delete legacy.headerLogoFace;delete legacy.menuLogoFace;
 assert.equal(spec.normalize({...legacy,palette:'noir'}).logoFace,'white');
 assert.equal(spec.validate({...x,headerLogoFace:'unknown'}),false);
 assert.equal(spec.normalize({...x,palette:"teal"}).palette,"ice");
 assert.equal(spec.normalize({...x,palette:"violet"}).palette,"graphite");
 assert.equal(spec.normalize({...x,palette:"amber"}).palette,"steel");
 assert.equal(spec.validate({...x,palette:"amber"}),false);
 assert.deepEqual(spec.parse(spec.serialize(x)),x);
 assert.equal(spec.validate({...x,heroImage:'https://example.com/image.jpg'}),false);
 assert.equal(spec.validate({...x,heroImage:'data:image/svg+xml;base64,AAAA'}),false);
 assert.equal(spec.validate({...x,heroImage:'data:image/jpeg;base64,/9j/AAAA'}),false);
 assert.equal(spec.validate({...x,palette:'url(javascript:evil)'}),false);
 assert.equal(spec.validate({...x,sectionOrder:['quote','quote','plans']}),false);
 assert.equal(spec.validate({...x,script:'x'}),false);
 const order=['quote','services','plans'],draft={...x,palette:'ice',sectionOrder:order},current={...x,motion:'off'};
 const m=spec.merge(x,draft,current);assert.equal(m.changed,2);assert.deepEqual(m.next.sectionOrder,order);assert.equal(m.next.motion,'off');
 assert.deepEqual(spec.merge(x,draft,{...current,palette:'graphite'}).conflicts,['palette']);
});
test('authenticated appearance writes use only the fixed review file and reject conflicts',async()=>{
 const oldFetch=global.fetch,oldEnv={...process.env};const original=copy(spec.defaults);
 let current=copy(original),puts=0;
 const key='a'.repeat(64);
 const request=async(body,cookie='',origin='https://admin.test')=>{
  const req={method:'POST',body,headers:{host:'admin.test',origin,'content-type':'application/json',cookie}};
  const res={headers:{},setHeader(k,v){this.headers[k]=v},end(s){this.body=JSON.parse(s)}};
  await handler(req,res);return res;
 };
 global.fetch=async(url,opts)=>{
  assert.equal(opts.headers.Authorization,'Bearer github_pat_mock_token');
  if(opts.method==='GET'&&url.includes('/git/ref/heads/'))return {ok:true,json:async()=>({object:{sha:'a'.repeat(40)}})};
  assert.ok(url.startsWith('https://api.github.com/repos/Merlinpach/israbyte-landing/contents/assets/appearance.js'));
  if(opts.method==='GET'){assert.ok(url.endsWith('?ref=content-review'));return {ok:true,json:async()=>({type:'file',encoding:'base64',sha:'1'.repeat(40),content:Buffer.from(spec.serialize(current)).toString('base64')})};}
  const b=JSON.parse(opts.body);assert.equal(b.branch,'content-review');assert.equal(b.sha,'1'.repeat(40));
  current=spec.parse(Buffer.from(b.content,'base64').toString());puts++;
  return {ok:true,json:async()=>({commit:{sha:'2'.repeat(40)}})};
 };
 try{
  Object.assign(process.env,{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'admin-preview',ISRABYTE_ADMIN_KEY:key,ISRABYTE_GITHUB_TOKEN:'github_pat_mock_token'});
  const draft={...original,palette:'ice',motion:'off'};
  assert.equal((await request({action:'submit-appearance',base:original,appearance:draft})).statusCode,401);
  const r=await request({action:'login',key}),cookie=r.headers['Set-Cookie'].split(';')[0];
  assert.equal((await request({action:'load-appearance'},cookie)).statusCode,200);
  assert.equal((await request({action:'submit-appearance',base:original,appearance:draft},cookie,'https://evil.test')).statusCode,403);
  const good=await request({action:'submit-appearance',base:original,appearance:draft,branch:'main',path:'index.html'},cookie);
  assert.equal(good.statusCode,200);assert.equal(good.body.changed,2);assert.equal(current.palette,'ice');assert.equal(puts,1);
  assert.equal((await request({action:'submit-appearance',base:original,appearance:{...original,palette:'steel'}},cookie)).statusCode,409);
  assert.equal((await request({action:'submit-appearance',base:original,appearance:{...draft,heroImage:'http://evil.test/img'}},cookie)).statusCode,400);
  assert.equal((await request({action:'submit-appearance',base:draft,appearance:original},cookie)).statusCode,200);
  assert.deepEqual(current,original);
  process.env.VERCEL_GIT_COMMIT_REF='main';assert.equal((await request({action:'submit-appearance',base:original,appearance:draft},cookie)).statusCode,503);
 }finally{global.fetch=oldFetch;for(const k of ['VERCEL_ENV','VERCEL_GIT_COMMIT_REF','ISRABYTE_ADMIN_KEY','ISRABYTE_GITHUB_TOKEN'])oldEnv[k]===undefined?delete process.env[k]:process.env[k]=oldEnv[k];}
});
