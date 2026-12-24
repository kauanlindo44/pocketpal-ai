import React, {useState, useRef, useEffect} from 'react';
import {AppState, TurboModuleRegistry, Modal, ScrollView, View, Alert} from 'react-native';
import {Button, Text, Surface} from 'react-native-paper';
import {initLlama} from 'llama.rn';
import Device from 'react-native-device-info';
import * as FS from '@dr.pogodin/react-native-fs';
import Share from 'react-native-share';
import {modelStore as store} from '../store';
import {ModelOrigin} from '../utils/types';
import Storage from '@react-native-async-storage/async-storage';
const b = require('./g05');
const stream = require('./stream');
const stability = require('./stability');
const protocol = require('./protocol');
const checkpoint = 'g05.m3.pending';
const memory = TurboModuleRegistry.get('G05Memory');
const folder = FS.DocumentDirectoryPath + '/g05-results';
const now = () => performance.now();
const fmt = n => Number.isFinite(n) ? n.toFixed(1) : '—';
const pss = async () => {
  try {
    const sample = await memory?.sample();
    return stability.memorySample(sample);
  } catch { return null; }
};
async function save(record) {
  const path = folder + '/' + record.run + '-' + record.index + '.json';
  await FS.writeFile(path+'.tmp', JSON.stringify(record),'utf8');
  await FS.moveFile(path+'.tmp',path);
}
async function share() {
  try {
    if (!(await FS.exists(folder))) throw Error('Ainda não há resultados.');
    const rows = (await FS.readDir(folder)).filter(f=>f.name.endsWith('.json'));
    if (!rows.length) throw Error('Ainda não há resultados.');
    const results=[];
    for (const row of rows.sort((a,c)=>a.name.localeCompare(c.name))) {
      results.push(JSON.parse(await FS.readFile(row.path,'utf8')));
    }
    const path = FS.CachesDirectoryPath+'/PocketPal-G05.json';
    await FS.writeFile(path,JSON.stringify(results,null,2),'utf8');
    await Share.open({url:'file://'+path,type:'application/json',failOnCancel:false});
  } catch (e) { Alert.alert('Exportação',String(e)); }
}
export default function G05({disabled}) {
  const [open,setOpen]=useState(false);
  const [live,setLive]=useState(null);
  useEffect(()=>{if(open) pss().then(setLive);},[open]);
  const [ready,setReady]=useState(false);
  const [pending,setPending]=useState(null);
  const [filter,setFilter]=useState(stream.enabled());
  const [reverse,setReverse]=useState(false);
  const chat=stream.read();
  const [busy,setBusy]=useState(false);
  const [cpu,setCpu]=useState(4);
  const [windowSize,setWindow]=useState(1024);
  const [status,setStatus]=useState('Ative um modelo local antes do teste. Use o mesmo modelo ao retomar.');
  const [rows,setRows]=useState([]);
  const lock=useRef(false);
  const cancel=useRef(false);
  const current=useRef(null);
  const stop=()=>{
    cancel.current=true;
    current.current?.stopCompletion().catch(()=>{});
  };
  useEffect(()=>{
    Storage.getItem(checkpoint).then(raw=>{if(raw && !lock.current)setPending(JSON.parse(raw));}).catch(()=>setStatus('Não foi possível ler a rodada pendente.')).finally(()=>setReady(true));
    const listener=AppState.addEventListener('change',s=>{
      if (s!=='active' && lock.current) stop();
    });
    return ()=>{listener.remove();stop();};
  },[]);
  async function run(matrix,paired=false,resume=false,suite="original") {
    if(lock.current || !ready) return;
    if(pending && !resume) {
      Alert.alert('Rodada interrompida','Retome a rodada ou encerre a pendência. As respostas já salvas serão mantidas.',[
        {text:'Voltar'},{text:'Encerrar pendência',onPress:async()=>{await Storage.removeItem(checkpoint);setPending(null);}}]);
      return;
    }
    const model=resume ? store.availableModels.find(m=>m.id===pending?.modelId) || store.activeModel : store.activeModel;
    if(!model || model.origin===ModelOrigin.REMOTE || (!resume && !store.context) ||
       store.benchmarkActive || store.isStreaming || store.isContextLoading || disabled){
      setStatus('Selecione um GGUF local e espere o carregamento ou a geração terminar.');
      return;
    }
    lock.current=true;
    cancel.current=false;
    setBusy(true);setRows([]);
    let owned=false;
    const check=()=>{if(cancel.current) throw Error('Teste interrompido');};
    try {
      const grid=resume ? pending.grid : b.plan(cpu,windowSize,matrix);
      const path=await store.getModelFullPath(model);
      const meta=resume ? {...pending} : {schema:3, suite,modelId:model.id,paired,reverse, run:Date.now(), model:model.name, file:path.split('/').pop(),
        oid:model.hfModelFile?.oid, device:Device.getModel(), android:Device.getSystemVersion(),
        version:Device.getVersion(), totalRamBytes:await Device.getTotalMemory(),
        seed:42, temperature:0, maxTokens:96, grid};
      await FS.mkdir(folder);
      check();
      if(store.benchmarkActive || store.isStreaming || (!resume && store.activeModelId!==model.id))
        throw Error('Modelo ocupado ou alterado.');
      owned=true;
      await store.enterBenchmarkMode();
      setStatus('Verificando o GGUF uma vez…');
      check();
      const hash=await FS.hash(path,'sha256');
      if(resume && (!protocol.compatible(meta,hash) || meta.version!==Device.getVersion()))
        throw Error('Retome com o mesmo GGUF e versão do aplicativo.');
      meta.sha256=hash;
      await Storage.setItem(checkpoint,JSON.stringify(meta));
      setPending(meta);
      const all=stability.tasks(meta);
      const todo=await stability.remaining(meta,(await FS.readDir(folder)).map(f=>f.name),
        name=>FS.readFile(folder+'/'+name,'utf8'));
      const resumedFrom=all.length-todo.length;
      const segment=Date.now();
      const uiSamples=stream.snapshot();
      for (const [t,n] of grid) {
        const cell=todo.filter(task=>task.t===t && task.n===n);
        if (!cell.length) continue;
        check();
        const settings={n_ctx:n,n_threads:t,n_batch:128,n_ubatch:128,
          n_gpu_layers:0,no_gpu_devices:true,use_mmap:true};
        setStatus('Carregando CPU '+t+' · contexto '+n);
        const before=await pss();
        const start=now();
        const ctx=await initLlama({model:path,...settings});
        current.current=ctx;
        try {
          const loadMs=now()-start;
          const loaded=await pss();
          for (const {id,mode,index} of cell) {
            check();
            await ctx.clearCache(true);
            check();
            setStatus((index+1)+'/'+all.length+' · '+stability.label(mode)+' · '+id+' · '+t+' threads · '+n);
            let sample=null;
            const r=await b.measure(ctx,id,t,now,()=>{if(meta.suite!=='stability')sample=pss();},mode,n);
            check();
            const ram={before,loaded,first:await sample,after:await pss()};
            const {modelId:privateModelId,...exportMeta}=meta;
            const record={...exportMeta,index,settings,loadMs,resumed:resume,resumedFrom,segment,
              measuredAt:Date.now(),uiSamples:index===0?uiSamples:undefined,
              description:ctx.model.desc, memory:ram,appPssBytes:{
                before:before?.pssBytes??null,loaded:loaded?.pssBytes??null,
                first:ram.first?.pssBytes??null,after:ram.after?.pssBytes??null},...r};
            await save(record);
            setRows(old=>[record,...old]);
            // Exercise the same checkpoint path as an interrupted matrix, without
            // interrupting a generation or invalidating either speed pair.
            if(meta.suite==='stability' && index===5 && !resume) {
              setStatus('6 de 12 salvas. Toque em Retomar para testar a recuperação.');
              return;
            }
          }
        } finally {
          current.current=null;
          await ctx.release();
        }
      }
      await Storage.removeItem(checkpoint);setPending(null);
      setStatus('Concluído. Resultados salvos no aparelho.');
    } catch(e) {setStatus(cancel.current?'Interrompido. Se necessário, carregue o modelo novamente e toque em Retomar.':String(e));}
    finally {
      try {
        if(owned) {
          store.exitBenchmarkMode();
          if(AppState.currentState==='active' && !store.activeModel)
            await store.selectModel(model);
        }
      } catch {setStatus(s=>s+' Recarregue o modelo no seletor.');}
      finally {lock.current=false;setBusy(false);}
    }
  }
  const close=()=>{if(!lock.current)setOpen(false);};
  return <>
    <Button disabled={disabled} onPress={()=>setOpen(true)}>Laboratório G05 · offline</Button>
    <Modal visible={open} onRequestClose={close} animationType="slide">
      <Surface style={{flex:1,padding:18,paddingVertical:40}}>
        <Button onPress={close} disabled={busy}>Voltar ao benchmark</Button>
        <ScrollView>
        <Text variant="titleLarge">G05 · Conversa e desempenho</Text>
        {live && <Text>PSS atual · {fmt(live.pssBytes/1048576)} MiB no app ao abrir</Text>}
        {live && <Text>{live.comparable?'RSS '+fmt(live.rssBytes/1048576)+' MiB · leitura conjunta':'PSS do Android · RSS indisponível'}</Text>}
        <Text>{store.activeModel?.name || 'GGUF local'} · CPU</Text>
        <View style={{flexDirection:'row'}}>
          {b.threads.map(v=><Button key={v} disabled={busy} mode={cpu===v?'contained':'outlined'} onPress={()=>setCpu(v)}>{v} threads</Button>)}
        </View>
        <View style={{flexDirection:'row'}}>
          {b.windows.map(v=><Button key={v} disabled={busy} mode={windowSize===v?'contained':'outlined'} onPress={()=>setWindow(v)}>{v} tokens</Button>)}
        </View>
        {busy ? <Button mode="contained" onPress={stop}>Parar</Button> : <>
          {pending && <Button mode="contained" onPress={()=>run(false,false,true)}>Retomar rodada interrompida</Button>}
          {!pending && <Button mode="contained" disabled={!ready} onPress={()=>run(false,true,false,'conversation')}>Conversa · 20 respostas</Button>}
          <Text>Dez situações fictícias com e sem ajuda de contexto. Apenas o modelo, sem calculadora ou dados pessoais. Confira as respostas abertas.</Text>
          {!pending && <Button mode="contained" disabled={!ready} onPress={()=>run(false,true,false,'stability')}>Estabilidade · 12 respostas</Button>}
          <Text>O teste de estabilidade pausa após 6 respostas para conferir a retomada.</Text>
          <Button onPress={()=>run(false,true)}>Comparar contexto · 14 respostas</Button>
          <Button onPress={()=>setReverse(!reverse)}>Ordem A/B · {reverse?'filtro primeiro':'controle primeiro'}</Button>
          <Button onPress={()=>run(false)}>Testar perfil · 7 respostas</Button>
          <Button onPress={()=>run(true)}>Matriz completa · 42 respostas</Button>
          <Button onPress={share}>Exportar todos os resultados em JSON</Button>
        </>}
        <Text>{status}</Text>
        <View style={{marginVertical:12,padding:12,borderRadius:14,borderWidth:1,borderColor:'#7798a5'}}>
          <Text variant="titleMedium">Conversa local · nesta sessão</Text>
          <Text>O filtro reduz o histórico enviado ao modelo. O teste A/B compara os dois modos automaticamente.</Text>
          <Button disabled={busy} mode="outlined" onPress={()=>{stream.set(!filter);setFilter(!filter);}}>Filtro no chat · {filter?'ligado':'desligado'}</Button>
          {chat && <Text>Último chat de texto · {chat.kept}/{chat.input} mensagens anteriores · seleção {fmt(chat.selectionMs)} ms · até a fila {fmt(chat.firstDeltaMs)} ms · fila {fmt(chat.queueMs)} ms · próximo quadro {fmt(chat.frameMs)} ms</Text>}
        </View>
          {rows.map(r=><View key={r.index} style={{marginVertical:10}}>
            <Text variant="titleMedium">{r.settings.n_threads} × {r.settings.n_ctx} · {r.id} · {stability.label(r.mode)}</Text>
            <Text>{r.streaming?'1º token '+fmt(r.ttftMs)+' ms':'Sem fluxo parcial'} · {fmt(r.decodeTokensPerSec)} tok/s</Text>
            <Text>Total {fmt(r.completionMs)} ms · {r.chunks} fragmentos</Text>
            <Text>Histórico {fmt(r.historyAssemblyMs)} ms · prompt {fmt(r.promptMs)} ms</Text>
            <Text>PSS final {fmt(r.appPssBytes.after ? r.appPssBytes.after/1048576 : null)} MiB · RAM total {fmt(r.totalRamBytes/1048576)} MiB</Text>
            <Text>{r.invalid?'Inválido':r.review?(r.topicFlag?'Revisar menção ao tema anterior':'Revisar resposta'):r.exact===undefined?'Velocidade':r.exact?'Acerto':'Divergente'}</Text>
            <Text>Histórico enviado {r.historyTurns}/{r.originalHistoryTurns} · RSS {fmt(r.memory.after?.rssBytes ? r.memory.after.rssBytes/1048576 : null)} MiB</Text>
            {r.limitReached && <Text>Próximo do limite de saída. Confira se a resposta terminou.</Text>}
            <Text selectable>{r.answer}</Text>
          </View>)}
        </ScrollView>
      </Surface>
    </Modal>
  </>;
}
