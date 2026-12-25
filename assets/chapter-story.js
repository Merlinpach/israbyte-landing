/* Pure navigation/motion contract, shared by the fixed-stage deck and tests. */
'use strict';
(()=>{
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>n*n*(3-2*n);
  const duration=mode=>mode==='subtle'?280:1580;
  // Counterpoint: one registered composition, no readable double exposure.
  // Interpolating the same progress backwards renders the exact reverse path.
  const timeline=progress=>{
    const v=clamp(progress),rise=(start,end)=>smooth(clamp((v-start)/(end-start))),rest=(start,end)=>1-rise(start,end);
    return {progress:v,eased:smooth(v),outInk:rest(0,.16),outTravel:rise(0,.19),
      plate:rise(.12,.29),early:rest(.17,.59),middle:rest(.21,.72),late:rest(.30,.84),front:rest(.38,.94),
      inkEarly:rise(.17,.37),inkMiddle:rise(.21,.44),inkLate:rise(.29,.53),inkFront:rise(.36,.63),
      seam:rise(.10,.25)*rest(.30,.55)};
  };
  // Full forward choreography stays at the approved fixed duration; a reversal
  // only traverses the portion already painted rather than waiting another cycle.
  const segmentDuration=(mode,from,to)=>{
    const distance=Math.abs(clamp(to)-clamp(from));
    if(distance<.0001)return 0;
    if(from===0&&to===1)return duration(mode);
    return Math.max(mode==='subtle'?60:105,Math.min(duration(mode)*.74,duration(mode)*distance*.82));
  };
  const segmentProgress=(from,to,t)=>clamp(from+(to-from)*(from===0&&to===1?clamp(t):smooth(clamp(t))));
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
  const atScrollEdge=(top,max,dir,tolerance=2,contentFits=false)=>
    (contentFits&&max<=12)|| (dir>0?top>=Math.max(0,max)-tolerance:top<=tolerance);
  const reversalTarget=(current,incoming,direction,requested,entry,adjacent,reversing=false)=>{
    if(entry)return adjacent||null;
    if(current===incoming)return null;
    return reversing?(requested===direction?incoming:null):(requested===-direction?current:null);
  };
  const verticalIntent=(dx,dy,minimum=8)=>Math.abs(dy)>=minimum&&Math.abs(dx)<=Math.abs(dy)*.65?Math.sign(dy):0;
  const api=Object.freeze({duration,timeline,segmentDuration,segmentProgress,serviceRoute,nextChapter,createWheelGate,atScrollEdge,reversalTarget,verticalIntent});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else window.IsrabyteStory=api;
})();
