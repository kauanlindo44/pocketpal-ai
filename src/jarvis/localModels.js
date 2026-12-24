// MIT. Keep network access separate from selection: only an explicit download
// may fetch weights. No prompts, chat identifiers or credentials leave the app.
const tucano = {
  name: 'Tucano 3 · 0.5B Instruct',
  file: 'Tucano3-0.5B-Instruct-Q4_K_M.gguf',
  remoteFile: 'models-0.5B-Q4_K_M.gguf',
  revision: '52dec4911720c35aab9e77b757c03d29e8b3ccb0',
  sha256: '2a99303323772251ab02c33192047fb6be05c9073df1b0420c4e65f870e492ed',
};
tucano.url = 'https://huggingface.co/Polygl0t/Tucano3-0.5B-Instruct-GGUF/resolve/' +
  tucano.revision + '/' + tucano.remoteFile;

const localList = (store, remote) => store.availableModels.filter(
  m => m.origin !== remote && m.isDownloaded,
);
const busy = s => !!(s.isGenerationBusy || s.benchmarkActive || s.inferencing ||
  s.isContextLoading || s.isStreaming || s.isReleasingContext || s.pendingModelId);
const filePath = fs => fs.DocumentDirectoryPath + '/models/local/jarvis/' + tucano.file;
const isOfficial = (fs,m) => m.fullPath === filePath(fs);
const active = (s,id) => !!s.engine && s.activeModelId === id;
let switching = false;

async function activate(store,remote,id) {
  if (switching || busy(store)) throw Error('Aguarde a operação atual terminar.');
  const locals = localList(store, remote);
  const next = locals.find(m => m.id === id);
  if (!next) throw Error('Arquivo local indisponível. Abra o gerenciador de modelos.');
  if (active(store,id)) return;
  const before = store.engine && locals.find(m => m.id === store.activeModelId);
  switching = true;
  try {
    await store.selectModel(next);
    if (!active(store,id)) throw Error('Ativação interrompida.');
  } catch (error) {
    // Never replace a newer choice or start a second load during generation.
    if (before && !store.engine && !busy(store) &&
        (!store.activeModelId || store.activeModelId === before.id)) {
      try { await store.selectModel(before); } catch { /* report below */ }
    }
    if (before && active(store,before.id)) {
      store.clearModelLoadError();
      throw Error('Troca não concluída. ' + before.name + ' continua ativo.');
    }
    if (store.engine) throw Error('Troca interrompida. Confira o modelo ativo.');
    throw Error('Não foi possível ativar este modelo. Selecione outro arquivo salvo.');
  } finally {
    switching = false;
  }
}

let installing = false;
async function install(fs,store,task,notify) {
  if (installing) throw Error('Já existe um download em andamento.');
  installing = true;
  const path = filePath(fs);
  const part = path + '.part';
  const check = () => { if (task.cancelled) throw Error('Download cancelado.'); };
  try {
    await fs.mkdir(path.slice(0,path.lastIndexOf('/')));
    if (await fs.exists(part)) await fs.unlink(part);
    check();
    if (!(await fs.exists(path))) {
      const info = await fs.getFSInfo();
      if (Number(info.freeSpace) < 350000000) throw Error('Libere pelo menos 350 MB no armazenamento.');
      check();
      const job = fs.downloadFile({
        fromUrl:tucano.url, toFile:part, connectionTimeout:20000, readTimeout:60000,
        progressInterval:400,
        progress: e => {
          if (!task.cancelled && task.stop) notify('Baixando · '+Math.floor(e.bytesWritten/1000000)+' MB');
        },
      });
      task.stop = () => { task.cancelled = true; fs.stopDownload(job.jobId); };
      const result = await job.promise;
      task.stop = null;
      check();
      if (result.statusCode !== 200) throw Error('Download incompleto. Tente novamente.');
      notify('Verificando arquivo…');
      if ((await fs.hash(part,'sha256')).toLowerCase() !== tucano.sha256)
        throw Error('Arquivo incompleto ou alterado. Tente baixar novamente.');
      check();
      await fs.moveFile(part,path);
    } else if ((await fs.hash(path,'sha256')).toLowerCase() !== tucano.sha256) {
      throw Error('Arquivo inválido. Remova o Tucano pelo gerenciador antes de baixar novamente.');
    }
    check();
    const saved = () => store.models.find(m => isOfficial(fs,m));
    if (!saved()) await store.addLocalModel(path);
    else await store.checkFileExists(saved());
    const model = saved();
    if (!model?.isDownloaded) throw Error('O modelo não pôde ser registrado.');
    store.updateModelName(model.id,tucano.name);
    return model.id;
  } finally {
    task.stop = null;
    try { if (await fs.exists(part)) await fs.unlink(part); } catch { /* retry next time */ }
    installing = false;
  }
}
module.exports={tucano,localList,activate,install,isOfficial,busy};

// The managed download gets a bounded CPU profile only on the Moto G05.
// Imported models and the user's global settings stay untouched.
module.exports.tucanoProfile = (path, device, options) => {
  if (!path.endsWith('/models/local/jarvis/' + tucano.file) ||
      !/^moto g05$/i.test(device)) return options;
  return {...options, n_ctx:1024, n_threads:options.n_threads===2?2:4,
    n_batch:128, n_ubatch:128, n_gpu_layers:0, no_gpu_devices:true,
    devices:undefined, use_mmap:true, use_mlock:false};
};
