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
import native from '../specs/NativeG05Memory';
const {daily,state}=require('./daily');
const cyan='#4ae9ff', night='#020a11', white='#f2f7fc', art=require('./core.webp');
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
 const sig=useSignal();
 return <View style={{flex:1,flexDirection:'row',alignItems:'center'}}>
   <Core size={34} {...sig} mini/>
   <View style={{marginLeft:9,flex:1}}>
    <Text numberOfLines={1} style={{fontSize:14,letterSpacing:3,color:'#149eb6',fontWeight:'700'}}>JARVIS</Text>
    <Text numberOfLines={1} style={{fontSize:12,color:'#829bab'}}>{sig.label} · {model.activeModel?.name||sig.network}</Text>
   </View>
 </View>;
});
function Action({icon,title,onPress,children}){
 return <Pressable accessibilityLabel={title} accessibilityRole="button" onPress={onPress}
   style={({pressed})=>[s.action,{opacity:pressed ? .58 : 1}]}>
   <Icon name={icon} color={cyan} size={23}/>{children}
 </Pressable>;
}
export const Home=observer(function Home({text,change,send,advanced}){
 const nav=useNavigation(), safe=useSafeAreaInsets(),sig=useSignal();
 const {width,height}=useWindowDimensions();
 const [now,setNow]=useState(()=>new Date());
 const [base,setBase]=useState(()=>daily(new Date(),0).day);
 const [name,setName]=useState(''),[editing,edit]=useState(false),[draft,setDraft]=useState('');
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
 const size=Math.min(width,Math.max(160,(height-safe.top-safe.bottom)*.48),520);
 const models=()=>nav.navigate(ROUTES.MODELS);
 const drawer=()=>nav.openDrawer();
 const submit=()=>{
  if(!model.engine){models();return;}
  if(!text.trim()){input.current?.focus();return;}
  if(!model.inferencing&&!model.isContextLoading)send({type:'text',text:text.trim()});
 };
 return <KeyboardAvoidingView behavior="padding" style={{flex:1,backgroundColor:night,paddingTop:safe.top,paddingBottom:Math.max(10,safe.bottom)}}>
  <StatusBar barStyle="light-content" backgroundColor={night}/>
  <View style={[s.row,{justifyContent:'space-between',paddingHorizontal:10}]}>
    <Action icon="menu" title="Menu" onPress={drawer}/>
    <Text style={{fontSize:21,color:white,letterSpacing:7,paddingLeft:7}}>JARVIS</Text>
    <Action icon="cog-outline" title="Configurações" onPress={()=>nav.navigate(ROUTES.SETTINGS)}/>
  </View>
  <Pressable accessibilityRole="button" accessibilityLabel="Modelos" style={[s.row,{minHeight:48}]} onPress={models}>
    <Icon name="memory" size={19} color={cyan}/>
    <Text style={{color:white,fontSize:14,marginHorizontal:8}}>{model.engine?(model.activeModel?.origin===ModelOrigin.REMOTE?'Modelo remoto':'Modo local'):sig.label}</Text>
    {!!sig.network&&<Text style={{color:'#9bbacc',fontSize:13}}>· {sig.network}</Text>}
    <Icon name="chevron-down" color={cyan} size={17}/>
  </Pressable>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,alignItems:'center',justifyContent:'space-evenly'}}>
    {!typing&&<Core size={size} {...sig}/>}
    {!typing&&<Pressable accessibilityRole="button" accessibilityLabel="Personalizar saudação" style={{alignItems:'center',paddingHorizontal:22}} onPress={()=>{setDraft(name);edit(true);}}>
      <Text style={{color:'#9ddff3',fontSize:18,textAlign:'center'}}>{greeting}{name?', '+name:''}.</Text>
      <View style={{height:2,width:44,backgroundColor:'#eeae52',marginVertical:12}}/>
      <Text style={{fontSize:width<350?21:24,lineHeight:31,fontFamily:'serif',color:'#ffeedb',textAlign:'center'}}>{quote}</Text>
      <Text style={{color:cyan,letterSpacing:5,fontSize:11,marginTop:13}}>—  JARVIS  —</Text>
    </Pressable>}
    <View style={[s.row,{gap:14,marginTop:8}]}>
     <Action icon="history" title="Histórico" onPress={drawer}><Text style={s.link}>Histórico</Text></Action>
     <Action icon="square-edit-outline" title="Nova conversa" onPress={()=>{chat.resetActiveSession();advanced();}}><Text style={s.link}>Nova conversa</Text></Action>
    </View>
  </ScrollView>
  <View style={[s.row,{borderRadius:26,borderColor:'#3798ae',borderWidth:1,backgroundColor:'#071929',marginHorizontal:15,marginVertical:8,paddingHorizontal:4}]}>
    <Action icon="plus" title="Opções da conversa" onPress={advanced}/>
    <TextInput ref={input} style={{flex:1,fontSize:16,color:white,minHeight:54,maxHeight:125}} placeholder="Mensagem para JARVIS" placeholderTextColor="#a6bed2" value={text} onChangeText={change} multiline/>
    <Pressable accessibilityLabel={model.engine?'Enviar':'Carregar modelo'} accessibilityRole="button" onPress={submit} style={s.action}>
      <View style={[s.row,{width:40,height:40,borderRadius:20,backgroundColor:cyan}]}><Icon name="arrow-up" color={night} size={25}/></View>
    </Pressable>
  </View>
  <Modal visible={editing} transparent animationType="fade" onRequestClose={()=>edit(false)}>
   <View style={{flex:1,backgroundColor:'#000b',justifyContent:'center',padding:24}}>
    <View style={{backgroundColor:'#092032',padding:22,borderRadius:22}}>
     <Text style={{color:white,fontSize:18}}>Como devo chamar você?</Text>
     <TextInput placeholder="Nome opcional" placeholderTextColor="#a6bed2" maxLength={22} value={draft} onChangeText={setDraft} style={{color:white,fontSize:18,minHeight:54,borderBottomColor:cyan,borderBottomWidth:1}}/>
     <Text style={{color:'#a6bed2',marginVertical:10}}>Salvo neste aparelho. Apague o nome para remover a personalização.</Text>
     <View style={s.row}>
      <Pressable style={s.action} onPress={()=>edit(false)}><Text style={s.link}>Cancelar</Text></Pressable>
      <Pressable style={s.action} onPress={()=>{setName(draft.trim());Storage.setItem('jarvis.name',draft.trim()).catch(()=>{});edit(false);}}><Text style={[s.link,{color:cyan}]}>Salvar</Text></Pressable>
     </View>
    </View>
   </View>
  </Modal>
 </KeyboardAvoidingView>;
});
const s=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',justifyContent:'center'},
 action:{minWidth:48,minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'center'},
 link:{fontSize:15,color:white,marginHorizontal:7},
});
