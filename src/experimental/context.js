// MIT. Bounded lexical selection for plain local text chats in Brazilian Portuguese.
// All decisions apply to a single inference request. Never edit the transcript.
const ignore = new Set((
  'uma umas uns dos das nos nas aos que quem por qual quais como onde quando quanto quantos ' +
  'quantas porque sao esta estao tem existe ainda posso pode deve devo seria seriam seja fazer ' +
  'faco ter para com sem sobre entre ate mais menos cada muito melhor meu minha minhas meus ' +
  'sua seu seus suas voce outra outro outros outras dois duas tres primeiro segunda segundo ' +
  'escreva responder responda explique diga liste mostre quero saber preciso favor portugues ' +
  'apenas frases palavras texto numero nome exemplo exemplos passo passos proximo proximos ' +
  'era eram foi foram esta estava sao seria quero preciso sabe hoje favor so'
).split(' '));
const reset = /^(?:agora )?(?:muda de assunto|troca de assunto|vamos falar de outra coisa|esquece isso|(?:mudando (?:de|o) assunto|outro assunto|novo assunto|novo tema|mude de assunto|ignore (?:o )?historico))\b/;
const reference = /\b(?:isso|isto|aquilo|ele|ela|eles|elas|dele|dela|deles|delas|nele|nela|esse|essa|este|esta mesma|esses|essas|desse|dessa|nesse|nessa|disso|anterior|anteriores|acima|mesmo|mesma|continua|continue|continuar|corrigindo|corrija|agora compare|ainda|mencionei|falei|falamos|lembra|meu|minha|meus|minhas|nosso|nossa)\b/;
const follow = /^(?:e|mas|entao|tambem|agora|ou|se|por que|pq|tbm|a primeira|a segunda|a terceira|n entendi|nao entendi|como assim|mais curto|mais simples|resuma|detalhe|traduza|reescreva|compare|refaca|repita|explique melhor|pode)\b/;
const request = /^(?:qual|quais|onde|quem|o que|quando|como|quanto|quantos|quantas|explique|descreva|liste|escreva|quero saber|me explique|me diga)\b/;

function describe(text) {
  const normalized = text.slice(0, 1400).normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  // Do not let output-format instructions make two unrelated questions look related.
  const line = normalized.split(/[.!?\n]/, 1)[0];
  const terms = new Set((line.match(/[a-z0-9]{3,}/g) || [])
    .filter(word => !ignore.has(word))
    .map(word => word.length > 4 ? word.replace(/s$/, '') : word));
  const standalone = request.test(line) && !follow.test(line) && !reference.test(line) &&
    (terms.size >= 3 || (terms.size >= 2 &&
      /\b(?:de|do|da|dos|das|para|em|o que|como)\b/.test(line)));
  return {terms, standalone, reset:reset.test(line), follow:follow.test(line)};
}

function matches(words, target) {
  let count = 0;
  for (const word of words) if (target.has(word)) count++;
  return count;
}

function selectHistory(history, question, nCtx) {
  if (!Array.isArray(history) || !history.length) return {history, reason:'empty'};
  if (typeof question !== 'string' || !question.trim() ||
    history.some(m => !m || (m.role !== 'user' && m.role !== 'assistant') ||
      typeof m.content !== 'string' || m.tool_calls || m.tool_call_id || m.reasoning_content)) {
    return {history, reason:'unsupported'};
  }
  const q = describe(question);
  if (q.reset) return {history:[], reason:'reset'};

  // Inspect at most 12 recent exchanges. Split only on strong independent requests.
  const groups = [];
  for (const m of history.slice(-24)) {
    if (m.role === 'user') {
      const part = describe(m.content);
      if (part.reset) groups.length = 0;
      const previous = groups[groups.length - 1];
      if (!previous || (part.standalone && !matches(part.terms, previous.terms))) {
        groups.push({terms:new Set(), turns:[]});
      }
      groups[groups.length - 1].turns.push([m]);
      for (const word of part.terms) groups[groups.length - 1].terms.add(word);
    } else if (groups.length) {
      const group = groups[groups.length - 1];
      group.turns[group.turns.length - 1].push(m);
      for (const word of describe(m.content).terms) group.terms.add(word);
    }
  }
  if (!groups.length) return {history, reason:'unsupported'};

  let group = groups[groups.length - 1];
  let reason = 'recent';
  // A single shared term in a recent aside should not hide a stronger
  // earlier match. Keep the most recent group on ties and for ellipses.
  if (!q.follow) {
    let best = matches(q.terms, group.terms);
    for (let i = groups.length - 2; i >= 0; i--) {
      const count = matches(q.terms, groups[i].terms);
      if (count > best) {
        group = groups[i];
        best = count;
        reason = 'related';
      }
    }
    if (!best && q.standalone) return {history:[], reason:'switch'};
  }

  // Approximate character cap, not a tokenizer. Leave headroom for template and reply.
  const window = Number.isFinite(nCtx) && nCtx > 0 ? nCtx : 1024;
  let left = Math.floor(window * 1.5) - question.length;
  const selected = [];
  // When a long group overflows, reserve room for the latest relevant
  // user turn. Never rescue an old answer on the assistant's words alone.
  const cost = turn => turn.reduce((n,m) => n + m.content.length + 24, 0);
  let anchor = -1;
  if (!q.follow && group.turns.reduce((n,t) => n + cost(t), 0) > left) {
    for (let i = group.turns.length - 1; i >= 0; i--) {
      const turn = group.turns[i];
      if (!matches(q.terms, describe(turn[0].content).terms)) continue;
      if (cost(turn) <= left) {
        anchor = i;
        left -= cost(turn);
      }
      break;
    }
  }
  for (let i = group.turns.length - 1; i >= 0; i--) {
    const turn = group.turns[i];
    if (i === anchor) {
      selected.unshift(...turn);
      continue;
    }
    left -= cost(turn);
    if (left < 0) {
      reason = 'budget';
      if (anchor >= 0 && anchor < i) selected.unshift(...group.turns[anchor]);
      break;
    }
    selected.unshift(...turn);
  }
  return {history:selected, reason};
}
module.exports = {selectHistory};
