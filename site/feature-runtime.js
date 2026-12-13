import {prepareDino,dinoPixels} from './descriptors.js';
import {runtimePolicy} from './runtime-policy.js';
let network,preparing,tfReady;
async function mobile(){
  if(!globalThis.tf){
    tfReady??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL('./tf.min.js',import.meta.url).href;script.onload=resolve;script.onerror=()=>reject(Error('Feature runtime load failed'));document.head.append(script);}).catch(e=>{tfReady=null;throw e;});await tfReady;
  }
  const backend=typeof document==='undefined'?'cpu':runtimePolicy().tensorBackend;if(backend)await tf.setBackend(backend);await tf.ready();
  const base=await tf.loadLayersModel(new URL('./model/model.json',import.meta.url).href);network=tf.model({inputs:base.inputs,outputs:base.getLayer('conv_pw_13_relu').output});
}
export function prepareFeatures(){preparing??=Promise.all([prepareDino(),mobile()]).catch(e=>{preparing=null;throw e;});return preparing;}
export async function features(input){
  await prepareFeatures();const d=await dinoPixels(input.dino),rgba=input.mobile,rgb=new Int32Array(224*224*3);
  for(let i=0;i<224*224;i++)for(let ch=0;ch<3;ch++)rgb[i*3+ch]=rgba[i*4+ch];
  const out=tf.tidy(()=>network.predict(tf.tensor3d(rgb,[224,224,3],'int32').toFloat().div(127.5).sub(1).expandDims()).mean([1,2]).flatten());
  try{return {dino:d.vector,mobile:PrecisionCore.normalize(Array.from(await out.data()))};}finally{out.dispose();}
}
