'use strict';
(function(root,factory){
 const spec=factory();
 if(typeof module==='object'&&module.exports)module.exports=spec;
 else root.IsrabyteAppearanceSpec=spec;
})(typeof globalThis==='object'?globalThis:this,function(){
 const palettes={
  original:{label:'Israbyte · синий',primary:'#0071BC',cyan:'#2995CC',dark:'#08090A',metal:'#202326',card:'#333333'},
  teal:{label:'Океан · бирюзовый',primary:'#087D8C',cyan:'#53E1D7',dark:'#051317',metal:'#0B2228',card:'#15323A'},
  violet:{label:'Графит · фиолетовый',primary:'#7853D7',cyan:'#C3A6FF',dark:'#110C1B',metal:'#1B152B',card:'#2B2341'},
  amber:{label:'Графит · янтарный',primary:'#A65A13',cyan:'#FFD08A',dark:'#110E0B',metal:'#231B14',card:'#33291F'}
 };
 const photoLimits={heroImage:200000,businessImage:90000,equipmentImage:90000,homeImage:90000};
 const sections=['services','plans','quote'];
 const defaults={palette:'original',motion:'normal',spacing:'normal',corners:'normal',heroLayout:'split',sectionOrder:sections.slice(),heroImage:'',businessImage:'',equipmentImage:'',homeImage:''};
 const choices={palette:Object.keys(palettes),motion:['normal','subtle','off'],spacing:['compact','normal','spacious'],corners:['sharp','normal','soft'],heroLayout:['split','reverse','center']};
 const keys=Object.keys(defaults);
 function isPhoto(v,k){
  if(v==='')return true;
  if(typeof v!=='string'||!v.startsWith('data:image/jpeg;base64,')||v.length>'data:image/jpeg;base64,'.length+Math.ceil(photoLimits[k]/3)*4)return false;
  const b=v.slice('data:image/jpeg;base64,'.length);
  // JPEG prefix /9j/ and valid base64; no SVG, remote URLs, or supplied HTML.
  if(!/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(b)||b.length%4!==0)return false;
  const bytes=b.length/4*3-(b.endsWith('==')?2:b.endsWith('=')?1:0);
  if(bytes>photoLimits[k]||bytes<4)return false;
  try{const tail=atob(b.slice(-8));return tail.charCodeAt(tail.length-2)===255&&tail.charCodeAt(tail.length-1)===217;}catch(_){return false;}
 }
 function validate(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||keys.some(k=>!Object.hasOwn(value,k)))return false;
  if(Object.keys(choices).some(key=>!choices[key].includes(value[key])))return false;
  if(!Array.isArray(value.sectionOrder)||value.sectionOrder.length!==sections.length||new Set(value.sectionOrder).size!==sections.length||value.sectionOrder.some(x=>!sections.includes(x)))return false;
  return Object.keys(photoLimits).every(k=>isPhoto(value[k],k));
 }
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const copy=x=>JSON.parse(JSON.stringify(x));
 function changes(base,draft){return keys.filter(k=>!equal(base[k],draft[k])).length;}
 function merge(base,draft,current){
  const next=copy(current),conflicts=[];let changed=0;
  for(const k of keys){
   if(equal(base[k],draft[k]))continue;
   if(!equal(current[k],base[k])&&!equal(current[k],draft[k])){conflicts.push(k);continue;}
   if(!equal(current[k],draft[k])){next[k]=copy(draft[k]);changed++;}
  }
  return {next,conflicts,changed};
 }
 const prefix='/* Israbyte appearance data. */\nconst israbyteAppearance = ';
 function serialize(v){if(!validate(v))throw Error('appearance schema');return prefix+JSON.stringify(v,null,2)+';\n';}
 function parse(src){if(typeof src!=='string'||!src.startsWith(prefix)||!src.trimEnd().endsWith(';'))throw Error('appearance format');const v=JSON.parse(src.trimEnd().slice(prefix.length,-1));if(!validate(v))throw Error('appearance schema');return v;}
 return {palettes,photoLimits,sections,defaults,choices,keys,validate,changes,merge,serialize,parse,copy};
});
