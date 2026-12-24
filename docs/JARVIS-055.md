# JARVIS 0.5.5 • Troca local

Na página inicial ou no topo de uma conversa, toque em JARVIS. Selecione um arquivo salvo ou toque em “Baixar Tucano 3”. Para importar um GGUF já disponível, abra “Gerenciar e importar GGUF” e use o botão +. Na instalação gerenciada, espere a verificação e toque no Tucano para ativá-lo. O download não ativa o modelo por conta própria. Para voltar, selecione o Gemma salvo. Se desejar isolar assuntos, abra uma conversa nova.

## Modelo e privacidade

Origem [Polygl0t, Tucano 3 0.5B Instruct](https://huggingface.co/Polygl0t/Tucano3-0.5B-Instruct-GGUF/tree/52dec4911720c35aab9e77b757c03d29e8b3ccb0), [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0). Os pesos são baixados separadamente. O aplicativo confere o SHA-256 da revisão fixada antes de mover o arquivo temporário para a pasta privada e registrá-lo. A solicitação de download não inclui mensagens. O funcionamento posterior com o arquivo local independe da conexão. Nenhuma senha ou chave do usuário é necessária. Saídas podem conter erros factuais.

No Moto G05, a versão gerenciada usa CPU, janela de 1024 tokens, lote e microlote de 128, memória mapeada, quatro threads ou duas se o usuário já selecionou duas. Os demais modelos mantêm os ajustes anteriores. O seletor evita a troca durante uma resposta ou teste. A ativação usa o controle de memória original e tenta restaurar o modelo local se a inicialização falhar.

## Como conferir

Execute `node --test scripts/*.test.cjs` para os testes puros, incluindo rede e armazenamento simulados. O trabalho Android verifica o APK e a interface no emulador. Verifique os arquivos de diagnóstico do download. Se a rede estiver indisponível, o teste sinaliza aviso e encerra antes do teste de inferência. Os resultados de CPU do ramo experiment/jarvis-pt-eval não representam a velocidade do aparelho.

No celular, preserve o Gemma, ative o Tucano e entre em modo avião. Use “Me sugira três atividades gratuitas para hoje” e depois “Como começo a segunda?”. Volte ao Gemma e compare em uma conversa nova. Confira o último modelo após reabrir o aplicativo. No Laboratório G05, compare cada arquivo sob as mesmas condições. Não combine arquivos ou versões diferentes em uma retomada.
