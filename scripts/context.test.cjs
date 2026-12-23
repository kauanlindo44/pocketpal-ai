const test = require('node:test');
const assert = require('node:assert/strict');
const {selectHistory} = require('../src/experimental/context.js');
const pair = (user, assistant) => [
  {role: 'user', content: user},
  {role: 'assistant', content: assistant},
];
const store = pair('No Roblox, minha loja virtual se chama Lua Azul.', 'Entendi. Lua Azul é a sua loja no Roblox.');
const bakery = 'Quais são três riscos financeiros de abrir uma segunda padaria física? Escreva em português.';
const baking = pair(bakery, 'Aluguel e despesas de pessoal.');
const pick = (history, q, n = 1024) => selectHistory(history, q, n).history;

test('clean and isolated requests remain independent of the previous game', () => {
  assert.deepEqual(pick([], bakery), []);
  assert.deepEqual(pick(store, bakery), []);
  assert.deepEqual(pick(store, 'Qual é o nome da minha loja virtual? Responda só o nome.'), store);
});
test('switches beyond the laboratory fixtures', () => {
  const art = pair('Quero aprender a desenhar.', 'Comece com lápis e papel.');
  assert.deepEqual(pick(art, 'Como faço para trocar o óleo do motor?'), []);
  assert.deepEqual(pick(art, 'Explique o funcionamento das placas solares.'), []);
  assert.deepEqual(pick(art, 'Qual é a capital da Austrália?'), []);
  assert.deepEqual(pick(art, 'O que provoca os terremotos?'), []);
});
test('preserves ambiguous follow-ups, omitted subjects and references', () => {
  for (const q of ['E se eu fizer isso em casa?', 'Qual seria o melhor?', 'Quanto custa?',
    'Pode explicar melhor?', 'Quais são os riscos financeiros?', 'Resuma a resposta anterior.',
    'E quanto ao prazo de abertura?', 'Quais seriam os próximos passos?', 'Por quê?']) {
    assert.deepEqual(pick(store, q), store, q);
  }
});
test('a follow-up after switching does not reintroduce an earlier topic', () => {
  assert.deepEqual(pick([...store, ...baking], 'E se eu contratar mais pessoas?'), baking);
  assert.deepEqual(pick([...store, ...baking], 'Qual era o nome da minha loja virtual?'), store);
});
test('personal facts, accents and corrected values', () => {
  const first = pair('Minha cidade é Recife.', 'Entendido.');
  const correction = pair('Corrigindo, minha cidade é Belém.', 'Atualizado.');
  const request = 'Qual é a minha cidade?';
  const selected = pick([...first, ...correction, ...baking], request);
  assert.deepEqual(selected.slice(-2), correction);
  assert.ok(!selected.includes(baking[0]));
  assert.deepEqual(pick(pair('Uso paineis solares.', 'Certo.'), 'Como funcionam os painéis solares?').length, 2);
});
test('explicit boundaries survive the next turn without mutating the source', () => {
  const reset = pair('Mudando de assunto, minha loja fica no Pará.', 'Certo.');
  const transcript = [...store, ...reset];
  const before = JSON.stringify(transcript);
  assert.deepEqual(pick(store, 'Outro assunto: onde fica o Acre?'), []);
  assert.deepEqual(pick(transcript, 'Qual o nome da minha loja virtual?'), reset);
  assert.equal(JSON.stringify(transcript), before);
});
test('whole pairs, chronological order and bounded text under pressure', () => {
  const past = Array.from({length: 80}, (_, i) => pair('E o item '+i+'?', 'x'.repeat(260))).flat();
  const small = pick(past, 'Continue', 1024);
  const large = pick(past, 'Continue', 2048);
  assert.ok(small.length >= 2 && large.length > small.length);
  for (const result of [small, large]) {
    assert.equal(result.length % 2, 0);
    assert.deepEqual(result, past.slice(-result.length));
  }
  assert.deepEqual(pick(past, 'x'.repeat(5000), 1024), []);
});
test('rich messages, systems and tool results are left to the original pipeline', () => {
  for (const item of [{role:'system',content:'instruções'}, {role:'tool',content:'42'},
    {role:'user',content:[{type:'text',text:'Olá'}]}, {role:'assistant',content:'',tool_calls:[{}]}]) {
    const messages = [...store, item];
    assert.equal(pick(messages, bakery), messages);
  }
});
