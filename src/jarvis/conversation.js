// PT-BR, local Tucano text chats only. Never rewrite user text or stored settings.
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function plan(text, history, prefs = {}, settings = {}) {
  const q = fold(text);
  const creative = /\b(poema|conto|historia ficticia|piada|invent[ae]|criativ[oa]s?)\b/.test(q);
  const exact = /\b(apenas|somente|so (?:a traducao|o resultado|o nome|uma? palavra|em|com)|sem explicacao)\b/.test(q);
  const detail = /\b(detalh\w*|passo a passo|com exemplos?|explique melhor|explica melhor|nao entendi|n entendi|como assim|por que|pq)\b/.test(q);
  const cues = ['Você é JARVIS. Converse em português brasileiro. Siga o pedido mais recente.'];
  if (exact && !detail) cues.push('Entregue só o que foi solicitado, sem introdução.');
  else if (detail) cues.push('Explique com clareza, desenvolva a ideia e dê um exemplo concreto.');
  else if (prefs.style !== 'short') cues.push('Responda de forma natural e completa, sem piadas fora de hora.');
  if (!creative && !exact) cues.push('Se faltar informação essencial, pergunte. Se a premissa for falsa, corrija. Não invente fatos.');
  if (/\b(antes de|primeiro)\b.*\b(pergunta|pergunte|perguntar)\b/.test(q))
    cues.push('Faça a pergunta e espere a resposta.');
  const style = (detail || exact) ? 'normal' : prefs.style;
  const prompt = require('./everyday').guidance(text, history, {...prefs,style}, cues.join(' '));
  const params = {};
  if (!creative && (settings.temperature == null || settings.temperature === 0.7))
    params.temperature = 0.3;
  const item = selectedItem(q,history);
  // Keep assistant text at user priority, out of the system prompt.
  return {prompt, params, input: item ? 'Opção mencionada: “'+item+'”.\n'+text : text};
}
module.exports = {plan};

// Only resolve an explicit reference to a clearly formatted list.
// Never infer an option from prose, mixed numbering or long quoted text.
function selectedItem(q, history) {
  const hit = /^(?:e |quero |prefiro |explique |explica )?(?:a |o )?(primeir|segund|terceir|quart|quint|ultim)[oa](?: opcao)?(?:[,.?!]|$)/.exec(q);
  const last = history[history.length - 1];
  if (!hit || last?.role !== 'assistant' || typeof last.content !== 'string' ||
      last.content.length > 500) return null;
  const lines = last.content.trim().split(/\n+/);
  const list = lines.length > 1 ? lines.map((s,i) => {
    const row = /^(\d+)[.)] +(.+)$/.exec(s.trim());
    return row && +row[1] === i+1 ? row[2] : '';
  }) : lines[0].replace(/[.!]$/,'').split(/, +| (?:ou|e) /i);
  if (list.length < 2 || list.length > 8 || (lines.length === 1 && !lines[0].includes(',')) ||
      list.some(x => !/^[a-zá-úç0-9][a-zá-úç0-9 -]{0,44}$/i.test(x))) return null;
  const i = hit[1] === 'ultim' ? list.length-1 :
    ['primeir','segund','terceir','quart','quint'].indexOf(hit[1]);
  return list[i] || null;
}
