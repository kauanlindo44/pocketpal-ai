const test=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const s=require('../src/experimental/stability');
const b=require('../src/experimental/g05');
const meta={schema:3,version:'3.2',suite:'stability',run:12,grid:[[4,1024]],paired:true,sha256:'test'};
test('counterbalanced generation, no callback in batch, same request',async()=>{
 const tasks=s.tasks(meta);
 a.equal(tasks.length,12);
 a.deepEqual(tasks.filter(t=>t.id==='speed').map(t=>t.mode),['stream','batch','batch','stream']);
 const requests=[];
 const ctx={completion:async(p,cb)=>{requests.push(p);if(cb)cb({token:'x'});return {text:'x',timings:{predicted_ms:50}}}};
 for(const mode of ['stream','batch']) {
  const r=await b.measure(ctx,'speed',4,Date.now,()=>{},mode);
  a.equal(r.chunks,mode==='stream'?1:0);
  a.equal(r.ttftMs===null,mode==='batch');
 }
 a.deepEqual(requests[0],requests[1]);
});
test('real filesystem recovery after pause, tmp write, stale file and invalid record',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'g05-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const put=(name,value)=>fs.writeFile(path.join(dir,name),JSON.stringify(value));
 const remaining=async()=>s.remaining(meta,await fs.readdir(dir),f=>fs.readFile(path.join(dir,f),'utf8'));
 const plan=s.tasks(meta);
 const save=x=>put('12-'+x.index+'.json',{...meta,...x,settings:{n_threads:4,n_ctx:1024},answer:'ok',invalid:false});
 for(const task of plan.slice(0,6)) await save(task);
 await put('12-6.json.tmp',{});await put('11-6.json',{});
 const resume=await remaining();
 a.deepEqual(resume,plan.slice(6));
 for(const task of resume)await save(task);
 a.equal((await remaining()).length,0);
 await put('12-6.json',{sha256:'wrong'});
 await a.rejects(remaining,/incompatível/);
});
test('inconsistent or unavailable RSS cannot become an apparent measured zero',()=>{
 a.equal(s.memorySample(null),null);
 for(const rssBytes of [null,90,NaN]) {
   const r=s.memorySample({pssBytes:100,rssBytes});a.equal(r.comparable,false);a.equal(r.rssBytes,null);
 }
 a.equal(s.memorySample({pssBytes:100,rssBytes:121}).comparable,true);
});
test('queue and frame observations bound to current turn and scrubbed on export',()=>{
 const stream=require('../src/experimental/stream');
 const old=global.requestAnimationFrame;
 try {
  global.requestAnimationFrame=fn=>fn();
  stream.begin(4,2,1,'related');stream.bind('private');stream.queue('other');stream.applied('other');
  a.equal(stream.read().queueMs,null);
  stream.queue('private');stream.applied('private');
  const r=stream.snapshot().at(-1);
  a.ok(r.queueMs>=0 && r.frameMs>=0 && r.firstDeltaMs>=0);
  a.ok(!JSON.stringify(r).includes('private'));
  stream.clear();a.equal(stream.read(),null);
 }finally {global.requestAnimationFrame=old;}
});
