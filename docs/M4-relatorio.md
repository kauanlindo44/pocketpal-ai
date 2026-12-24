# JARVIS 0.4.1-m4 · 24/12/2026

Versão experimental Android 4001, br.com.jh.jarvis, ramo experiment/jarvis-m4. Mantém o laboratório e a licença MIT. A instalação independente não migra dados nem modelos do PocketPal.

## Evidências

- [Compilação 746c5eb](https://github.com/kauanlindo44/pocketpal-ai/actions/runs/51509872651). ARM64 e x86_64 aprovados, incluindo testes Node e BenchmarkScreen, certificado de teste, pacote, bundle e bibliotecas llama. O fluxo geral ficou vermelho porque a regressão exigia os nomes de ícone antigos. Só o teste e seu fluxo de diagnóstico mudaram depois da compilação.
- [Regressão corrigida](https://github.com/kauanlindo44/pocketpal-ai/actions/runs/51511464431). 476 suítes aprovadas, 10.849 testes passaram, 2 pulados. O teste confere os dois formatos de ícone JARVIS.
- Emulador Android API 34, 720 × 1600, Wi-Fi e dados desativados. Instalou, abriu a tela inicial, abriu e cancelou a edição do nome, abriu conversa, reiniciou mantendo a frase e abriu Modelos. Sem GGUF. A tela de conversa vazia ainda traz a ilustração herdada.
- SHA-256 do APK ARM64 conferido após extração `127ce923b275576cfd01c12c0edbc99b815116f8a658106165200fd70c8be482`.

## Teste no Moto G05

1. Abra o APK pelo Android. Mantenha a M3.2 instalada para voltar a ela. Use apenas builds de procedência conhecida. A chave pública de desenvolvimento usada para assinar testes não garante autoria. Antes da distribuição definitiva, adotar chave privada protegida e planejar reinstalação com exportação prévia.
2. Na tela inicial toque na saudação, salve o nome, reabra e confira. A frase original muda por dia local em um ciclo de 31. Verifique no dia seguinte.
3. Em Escolher modelo, use + para importar o GGUF Gemma 3 1B IT Q4_K_M já baixado. Carregue, use 4 threads e 1024 tokens como referência e ative modo avião. Pergunte “O que é uma órbita?”, “E uma elíptica?” e “Mudando de assunto, quanto é 19 × 2 + 26 × 2?”. Confira continuidade, mudança de assunto e resposta 90.
4. Confira histórico, teclado e núcleo ao gerar. Compare o laboratório com M3.2 sob as mesmas condições. Envie captura e JSON sem dados pessoais. Para voltar, abra M3.2. Exporte conversas antes de remover o JARVIS.

Sem medição nova no aparelho. Arte estática com animação sobreposta. Pesquisa, aprendizado e verificação futuros não são simulados. Pendem validação física, revisão das telas herdadas e assinatura definitiva. Missão 5 não iniciada.
