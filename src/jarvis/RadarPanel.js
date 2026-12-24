import React,{useState} from 'react';
import {Modal,View,Text,TextInput,Pressable,ScrollView,Keyboard} from 'react-native';
const {plugins,stages,example}=require('./radar');
const ink={color:'#f8fafc',fontSize:16,lineHeight:23};
function Btn({title,onPress}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={{paddingHorizontal:12,minHeight:48,justifyContent:'center',borderRadius:22,backgroundColor:'#173640'}}><Text style={{color:'#9ff4ff',fontSize:15}}>{title}</Text></Pressable>;
}
export function RadarPanel({visible,close}){
 const [data,set]=useState(''),[result,show]=useState(''),[guide,toggle]=useState(false);
 const change=v=>{set(v);show('');};
 return <Modal visible={visible} animationType="slide" onRequestClose={close}>
  <View style={{flex:1,backgroundColor:'#151617',paddingHorizontal:19,paddingTop:26,paddingBottom:26}}>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
    <Text style={{...ink,fontSize:21,fontWeight:'600'}}>Radar · TIA 1.6</Text>
    <Btn title="Voltar" onPress={close}/>
   </View>
   <ScrollView keyboardShouldPersistTaps="handled">
    <Text style={{...ink,color:'#adbbc5',marginVertical:14}}>Perfil padrão do chat local. A orientação varia com a pergunta. Esta ferramenta funciona sem modelo e sem internet.</Text>
    <Btn title={guide?'Ocultar método':'Conhecer as 7 etapas'} onPress={()=>toggle(!guide)}/>
    {guide&&stages.map(([name,body],i)=><Text key={name} style={{...ink,marginTop:14}}><Text style={{color:'#85eafa'}}>{i+1}. {name}   </Text>{body}</Text>)}
    <Text style={{...ink,fontWeight:'600',fontSize:19,marginTop:22}}>Comparar medições</Text>
    <Text style={{...ink,color:'#babfc5',marginVertical:10}}>Digite a questão e uma medição por linha. Use a mesma origem para cópias. Aceita ms, s, g, kg, cm, m, km e %. Use vírgula decimal.</Text>
    <TextInput accessibilityLabel="Medições" placeholder={'Pergunta\nOrigem A | 1 s\nOrigem B | 900 ms'} placeholderTextColor="#aaa" value={data} onChangeText={change} multiline maxLength={1600} style={{...ink,textAlignVertical:'top',padding:15,minHeight:120,maxHeight:180,backgroundColor:'#292b2e',borderRadius:16}}/>
    <View style={{flexDirection:'row',gap:6,flexWrap:'wrap',marginVertical:12}}>
     <Btn title="Comparar" onPress={()=>{Keyboard.dismiss();show(plugins[0].run(data));}}/>
     {!data&&<Btn title="Exemplo" onPress={()=>change(example)}/>}
     {!!data&&<Btn title="Limpar" onPress={()=>change('')}/>}
    </View>
    {!!result&&<Text selectable accessibilityLiveRegion="polite" style={{...ink,color:'#a6edfa',marginBottom:20}}>{result}</Text>}
    <Text style={{color:'#bbb'}}>Dados temporários. Nenhum site é aberto. O exemplo usa valores fictícios.</Text>
   </ScrollView>
  </View>
 </Modal>;
}
