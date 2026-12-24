// Only use files the model store has already marked as present.
function savedLocal(store,remote){
 const list=store.availableModels.filter(m=>m.origin!==remote && m.isDownloaded);
 return list.find(m=>m.id===store.lastUsedModelId) || (list.length===1?list[0]:undefined);
}
async function prepare(store,remote){
 if(store.benchmarkActive||store.inferencing||store.isContextLoading||store.pendingModelId)return false;
 if(store.engine)return true;
 const local=savedLocal(store,remote);
 if(!local)return false;
 await store.selectModel(local);
 return !!store.engine && store.activeModelId===local.id && !store.benchmarkActive;
}
module.exports={savedLocal,prepare};
