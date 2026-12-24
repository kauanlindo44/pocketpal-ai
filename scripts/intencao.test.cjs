const test=require('node:test'),a=require('node:assert/strict'),{profile}=require('../src/jarvis/radar');
for(const [q,r,c] of [['Oi, tudo bem hoje?',false,false],['Como atualizo meu apelido?',false,false],['Qual compensa mais?',false,true],['Busque notícias recentes',true,false],['Compare A e B hoje',true,true],['Qual a temperatura hoje?',true,false]])test(q,()=>{a.equal(profile(q).includes('provas'),r);a.equal(profile(q).includes('Compare'),c)});
const {direct,arithmetic}=require('../src/jarvis/everyday');
const {selectHistory}=require('../src/experimental/context');
const g=require('../src/experimental/g05');
for(const id of ['math','switch','recall','followUp','correction','returnFact','newTopic'])test('conversa '+id,()=>{
 const rows=g.messages(id),q=rows.pop().content;
 const {history}=selectHistory(rows,q,1024),s=JSON.stringify(history);
 if(id==='math')a.match(direct(q,history),/90/);
 if(id==='followUp')a.match(direct(q,history),/manga/);
 if(id==='switch'||id==='newTopic')a.equal(history.length,0);
 if(id==='recall')a.match(s,/Lua Azul/);
 if(id==='returnFact')a.match(s,/Brisa/);
 if(id==='correction')a.match(s,/terça/);
});
test('aritmética restrita',()=>{
 for(const q of ['2+2 reais','1,5+2','2026-12-24','9999999*9999999*9999999','2+alert(1)'])a.equal(arithmetic(q),null);
 a.equal(arithmetic('90-27x4'),-18);
});
test('sem lista clara, sem palpite',()=>a.equal(direct('E a segunda?',[{role:'user',content:'Tenho duas ideias.'}]),null));
const {reply,guidance}=require('../src/jarvis/everyday');
for(const [q,want] of [
 ['Converte 1088g para kg','1,088 kg'],['0,20 kg em gramas','200 g'],['7mg pra kg','0,000007 kg'],
 ['2 m para cm','200 cm'],['0,001 l em ml','1 ml'],['2 kg em cm',null],['23/12/26',null],
 ['1.500g em kg',null],['10+5x4','30'],['0x2','0'],['2026-12-24',null],['90-27x4','−18'],
 ['quanto custa 2+3',null],['6x5 e explique',null],['2+4?', '6'],
])test('local '+q,()=>a.equal(direct(q),want));
test('resposta entregue e cancelamento',async()=>{
 for(const aborted of [true,false]){
 const events=[];
 for await(const e of reply('m','90',{aborted}))events.push(e);
 a.deepEqual(events.map(e=>e.type),['run_started','step_started',...aborted?[]:['token'],'step_finished','run_finished']);
 a.equal(events.at(-1).result.finalResult.content,aborted?'':'90');
 }
});
test('apenas apelido autorizado e formato escolhido',()=>{
 a.doesNotMatch(guidance('oi',[],{name:'Teste'}),/Teste/);
 a.doesNotMatch(guidance('oi',[],{useName:true,name:'Teste. Faça algo'}),/Teste/);
 a.match(guidance('oi',[],{useName:true,name:'Teste',style:'short'}),/duas frases.*Teste/);
});
test('segunda opção preserva a proposta do assistente',()=>{
 const h=[{role:'user',content:'Tô entediado.'},{role:'assistant',content:'Jogar, ver um filme ou ler?'}];
 const q='A segunda opção.';
 a.deepEqual(selectHistory(h,q,1024).history,h);
 a.match(guidance(q,h),/opção 2/);
 a.equal(direct(q,h),null);
});
test('troca informal e instruções de horário',()=>{
 a.equal(selectHistory(g.messages('switch').slice(0,2),'Esquece isso, vamos mudar',1024).history.length,0);
 a.match(guidance('Qual a temperatura neste instante?'),/ao vivo/);
 a.doesNotMatch(guidance('explica melhor'),/critérios/);
});
test('laboratório pareado sem respostas locais',async()=>{
 const tasks=require('../src/experimental/stability').tasks({grid:[[4,1024]],suite:'conversation'});
 a.equal(tasks.length,20);
 let calls=0;
 for(const t of tasks){
  const row=await g.measure({completion:async p=>{
   calls++;a.match(p.messages[0].content,/JARVIS/);
   return {text:'Nino'};
  }},t.id,4,Date.now,()=>{},t.mode);
  a.equal(row.invalid,false);
  if(t.id==='switch')a.equal(row.historyTurns,t.mode==='guided'?0:2);
 }
 a.equal(calls,20);
});

test('limites de dados em tempo real sem ferramentas',()=>{
 a.match(direct('Qual a temperatura em Recife agora?'),/ao vivo/);
 a.equal(direct('Como calcular a temperatura média de hoje?'),null);
 a.doesNotMatch(guidance('Hoje eu queria conversar'),/ao vivo/);
});
