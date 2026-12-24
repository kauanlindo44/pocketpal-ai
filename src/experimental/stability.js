// M3.2. Only complete, matching records can advance a resumed run.
const protocol = require('./protocol');
function tasks(meta) {
  const {grid,paired,reverse,suite} = meta;
  if(suite==='conversation'){
    const [[t,n]]=grid;
    const tasks=[];
    for(const id of require('./conversation').ids){
      for(const mode of reverse?['guided','prior']:['prior','guided']){
        tasks.push({t,n,id,mode,index:tasks.length});
      }
    }
    return tasks;
  }
  if (suite !== 'stability') return protocol.schedule(grid,paired,reverse);
  const [[t,n]]=grid;
  const items=[];
  const push=(id,mode)=>items.push({id,mode,t,n,index:items.length});
  const modes=reverse?['batch','stream']:['stream','batch'];
  for (const mode of modes) push('speed',mode);
  for (const id of require('./dialogues').ids) {
    for(const mode of reverse?['selected','baseline']:['baseline','selected']) push(id,mode);
  }
  for(const mode of modes.slice().reverse()) push('speed',mode);
  return items;
}
async function remaining(meta,names,read) {
  const files=new Set(names);
  const todo=[];
  for(const task of tasks(meta)) {
    const file=meta.run+'-'+task.index+'.json';
    if(!files.has(file)){todo.push(task);continue;}
    const r=JSON.parse(await read(file));
    if(r.run!==meta.run || r.sha256!==meta.sha256 || r.version!==meta.version ||
      r.index!==task.index || r.id!==task.id || r.mode!==task.mode ||
      r.settings?.n_ctx!==task.n || r.settings?.n_threads!==task.t ||
      typeof r.answer!=='string' || typeof r.invalid!=='boolean')
      throw Error('Registro incompatível. Exporte os resultados e encerre a pendência.');
  }
  return todo;
}
function label(mode) {
  return ({prior:'Base simples',guided:'Conversa',stream:'Com fluxo',batch:'Sem fluxo',selected:'Filtro',baseline:'Controle'})[mode];
}
function memorySample(s) {
  if(!s || !Number.isFinite(s.pssBytes) || s.pssBytes<=0) return null;
  const comparable=Number.isFinite(s.rssBytes) && s.rssBytes>=s.pssBytes;
  return {...s,comparable,rssBytes:comparable?s.rssBytes:null,
    diagnostic:comparable?null:s.rssBytes==null?'rss-unavailable':'inconsistent'};
}
module.exports={tasks,remaining,label,memorySample};
