# Validação 3.2 no Moto G05

## O que a versão anterior mostrou

Nas duas rodadas equivalentes do Gemma 3 1B IT Q4_K_M, 4 threads e 1.024 tokens, a troca de assunto reduziu o tempo médio até o primeiro fragmento de 4,246 s para 2,295 s. O processamento do prompt caiu de 4,155 s para 2,230 s. Assim, 1,924 s dos 1,951 s de diferença ocorreram antes da geração. Nos casos longos com entrada idêntica (speed, clean, reset), a taxa agregada foi 7,04 tokens/s no controle e 6,87 com o filtro. A vantagem se inverteu entre as rodadas. A evidência favorece reduzir a entrada irrelevante. Não justifica alterar o motor ou a configuração global.

As 28 últimas amostras por resposta tinham PSS 40,0 a 72,9 MiB acima do RSS. A coleta anterior combinava APIs diferentes. Não identificar essa diferença como swap sem medição direta. A M3.2 usa Pss, Rss e SwapPss da mesma leitura em smaps_rollup. Se o sistema restringir a fonte, o modo android_total_pss identifica a leitura agregada e deixa RSS indisponível. Não comparar essas fontes como equivalentes.

## Procedimento

1. Exporte o JSON anterior, termine ou encerre eventuais rodadas da M3.1 e mantenha o GGUF. Instale como atualização do PocketPal G05. Se o Android recusar a atualização, preserve o aplicativo e informe a mensagem. Não importe o APK como modelo.
2. Abra o mesmo modelo, ative modo avião e faça uma pergunta no chat local somente de texto, sem ferramentas. Aguarde a resposta. Isso fornece uma amostra da fila da interface. O painel mostra as métricas da última conversa compatível. A exportação inclui até oito amostras numéricas da sessão no primeiro registro, sem transcrições do chat pessoal.
3. Com o celular frio e fora do carregador, acesse Benchmark → Laboratório G05. Use 4 threads e 1.024 tokens. Toque em Estabilidade. Não é preciso ativar o filtro no chat para comparar os modos.
4. Depois de seis respostas a pausa é intencional. Aguarde o fim da restauração do modelo. Para conferir persistência, feche o app nessa pausa, abra novamente e volte ao laboratório. Toque em Retomar rodada interrompida. Se necessário, recarregue o mesmo GGUF. Exporte o JSON depois das 12 respostas. A pausa valida a retomada entre casos. Uma geração interrompida é reiniciada.
5. Se faltar um índice ou houver falha de memória, preserve a exportação parcial. Não inicie uma matriz inteira. O filtro opcional vale para a sessão. Desligá-lo restaura o envio original do histórico. A versão anterior permanece na branch experiment/jarvis-m3. O Android pode recusar downgrade. Para reversão sem apagar dados, preferir recompilar a base anterior com versionCode maior e o mesmo certificado.

## Leitura da exportação

Selecionar schema 3, suite stability e versão 1.25.1-m3.2. Exigir mesmo run, sha256 e perfil, índices 0 a 11 únicos, sem invalid. Conferir resumedFrom=6 no segundo segmento de uma pausa planejada sem outras interrupções. Comparar somente pares completos.

- Índices 0, 1, 10 e 11 usam o mesmo texto, semente, temperatura, modelo e limite de saída. A ordem com e sem callback é invertida depois da pausa. Verificar se as respostas e contagens são equivalentes. Calcular a taxa de geração como soma de predicted_n dividida pela soma de predicted_ms em segundos. Em batch o TTFT é nulo por projeto. A diferença de callbacks não mede pintura de pixels. Não há amostragem de RAM durante a geração nesse protocolo.
- Os outros oito casos comparam quatro diálogos sintéticos de 7 ou 8 trocas, com e sem seleção. Revisar o retorno a um fato, a mudança para o Japão, a segunda fruta de uma lista e a data corrigida. Conferir a resposta completa mesmo se a comparação textual falhar. Não aceitar perda de contexto relevante para ganhar velocidade.
- firstDeltaMs mede da preparação final da solicitação até enfileirar a primeira atualização. queueMs mede até a atualização do estado. frameMs mede até o próximo callback de animação, não até a apresentação física. Ausência de amostra não significa zero.
- Verificar memory.after.source, sampleMs e comparable antes de interpretar RAM. O valor de memória disponível pertence ao sistema inteiro. As amostras não garantem capturar o pico.
