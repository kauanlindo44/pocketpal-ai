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
test('semana inteira e virada de semana',()=>{
 const ds=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
 ds.forEach((day,i)=>{
  a.equal(direct('Qual vem antes de '+day+'?'),ds[(i+6)%7]);
  a.equal(direct('Que dia vem depois de '+day+'?'),ds[(i+1)%7]);
 });
 a.equal(direct('Qual dia vem antes de Natal?'),null);
});
test('quantidades só com os mesmos grupos e unidades',()=>{
 a.equal(direct('Se uma caixa tem 6 lápis, quantos há em 4 caixas? Só o número.'),'24');
 a.equal(direct('Cada saco contém 12 bolas, quantas bolas existem em 7 sacos?'),'84');
 a.equal(direct('Cada saco contém 12 bolas, quantas bolas existem em 7 caixas?'),null);
 a.equal(direct('Cada pote tem 5 moedas, quantos reais há em 6 potes?'),null);
 a.equal(direct('Eu tinha 20 reais e gastei 7. Quanto sobrou? Responda só o valor.'),'R$ 13');
 a.equal(direct('Tinha 120 reais e recebi 75 reais, quanto tenho agora?'),'R$ 195');
 a.equal(direct('Tinha 8 reais e gastei 20. Quanto sobrou?'),null);
});
test('horários, correções, ambiguidade e isolamento',()=>{
 const h=[{role:'user',content:'A reunião é amanhã às oito.'},{role:'assistant',content:'Certo.'},{role:'user',content:'Na verdade é às nove.'},{role:'assistant',content:'Ok.'}];
 const q='Que horas é a reunião? Responda só a hora.';
 a.equal(direct(q,selectHistory(h,q,1024).history),'9:00');
 a.equal(direct('Que horas é o treino?',h),null);
 a.equal(direct(q,[]),null);
 h[2].content='Corrigindo, ficou às 18h45.';
 a.equal(direct(q,h),'18:45');
 h[2].content='Corrigindo, ficou às 25:76.';
 a.equal(direct(q,h),null);
 h[2].content='Mudei minha consulta para amanhã.';
 a.equal(direct(q,h),null);
});
test('placar e reescrita',()=>{
 a.match(direct('Quem ganhou o jogo que acabou de terminar?'),/ao vivo/);
 a.equal(direct('Quem ganhou o jogo de xadrez de 1997?'),null);
 a.match(guidance('reescreve pra mim: te pago hoje'),/Preserve/);
});
test('última correção explícita, sem atribuir frases da IA ao usuário',()=>{
 const h=[{role:'user',content:'Minha bicicleta é verde.'},{role:'assistant',content:'Azul?'},{role:'user',content:'Na verdade é preta.'}];
 a.equal(direct('De que cor é minha bicicleta?',h),'preta');
 a.equal(direct('De que cor é minha bicicleta?',h.slice(0,2)),'verde');
 a.equal(direct('De que cor é minha bicicleta?',[]),null);
 a.equal(direct('De que cor é minha moto?',h),null);
 a.equal(direct('Qual o nome da minha bicicleta?',h),null);
 const n=[{role:'user',content:'Meu cão se chama Pudim.'},{role:'user',content:'Corrigindo, o nome dele é Rex.'}];
 a.equal(direct('Qual é o nome do meu cão?',n),'Rex');
});
test('relógio local e datas respeitam virada do ano',()=>{
 const {deviceTime}=require('../src/jarvis/clock');
 const time=new Date(2026,11,31,23,7);
 a.equal(deviceTime('que horas sao na minha cidade agora',time),'Pelo relógio do aparelho, 23:07.');
 a.equal(deviceTime('que dia e amanha',time),'sexta-feira, 01/01/2027.');
 a.equal(deviceTime('que horas sao em paris',time),null);
 a.match(direct('Que horas são?'),/aparelho/);
});
test('chegada e virada da meia-noite',()=>{
 a.equal(direct('Preciso sair às 16h. A viagem leva 45 minutos. Que horas chego?'),'16:45.');
 a.equal(direct('Vou sair às 23:40 e o trajeto dura 52 min. Quando vou chegar?'),'00:32 do dia seguinte.');
 a.equal(direct('Saio às 18h80. A viagem leva 8 minutos. Que horas chego?'),null);
});
test('centro da lista, ordem e ambiguidades',()=>{
 a.equal(direct('Na lista de cores verde, amarelo e vermelho, qual é a cor do meio?'),'amarelo');
 a.equal(direct('Entre café, chá, suco, leite e água, qual o item central?'),'suco');
 a.equal(direct('Entre pão, leite, mel e água, qual o item central?'),null);
});
test('pedidos simples preservam quem solicita e prazo',()=>{
 a.equal(direct('Reescreve de forma gentil: devolve meu livro amanhã.'),'Você poderia me devolver meu livro amanhã, por favor?');
 a.equal(direct('reescreve pra mim mais educado: me paga hj'),'Você poderia me pagar hoje, por favor?');
 a.equal(direct('Reescreva de maneira gentil: me envia a foto domingo.'),'Você poderia me enviar a foto domingo, por favor?');
 a.equal(direct('Reescreve mais educado: devolve para ele.'),null);
});
