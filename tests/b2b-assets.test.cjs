const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name));
// Validate WebP boundaries using the container's dimensions/alpha flags.
function webp(name){
 const b=read('assets/depth/'+name+'.webp');
 assert.equal(b.toString('ascii',0,4),'RIFF');
 assert.equal(b.toString('ascii',8,12),'WEBP');
 for(let offset=12;offset+8<=b.length;){
  const kind=b.toString('ascii',offset,offset+4), size=b.readUInt32LE(offset+4), pos=offset+8;
  if(kind==='VP8X')return {w:1+b.readUIntLE(pos+4,3), h:1+b.readUIntLE(pos+7,3), alpha:!!(b[pos]&16)};
  if(kind==='VP8L'){
   assert.equal(b[pos],0x2f);
   const bits=b.readUInt32LE(pos+1);
   return {w:1+(bits&0x3fff),h:1+((bits>>>14)&0x3fff),alpha:!!(bits&(1<<28))};
  }
  offset=pos+size+(size%2);
 }
 assert.fail('Missing WebP header for '+name);
}
test('B2B corrected plate and two door cuts retain the registered canvas and alpha',()=>{
 assert.deepEqual(webp('02-deep-background'),{w:1600,h:900,alpha:false});
 for(const name of ['02-midground-left','02-midground-right','02-led-mid-left','02-led-mid-right']){
  assert.deepEqual(webp(name),{w:1600,h:900,alpha:true});
 }
 const js=read('assets/depth-motion.js').toString();
 assert.match(js,/plane\(3,2,\[image\('02-midground-left'\),led\('mid-left','1'\)\]\)/);
 assert.match(js,/plane\(5,3,\[image\('02-midground-right'\),led\('mid-right','2'\)\]\)/);
});
