// Only anonymous counters for the latest local turn. No prompts or answers.
let enabled = false;
let last = null;
let message = null;
function begin(input, kept, selectionMs, reason) {
  last = {input, kept, selectionMs, reason, queueMs:null, frameMs:null};
  message = null;
}
function queue(id) {
  if (!last || message !== null) return;
  message = id;
  last.queuedAt = performance.now();
}
function applied(id) {
  if (!last || message !== id || last.queueMs !== null) return;
  const target = last;
  const t = performance.now();
  target.queueMs = t - target.queuedAt;
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {target.frameMs = performance.now() - t;});
  }
}
module.exports = {begin,queue,applied,read:()=>last,enabled:()=>enabled,set:v=>{enabled=v;}};
