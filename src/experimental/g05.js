// MIT. Pure helpers also exercised by Node without loading React Native.
const threads = [2, 4, 6];
const windows = [1024, 2048];
function plan(t, n, matrix) {
  if (!threads.includes(t) || !windows.includes(n)) throw Error('Perfil inválido');
  return matrix ? windows.flatMap(ctx => threads.map(cpu => [cpu, ctx])) : [[t, n]];
}
const cases = ['speed', 'clean', 'switch', 'reset', 'recall', 'math', 'fact'];
function messages(id) {
  if (!cases.includes(id)) return require('./conversation').messages(id) || require('./dialogues').messages(id);
  const topic = [
    {role:'user', content:'No Roblox, minha loja virtual se chama Lua Azul.'},
    {role:'assistant', content:'Entendi. Lua Azul é a sua loja no Roblox.'},
  ];
  const bakery = 'Quais são três riscos financeiros de abrir uma segunda padaria física? Escreva em português.';
  const prompts = {
    speed:'Explique em português como a água circula na natureza. Escreva pelo menos cem palavras.',
    clean:bakery, switch:bakery, reset:bakery,
    recall:'Qual é o nome da minha loja virtual? Responda só o nome.',
    math:'Quanto é 19 × 2 + 26 × 2? Responda apenas com o número.',
    fact:'Qual é a capital do Brasil? Responda só o nome.',
  };
  const history = id === 'switch' || id === 'recall' ? topic : [];
  return [...history, {role:'user', content:prompts[id]}];
}
function score(id, answer) {
  if (require('./conversation').messages(id)) return require('./conversation').score(id,answer);
  if (!cases.includes(id)) return require('./dialogues').score(id,answer);
  const s = answer.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[.!]+$/,'');
  if (['clean','switch','reset'].includes(id))
    return {topicFlag:/\b(roblox|robux|lua azul)\b/.test(s), review:true};
  const key = {recall:'lua azul', math:'90', fact:'brasilia'};
  return key[id] ? {expected:key[id], exact:s===key[id]} : {};
}
async function measure(ctx, id, t, now, onFirst, mode = "baseline", nCtx = 1024) {
  const start = now();
  const original = messages(id);
  const question = original[original.length-1];
  const selected = mode === 'selected' || mode === 'guided'
    ? require('./context').selectHistory(original.slice(0,-1), question.content, nCtx)
    : {history:original.slice(0,-1),reason:'baseline'};
  const input = [...selected.history,question];
  const historyTurns=input.length-1;
  if(mode==='prior'||mode==='guided'){
    const guide=mode==='prior'?'JARVIS, PT-BR. Responda naturalmente. Distinga fato de hipótese. Não invente dados, fontes ou ações.':
      require('../jarvis/everyday').guidance(question.content,selected.history);
    input[0]={...input[0],content:guide+'\n\n'+input[0].content};
  }
  const ready = now();
  let first = null;
  let chunks=0;
  const streaming=mode!=='batch';
  const result = await ctx.completion({
    messages:input, n_threads:t, temperature:0, seed:42, n_predict:96,
    stop:['<end_of_turn>', '<eos>'],
  }, streaming ? data => {
    if (data.token) chunks++;
    if (first === null && data.token) {
      first = now();
      onFirst();
    }
  } : undefined);
  const end = now();
  const timing = result.timings || {};
  const answer = result.content || result.text || '';
  const rate = timing.predicted_per_second;
  const invalid = !!(result.truncated || result.context_full || result.interrupted || !answer.trim());
  return {id, mode, streaming, chunks,
    nativeDecodeMs:timing.predicted_ms ?? null,
    selectionReason:selected.reason, originalHistoryTurns:original.length-1,
    limitReached:!!result.stopped_limit || (result.tokens_predicted >= 95 && !result.stopped_eos),
    historyTurns, historyAssemblyMs:ready-start,
    ttftMs:first===null ? null : first-start, completionMs:end-ready,
    promptMs:timing.prompt_ms ?? null, promptTokens:timing.prompt_n ?? null,
    cachedTokens:timing.cache_n ?? null, generated:result.tokens_predicted,
    decodeTokensPerSec:Number.isFinite(rate) && rate>0 ? rate : null,
    timings:timing, truncated:!!result.truncated, contextFull:!!result.context_full,
    invalid, answer, ...(invalid ? {} : score(id,answer))};
}
module.exports = {threads, windows, plan, cases, messages, score, measure};
