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
  const api=Object.freeze({duration,timeline,serviceRoute,nextChapter});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else window.IsrabyteStory=api;
})();
