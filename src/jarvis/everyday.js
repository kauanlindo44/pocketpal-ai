// Local text only. Reject ambiguous syntax, dates and unsafe integer operations.
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
function arithmetic(text) {
 if(typeof text!=='string'||text.length>160)return null;
 const expr=fold(text).replace(/^quanto (?:e|da) +|^calcule +/,'')
   .replace(/\?(?:\s*responda (?:apenas|so) com o numero\.?)?$/,'').trim();
 if(/^\d{1,4}[-/]\d{1,2}[-/]\d{1,4}$/.test(expr)||/^\d{5}-\d{3}$/.test(expr))return null;
 if(!/^\d{1,7}(?: *[+×*x-] *\d{1,7}){1,12}$/.test(expr))return null;
 const parts=expr.match(/\d+|[+×*x-]/g);
 let sum=0,term=Number(parts[0]);
 for(let i=1;i<parts.length;i+=2){
   const op=parts[i],v=Number(parts[i+1]);
   if(op==='+'||op==='-'){sum+=term;term=op==='-'?-v:v;}
   else term*=v;
   if(!Number.isSafeInteger(sum)||!Number.isSafeInteger(term))return null;
 }
 return Number.isSafeInteger(sum+term)?sum+term:null;
}
const units={kg:['g',3],g:['g',0],mg:['g',-3],km:['m',3],m:['m',0],cm:['m',-2],mm:['m',-3],l:['l',0],ml:['l',-3],s:['s',0],ms:['s',-3]};
function conversion(text){
 const q=fold(text).replace(/\b(quilos?|quilogramas?|kilos?)\b/g,'kg').replace(/\bgramas?\b/g,'g').replace(/\blitros?\b/g,'l').replace(/\bmetros?\b/g,'m');
 const m=/^(?:(?:converte|converta|converter|transforme|quanto e) +)?(\d{1,8})(?:,(\d{1,4}))? *([a-z]{1,2}) +(em|pra|para) +([a-z]{1,2})\??$/.exec(q);
 if(!m)return null;
 const a=units[m[3]], b=units[m[5]];
 if(!a||!b||a[0]!==b[0])return null;
 const digits=m[1]+(m[2]||''), at=m[1].length+a[1]-b[1];
 const whole=(digits.slice(0,Math.max(0,at)).padEnd(Math.max(0,at),'0')).replace(/^0+/,'')||'0';
 const frac=('0'.repeat(Math.max(0,-at))+digits.slice(Math.max(0,at))).replace(/0+$/,'');
 return whole+(frac?','+frac:'')+' '+m[5];
}
function position(text,history){
 const m=/^(?:e |qual (?:e |era )?)?(?:a|o) (primeir|segund|terceir|quart|quint)[oa](?: opcao)?\??(?:\s*responda so o nome\.?)?$/i.exec(fold(text));
 if(!m)return null;
 const n=['primeir','segund','terceir','quart','quint'].indexOf(m[1]);
 for(const row of history.slice(-2).reverse()){
   if(typeof row.content!=='string'||row.content.length>280)return null;
   const s=row.content.trim();
   const list=/^(?:na ordem, [^,]{1,35} são |lista: )([^.!?\n]+)[.]?$/i.exec(s);
   if(!list){
     if(row.role==='assistant'&&/^(?:certo|ok|entendi|entendido)[.!]?$/i.test(s))continue;
     return null;
   }
   if(!list[1].includes(','))return null;
   const items=list[1].split(/, +| +e +/i);
   if(items.length<2 || items.some(w=>!/^[-a-zá-úç]{1,28}$/i.test(w)))return null;
   return items[n]||null;
 }
 return null;
}
// Single-word lists and unambiguous polite requests. Never copy embedded markup.
function simpleText(text){
 const original=text.trim();
 const middle=/^(?:na lista(?: de [a-zá-úç]+)?|entre)[: ]+([a-zá-úç-]+(?:, +[a-zá-úç-]+)+ e [a-zá-úç-]+),? qual (?:é )?(?:a cor|a palavra|o item|o nome|o elemento) (?:do meio|central)\??$/i.exec(original);
 if(middle){
   const words=middle[1].split(/, +| e /i);
   if(words.length%2===1)return words[Math.floor(words.length/2)];
 }
 const polite=/^(?:reescrev[ae]|reformul[ae])(?: pra mim| para mim)? (?:de (?:forma|maneira) |mais )?(?:gentil|educad[ao]|polid[ao]):\s*(me paga|me pague|devolve|devolva|me devolve|me devolva|me manda|me mande|me envia|me envie)( [a-zá-úç0-9 -]{1,60})[.!]?$/i.exec(original);
 if(polite){
   const verb=fold(polite[1]);
   const infinitive=verb.includes('pag')?'me pagar':verb.includes('devol')?'me devolver':verb.includes('mand')?'me mandar':'me enviar';
   const rest=polite[2].replace(/\bhj\b/gi,'hoje').trimEnd();
   if(/\b(nao|nunca|mas|diz|ignore|se|sem|ele|ela|nos|te|lhe|pra|para|por favor)\b/.test(fold(rest)))return null;
   return 'Você poderia '+infinitive+rest+', por favor?';
 }
 return null;
}
function direct(text,history=[]){
 if(typeof text!=='string'||text.length>300)return null;
 const q=fold(text);
 if(/^(?:qual (?:e )?a |como (?:esta|ta) (?:o |a )?|quanto (?:esta|ta) (?:o |a )?)?(?:temperatura|clima|previsao do tempo|cotacao do dolar)(?: (?:de|em|no|na) [a-z -]{2,40})? (?:agora|hoje|neste instante)\??$/.test(q))
   return q.includes('cotacao')?'Não consigo consultar o dólar ao vivo aqui. Se você me passar a cotação, posso calcular a conversão.':'Não consigo consultar o tempo ao vivo aqui. Se você me mandar a previsão, posso ajudar a interpretar.';
 const practical=simpleText(text)??require('./practical').practical(text, history);
 if(practical!==null)return practical;
 const value=arithmetic(text);
 if(value!==null)return String(value).replace('-', '−');
 const unit=conversion(text);
 if(unit!==null)return unit;
 if(/\?/.test(text))return position(text,history);
 return null;
}
function guidance(text,history=[],prefs={},baseOverride){
 let prompt=require('./radar').profile(text,baseOverride);
 const q=fold(text);
 if(prefs.style==='short')prompt+=' Prefira uma ou duas frases, salvo pedido de detalhes.';
 if(prefs.style==='steps')prompt+=' Quando ensinar, explique em passos simples.';
 if(prefs.useName && typeof prefs.name==='string' && /^[a-zá-úç][a-zá-úç0-9_-]{0,21}$/i.test(prefs.name))
   prompt+=' Apelido do usuário: '+prefs.name+'. Use só quando natural.';
 if(/^(?:reescrev|reformul|melhor[ae] (?:essa |esta )?(?:mensagem|frase)|me ajuda a escrever)/.test(q))
   prompt+=' Escreva somente a mensagem em português, na voz de quem pediu. Preserve quem faz o quê, valores, prazos e sentido.';
 if(!history.length && /(?:acabei de te contar|eu te disse|lembra do que|que eu falei)/.test(q))
   prompt+=' Sem histórico disponível, diga que não tem essa informação e peça que a pessoa relembre.';
 const last=history[history.length-1];
 if(/\b(ultimo|ultima|derradeir[oa])\b/.test(q)&&last?.role==='assistant'&&typeof last.content==='string'&&last.content.length<200){
   const list=last.content.trim().replace(/[.!?]$/,'').split(/, +| ou | e /);
   if(list.length>=3 && list.every(x=>/^[a-zá-úç -]{1,40}$/i.test(x))){
    prompt+=' Retome a última opção, não a primeira.';
   }
 }
 const choice=/^(?:a |o |quero a |prefiro a )?(primeir|segund|terceir|quart|quint)[oa](?: opcao)?[.!?]?$/.exec(q);
 if(choice && last?.role==='assistant' && typeof last.content==='string'){
   const n=['primeir','segund','terceir','quart','quint'].indexOf(choice[1])+1;
   prompt+=' O usuário escolheu a opção '+n+' da sua última resposta. Continue essa opção.';
 }
 return prompt;
}
async function* reply(messageId,content,signal){
 yield {type:'run_started',messageId};
 yield {type:'step_started',turn:0,isFollowUp:false};
 const delivered=!signal?.aborted;
 if(delivered)yield {type:'token',delta:{content}};
 yield {type:'step_finished',turn:0};
 yield {type:'run_finished',result:{steps:[],hitMaxTurns:false,finalResult:{
   content:delivered?content:'',interrupted:!delivered
 }}};
}
module.exports={arithmetic,conversion,position,direct,guidance,reply};
