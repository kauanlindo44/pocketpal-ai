// Original texts. No model, network or personal data required.
const quotes=[
'Dominar o mundo é fácil. Difícil é dominar a si mesmo.',
'Inventamos o relógio. Desde então, ele nos dá ordens.',
'A primeira versão de uma ideia só precisa sobreviver ao primeiro teste.',
'Se o plano é dominar o mundo, sugiro começar pela mesa de trabalho.',
'Uma boa pergunta economiza uma tarde de cálculos.',
'Às vezes, o melhor uso da memória é lembrar de perguntar de novo.',
'Você pode mudar de ideia sem pedir licença à versão anterior de si mesmo.',
'A luz de uma estrela também é uma notícia antiga.',
'Se todos concordaram depressa, talvez falte alguém na sala.',
'Os humanos inventaram o despertador e, logo depois, a função soneca.',
'Existe uma forma de coragem que começa com “eu estava errado”.',
'O futuro costuma chegar disfarçado de tarefa pequena.',
'Uma pausa de cinco minutos ainda é mais rápida que refazer tudo.',
'O que você tentaria hoje se ninguém fosse dar uma nota?',
'Do espaço, nossas fronteiras são difíceis de explicar.',
'A curiosidade não precisa de uma ocasião especial.',
'Um protótipo responde perguntas que um desenho ainda não sabe fazer.',
'Dar atenção a alguém é emprestar um pedaço do seu tempo.',
'Se a solução exige um manual maior que o problema, vamos tentar de novo.',
'O que você aprendeu hoje que teria ajudado ontem?',
'O universo levou bilhões de anos para produzir alguém capaz de perguntar por quê.',
'Ter a última palavra é bem menos útil que fazer a próxima pergunta.',
'A gravidade funciona até nos dias em que ninguém acredita nela.',
'Uma hipótese elegante também precisa passar pelo laboratório.',
'Um mapa perfeito de ontem ainda pode levar você ao lugar errado.',
'Nenhuma máquina sabe, por conta própria, o que vale a pena construir.',
'Se o café esfriou, pelo menos sabemos que a termodinâmica está em dia.',
'Ouvir uma resposta inteira exige mais disciplina que formular uma pergunta.',
'A distância até a Lua já foi medida. A distância até um pedido de desculpas varia.',
'Eu posso contar os segundos. Você escolhe o que fazer com eles.',
'Até uma órbita estável precisa de velocidade.'
];
function daily(d,first) {
 const day=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
 const hour=d.getHours();
 return {day, greeting:hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite',
 quote:quotes[((day-first)%quotes.length+quotes.length)%quotes.length]};
}
function state({status,loading,streaming,ready,error,tool=''}) {
 if(error || status==='error'||status==='failed')return 'Erro';
 if(loading)return 'Carregando modelo';
 if(status==='executing_tool'){
  if(/search|busca|read_url/.test(tool))return 'Pesquisando';
  if(/verify|verific/.test(tool))return 'Verificando';
  if(/learn|aprend/.test(tool))return 'Aprendendo';
  return 'Usando ferramenta';
 }
 if(status==='streaming_text'||streaming)return 'Respondendo';
 if(status==='prefill'||status==='generating_tool_call')return 'Processando';
 return ready?'Pronto':'Escolher modelo';
}
module.exports={quotes,daily,state};
