import {runtimePolicy,deadline} from './runtime-policy.js';
let worker,ready,count=0,backend,preparing;const pending=new Map();
function teardown(){worker?.terminate();worker=null;for(const p of pending.values())p.reject(Error('Worker stopped'));pending.clear();}
function startWorker(){
  worker=new Worker(new URL('./segment-worker-bootstrap.js',import.meta.url));
  ready=new Promise((resolve,reject)=>{
    worker.onmessage=e=>{if(e.data.loaded){resolve();return;}if(e.data.startupError){reject(Error(e.data.startupError));return;}const p=pending.get(e.data.id);if(!p)return;pending.delete(e.data.id);e.data.error?p.reject(Error(e.data.error)):p.resolve(e.data);};
    worker.onerror=e=>{const error=Error(e.message||'Worker failed');reject(error);for(const p of pending.values())p.reject(error);pending.clear();};
  });
}
async function call(data,transfer=[],ms=60000){
  await deadline(ready,20000,'Worker startup timed out');const id=++count;
  try{return await deadline(new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});worker.postMessage({id,...data},transfer);}),ms,'Segmentation timed out');}finally{pending.delete(id);}
}
export async function prepareSegmenter(){
  preparing??=(async()=>{
    if(!runtimePolicy().preferMainThread&&typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
      try{startWorker();await call({action:'prepare'},[],180000);backend='worker';return;}catch{teardown();}
    }
    const main=await import('./segmentation.js');await main.prepareSegmenter();backend=main;
  })();return preparing;
}
export async function isolate(im,seed=[.5,.5]){
  await prepareSegmenter();
  if(backend!=='worker'){
    // Give Safari a chance to paint the camera and process a pending stop first.
    await new Promise(resolve=>setTimeout(resolve,0));return backend.isolate(im,seed);
  }
  const data=im.getContext('2d').getImageData(0,0,im.width,im.height).data,r=await call({action:'segment',width:im.width,height:im.height,pixels:data.buffer,seed},[data.buffer]);
  if(r.cut){const c=document.createElement('canvas');c.width=c.height=224;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.cut),224,224),0,0);r.cut=c;}return r;
}
