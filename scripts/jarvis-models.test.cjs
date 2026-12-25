const {test}=require('node:test');
const a=require('node:assert/strict');
const {activate,install,localList,tucano}=require('../src/jarvis/localModels');
const {savedLocal}=require('../src/jarvis/resume');
function setUp(){
 const gem={id:'g',name:'Gemma',isDownloaded:true,origin:'local'};
 const tuc={id:'t',name:'Tucano',isDownloaded:true,origin:'local'};
 const s={models:[gem,tuc,{id:'r',origin:'remote',isDownloaded:true},{id:'u',origin:'local'}],
  activeModelId:'g',lastUsedModelId:'g',engine:{},calls:[],
  get availableModels(){return this.models;},
  async selectModel(m){this.calls.push(m.id);this.engine={};this.activeModelId=m.id;this.lastUsedModelId=m.id;},
  clearModelLoadError(){this.error=null;},
  async addLocalModel(fullPath){this.models.push({id:'d',fullPath,isDownloaded:true});},
  updateModelName(id,name){this.models.find(m=>m.id===id).name=name;},
  async checkFileExists(m){m.isDownloaded=true;},
 };
 const files=new Set();
 const fs={DocumentDirectoryPath:'/docs',exists:f=>files.has(f),mkdir:()=>{},unlink:f=>files.delete(f),
  getFSInfo:()=>({freeSpace:500e6}),hash:()=>tucano.sha256,
  moveFile:(src,dst)=>{a.ok(files.delete(src));files.add(dst);},
  downloadFile:opts=>{a.equal(opts.fromUrl,tucano.url);files.add(opts.toFile);return {jobId:7,promise:Promise.resolve({statusCode:200})};}};
 return {s,fs,files};
}
test('only downloaded local models can be activated',async()=>{
 const {s}=setUp();
 a.deepEqual(localList(s,'remote').map(m=>m.id),['g','t']);
 for(const id of ['r','u','none'])await a.rejects(activate(s,'remote',id));
 a.deepEqual(s.calls,[]);
});
test('switch both ways without duplicate load, deletion or wrong resume',async()=>{
 const {s}=setUp();
 for(const id of ['t','t','g']){await activate(s,'remote',id);a.equal(savedLocal(s,'remote').id,id);}
 a.deepEqual(s.calls,['t','g']);a.equal(s.models.length,4);
});
test('failed initialization restores the working model once',async()=>{
 const {s}=setUp(),load=s.selectModel.bind(s);
 s.selectModel=async m=>{if(m.id==='t'){s.engine=null;s.error='load';throw Error();}await load(m);};
 await a.rejects(activate(s,'remote','t'),/Gemma continua ativo/);
 a.equal(s.error,null);a.deepEqual(s.calls,['g']);
});
test('if recovery fails the picker stays usable',async()=>{
 const {s}=setUp(),load=s.selectModel;
 s.selectModel=async()=>{s.engine=null;throw Error();};
 await a.rejects(activate(s,'remote','t'),/Selecione outro/);
 s.selectModel=load;await activate(s,'remote','g');a.ok(s.engine);
});
test('never interrupts a benchmark or generation or races another load',async()=>{
 const {s}=setUp();
 for(const key of ['benchmarkActive','isGenerationBusy','isStreaming','isContextLoading','pendingModelId','isReleasingContext','inferencing']){
  s[key]=true;await a.rejects(activate(s,'remote','t'));s[key]=false;
 }
 const p=activate(s,'remote','t');await a.rejects(activate(s,'remote','g'));await p;
 a.deepEqual(s.calls,['t']);
});
test('valid download registered once, never switches behind the user',async()=>{
 const {s,fs,files}=setUp();const id=await install(fs,s,{},()=>{});
 fs.downloadFile=()=>a.fail('redownload');a.equal(await install(fs,s,{},()=>{}),id);
 a.equal(s.models.length,5);a.equal(files.size,1);a.equal(s.activeModelId,'g');
 a.equal(s.models.at(-1).name,tucano.name);
});
for(const reason of ['digest','network','storage','cancel','status'])test('no partial model after '+reason,async()=>{
 const {s,fs,files}=setUp();const task={};
 if(reason==='digest')fs.hash=()=>'incorrect';
 if(reason==='network')fs.downloadFile=()=>{throw Error('offline');};
 if(reason==='storage')fs.getFSInfo=()=>({freeSpace:30});
 if(reason==='cancel')task.cancelled=true;
 if(reason==='status')fs.downloadFile=()=>({promise:Promise.resolve({statusCode:404})});
 await a.rejects(install(fs,s,task,()=>{}));a.equal(files.size,0);
 a.equal(s.models.length,4);a.equal(s.activeModelId,'g');
});
test('cancel while downloading removes staging file and releases lock',async()=>{
 const {s,fs,files}=setUp();const task={};let finish;
 fs.downloadFile=({toFile})=>{files.add(toFile);return {jobId:5,promise:new Promise(r=>{finish=r;})};};
 fs.stopDownload=id=>{a.equal(id,5);finish({statusCode:200});};
 const p=install(fs,s,task,()=>{});await new Promise(r=>setImmediate(r));
 await a.rejects(install(fs,s,{},()=>{}),/andamento/);
 task.stop();await a.rejects(p,/cancelado/);a.equal(files.size,0);
});
test('Moto G05 settings are scoped to the managed file, never leak to Gemma',()=>{
 const {tucanoProfile}=require('../src/jarvis/localModels');
 const input=Object.freeze({n_threads:8,n_ctx:8192,n_gpu_layers:99});
 const file='/docs/models/local/jarvis/'+tucano.file;
 const profile=tucanoProfile(file,'moto g05',input);
 a.deepEqual([profile.n_threads,profile.n_ctx,profile.n_gpu_layers,profile.use_mmap],[4,1024,0,true]);
 a.equal(tucanoProfile(file,'moto g05',{n_threads:2}).n_threads,2);
 a.equal(tucanoProfile(file,'Other',input),input);
 a.equal(tucanoProfile('/docs/gemma.gguf','moto g05',input),input);
});

const {plan} = require('../src/jarvis/conversation');
test('natural conversation does not enforce brevity',()=>{
 a.doesNotMatch(plan('Me conta mais',[]).prompt,/breve|duas frases/);
 a.match(plan('Oi',[],{style:'short'}).prompt,/duas frases/);
});
test('explicit elaboration wins over saved brevity',()=>{
 const p=plan('N entendi, explica melhor',[],{style:'short'});
 a.match(p.prompt,/exemplo concreto/);
 a.doesNotMatch(p.prompt,/duas frases/);
});
test('preserve manual settings and open-ended generation',()=>{
 for(const temperature of [0,0.1,0.9]){
  const s=Object.freeze({temperature,n_predict:-1});
  a.deepEqual(plan('Qual a capital?',[],{},s).params,{});
 }
 a.equal(plan('Como funciona?',[],{},{temperature:0.7}).params.temperature,0.3);
 a.deepEqual(plan('Escreve um poema',[]).params,{});
});
test('only clarify explicit list choices for inference',()=>{
 const h=Object.freeze([{role:'assistant',content:'1. Nadar\n2. Ler\n3. Cantar'}]);
 const p=plan('E a segunda?',h);
 a.match(p.input,/Ler/);
 a.doesNotMatch(p.prompt,/Ler/);
 a.equal(plan('E a quinta?',h).input,'E a quinta?');
 a.equal(plan('Outro assunto',h).input,'Outro assunto');
 a.match(plan('E o último, como começo?',[{role:'assistant',content:'Ler, andar ou cozinhar.'}]).input,/cozinhar/);
});
test('never promote ambiguous choices or markup',()=>{
 for(const content of ['1. Arroz\n3. Ovo','1. <tag>\n2. Outro','um parágrafo normal.']){
  const q='A primeira?';
  a.equal(plan(q,[{role:'assistant',content}]).input,q);
 }
});
test('ask before advising and avoid format conflicts',()=>{
 a.match(plan('Antes de sugerir algo me faça uma pergunta',[]).prompt,/espere/);
 a.match(plan('Diga apenas sim',[]).prompt,/só o que/);
 a.doesNotMatch(plan('Tenho só um ovo',[]).prompt,/só o que/);
});
