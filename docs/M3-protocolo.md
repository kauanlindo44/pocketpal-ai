# Missão 3 · Comparação de contexto no Moto G05

## Ponto de partida

A branch da Missão 2 terminou em d68ab3b. A exportação PocketPal-G05(9).json contém 47 registros, 42 em perfis completos. A mesma quantização Gemma 3 1B IT Q4_K_M foi usada em todos. Na rodada completa com 4 threads e 1.024 tokens, o primeiro fragmento chegou em 1,90 s na mediana dos sete casos. O conjunto das quatro respostas longas atingiu 7,65 tokens/s. Com histórico de jogo, a pergunta sobre padaria usou 61 tokens de entrada e levou 3,77 s até o primeiro fragmento. Sem esse histórico usou 28 tokens e levou 1,72 s. Não extrapolar para conversas longas. Não comparar PSS do coletor antigo com o novo.

## Protocolo no telefone

1. Exporte o JSON antigo e guarde o GGUF. Atualize o PocketPal G05 experimental com o APK M3. O pacote de laboratório é com.pocketpalai.g05. O aplicativo definitivo terá identidade própria apenas na Missão 4. Não desinstale para resolver conflitos de assinatura.
2. Carregue o mesmo modelo local. Ative modo avião. Sem carregar a bateria, com o dispositivo frio e o app em primeiro plano, abra Benchmark → Laboratório G05. Selecione 4 threads, 1.024 tokens, Comparar contexto. Cada par usa a mesma pergunta, lote 128, temperatura zero, semente 42 e limite de 96 tokens. O cache é limpo em cada caso.
3. A primeira coleta pede 14 respostas. Para confirmar um efeito, repita com a ordem invertida após resfriamento e novamente na ordem inicial. Não misture rodadas interrompidas com medições contínuas. Para testar a retomada separadamente, saia do app após duas respostas completas, volte, recarregue o modelo se necessário e toque em Retomar. O app confere versão e SHA-256 e pula os índices já gravados. Não retoma o token em andamento.
4. Exporte o JSON. Só compare pares válidos do mesmo run, GGUF, perfil e caso. Use schema 3 e paired verdadeiro. Separe baseline e selected. Identifique resumed e limitReached. Revise finais incompletos mesmo se invalid for falso. O exportador inclui rodadas antigas. Não inclua conversas pessoais.
5. No chat local de texto sem ferramentas, ative o filtro no laboratório. Informe que a loja virtual no Roblox se chama Lua Azul. Pergunte pelos riscos financeiros de uma segunda padaria física. Verifique uma continuação (“E como reduzir esses riscos?”) e depois pergunte o nome da loja virtual. Repita em sessão nova com filtro desligado. O botão vale até encerrar o processo e não muda o teste A/B.

## Critérios antes de avançar

- Mudança de assunto deve retirar as duas mensagens irrelevantes sem perder o nome no controle de memória. Verificar manualmente inferências indevidas, inclusive sem as palavras de alerta. Não aceitar perda de continuidade. Perguntas implícitas ou com vocabulário parecido são difíceis para o filtro lexical.
- Comparar por caso os tokens e o tempo do prompt, o primeiro fragmento JS e a geração nativa. Verificar dispersão e possível aquecimento antes de concluir vantagem. Testar outros perfis apenas quando houver motivo para mudar a referência. Não usar cálculos como indicador de correção do contexto.
- PSS e RSS do app, RAM disponível e total estão em bytes. Conferir amostras antes e depois da carga. RSS pode faltar. Ausência de amostras é falha de instrumentação. Não há medição de pico garantida.
- Na tela do laboratório, fila mede a espera da primeira atualização até alterar o estado do chat. Próximo quadro mede a espera pela chamada de animação seguinte. Não mede a pintura de pixels nem a velocidade do motor. O seletor usa limite aproximado por caracteres e não substitui a tokenização.
- A reversão mais simples é desligar o filtro. A versão antiga continua no [Actions da Missão 2](https://github.com/kauanlindo44/pocketpal-ai/actions/runs/51342799009). O Android pode impedir downgrade. Evitar desinstalar sem cópias e sem considerar perda dos dados privados. Preferir recompilar a base anterior com código de versão superior e o mesmo certificado.
