import {deadline,runtimePolicy} from './runtime-policy.js';
import {featureInput} from './feature-input.js';
let worker,ready,preparing,backend,count=0;const pending=new Map();
function teardown(){worker?.terminate();worker=null;for(const p of pending.values())p.reject(Error('Feature worker stopped'));pending.clear();}
function startWorker(){
  worker=new Worker(new URL('./feature-worker-bootstrap.js',import.meta.url));
  ready=new Promise((resolve,reject)=>{worker.onmessage=({data})=>{if(data.loaded){resolve();return;}if(data.startupError){reject(Error(data.startupError));return;}const p=pending.get(data.id);if(!p)return;pending.delete(data.id);data.error?p.reject(Error(data.error)):p.resolve(data.result);};worker.onerror=e=>{const error=Error(e.message||'Feature worker failed');reject(error);for(const p of pending.values())p.reject(error);pending.clear();};});
}
async function call(action,input,ms=60000){
 await deadline(ready,30000,'Feature worker startup timed out');const id=++count;
 try{return await deadline(new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});worker.postMessage({id,action,input},input?[input.dino.buffer,input.mobile.buffer]:[]);}),ms,'Feature operation timed out');}finally{pending.delete(id);}
}
async function fallback(){teardown();const main=await import('./feature-runtime.js');await main.prepareFeatures();backend=main;}
export function prepareFeatures({preferWorker=runtimePolicy().preferMainThread}={}){
 preparing??=(async()=>{if(preferWorker&&typeof Worker!=='undefined'){try{startWorker();await call('prepare',null,180000);backend='worker';return;}catch{teardown();}}await fallback();})().catch(e=>{preparing=null;throw e;});return preparing;
}
export async function features(cut){
 await prepareFeatures();if(backend!=='worker')return backend.features(featureInput(cut));
 try{return await call('features',featureInput(cut));}catch{await fallback();return backend.features(featureInput(cut));}
}
