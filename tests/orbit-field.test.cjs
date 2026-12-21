const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const pages=['index.html','services/business/index.html','services/equipment/index.html','services/home/index.html'];
test('shared orbital layer loads on every public page without changing inline policy',()=>{
  for(const page of pages){
    const html=read(page);
    assert.match(html,/<link rel="stylesheet" href="\/assets\/orbit-field.css">/);
    assert.match(html,/<script src="\/assets\/orbit-field.js" defer><\/script>/);
    assert.doesNotMatch(html,/\sstyle\s*=|<style\b/i);
  }
  const css=read('assets/orbit-field.css');
  assert.match(css,/pointer-events:none/);assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(css,/data-onepage-transition="on"/);
  assert.match(css,/data-motion="off"/);
  assert.match(css,/html\[dir="rtl"\]/);
  assert.match(css,/animation:ib-orbit-revolve 24s linear infinite paused/);
});
test('orbit controller enhances once, skips hero portal, and gates work on visibility',()=>{
  const create=()=>{const classes=new Set();return{children:[],attrs:{},classList:{add:x=>classes.add(x),toggle:(x,v)=>v?classes.add(x):classes.delete(x),contains:x=>classes.has(x)},querySelector(){return this.children.find(x=>x.className==='ib-orbit-field')},setAttribute(k,v){this.attrs[k]=v},append(x){this.children.push(x)},prepend(x){this.children.unshift(x)}}};
  const host=create(),root={dataset:{}},observerList=[],events={};
  let observeCallback;
  class IO{constructor(cb){observeCallback=cb}observe(x){observerList.push(x)}}
  const doc={documentElement:root,hidden:false,querySelectorAll(selector){assert.match(selector,/section:not\(#home\)/);return[host]},createElement:create,addEventListener:(k,fn)=>events[k]=fn};
  const context={document:doc,window:{IntersectionObserver:IO},IntersectionObserver:IO};
  vm.runInNewContext(read('assets/orbit-field.js'),context);
  assert.equal(host.children.length,1);assert.equal(host.children[0].attrs['aria-hidden'],'true');assert.equal(host.children[0].children[0].children.length,5);
  assert.equal(observerList.length,1);assert.equal(root.dataset.orbitPaused,'false');
  observeCallback([{target:host,isIntersecting:true}]);assert.equal(host.classList.contains('ib-orbit-active'),true);
  observeCallback([{target:host,isIntersecting:false}]);assert.equal(host.classList.contains('ib-orbit-active'),false);
  doc.hidden=true;events.visibilitychange();assert.equal(root.dataset.orbitPaused,'true');
  vm.runInNewContext(read('assets/orbit-field.js'),context);assert.equal(host.children.length,1);
});
