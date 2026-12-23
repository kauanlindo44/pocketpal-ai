const {test}=require('node:test');
const a=require('node:assert/strict');
const p=require('../src/experimental/protocol');
const b=require('../src/experimental/g05');
test('A/B interleaved and reverse; no duplicate after interrupted write',()=>{
 const grid=b.plan(4,1024,false);
 const all=p.schedule(grid,true,false);
 a.equal(all.length,14);
 a.equal(p.schedule(grid,true,true)[0].mode,'selected');
 a.equal(p.schedule(b.plan(4,1024,true),false,false).length,42);
 a.equal(p.progress(all,['1-0.json','1-1.json.tmp','2-1.json'],1)[0].index,1);
 a.ok(!p.compatible({schema:3,grid,sha256:'a'},'b'));
});
test('M2 paired requests keep settings, isolate topic and retain recall',async()=>{
 for (const [id,kept] of [['switch',0],['recall',2]]) {
  const requests=[];
  const ctx={completion:async req=>{requests.push(req);return {text:'x',stopped_limit:true}}};
  for (const mode of ['baseline','selected']) {
    const row=await b.measure(ctx,id,4,Date.now,()=>{},mode,1024);
    a.equal(row.historyTurns,mode==='baseline'?2:kept);a.ok(row.limitReached);
  }
  const [x,y]=requests.map(({messages,...rest})=>({...rest,last:messages.at(-1)}));
  a.deepEqual(x,y);
 }
});
test('stream probe records first queue only without storing text or id in export',()=>{
 const s=require('../src/experimental/stream');
 s.begin(2,0,1,'switch');s.queue('private');s.applied('unrelated');
 a.equal(s.read().queueMs,null);s.applied('private');a.ok(s.read().queueMs>=0);
 a.ok(!JSON.stringify(s.read()).includes('private'));
});
