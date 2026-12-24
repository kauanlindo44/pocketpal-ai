import React, {useEffect, useRef, useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {observer} from 'mobx-react';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as FS from '@dr.pogodin/react-native-fs';
import {modelStore as store} from '../store';
import {ModelOrigin} from '../utils/types';
const {localList, tucano, activate, install, isOfficial, busy} = require('./localModels');

const styles=StyleSheet.create({
  backdrop:{flex:1,backgroundColor:'#0009',justifyContent:'flex-end'},
  sheet:{backgroundColor:'#222326',borderTopLeftRadius:26,borderTopRightRadius:26,maxHeight:'87%'},
  title:{fontSize:23,fontWeight:'700',color:'#f9fafb',marginBottom:10},
  body:{fontSize:14,lineHeight:20,color:'#bdc4cc',marginBottom:12},
  option:{backgroundColor:'#303236',paddingHorizontal:16,paddingVertical:13,borderRadius:16,marginBottom:10,minHeight:52,justifyContent:'center'},
  label:{fontSize:16,fontWeight:'600',color:'#f6f8fa'},
  link:{minHeight:48,alignItems:'center',justifyContent:'center'},
  note:{fontSize:13,lineHeight:19,marginTop:5,color:'#c6cbd0'},
  accent:{color:'#77e6ef'},
});

export const ModelPicker=observer(function ModelPicker({close,manage}) {
  const safe=useSafeAreaInsets();
  const [status,setStatus]=useState('');
  const [failure,setFailure]=useState(false);
  const [phase,setPhase]=useState('');
  const task=useRef(null);
  const mounted=useRef(true);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{
      mounted.current=false;
      const t=task.current;
      if(t){t.cancelled=true;t.stop?.();}
    };
  },[]);
  const list=localList(store,ModelOrigin.REMOTE);
  const installed=list.some(m=>isOfficial(FS,m));
  const locked=!!phase || busy(store);
  const dismiss=()=>{if(!task.current) close();};
  async function run(model) {
    if(locked || task.current) return;
    const job={cancelled:false};
    task.current=job;
    setPhase(model?'activate':'download');
    setFailure(false);
    setStatus(model?'Ativando '+model.name+'…':'Preparando download…');
    try {
      if(model) {
        await activate(store,ModelOrigin.REMOTE,model.id);
        if(mounted.current) close();
      } else {
        await install(FS,store,job,s=>{if(mounted.current)setStatus(s);});
        if(mounted.current)setStatus('Download verificado. Toque no Tucano para ativar.');
      }
    } catch(error) {
      if(!mounted.current)return;
      setFailure(!job.cancelled);
      const reason=String(error?.message||'');
      setStatus(job.cancelled?'Download cancelado.':
        /^(Arquivo|Libere|Troca|Não foi possível ativar|Aguarde|Download incompleto)/.test(reason)
          ?reason:'Falha ao baixar. Confira a conexão ou importe o GGUF no gerenciador.');
    } finally {
      task.current=null;
      if(mounted.current)setPhase('');
    }
  }
  return <Modal visible transparent animationType="slide" onRequestClose={dismiss}>
    <View style={styles.backdrop}>
      <Pressable style={{flex:1}} accessibilityLabel="Fechar seletor" onPress={dismiss}/>
      <ScrollView style={styles.sheet} contentContainerStyle={{padding:20,paddingBottom:safe.bottom+15}}>
        <Text style={styles.title}>Modelo de conversa</Text>
        <Text style={styles.body}>Só um modelo fica ativo por vez. A troca mantém a conversa e os arquivos salvos.</Text>
        {!!status && <Text accessibilityLiveRegion="polite" style={[styles.body,{color:failure?'#ffafa8':'#77e6ef'}]}>{status}</Text>}
        {phase==='download' && <Pressable accessibilityRole="button" accessibilityLabel="Cancelar download" style={styles.link}
          onPress={()=>{const t=task.current;if(t){t.cancelled=true;t.stop?.();setStatus('Cancelando…');}}}>
          <Text style={styles.label}>Cancelar download</Text>
        </Pressable>}
        {list.map(m=>{
          const on=!!store.engine && store.activeModelId===m.id;
          return <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={(on?'Ativo: ':'Ativar ')+m.name}
            accessibilityState={{selected:on,disabled:locked}} disabled={locked} onPress={()=>run(m)}
            style={[styles.option,on&&{backgroundColor:'#163f41'}]}>
            <Text numberOfLines={2} style={[styles.label,on&&styles.accent]}>{m.name}</Text>
            <Text style={styles.note}>{on?'Ativo': 'Ativar'}{m.size>0?' · '+Math.round(m.size/1e6)+' MB':''}</Text>
          </Pressable>;
        })}
        {!installed && <Pressable accessibilityRole="button" accessibilityLabel="Baixar Tucano 3" disabled={locked}
          style={[styles.option,{opacity:locked?0.6:1}]} onPress={()=>run(null)}>
          <Text style={[styles.label,styles.accent]}>Baixar Tucano 3 · 309 MB</Text>
          <Text style={styles.note}>0.5B Instruct · Português · Q4_K_M. Experimental, pode errar fatos.</Text>
          <Text style={styles.note}>Polygl0t via Hugging Face · Apache 2.0. Use Wi-Fi para baixar. Depois, funciona offline.</Text>
        </Pressable>}
        <Pressable style={styles.link} disabled={!!phase} onPress={manage} accessibilityRole="button" accessibilityLabel="Gerenciar e importar">
          <Text style={styles.label}>Gerenciar e importar GGUF</Text>
        </Pressable>
        <Pressable style={styles.link} disabled={!!phase} onPress={dismiss} accessibilityRole="button" accessibilityLabel="Voltar aos chats">
          <Text style={styles.body}>Voltar</Text>
        </Pressable>
      </ScrollView>
    </View>
  </Modal>;
});
