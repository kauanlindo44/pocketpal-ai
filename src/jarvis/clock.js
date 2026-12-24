const pad=n=>String(n).padStart(2,'0');
const days=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
function deviceTime(q,date=new Date()){
 const text=q.replace(/^(?:jarvis[, ]+|por favor,? )/,'').replace(/[, ]+por favor$/,'');
 if(/^(?:que horas (?:sao|sao ai)|qual (?:e )?(?:a hora|o horario)(?: local| atual)?|me (?:diz|fala) (?:a hora|que horas sao))(?: (?:na minha cidade|aqui|no (?:meu )?celular|agora)){0,2}$/.test(text)){
   return 'Pelo relógio do aparelho, '+pad(date.getHours())+':'+pad(date.getMinutes())+'.';
 }
 if(/^(?:que dia e hoje|que dia (?:da semana )?e (?:hoje|amanha)|qual (?:e )?a data de hoje|que dia (?:foi ontem|sera amanha))$/.test(text)){
   const d=new Date(date.getTime());
   d.setDate(d.getDate()+(text.endsWith('amanha')?1:text.endsWith('ontem')?-1:0));
   return days[d.getDay()]+', '+pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()+'.';
 }
 return null;
}
function arrival(q){
 const m=/^(?:preciso sair|vou sair|saio|sai|o onibus sai|o trem sai) as (\d{1,2})(?:h(\d{2})?|:(\d{2}))[.,]? (?:e )?(?:a viagem |o trajeto )?(?:leva|dura|demora) (\d{1,3}) (minutos?|min|horas?)[.,]? (?:que horas|quando) (?:eu )?(?:chego|vou chegar)$/.exec(q);
 if(!m)return null;
 const h=+m[1],min=Number(m[2]||m[3]||0);
 if(h>23||min>59)return null;
 const total=h*60+min+Number(m[4])*(m[5].startsWith('hora')?60:1);
 const plus=Math.floor(total/1440);
 if(plus>1)return null;
 return pad(Math.floor(total/60)%24)+':'+pad(total%60)+(plus?' do dia seguinte.':'.');
}
module.exports={deviceTime,arrival};
