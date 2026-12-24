"""Synthetic single-threaded dialogue comparison. No device/private inputs."""
import subprocess, hashlib, json, gc
from llama_cpp import Llama
models=[
 ('gemma','ggml-org/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q4_K_M.gguf','8ccc5cd1f1b3602548715ae25a66ed73fd5dc68a210412eea643eb20eb75a135'),
 ('qwen','unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf','b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897')]
samples=[
 ['Tô cansado e hoje só queria conversar um pouco.'],
 ['Não entendi a diferença entre massa e peso.','Massa é a quantidade de matéria e peso é uma força.', 'Explica melhor, com um exemplo do dia a dia.'],
 ['Quero comer algo rápido.', 'Que tal um sanduíche de queijo?', 'Não tenho pão. Só tenho banana e aveia.'],
 ['Me ajuda a recusar um convite sem magoar a pessoa? Uma mensagem curta.'],
 ['Me dá três ideias de presente sem gastar dinheiro.'],
 ['Me sugere 3 hobbies baratos.', 'Ler, desenhar ou fazer caminhadas.', 'E o último, como começo?'],
 ['Estou treinando inglês.', 'Vamos praticar.', 'Como digo “estou com fome”? Só a tradução.'],
 ['Eu ia sair, mas começou a chover. Me sugere algo pra fazer em casa longe das telas.'],
 ['Meu cachorro se perdeu ontem.', 'Poxa, sinto muito. Você quer ajuda pra procurar?', 'Encontrei ele hoje!'],
 ['Como eu desligo isso?'],
 ['Meu celular tá travando. Antes de sugerir algo, me faça uma pergunta.'],
 ['Me ajuda a organizar a tarde? Preciso estudar e arrumar o quarto. Tenho uma hora no total.']]
prepared=json.loads(subprocess.check_output(['node','scripts/replay.cjs'],input=json.dumps(samples).encode()))
for name,url,digest in models:
 try:
  subprocess.run(['curl','--max-time','220','--retry','1','-fsSL','https://huggingface.co/'+url,'-o','model.gguf'],check=True)
  with open('model.gguf','rb') as f: assert hashlib.file_digest(f,'sha256').hexdigest()==digest
  model=Llama(model_path='model.gguf',n_ctx=1024,n_threads=3,n_batch=128,verbose=False)
  for style in [6,7]:
   for i,dialogue in enumerate(samples):
    if style==6:
     if prepared[i]['direct'] is not None:
      print('PTLOCAL',name,style,i,json.dumps(prepared[i]['direct'],ensure_ascii=False))
      continue
     turns=prepared[i]['dialogue'][:]
    else:
     # Contrast with minimal instructions to detect regressions.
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
