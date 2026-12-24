const {Platform}=require('react-native');
module.exports=Platform?.OS==='android' &&
 require('react-native-device-info').default?.getBundleId?.()==='br.com.jh.jarvis';
