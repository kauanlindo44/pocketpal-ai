// In-memory counters only. Never export message ids, text or model paths.
let enabled=false, last=null, message=null, bound=null;
const samples=[];
function clear() { last=null; message=null; bound=null; }
function begin(input,kept,selectionMs,reason) {
  clear();
  last={input,kept,selectionMs,reason,queueMs:null,frameMs:null,firstDeltaMs:null};
}
function bind(id) {
  if(!last) return;
  bound=id;
  last.startedAt=performance.now();
}
function queue(id) {
  if (!last || message!==null || (bound!==null && id!==bound)) return;
  message=id;
  last.queuedAt=performance.now();
  if(last.startedAt!=null) last.firstDeltaMs=last.queuedAt-last.startedAt;
}
function applied(id) {
  if (!last || message!==id || last.queueMs!==null) return;
  const target=last;
  const t=performance.now();
  target.queueMs=t-target.queuedAt;
  if(typeof requestAnimationFrame==='function') {
    requestAnimationFrame(()=>{target.frameMs=performance.now()-t;});
  }
  samples.push(target);
  if(samples.length>8)samples.shift();
}
function snapshot() {
  return samples.map(({queueMs,frameMs,firstDeltaMs,selectionMs,input,kept,reason})=>
    ({queueMs,frameMs,firstDeltaMs,selectionMs,input,kept,reason}));
}
module.exports={begin,bind,clear,queue,applied,snapshot,read:()=>last,enabled:()=>enabled,set:v=>{enabled=v;}};
