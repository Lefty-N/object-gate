import {snapshot} from './segmentation.js';
import {prepareSegmenter,isolate} from './segmentation-client.js';
import {prepareDino,dino} from './descriptors.js';
import {validateCatalog,validateBank,selectGate,matchProducts} from './catalog.js';
import {runtimePolicy} from './runtime-policy.js';
let network,modelsReady,products=[];
export async function prepareModels(){
  modelsReady??=(async()=>{await prepareSegmenter();await prepareDino();const backend=runtimePolicy().tensorBackend;if(backend)await tf.setBackend(backend);await tf.ready();const base=await tf.loadLayersModel('model/model.json');network=tf.model({inputs:base.inputs,outputs:base.getLayer('conv_pw_13_relu').output});})();
  return modelsReady;
}
export async function prepare(){
  const response=await fetch('catalog.json',{cache:'no-store'});if(!response.ok)throw Error('Catalog load failed');
  const catalog=validateCatalog(await response.json()),gate=selectGate(catalog,new URLSearchParams(location.search).get('gate'));
  products=await Promise.all(gate.routes.map(async route=>{const p=catalog.products.find(p=>p.id===route.productId),res=await fetch(p.bank,{cache:'no-store'});if(!res.ok)throw Error('Reference load failed');const bank=validateBank(await res.json());return {...p,references:bank.references,destination:route.destination};}));
  await prepareModels();return gate;
}
async function features(cut){
  const d=await dino(cut),out=tf.tidy(()=>network.predict(tf.browser.fromPixels(cut).toFloat().div(127.5).sub(1).expandDims()).mean([1,2]).flatten());
  try{return {dino:d.vector,mobile:PrecisionCore.normalize(Array.from(await out.data()))};}finally{out.dispose();}
}
export async function describeImage(image,seed=[.5,.5]){
  await prepareModels();const fg=await isolate(snapshot(image),seed);return {...fg,features:fg.ok?await features(fg.cut):null};
}
export async function recognize(video){
  // Match registration's full-frame segmentation. Cropping before segmentation
  // can detach small components (e.g. the charm's red ornament) from its body.
  const started=performance.now(),fg=await isolate(snapshot(video));let result={match:false};
  if(fg.ok){const f=await features(fg.cut);result=matchProducts(f.dino,f.mobile,products);}
  return {...result,regionOK:fg.ok,ms:performance.now()-started};
}
