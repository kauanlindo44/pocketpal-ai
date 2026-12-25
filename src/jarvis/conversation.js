// PT-BR, local Tucano text chats only. Never rewrite user text or stored settings.
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function plan(text, history, prefs = {}, settings = {}) {
  const q = fold(text);
  const creative = /\b(poema|conto|historia ficticia|piada|invent[ae]|criativ[oa]s?)\b/.test(q);
  const exact = /\b(apenas|somente|so (?:a|o|uma?|em|com)|sem explicacao)\b/.test(q);
  const detail = /\b(detalh\w*|passo a passo|com exemplos?|explique melhor|explica melhor|nao entendi|n entendi|como assim|por que|pq)\b/.test(q);
  const cues = ['Você é JARVIS. Converse em português brasileiro. Siga o pedido mais recente.'];
  if (exact) cues.push('Entregue só o que foi solicitado, sem introdução.');
  else if (detail) cues.push('Explique com clareza, desenvolva a ideia e dê um exemplo concreto.');
  else if (prefs.style !== 'short') cues.push('Responda de forma natural e completa, sem piadas fora de hora.');
  if (!creative && !exact) cues.push('Se faltar informação essencial, pergunte. Se a premissa for falsa, corrija. Não invente fatos.');
  if (/\b(antes de|primeiro)\b.*\b(pergunta|pergunte|perguntar)\b/.test(q))
    cues.push('Faça a pergunta e espere a resposta.');
  const style = (detail || exact) ? 'normal' : prefs.style;
  const extra = require('./everyday').guidance(text, history, {...prefs,style})
    .replace(/^Você é JARVIS\. Converse em PT-BR, com naturalidade\. Seja breve, salvo pedido de detalhes\. Não invente\./,'').trim();
  if (extra) cues.push(extra);
  const params = {};
  if (!creative && (settings.temperature == null || settings.temperature === 0.7))
    params.temperature = 0.3;
  return {prompt:cues.join(' '), params};
}
module.exports = {plan};
