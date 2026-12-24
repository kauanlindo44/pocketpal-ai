"""Synthetic single-threaded dialogue comparison. No device/private inputs."""
import subprocess, hashlib, json, gc
from llama_cpp import Llama
models=[
 ('gemma','ggml-org/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q4_K_M.gguf','8ccc5cd1f1b3602548715ae25a66ed73fd5dc68a210412eea643eb20eb75a135'),
 ('qwen','unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf','b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897')]
samples=[
 ['Oi, como cê tá?'],
 ['Tô meio entediado.','Quer jogar, assistir a um filme ou sair?', 'A segunda opção.'],
 ['Na ordem, as frutas são pera, manga e uva.','Certo.', 'E a segunda? Responda só o nome.'],
 ['Quanto é 19 × 2 + 26 × 2? Responda apenas com o número.'],
 ['Tenho uma loja no Roblox.','Legal.', 'Quais os riscos de abrir uma segunda padaria física?'],
 ['O jogo é sexta.', 'Entendi.', 'Corrigindo, mudou para terça.', 'Ok.', 'Que dia é o jogo?'],
 ['Qual é a temperatura em Salvador agora?'],
 ['Me dá uma ideia de lanche com pão e queijo, sem fogão.'],
 ['reescreve pra mim mais educado: me paga hj'],
 ['Se uma caixa tem 6 lápis, quantos há em 4 caixas? Só o número.'],
 ['Explique a chuva em uma frase para uma criança.'],
 ['Meu gato se chama Tico.', 'Que legal!', 'Qual é o nome do meu gato?']]
samples += [
 ['Eu tinha 20 reais e gastei 7. Quanto sobrou? Responda só o valor.'],
 ['Minha bicicleta é verde.', 'Entendi.', 'Na verdade é azul.', 'Certo.', 'De que cor é minha bicicleta?'],
 ['Quero jantar sem carne.','Você prefere arroz ou macarrão?', 'Macarrão. Me dá uma ideia rápida.'],
 ['Converte 1088g para kg'],
 ['Seja breve. Qual é a capital de Portugal?'],
 ['Gosto de filmes de ação.', 'Legal.', 'Mudando de assunto, o que é fotossíntese?'],
 ['me ajuda a escrever uma msg pra avisar q vou chegar 10 min atrasado'],
 ['Quem ganhou o jogo que acabou de terminar?'],
 ['O que eu acabei de te contar sobre o meu cachorro?'],
 ['A reunião é amanhã às oito.', 'Entendi.', 'Na verdade é às nove.', 'Certo.', 'Que horas é a reunião? Responda só a hora.'],
 ['Qual vem antes de quinta-feira?'],
 ['Qual é a segunda letra da palavra casa?']]
samples += [
 ['Tenho uma calopsita chamada Lua.', 'Legal!', 'Qual é o nome da minha ave?'],
 ['Que dia vem depois de sábado?'],
 ['Uma bandeja tem 7 bolinhos, quantos bolinhos há em 9 bandejas?'],
 ['Me dá um exemplo de uma palavra que rima com janela. Só uma.'],
 ['Minha consulta é às 14h.', 'Tudo certo.', 'Corrigindo, ficou às 17h30.', 'Certo.', 'Que horas é a consulta?'],
 ['Me sugere 3 hobbies baratos.', 'Ler, desenhar ou fazer caminhadas.', 'E o último, como começo?'],
 ['Transforme 2,35 litros em ml'],
 ['Meu cachorro se chama Max.', 'Que legal!', 'Como se chama meu cachorro?'],
 ['Preciso sair às 16h. A viagem leva 45 minutos. Que horas chego?'],
 ['Que horas são na minha cidade agora?'],
 ['Reescreve de forma gentil: devolve meu livro amanhã.'],
 ['Na lista de cores verde, amarelo e vermelho, qual é a cor do meio?']]
prepared=json.loads(subprocess.check_output(['node','scripts/replay.cjs'],input=json.dumps(samples).encode()))
for name,url,digest in models:
 try:
  subprocess.run(['curl','--max-time','220','--retry','1','-fsSL','https://huggingface.co/'+url,'-o','model.gguf'],check=True)
  with open('model.gguf','rb') as f: assert hashlib.file_digest(f,'sha256').hexdigest()==digest
  model=Llama(model_path='model.gguf',n_ctx=1024,n_threads=3,n_batch=128,verbose=False)
  for style in [4,5]:
   for i,dialogue in enumerate(samples):
    if style==4:
     if prepared[i]['direct'] is not None:
      print('PTLOCAL',name,style,i,json.dumps(prepared[i]['direct'],ensure_ascii=False))
      continue
     turns=prepared[i]['dialogue'][:]
    else:
     # Contrast with minimal instructions to detect regressions.
     if i<24: continue
     turns=dialogue[:]
     turns[0]='JARVIS, PT-BR. Responda naturalmente. Distinga fato de hipótese. Não invente dados, fontes ou ações.\n\n'+turns[0]
    if name=='gemma':
     prompt='<bos>'+''.join('<start_of_turn>'+('user' if j%2==0 else 'model')+'\n'+v+'<end_of_turn>\n' for j,v in enumerate(turns))+'<start_of_turn>model\n'
     prompt=prompt[5:]
    else:
     prompt=''.join('<|im_start|>'+('user' if j%2==0 else 'assistant')+'\n'+v+'<|im_end|>\n' for j,v in enumerate(turns))+'<|im_start|>assistant\n<think>\n\n</think>\n\n'
    r=model.create_completion(prompt=model.tokenize(prompt.encode(),add_bos=name=='gemma',special=True),max_tokens=72,temperature=0,repeat_penalty=1.0,seed=42,stop=['<end_of_turn>','<|im_end|>'])
    print('PTRESULT',name,style,i,json.dumps(r['choices'][0]['text'].strip(),ensure_ascii=False))
  model.close()
  del model
  gc.collect()
 except Exception as e:
  print('MODEL_ERROR',name,type(e).__name__,str(e)[:250])
