# JARVIS · Missão 3.1 · Relatório de engenharia
23/12/2026 · PocketPal G05 1.25.1-m3.1 (164) · ARM64 · validação física pendente

## Resultado

A base da Missão 2 permaneceu intacta. O [roteiro V3](JARVIS-V3.md) e o [protocolo no telefone](M3-protocolo.md) estão na branch experiment/jarvis-m3. Não houve integração na main. A Missão 4 não começou.

O filtro opcional trabalha no envio de texto local, preservando o histórico salvo. Agrupa turnos recentes por termos comuns e sinais de continuação ou mudança de assunto em português. Examina até 24 mensagens recentes para formar grupos. O limite de caracteres é aproximado. Conversas com ferramentas, imagens ou formatos incompatíveis mantêm o caminho original. O seletor não entende todas as referências indiretas.

O ensaio A/B intercala controle e filtro, com ordem reversível. A retomada usa arquivos concluídos por índice e confere a versão e o hash do GGUF. A geração interrompida reinicia no caso incompleto. A coleta Android usa Debug.getPss, RSS quando disponível e a memória disponível e total do sistema. A fila de atualização e o próximo quadro são indicadores da interface, separados do motor. Não medem a pintura efetiva.

## Evidências

- [APK ARM64 e regressão](https://github.com/kauanlindo44/pocketpal-ai/actions/runs/51454111967/job/159002697381) no commit 91780a4. Passaram 16 testes específicos em Node, 50 testes da tela e o trabalho de regressão completo. O compilador produziu o APK em 22 min 47 s. O pacote mantém a assinatura experimental de depuração da M2. Não é assinatura de distribuição pública.
- [Emulador Android API 34](https://github.com/kauanlindo44/pocketpal-ai/actions/runs/51454624465) em x86_64. O primeiro trabalho falhou ao buscar um plugin Gradle, deixando a execução original vermelha. A repetição isolada passou. A variante de captura abriu o painel diretamente, sem onboarding e sem carregar um GGUF. A leitura observada de 157,7 MiB pertence ao emulador. Não é resultado de inferência no Moto G05.
- SHA-256 do APK ARM64 verificado após extração: fe8d5332f88f781d80f2d47e922ce970a7dcc087f003190ad985ed8c9f72b757.

## O que falta

Os testes de software confirmaram que a pergunta sobre a padaria pode ser enviada sem o diálogo de Roblox e que o contexto é mantido na pergunta sobre o nome da loja. A resposta produzida pelo modelo ainda não foi validada na M3. O caso de matemática continua como controle. A calculadora pertence à Missão 5.

Executar a comparação de 14 respostas com 4 threads e 1.024 tokens no mesmo Gemma 3 1B IT Q4_K_M. Verificar separação de temas, continuidade, retomada e variação das leituras de memória. Repetir em ordem inversa antes de atribuir ganhos. A referência da M2 permanece provisória. O filtro vem desligado e pode ser desativado sem reinstalar o aplicativo.
