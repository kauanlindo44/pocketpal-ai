# JARVIS · Missão 3.2 · Estabilização
PocketPal G05 1.25.1-m3.2 (165) · branch experiment/jarvis-m3-2 · [compilação e testes](https://github.com/kauanlindo44/pocketpal-ai/actions/runs/51461932618)

## Entrega

O commit e76c6bc amplia a seleção de contexto por coincidência de termos entre grupos e preserva um turno do usuário relevante quando o orçamento aproximado é excedido. A seleção continua opcional no chat. As quatro conversas de controle têm de 14 a 16 mensagens anteriores. O seletor reteve 4 de 16 ao voltar a um fato, 0 de 14 ao trocar de assunto, 8 de 14 na continuação e 10 de 14 para recuperar uma correção. São contagens de entrada verificadas localmente. A qualidade das respostas depende do teste no aparelho.

O laboratório registra a origem da memória, duração da coleta e disponibilidade do RSS. O novo ensaio mede geração com e sem callbacks parciais, em ordem invertida nos dois segmentos. A fila do chat fica vinculada à mensagem correta. A retomada confere arquivos concluídos, modelo e parâmetros antes de avançar.

## Evidências

- 28 testes Node aprovados, inclusive retomada com arquivos reais em diretório temporário. 50 testes de tela passaram e o trabalho completo de regressão com cobertura terminou com sucesso.
- APK ARM64 verificado pelo Actions. Certificado de teste igual ao da M3.1. SHA-256 verificado após extração: 5b9f68478c12c4c501bd9a48178b66cf1da1083c144857889b0eb2e1c232d101.
- O emulador Android API 34 x86_64 abriu diretamente o painel, sem GGUF. A automação ligou o filtro e verificou o texto da interface. Leitura conjunta de PSS 135,7 MiB e RSS 255,9 MiB apenas no emulador.
- [APK no GitHub](https://github.com/kauanlindo44/pocketpal-ai/actions/runs/51461932618/artifacts/17717389777) e [capturas originais](https://github.com/kauanlindo44/pocketpal-ai/actions/runs/51461932618/artifacts/17719941706).

## Pendências

Validar no Moto G05 o desempenho, o retorno após fechar o processo, a coleta com o modelo carregado e a continuidade do diálogo. O filtro lexical pode confundir sinônimos e referências implícitas. Nenhuma aceleração geral foi comprovada. A Missão 4 permanece pendente. Consulte o [protocolo e reversão](M32-protocolo.md).
