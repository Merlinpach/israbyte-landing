/* Local physical lighting: one visit, dark-first, never reset a departing scene. */
'use strict';
(function(root,factory){
 const create=factory();
 if(typeof module==='object'&&module.exports)module.exports=create;
 else root.IsrabyteLocalLight=create;
})(typeof window!=='undefined'?window:globalThis,function(){
 return function createLocalLight({enabled,schedule,cancel}){
  const entries=new Map();
  let active=null,frame=null,generation=0,settledVisit=false;
  function invalidate(){
   generation++;
   if(frame!==null)cancel(frame);
   frame=null;
  }
  function set(entry,state){
   if(entry.state===state)return;
   entry.state=state;entry.render(state);
  }
  function arm(entry){
   if(settledVisit||!enabled()){settledVisit=true;set(entry,'lit');return;}
   set(entry,'waiting');
   if(!entry.ready)return;
   const token=++generation;
   frame=schedule(()=>{
    frame=null;
    if(token===generation&&active===entry.id&&entry.ready&&entry.state==='waiting')
     set(entry,enabled()?'running':'lit');
   });
  }
  return {
   register(id,render){
    const entry={id,render,ready:false,state:null};entries.set(id,entry);
    set(entry,enabled()?'waiting':'lit');
    if(id===active)arm(entry);
   },
   select(id){
    if(id===active)return;
    invalidate();active=id;settledVisit=false;
    // Do not touch the previous entry: it may still be onscreen, fading out.
    const entry=entries.get(id);if(entry)arm(entry);
   },
   ready(id){
    const entry=entries.get(id);if(!entry||entry.ready)return;
    entry.ready=true;
    if(id===active)arm(entry);
   },
   finish(id){
    const entry=entries.get(id);
    if(entry?.state==='running')set(entry,'lit');
   },
   settle(){
    // Reduced motion or a disabled effect settles, never darkens. Re-enabling
    // does not replay the current visit; a later genuine entry can arm again.
    invalidate();settledVisit=true;for(const entry of entries.values())set(entry,'lit');
   }
  };
 };
});
