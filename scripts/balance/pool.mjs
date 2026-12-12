import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {measure} from './measure.mjs';

if (!isMainThread) parentPort.on('message',({id,profile,options})=>{
  try { parentPort.postMessage({id,result:measure(profile,options)}); }
  catch (error) { parentPort.postMessage({id,error:error.stack}); }
});

export async function withEvaluators(callback) {
  const count=Math.max(1,Math.min(5,availableParallelism()-1));
  const workers=Array.from({length:count},()=>new Worker(new URL(import.meta.url),{execArgv:[]}));
  async function batch(profiles,settings=[]) {
    const results=Array(profiles.length);let cursor=0;
    async function loop(worker) {
      while (cursor<profiles.length) {
        const id=cursor++;
        results[id]=await new Promise((resolve,reject)=>{
          function stop(){worker.off('error',onError);worker.off('message',onMessage);}
          function onError(error){stop();reject(error);}
          function onMessage(message){stop();if(message.error)reject(new Error(message.error));else resolve(message.result);}
          worker.once('error',onError);worker.once('message',onMessage);worker.postMessage({id,profile:profiles[id],options:settings[id]});
        });
      }
    }
    await Promise.all(workers.map(loop));return results;
  }
  try {return await callback(batch);} finally {await Promise.all(workers.map(w=>w.terminate()));}
}
