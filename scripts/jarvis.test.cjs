const test=require('node:test'), a=require('node:assert/strict');
const {quotes,daily,state}=require('../src/jarvis/daily');
test('local date is stable through reload and rolls over at midnight',()=>{
 const base=daily(new Date(2026,11,31),0).day;
 a.equal(daily(new Date(2026,11,31,23,59),base).quote,quotes[0]);
 a.equal(daily(new Date(2027,0,1,0,0),base).quote,quotes[1]);
 a.equal(daily(new Date(2026,11,30),base).quote,quotes.at(-1));
 a.equal(new Set(quotes).size,31);
 a.equal(daily(new Date(2027,0,31),base).quote,quotes[0]);
});
test('Brazilian Portuguese greetings',()=>{
 a.deepEqual([7,12,18].map(h=>daily(new Date(2026,4,8,h),0).greeting),['Bom dia','Boa tarde','Boa noite']);
});
test('states follow actual events only',()=>{
 a.equal(state({}),'Escolher modelo');a.equal(state({ready:true}),'Pronto');
 a.equal(state({loading:true}),'Carregando modelo');
 a.equal(state({status:'prefill'}),'Processando');
 a.equal(state({status:'streaming_text'}),'Respondendo');
 a.equal(state({error:true,streaming:true}),'Erro');
 for (const [tool,label] of [['search','Pesquisando'],['verify','Verificando'],['learn','Aprendendo']]){
  a.equal(state({status:'executing_tool',tool}),label);a.equal(state({status:'idle',tool,ready:true}),'Pronto');
 }
});
