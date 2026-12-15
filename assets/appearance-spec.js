'use strict';
(function(root,factory){
 const spec=factory();
 if(typeof module==='object'&&module.exports)module.exports=spec;
 else root.IsrabyteAppearanceSpec=spec;
})(typeof globalThis==='object'?globalThis:this,function(){
 // All six themes are tints/shades of the original Israbyte brandbook:
 // #0071BC, #2995CC, #333333, #E1E1E1, white and black.
 const palettes={
  original:{label:'Israbyte · фирменный синий',primary:'#0071BC',cyan:'#2995CC',dark:'#08090A',metal:'#202326',card:'#333333',light:'#EAF4FA',depth:'#C9E1F0',face:'color'},
  sapphire:{label:'Глубокий синий',primary:'#005589',cyan:'#2995CC',dark:'#061C2D',metal:'#0C3551',card:'#194B69',light:'#E1EFF7',depth:'#A7D0E6',face:'color'},
  graphite:{label:'Графит и серебро',primary:'#005589',cyan:'#8ABDD9',dark:'#191919',metal:'#333333',card:'#404040',light:'#F0F0F0',depth:'#D1D9DE',face:'color'},
  ice:{label:'Ледяной голубой',primary:'#0071BC',cyan:'#91C9E5',dark:'#102B3A',metal:'#1B4258',card:'#284C60',light:'#EFF8FC',depth:'#C7E9F8',face:'color'},
  steel:{label:'Сине-серый металлик',primary:'#00669E',cyan:'#70B3D8',dark:'#18242C',metal:'#293D4A',card:'#384B57',light:'#E8EEF2',depth:'#BDCCD6',face:'color'},
  noir:{label:'Чёрный и голубой свет',primary:'#0071BC',cyan:'#62B7E6',dark:'#000000',metal:'#121212',card:'#262626',light:'#F7F7F7',depth:'#DCE4EA',face:'white'}
 };
 const legacyPalettes={teal:'ice',violet:'graphite',amber:'steel'};
 const photoLimits={heroImage:200000,businessImage:90000,equipmentImage:90000,homeImage:90000};
 const sections=['services','plans','quote'];
 const logoChoices=['color','gradient','black','white'];
 const logoKeys=['logoFace','headerLogoFace','menuLogoFace'];
 const defaults={palette:'original',logoFace:'color',headerLogoFace:'gradient',menuLogoFace:'white',motion:'normal',spacing:'normal',corners:'normal',heroLayout:'split',sectionOrder:sections.slice(),heroImage:'',businessImage:'',equipmentImage:'',homeImage:''};
 const choices={palette:Object.keys(palettes),logoFace:logoChoices,headerLogoFace:logoChoices,menuLogoFace:logoChoices,motion:['normal','subtle','off'],spacing:['compact','normal','spacious'],corners:['sharp','normal','soft'],heroLayout:['split','reverse','center']};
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
 function normalize(value){if(!value||typeof value!=='object'||Array.isArray(value))return null;const next={...value,palette:legacyPalettes[value.palette]||value.palette};if(logoKeys.every(k=>!Object.hasOwn(next,k))){for(const k of logoKeys)next[k]=defaults[k];if(next.palette==='noir')next.logoFace='white';}return validate(next)?copy(next):null;}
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
 function parse(src){if(typeof src!=='string'||!src.startsWith(prefix)||!src.trimEnd().endsWith(';'))throw Error('appearance format');const v=normalize(JSON.parse(src.trimEnd().slice(prefix.length,-1)));if(!v)throw Error('appearance schema');return v;}
 return {palettes,photoLimits,sections,defaults,choices,keys,validate,normalize,changes,merge,serialize,parse,copy};
});
