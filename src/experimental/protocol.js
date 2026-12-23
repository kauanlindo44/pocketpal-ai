const {cases} = require('./g05');
function schedule(grid, paired, reverse) {
  const tasks = [];
  for (const [t,n] of grid) {
    for (const id of cases) {
      const modes = paired ? (reverse ? ['selected','baseline'] : ['baseline','selected']) : ['baseline'];
      for (const mode of modes) tasks.push({t,n,id,mode,index:tasks.length});
    }
  }
  return tasks;
}
function compatible(meta,hash) {
  return meta.schema===3 && meta.sha256===hash && meta.grid.every(([t,n])=>
    [2,4,6].includes(t) && [1024,2048].includes(n));
}
function progress(tasks,files,run) {
  const done=new Set(files);
  return tasks.filter(task=>!done.has(run+'-'+task.index+'.json'));
}
module.exports={schedule,compatible,progress};
