const e=require('../src/jarvis/everyday');
const {selectHistory}=require('../src/experimental/context');
const samples=JSON.parse(require('fs').readFileSync(0,'utf8'));
const out=samples.map(turns=>{
 const text=turns.at(-1);
 const h=turns.slice(0,-1).map((content,i)=>({role:i%2?'assistant':'user',content}));
 const {history}=selectHistory(h,text,1024);
 const direct=e.direct(text,history);
 const prompt=e.guidance(text,history);
 const dialogue=history.map(m=>m.content).concat(text);
 dialogue[0]=prompt+'\n\n'+dialogue[0];
 const p=require('../src/jarvis/conversation').plan(text,history,{}, {temperature:0.7});return {direct,dialogue,p};
});
console.log(JSON.stringify(out));
