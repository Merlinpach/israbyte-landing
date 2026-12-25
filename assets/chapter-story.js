/* Pure navigation/motion contract, shared by the fixed-stage deck and tests. */
'use strict';
(()=>{
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>n*n*(3-2*n);
  const duration=mode=>mode==='subtle'?280:1580;
  const timeline=progress=>{
    const v=clamp(progress),rest=(start,end)=>1-smooth(clamp((v-start)/(end-start)));
    return {progress:v,eased:smooth(v),plate:smooth(clamp(v/.26)),
      early:rest(.025,.57),middle:rest(.14,.74),late:rest(.29,.91),front:rest(.43,1)};
  };
  const serviceRoute=(pathname,search='',hash='')=>{
    if(search||hash)return null;
    const match=pathname.match(/^\/services\/(business|equipment|home)\/?$/);
    return match?match[1]:null;
  };
  const nextChapter=(sequence,active,isDetail,delta)=>{
    if(isDetail&&delta<0)return 'services';
    return sequence[sequence.indexOf(isDetail?'services':active)+delta]||null;
  };
  // A wheel burst can navigate once in a direction. A measured reversal is a
  // new deliberate gesture even without an idle gap; tiny recoil is not.
  const createWheelGate=({idleMs=260,threshold=48}={})=>{
    let time=-Infinity,dir=0,amount=0,reverse=0,consumed=false;
    function sample(now,pixels,eligible){
      const sign=Math.sign(pixels),mag=Math.abs(pixels);
      if(!sign||!Number.isFinite(mag))return false;
      if(now-time>idleMs||!dir){dir=sign;amount=0;reverse=0;consumed=false;}
      time=now;
      if(sign!==dir){
        reverse+=mag;
        if(reverse<threshold)return false;
        dir=sign;amount=reverse;reverse=0;consumed=false;
      }else{reverse=0;amount+=mag;}
      // Native reading, protected controls, momentum during a transition and
      // the deck endpoints consume this burst; arriving at another edge will
      // not unexpectedly navigate without a fresh gesture.
      if(!eligible){consumed=true;return false;}
      if(consumed||amount<threshold)return false;
      consumed=true;return true;
    }
    return Object.freeze({sample});
  };
  const atScrollEdge=(top,max,dir,tolerance=2)=>dir>0?top>=Math.max(0,max)-tolerance:top<=tolerance;
  const reversalTarget=(current,incoming,direction,requested,entry,adjacent)=>{
    if(entry)return adjacent||null;
    return requested===-direction&&current!==incoming?current:null;
  };
  const verticalIntent=(dx,dy,minimum=8)=>Math.abs(dy)>=minimum&&Math.abs(dx)<=Math.abs(dy)*.65?Math.sign(dy):0;
  const api=Object.freeze({duration,timeline,serviceRoute,nextChapter,createWheelGate,atScrollEdge,reversalTarget,verticalIntent});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else window.IsrabyteStory=api;
})();
