import React,{useState,useEffect,useRef} from 'react';
import {View,Text,Pressable,TextInput,Animated,AppState,AccessibilityInfo,
  useWindowDimensions,ScrollView,Keyboard,StyleSheet,Modal,StatusBar} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation,useIsFocused} from '@react-navigation/native';
import {observer} from 'mobx-react';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import LinearGradient from 'react-native-linear-gradient';
import Storage from '@react-native-async-storage/async-storage';
import {chatSessionStore as chat,modelStore as model} from '../store';
import {ROUTES} from '../utils/navigationConstants';
import {ModelOrigin} from '../utils/types';
import {ModelPicker} from './ModelPicker';
import {RadarPanel} from './RadarPanel';
import native from '../specs/NativeG05Memory';
const {daily,state}=require('./daily');
const {savedLocal,prepare}=require('./resume');
const cyan='#4ae9ff', night='#171717', white='#f2f7fc', art=require('./core.webp');
function useActivity(){
 const [active,set]=useState(AppState.currentState!=='background');
 const focused=useIsFocused();
 useEffect(()=>{const sub=AppState.addEventListener('change',s=>set(s==='active'));return ()=>sub.remove();},[]);
 return active && focused;
}
function useSignal(){
 const [network,setNetwork]=useState('');
 const active=useActivity();
 useEffect(()=>{
  if(!active)return;
  let mounted=true;
  const refresh=()=>native?.internetAvailable?.().then(v=>{if(mounted)setNetwork(v?'Online':'Offline');}).catch(()=>{});
  refresh();
  const timer=setInterval(refresh,15000);
  return ()=>{mounted=false;clearInterval(timer);};
 },[active]);
 const agent=chat.agentUiState;
 const label=state({status:agent.status,tool:agent.pendingTalentNames?.join(' '),streaming:model.isStreaming,
   ready:!!model.engine,loading:model.isContextLoading,error:model.modelLoadError});
 return {label,active,network};
}
function Core({size,label,active,mini=false,network}){
 const pulse=useRef(new Animated.Value(0)).current;
 const [reduce,setReduce]=useState(true);
 useEffect(()=>{
  AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(()=>{});
  const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduce);
  return ()=>sub.remove();
 },[]);
 const duration=({'Processando':650,'Respondendo':410,'Carregando modelo':880,'Pesquisando':500,'Verificando':740,'Aprendendo':1150})[label]||2400;
 useEffect(()=>{
  if(!active||reduce||label==='Erro')return;
  const step=v=>Animated.timing(pulse,{toValue:v,duration,useNativeDriver:true,isInteraction:false});
  const anim=Animated.loop(Animated.sequence([step(1),step(0)]));
  anim.start();return ()=>{anim.stop();pulse.setValue(0);};
 },[active,reduce,duration,label,pulse]);
 const tint=label==='Erro'?'#ff7865':network==='Offline'?'#ffc779':cyan;
 const w=mini?size:size*.61;
 return <View pointerEvents="none" style={{width:size,height:size,overflow:'hidden',borderRadius:mini?size:0}}>
   <Animated.Image source={art} fadeDuration={180} resizeMode="cover" style={{width:size,height:size,transform:[{scale:mini?1.52:1},{translateY:mini?size*.1:0}]}}/>
   <Animated.View style={{position:'absolute',left:(size-w)/2,top:size*(mini ? .5 : .399)-w/2,width:w,height:w,
     borderRadius:w/2,borderColor:tint,borderWidth:mini?1.5:1,borderLeftColor:'transparent',borderBottomColor:'transparent',
     opacity:pulse.interpolate({inputRange:[0,1],outputRange:[.35,.96]}),
     transform:[{rotate:pulse.interpolate({inputRange:[0,1],outputRange:['-40deg','105deg']})},
       {scale:pulse.interpolate({inputRange:[0,1],outputRange:[.94,1.07]})}]}}/>
   {!mini&&<LinearGradient colors={[night,'transparent','transparent',night]} locations={[0,.14,.76,1]} style={StyleSheet.absoluteFill}/>}
 </View>;
}
export const Compact=observer(function Compact(){
 const sig=useSignal(),nav=useNavigation();
 const local=savedLocal(model,ModelOrigin.REMOTE);
 const [picker,setPicker]=useState(false);
 return <><Pressable onPress={()=>setPicker(true)} accessibilityLabel="Trocar modelo" accessibilityRole="button" style={{flex:1,flexDirection:'row',alignItems:'center'}}>
   <Core size={34} {...sig} mini/>
   <View style={{marginLeft:9,flex:1}}>
    <Text numberOfLines={1} style={{fontSize:14,letterSpacing:3,color:'#149eb6',fontWeight:'700'}}>JARVIS</Text>
    <Text numberOfLines={1} style={{fontSize:12,color:'#829bab'}}>{!model.engine&&local&&!model.isContextLoading?'Escolher modelo':sig.label} · {model.activeModel?.name||local?.name||sig.network}</Text>
   </View>
 </Pressable>
 {picker&&<ModelPicker close={()=>setPicker(false)} manage={()=>{setPicker(false);nav.navigate(ROUTES.MODELS);}}/>}</>;
});
function Action({icon,title,onPress,children}){
 return <Pressable accessibilityLabel={title} accessibilityRole="button" onPress={onPress}
   style={({pressed})=>[s.action,{opacity:pressed ? .58 : 1}]}>
   <Icon name={icon} color={white} size={23}/>{children}
 </Pressable>;
}
export const Home=observer(function Home({text,change,send,advanced}){
 const nav=useNavigation(), safe=useSafeAreaInsets(),sig=useSignal();
 const {width,height}=useWindowDimensions();
 const [now,setNow]=useState(()=>new Date());
 const [base,setBase]=useState(()=>daily(new Date(),0).day);
 const [name,setName]=useState(''),[editing,edit]=useState(false),[draft,setDraft]=useState('');
 const [tone,setTone]=useState('normal'),[useName,setUseName]=useState(false);
 const [prefError,setPrefError]=useState('');
 const [typing,setTyping]=useState(false);
 const input=useRef(null);
 useEffect(()=>{
  let live=true;
  Storage.multiGet(['jarvis.day','jarvis.name']).then(([[,a],[,n]])=>{
    if(!live)return;
    if(a!==null&&Number.isInteger(Number(a)))setBase(Number(a));
    else Storage.setItem('jarvis.day',String(base)).catch(()=>{});
    if(n)setName(n);
  }).catch(()=>{});
  const sub=Keyboard.addListener('keyboardDidHide',()=>setTyping(false));
  const show=Keyboard.addListener('keyboardDidShow',()=>setTyping(true));
  return ()=>{live=false;show.remove();sub.remove();};
 },[]);
 useEffect(()=>{
  if(!sig.active)return;
  setNow(new Date());
  const timer=setInterval(()=>setNow(new Date()),60000);
  return ()=>clearInterval(timer);
 },[sig.active]);
 const {quote,greeting}=daily(now,base);
 const [radar,setRadar]=useState(false);
 const [menu,open]=useState(false),[busy,wait]=useState(false),[error,fail]=useState('');
 const [cinema,cinematic]=useState(false);
 const locked=useRef(false),alive=useRef(true),current=useRef(text);
 current.current=text;
 useEffect(()=>{
  alive.current=true;
  Storage.getItem('jarvis.cinema').then(v=>{if(alive.current)cinematic(v==='1');}).catch(()=>{});
  return ()=>{alive.current=false;};
 },[]);
 const local=savedLocal(model,ModelOrigin.REMOTE);
 const [picker,setPicker]=useState(false);
 const models=()=>{if(locked.current)return;Keyboard.dismiss();open(false);fail('');setPicker(true);};
 const personalize=async()=>{
  open(false);setDraft(name);setPrefError('');
  try{
   const data=await Storage.multiGet(['jarvis.tone','jarvis.useName']);
   if(!alive.current)return;
   setTone(data[0][1]||'normal');setUseName(data[1][1]==='1');
  }catch{fail('Não foi possível abrir as preferências.');return;}
  edit(true);
 };
 const savePreferences=async()=>{
  const nick=draft.trim();
  if(nick && useName && !/^[a-zá-úç][a-zá-úç0-9_-]{0,21}$/i.test(nick)){
    setPrefError('Para usar no chat, digite apenas um apelido sem espaços.');return;
  }
  try{
   await Storage.multiSet([['jarvis.name',nick],['jarvis.tone',tone],['jarvis.useName',nick&&useName?'1':'0']]);
   setName(nick);edit(false);
  }catch{setPrefError('Não consegui salvar. Tente de novo.');}
 };
 const submit=async()=>{
  if(locked.current||model.isContextLoading)return;
  if(!model.engine&&!local){models();return;}
  const id=chat.activeSessionId;
  locked.current=true;wait(true);fail('');
  try{
   const ok=await prepare(model,ModelOrigin.REMOTE);
   if(!alive.current||!nav.isFocused()||id!==chat.activeSessionId||current.current!==text)return;
   if(!ok){fail('Modelo indisponível. Confira os modelos salvos.');return;}
   if(!text.trim()){input.current?.focus();return;}
   await send({type:'text',text:text.trim()});
  }catch{if(alive.current)fail('Não foi possível iniciar. Confira o modelo e tente novamente.');}
  finally{locked.current=false;if(alive.current)wait(false);}
 };
 const label=busy||model.isContextLoading?'Carregando…':model.engine?sig.label:local?'Salvo no aparelho':'Configurar IA';
 return <KeyboardAvoidingView behavior="padding" style={{flex:1,backgroundColor:night,paddingTop:safe.top}}>
  <StatusBar barStyle="light-content" backgroundColor={night}/>
  <View style={[s.row,{paddingHorizontal:8}]}>
    <Action icon="menu" title="Histórico" onPress={()=>nav.openDrawer()}/>
    <Pressable accessibilityRole="button" accessibilityLabel="Modelos" style={[s.row,{minHeight:48,paddingHorizontal:8}]} onPress={models}>
     <Text style={{color:white,fontWeight:'600',fontSize:19}}>JARVIS</Text>
     <Icon name="chevron-down" color="#bbb" size={19}/>
    </Pressable>
    <View style={{flex:1}}/>
    <Action icon="square-edit-outline" title="Nova conversa" onPress={()=>{chat.resetActiveSession();advanced();}}/>
    <Action icon="dots-vertical" title="Opções" onPress={()=>open(true)}/>
  </View>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,alignItems:'center',justifyContent:'center',paddingVertical:18}}>
    {!typing&&<Core size={cinema?Math.min(width,height*.38):68} {...sig} mini={!cinema}/>}
    <Pressable accessibilityRole="button" accessibilityLabel="Personalizar saudação" style={{alignItems:'center',paddingHorizontal:25,marginTop:20}} onPress={personalize}>
      <Text style={{color:white,fontSize:26,fontWeight:'600',textAlign:'center'}}>{greeting}{name?', '+name:''}.</Text>
      {!typing&&<Text style={{fontSize:16,lineHeight:23,color:'#bababa',textAlign:'center',marginTop:10,maxWidth:320}}>{quote}</Text>}
    </Pressable>
    {!model.engine&&!local&&!busy&&!model.isContextLoading&&<View style={{alignItems:'center',paddingHorizontal:26,marginTop:30}}>
     <Pressable accessibilityRole="button" onPress={models} style={[s.row,{backgroundColor:white,borderRadius:24,minHeight:48,paddingHorizontal:22}]}>
      <Text style={{color:night,fontWeight:'600',fontSize:15}}>Configurar IA</Text>
     </Pressable>
     <Text style={{color:'#bbb',fontSize:14,lineHeight:20,textAlign:'center',marginTop:12}}>Baixe o Tucano ou importe seu arquivo GGUF para conversar offline.</Text>
    </View>}
  </ScrollView>
  <View style={{paddingBottom:typing?8:Math.max(24,safe.bottom+10),paddingHorizontal:12}}>
   {!!error&&<Text style={{color:'#ffaba3',textAlign:'center'}}>{error}</Text>}
   {(!!local||!!model.engine||busy||model.isContextLoading)&&<Pressable onPress={models} style={[s.row,{minHeight:44}]}>
     <Text numberOfLines={1} style={{color:'#bbb',fontSize:13,maxWidth:'95%'}}>{model.activeModel?.name||local?.name} · {label}</Text>
   </Pressable>}
   <View style={[s.row,{gap:8}]}>
    <View style={{borderRadius:24,backgroundColor:'#303030'}}><Action icon="plus" title="Mais opções" onPress={()=>open(true)}/></View>
    <View style={[s.row,{flex:1,borderRadius:26,backgroundColor:'#303030',paddingLeft:16,paddingRight:3}]}>
     <TextInput ref={input} style={{flex:1,fontSize:16,color:white,minHeight:52,maxHeight:125}} placeholder="Perguntar ao JARVIS" accessibilityLabel="Mensagem para JARVIS" placeholderTextColor="#bdbdbd" value={text} onChangeText={change} multiline/>
     <Pressable accessibilityLabel="Enviar" accessibilityRole="button" disabled={busy||model.isContextLoading} onPress={submit} style={s.action}>
      <View style={[s.row,{width:36,height:36,borderRadius:18,backgroundColor:text.trim()?white:'#aaa'}]}><Icon name="arrow-up" color={night} size={23}/></View>
     </Pressable>
    </View>
   </View>
  </View>
  {picker&&<ModelPicker close={()=>setPicker(false)} manage={()=>{setPicker(false);nav.navigate(ROUTES.MODELS);}}/>}
  <RadarPanel visible={radar} close={()=>setRadar(false)}/>
  <Modal visible={menu} transparent animationType="fade" onRequestClose={()=>open(false)}>
   <View style={{flex:1,backgroundColor:'#0008',justifyContent:'flex-end'}}>
    <Pressable accessibilityLabel="Fechar" style={{flex:1}} onPress={()=>open(false)}/>
    <ScrollView style={{maxHeight:'85%',backgroundColor:'#262626',borderTopLeftRadius:26,borderTopRightRadius:26}} contentContainerStyle={{padding:22,paddingBottom:safe.bottom+22}}>
     <Text style={{color:'#ccc',marginBottom:12}}>JARVIS · {label}{sig.network?' · Rede '+sig.network:''}</Text>
     {[
      ['radar','Radar · Verificar dados',()=>{open(false);setRadar(true);}],
      ['account-outline','Personalizar saudação',personalize],
      ['palette-outline',cinema?'Usar visual simples':'Usar visual cinematográfico',()=>{cinematic(!cinema);Storage.setItem('jarvis.cinema',cinema?'0':'1').catch(()=>{});open(false);}],
      ['cube-outline','Modelos salvos e downloads',models],
      ['message-outline','Abrir conversa completa',()=>{open(false);advanced();}],
      ['cog-outline','Configurações',()=>{open(false);nav.navigate(ROUTES.SETTINGS);}],
      ['close','Fechar menu',()=>open(false)]
     ].map(([icon,title,fn])=><Pressable key={title} accessibilityRole="button" onPress={fn} style={[s.row,{minHeight:54,justifyContent:'flex-start',gap:16}]}><Icon name={icon} size={23} color={white}/><Text style={{color:white,fontSize:16,flexShrink:1}}>{title}</Text></Pressable>)}
    </ScrollView>
   </View>
  </Modal>
  <Modal visible={editing} transparent animationType="fade" onRequestClose={()=>edit(false)}>
   <View style={{flex:1,backgroundColor:'#000b',justifyContent:'center',padding:24}}>
    <ScrollView keyboardShouldPersistTaps="handled" style={{flexGrow:0,backgroundColor:'#262626',borderRadius:22}} contentContainerStyle={{padding:22}}>
     <Text style={{color:white,fontSize:18}}>Como devo chamar você?</Text>
     <TextInput placeholder="Nome opcional" placeholderTextColor="#a6bed2" maxLength={22} value={draft} onChangeText={setDraft} style={{color:white,fontSize:18,minHeight:54,borderBottomColor:cyan,borderBottomWidth:1}}/>
     <Pressable accessibilityRole="checkbox" accessibilityState={{checked:useName}} onPress={()=>setUseName(!useName)} style={[s.row,{minHeight:48,gap:8,justifyContent:'flex-start'}]}>
       <Icon name={useName?'checkbox-marked':'checkbox-blank-outline'} size={22} color={cyan}/>
       <Text style={{color:white,flexShrink:1}}>Usar apelido no chat local</Text>
     </Pressable>
     <Text style={{color:white,fontSize:16,marginTop:8}}>Respostas</Text>
     <View style={[s.row,{flexWrap:'wrap',justifyContent:'flex-start',gap:6}]}>
       {[['normal','Naturais'],['short','Curtas'],['steps','Por etapas']].map(([id,label])=>
       <Pressable key={id} accessibilityRole="radio" accessibilityState={{checked:tone===id}} onPress={()=>setTone(id)} style={[s.action,{paddingHorizontal:9,borderRadius:16,backgroundColor:tone===id?cyan:'#393939'}]}><Text style={{color:tone===id?night:white}}>{label}</Text></Pressable>)}
     </View>
     <Text style={{color:'#a6bed2',marginVertical:10}}>Preferências neste aparelho. Apague o apelido para removê-lo. Conversas antigas permanecem no histórico.</Text>
     {!!prefError&&<Text style={{color:'#ffaba3'}}>{prefError}</Text>}
     <View style={s.row}>
      <Pressable style={s.action} onPress={()=>edit(false)}><Text style={s.link}>Cancelar</Text></Pressable>
      <Pressable style={s.action} onPress={savePreferences}><Text style={[s.link,{color:cyan}]}>Salvar</Text></Pressable>
     </View>
    </ScrollView>
   </View>
  </Modal>
 </KeyboardAvoidingView>;
});
const s=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',justifyContent:'center'},
 action:{minWidth:48,minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'center'},
 link:{fontSize:15,color:white,marginHorizontal:7},
});
