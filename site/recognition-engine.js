import {snapshot} from './capture-frame.js';
import {prepareSegmenter,isolate} from './segmentation-client.js';
import {prepareFeatures,features} from './feature-client.js';
import {validateCatalog,validateBank,selectGate,matchProducts} from './catalog.js';
let modelsReady,products=[];
export function prepareModels(){
  modelsReady??=Promise.all([prepareSegmenter(),prepareFeatures()]).catch(e=>{modelsReady=null;throw e;});return modelsReady;
}
export async function prepare(){
  const response=await fetch('catalog.json',{cache:'no-store'});if(!response.ok)throw Error('Catalog load failed');
  const catalog=validateCatalog(await response.json()),gate=selectGate(catalog,new URLSearchParams(location.search).get('gate'));
  products=await Promise.all(gate.routes.map(async route=>{const p=catalog.products.find(p=>p.id===route.productId),res=await fetch(p.bank,{cache:'no-store'});if(!res.ok)throw Error('Reference load failed');const bank=validateBank(await res.json());return {...p,references:bank.references,destination:route.destination};}));
  return gate;
}
export async function describeImage(image,seed=[.5,.5]){
  await prepareModels();const fg=await isolate(snapshot(image),seed);return {...fg,features:fg.ok?await features(fg.cut):null};
}
export async function recognize(video){
  // Match registration's full-frame segmentation. Cropping before segmentation
  // can detach small components (e.g. the charm's red ornament) from its body.
  await prepareModels();const started=performance.now(),fg=await isolate(snapshot(video));let result={match:false};
  if(fg.ok){const f=await features(fg.cut);result=matchProducts(f.dino,f.mobile,products);}
  return {...result,regionOK:fg.ok,ms:performance.now()-started};
}
