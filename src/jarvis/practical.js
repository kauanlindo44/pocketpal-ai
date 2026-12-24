// Strict offline helpers. Ambiguous requests go to the assistant as usual.
const {deviceTime,arrival}=require('./clock');
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const days=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
const forms=days.map(x=>fold(x).replace('-feira',''));
const suffix=/\? *(?:(?:responda )?(?:so|apenas) (?:o numero|o valor|o nome|a hora|o dia)\.?)?$/;
function calendar(q) {
 const match=/^(?:qual|que|qual e o|o que) (?:dia (?:da semana )?)?(?:vem|e|fica) (antes|depois) (?:de|da|do) ([a-z]+)(?:[- ]feira)?$/.exec(q);
 if(!match)return null;
 const idx=forms.indexOf(match[2]);
 if(idx<0)return null;
 return days[(idx+(match[1]==='antes'?6:1))%7];
}
function quantities(q){
 // Require matching containers, no qualifiers or extra operations.
 const groups=/^(?:se )?(?:uma?|cada) (caixa|pacote|saco|sacola|cesta|lata|estojo|pote|garrafa|bandeja) (?:tem|contem|leva) (\d{1,6}) ([a-z]+),? quant[ao]s(?: ([a-z]+))? (?:ha|tem|existem|terei) em (\d{1,6}) ([a-z]+)$/.exec(q);
 if(groups && groups[6]===groups[1]+'s' && (!groups[4]||groups[4]===groups[3]))
  return String(Number(groups[2])*Number(groups[5]));
 const money=/^(?:eu )?tinha (\d{1,7}) reais e (gastei|recebi|ganhei|perdi) (\d{1,7})(?: reais)?[.,]? quanto (?:sobrou|tenho agora|restou|ficou)$/.exec(q);
 if(money){
  const v=Number(money[1])+Number(money[3])*(/^(gastei|perdi)$/.test(money[2])?-1:1);
  return v<0?null:'R$ '+v;
 }
 return null;
}
const hours='zero uma duas tres quatro cinco seis sete oito nove dez onze doze'.split(' ');
function hour(value){
 const raw=value.replace(/h$/,'').split(/h|:/);
 const h=/^\d{1,2}$/.test(raw[0])?Number(raw[0]):hours.indexOf(raw[0]);
 if(h<0||h>23||raw.length>2||raw.length===2&&!/^[0-5][0-9]$/.test(raw[1]))return null;
 return h+':'+(raw[1]||'00');
}
function appointment(q,history){
 const a=/^(?:que horas|qual (?:e )?o horario) (?:e |ficou |sera )?(?:d?[ao] )(reuniao|consulta|treino|aula|prova|jogo|entrega|encontro|viagem)$/.exec(q);
 if(!a)return null;
 const users=history.filter(m=>m.role==='user').slice(-2);
 const recent=users.map(m=>typeof m.content==='string'?fold(m.content).replace(/[.!]$/,''):'');
 const correction=/^(?:na verdade|corrigindo|errei|correcao),? (?:(?:e|ficou|mudou) )?(?:para )?as ([\w:]+)$/.exec(recent[recent.length-1]||'');
 const original=recent[recent.length-(correction?2:1)]||'';
 const base=/^(?:a|o|minha|meu) ([a-z]+) (?:e |ficou |sera )?(?:hoje |amanha )?as ([\w:]+)$/.exec(original);
 if(!base||base[1]!==a[1]||hour(base[2])===null)return null;
 return hour(correction?correction[1]:base[2]);
}
// Only recall an explicit colour or name from the last two user statements.
// Do not mine an assistant's guesses or save any facts across conversations.
function recall(q,history){
 const ask=/^(?:de que cor e|qual (?:e )?a cor d[oa]|qual (?:e )?o nome d[oa]|como se chama) (?:(?:a|o) )?(?:meu|minha) ([a-z]+)$/.exec(q);
 if(!ask)return null;
 const color=q.includes('cor ');
 const rows=history.filter(m=>m.role==='user').slice(-2);
 const recent=rows.map(m=>typeof m.content==='string'?m.content.trim().replace(/[.!]$/,''):'');
 const latest=recent[recent.length-1]||'';
 const update=/^(?:na verdade|corrigindo|errei|correção),? (?:o nome del[ae] |a cor del[ae] )?(?:é|se chama) ([a-zá-úç-]{1,28})$/i.exec(latest);
 const original=recent[recent.length-(update?2:1)]||'';
 const base=/^(?:meu|minha) ([a-zá-úç]+) (é|se chama|chama-se) ([a-zá-úç-]{1,28})$/i.exec(original);
 if(!base||fold(base[1])!==ask[1])return null;
 const word=update?update[1]:base[3];
 if(color){
   const valid=v=>/^(?:verde|azul|vermelh[ao]|amarel[ao]|pret[ao]|branc[ao]|laranja|rosa|roxo|roxa|cinza|marrom)$/.test(fold(v));
   return base[2]==='é' && valid(base[3]) && valid(word) && !/nome|chama/i.test(latest)?word:null;
 }
 return base[2]!=='é'&&(!update||/nome|chama/i.test(latest))?word:null;
}
function practical(text,history=[]){
 const q=fold(text).replace(suffix,'').trim().replace(/\s+/g,' ');
 if(/^(?:quem (?:ganhou|venceu)|qual (?:foi |e )?o (?:resultado|placar) d[ao]) (?:o |a )?(?:jogo|partida|corrida|final)(?: de hoje| de agora| que acabou(?: de terminar)?| agora| hoje)?$/.test(q))
  return 'Qual competição? Não consigo consultar resultados ao vivo aqui, mas posso comentar o placar se você me enviar.';
 return deviceTime(q)??arrival(q)??calendar(q)??quantities(q)??appointment(q,history)??recall(q,history);
}
module.exports={practical};
