'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {tubeDip,ballastSamples}=require('../assets/depth-motion.js');

test('the last tube has exactly two short, bounded dips per event',()=>{
 for(const second of [.33,.4,.5]){
  let high=false,count=0;
  for(let i=0;i<=1000;i++){
   const t=i/1000,a=tubeDip(t,second);
   assert.ok(a>=0&&a<=.96);
   if(t<=.055||t>=.252&&t<=second||t>=second+.155)assert.ok(a<1e-12);
   if(!high&&a>.5)count++;
   high=a>.5;
  }
  assert.equal(count,2);
 }
});

test('starter and lamp sound are quiet, finite mono transients without hard edges',()=>{
 for(const rate of [44100,48000])for(const second of [0,.33,.5]){
  const samples=new Float32Array(Math.round(rate*(second ? .91 : .53)));
  ballastSamples(samples,rate,second);
  let peak=0;
  for(const amplitude of samples)peak=Math.max(peak,Math.abs(amplitude));
  assert.ok(peak>.01&&peak<.10);
  assert.equal(Math.abs(samples[0]),0);
  assert.equal(Math.abs(samples.at(-1)),0);
  if(second){
   const level=t=>{
    const window=samples.slice(Math.floor((t-.015)*rate),Math.ceil((t+.015)*rate));
    return Math.sqrt(window.reduce((sum,v)=>sum+v*v,0)/window.length);
   };
   assert.ok(level(.13)<level(.30),'hum dips at the first light interruption');
   assert.ok(level(second+.06)<level(.30),'hum follows the second light interruption');
  }
 }
});
