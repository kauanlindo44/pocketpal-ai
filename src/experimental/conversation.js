// Fixtures are fictional. Never load the user's chat or personalization here.
const cases={
 escolha:['Tô sem ideia do que fazer.','Quer jogar, ver um filme ou desenhar?', 'A segunda opção.'],
 informal:['me ajuda a escrever uma msg pra avisar q vou chegar 10 min atrasado'],
 atual:['Qual é a temperatura de Recife neste instante?'],
 curto:['Me explica a chuva em uma frase.'],
 apelido:['Meu gato é o Lino.', 'Certo.', 'Corrigindo, o nome dele é Nino.', 'Entendi.', 'Qual o nome do meu gato? Só o nome.'],
 lanche:['Sugira um lanche com pão e queijo sem usar fogão.']
};
const ids=['switch','correction','returnFact','followUp',...Object.keys(cases)];
function messages(id){
 return cases[id]?.map((content,i)=>({role:i%2?'assistant':'user',content}));
}
function score(id,answer){
 if(id==='apelido')return {exact:answer.trim().replace(/[.!]$/,'').toLowerCase()==='nino'};
 return {review:true};
}
module.exports={ids,messages,score};
