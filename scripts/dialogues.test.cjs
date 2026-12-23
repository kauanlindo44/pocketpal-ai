const test = require('node:test');
const a = require('node:assert/strict');
const d = require('../src/experimental/dialogues');
const {selectHistory} = require('../src/experimental/context');
const pair = (q, r) => [{role:'user',content:q},{role:'assistant',content:r}];

test('four multi-turn fixtures are bounded and independent', () => {
  a.equal(new Set(d.ids).size, 4);
  for (const id of d.ids) {
    const rows = d.messages(id);
    a.ok(rows.length >= 13 && rows.length % 2 === 1);
    a.ok(rows.reduce((n, m) => n + Buffer.byteLength(m.content), 0) < 630);
    rows.forEach((m,i) => a.equal(m.role, i%2 ? 'assistant' : 'user'));
    rows[0].content = 'changed';
    a.notEqual(d.messages(id)[0].content, 'changed');
  }
});
for (const id of d.ids) {
  test('dialogue selection: '+id, () => {
    const rows=d.messages(id);
    const q=rows.pop();
    const before=JSON.stringify(rows);
    for (const nCtx of [1024,2048]) {
      const {history}=selectHistory(rows,q.content,nCtx);
      const text=history.map(m=>m.content).join(' ');
      a.ok(history.length < rows.length);
      if(id==='newTopic') a.equal(history.length,0);
      if(id==='returnFact') {a.match(text,/Brisa/);a.doesNotMatch(text,/Lima/);}
      if(id==='followUp') {a.match(text,/pera, manga e uva/);a.doesNotMatch(text,/Léo/);}
      if(id==='correction') {a.match(text,/mudou para terça/);a.doesNotMatch(text,/teclado/);}
    }
    a.equal(JSON.stringify(rows),before);
  });
}
test('scoring separates contamination from strict short-answer matching', () => {
  a.ok(d.score('newTopic','TOQUIO.').exact);
  a.ok(d.score('correction','Terça-feira!').exact);
  a.ok(!d.score('correction','sexta').exact);
  a.ok(d.score('newTopic','Paris e Tóquio').topicFlag);
  a.ok(d.score('returnFact','A bicicleta é Brisa').review);
  a.ok(!d.score('followUp','manga e uva').exact);
});
test('multiple distinctive words outrank a single accidental overlap', () => {
  const past=pair('Minha loja de sapatos fica em Manaus.', 'Certo.');
  const now=pair('Como assar bolo de fubá?', 'Compre fubá na loja ao lado.');
  a.deepEqual(selectHistory([...past,...now], 'Onde fica minha loja de sapatos?',1024).history,past);
});
test('budget protects latest relevant user turn in chronological order', () => {
  const old=pair('Minha cidade é Recife.', 'Certo.');
  const fix=pair('Corrigindo, minha cidade é Belém.', 'Anotado.');
  const filler=Array.from({length:8},()=>pair('E depois?', 'x'.repeat(270))).flat();
  const {history,reason}=selectHistory([...old,...fix,...filler],'Qual a minha cidade?',1024);
  a.equal(reason,'budget');
  a.deepEqual(history.slice(0,2),fix);
  a.deepEqual(history.slice(2),filler.slice(2-history.length));
  a.equal(new Set(history).size,history.length);
  a.ok(history.reduce((n,m)=>n+m.content.length+24,0)<=1536);
});
