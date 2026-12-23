const test = require('node:test');
const a = require('node:assert/strict');
const b = require('../src/experimental/g05.js');
test('six unique profiles and one manual',()=>{
  const grid=b.plan(2,1024,true);
  a.equal(new Set(grid.map(String)).size,6);
  a.deepEqual(b.plan(4,2048,false),[[4,2048]]);
  a.throws(()=>b.plan(0,0,true));
});
test('identical question, isolated fixtures',()=>{
  a.deepEqual(b.messages('clean'),b.messages('reset'));
  a.deepEqual(b.messages('switch').slice(-1),b.messages('clean'));
  a.equal(b.messages('switch').length,3);
  a.equal(b.messages('recall').length,3);
});
test('accuracy and topic flags',()=>{
  a.ok(b.score('math','90.').exact);
  a.ok(!b.score('math','190').exact);
  a.ok(b.score('fact','Brasília').exact);
  a.ok(b.score('recall','Lua Azul').exact);
  a.ok(b.score('switch','Use Robux').topicFlag);
  a.ok(!b.score('clean','Aluguel').topicFlag);
});
test('first nonempty token only, native rate independent of callback count',async()=>{
  const clock=[0,2,27,402]; let samples=0;
  const r=await b.measure({completion:async(p,cb)=>{
    a.equal(p.n_threads,4); a.equal(p.seed,42);
    cb({token:''});cb({token:'9'});cb({token:'0'});
    return {text:'90',timings:{predicted_per_second:5,prompt_ms:17}};
  }},'math',4,()=>clock.shift(),()=>samples++);
  a.equal(samples,1); a.equal(r.ttftMs,27); a.equal(r.historyAssemblyMs,2);
  a.equal(r.decodeTokensPerSec,5); a.equal(r.promptMs,17); a.ok(r.exact);
});
test('missing timing and truncated answer never count as success',async()=>{
  const r=await b.measure({completion:async()=>({text:'90',truncated:true})},'math',2,Date.now,()=>{});
  a.equal(r.ttftMs,null);a.equal(r.decodeTokensPerSec,null);
  a.ok(r.invalid);a.equal(r.exact,undefined);
});
