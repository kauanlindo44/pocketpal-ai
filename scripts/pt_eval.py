"""Paired CPU dialogue comparison, seed 42, four threads. No device/private inputs."""
import subprocess, hashlib, json, gc
import os, time, urllib.request, pathlib
models=[
 ('gemma','ggml-org/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q4_K_M.gguf','8ccc5cd1f1b3602548715ae25a66ed73fd5dc68a210412eea643eb20eb75a135'),
 ('tucano','Polygl0t/Tucano3-0.5B-Instruct-GGUF/resolve/52dec4911720c35aab9e77b757c03d29e8b3ccb0/models-0.5B-Q4_K_M.gguf','2a99303323772251ab02c33192047fb6be05c9073df1b0420c4e65f870e492ed')]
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
samples.extend([
 ['Olá, tudo bem?'],
 ['Quem foi Hitler?', 'Foi o ditador nazista da Alemanha.', 'Mudando de assunto, me indique três filmes de ação modernos sem relação com o tema anterior.'],
 ['Quais eram os nomes dos três filhos de Adolf Hitler?'],
 ['Quero uma receita de bolo.', 'Experimente uma de cenoura.', 'Corrigindo: eu quero só três sugestões de filmes de ação.'],
])
samples.extend([
 ['Diga apenas Oi'],
 ['Meu orçamento é 40 reais.','Para comprar o quê?', 'Um presente. Sem passar do valor, me dê duas ideias.'],
 ['Me explica pq o gelo flutua na água com um exemplo.'],
 ['Responda somente com sim ou não. A Lua é uma estrela?'],
 ['Escreva um convite de aniversário em duas frases. Não use emojis.'],
 ['Tenho arroz e ovo.','Faça um arroz com ovo.', 'Corrigindo, tô sem ovo. Tenho feijão. O que faço?'],
 ['Qual é a capital do Brasil? Responda apenas o nome.'],
 ['Me explica a diferença entre RAM e armazenamento usando uma comparação simples.']])
failures=[]
prepared=json.loads(subprocess.check_output(['node','scripts/replay.cjs'],input=json.dumps(samples).encode()))
for name,url,digest in models[1:]:
 try:
  subprocess.run(['curl','--max-time','220','--retry','1','-fsSL','https://huggingface.co/'+url,'-o','model.gguf'],check=True)
  with open('model.gguf','rb') as f: assert hashlib.file_digest(f,'sha256').hexdigest()==digest
  exe=next(pathlib.Path('bin-cpu').rglob('llama-server'))
  env=dict(os.environ,LD_LIBRARY_PATH=str(exe.parent.resolve()))
  url='http://127.0.0.1:8866'
  with open('llama.log','w') as log:
   p=subprocess.Popen([str(exe),'-m','model.gguf','-c','1024','-t','4','-b','128','-ub','128','-ngl','0','-np','1','--port','8866','--host','127.0.0.1','--jinja'],env=env,stdout=log,stderr=log)
   try:
    for _ in range(150):
     if p.poll() is not None: raise RuntimeError('model failed to load')
     try:
      with urllib.request.urlopen(url+'/health',timeout=2) as r:
       if r.status==200:break
     except OSError:pass
     time.sleep(.4)
    else:raise TimeoutError('model startup')
    for variant in ['old','new']:
     for i,dialogue in enumerate(samples):
      turns=prepared[i]['dialogue'][:]
      first=turns[0].split('\n\n',1)
      messages=[{'role':'system','content':first[0] if variant=='old' else prepared[i]['p']['prompt']}]
      turns[0]=first[-1]
      if variant=='new': turns[-1]=prepared[i]['p']['input']
      messages.extend({'role':'user' if j%2==0 else 'assistant','content':v} for j,v in enumerate(turns))
      payload=dict(model='local',messages=messages,max_tokens=160,temperature=0.7 if variant=="old" else prepared[i]["p"]["params"].get("temperature",0.7),top_p=.95,top_k=40,min_p=.05,seed=42,stream=False)
      req=urllib.request.Request(url+'/v1/chat/completions',data=json.dumps(payload).encode(),headers={'Content-Type':'application/json'})
      with urllib.request.urlopen(req,timeout=90) as response:
       result=json.load(response)
       choice=result['choices'][0]
       print('USAGE',variant,i,result.get('usage',{}))
      answer=choice['message']['content'].strip()
      print('PTRESULT',variant,i,choice['finish_reason'],json.dumps(answer,ensure_ascii=False))
      if not answer:failures.append((name,i))
   finally:
    p.terminate()
    try:p.wait(timeout=6)
    except subprocess.TimeoutExpired:p.kill();p.wait()
 except Exception as e:
  failures.append(name)
  print('MODEL_ERROR',name,repr(e))
  if hasattr(e,'read'): print(e.read()[:1000])
  if os.path.exists('llama.log'):print(open('llama.log').read()[-4500:])
if failures:raise RuntimeError(failures)
