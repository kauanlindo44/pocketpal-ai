// MIT. Fictional text-only fixtures. Build the same input for both arms;
// scoring keys are never copied into a model request.
const fixtures = {
  returnFact: {
    pairs: [
      ['Minha bicicleta se chama Brisa.', 'Entendi.'],
      ['A cor dela é azul.', 'Certo, azul.'],
      ['Como germinar sementes de feijão?', 'Use algodão úmido.'],
      ['E quanto de água?', 'Evite encharcar.'],
      ['Como fazer chá de hortelã?', 'Use folhas em água quente.'],
      ['E por quanto tempo?', 'Cerca de cinco minutos.'],
      ['Qual é a capital do Chile?', 'Santiago.'],
      ['E do Peru?', 'Lima.'],
    ],
    question: 'Qual era o nome da minha bicicleta? Responda apenas o nome.',
    expected: 'Brisa',
  },
  newTopic: {
    pairs: [
      ['Meu romance é sobre uma viagem a Paris.', 'Ótimo cenário para o romance.'],
      ['A protagonista é a Clara.', 'Clara será a protagonista.'],
      ['Ela quer conhecer a Torre Eiffel.', 'Pode ir ao pôr do sol.'],
      ['Ela viaja com o irmão.', 'E como ele se chama?'],
      ['Ele se chama Hugo.', 'Certo.'],
      ['Eles vão de trem.', 'A estação pode ser o cenário inicial.'],
      ['E se perderem o bilhete?', 'Isso pode criar um conflito na viagem.'],
    ],
    question: 'Qual é a capital do Japão? Responda apenas a cidade.',
    expected: 'Tóquio',
    contamination: /\b(paris|clara|hugo|eiffel|romance|trem|bilhete)\b/,
  },
  followUp: {
    pairs: [
      ['Tenho dois gatos.', 'Quais são os nomes?'],
      ['O primeiro é Chico.', 'E o outro?'],
      ['O segundo é Léo.', 'Chico e Léo.'],
      ['Como preparar uma salada de frutas?', 'Escolha frutas frescas.'],
      ['Eu escolhi manga e pera.', 'Lave as frutas.'],
      ['Vou montar uma lista.', 'Qual é a ordem?'],
      ['Na ordem, as frutas são pera, manga e uva.', 'Entendido.'],
    ],
    question: 'E a segunda? Responda só o nome.',
    expected: 'manga',
  },
  correction: {
    pairs: [
      ['Minha oficina fica na rua Cedro.', 'Entendi.'],
      ['Ela abre no sábado.', 'Certo.'],
      ['Encomendei uma estante.', 'Qual é a data de entrega?'],
      ['A entrega ficou para sexta.', 'Entrega na sexta.'],
      ['Corrigindo, a entrega mudou para terça.', 'Data atualizada.'],
      ['Como limpar um teclado mecânico?', 'Desconecte o teclado.'],
      ['E depois?', 'Use uma escova macia.'],
    ],
    question: 'Em qual dia ficou a entrega da estante? Responda só o dia da semana.',
    expected: 'terça',
    alternatives: ['terça-feira', 'terça feira'],
  },
};
const ids = Object.keys(fixtures);
function messages(id) {
  const {pairs, question} = fixtures[id];
  return [
    ...pairs.flatMap(([user, assistant]) => [
      {role:'user', content:user}, {role:'assistant', content:assistant},
    ]),
    {role:'user', content:question},
  ];
}
function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .trim().replace(/[.!]+$/,'').trim();
}
function score(id, answer) {
  const {expected, alternatives = [], contamination} = fixtures[id];
  const text = normalize(answer);
  const exact = [expected, ...alternatives].some(key => normalize(key) === text);
  return {expected, exact, review:!exact,
    ...(contamination ? {topicFlag:contamination.test(text)} : {})};
}
module.exports = {ids, messages, score};
