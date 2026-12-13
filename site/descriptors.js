import * as ort from './ort/ort.wasm.min.mjs';
ort.env.wasm.wasmPaths=new URL('./ort/',import.meta.url).href;
ort.env.wasm.numThreads=1;
let session,canvas,preparing;
export async function prepareDino(){preparing??=ort.InferenceSession.create(new URL('./dino/model.onnx',import.meta.url).href,{executionProviders:['wasm'],graphOptimizationLevel:'all'}).then(value=>{session=value;return {inputs:session.inputNames,outputs:session.outputNames};}).catch(e=>{preparing=null;throw e;});return preparing;}
export async function dino(c){
  if(!session)await prepareDino();const size=224,resize=256;
  canvas??=document.createElement('canvas');if(canvas.width!==resize){canvas.width=canvas.height=resize;}
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(c,0,0,resize,resize);
  const pixels=ctx.getImageData(16,16,size,size).data,a=new Float32Array(3*size*size),means=[.485,.456,.406],std=[.229,.224,.225];
  for(let i=0;i<size*size;i++)for(let ch=0;ch<3;ch++)a[ch*size*size+i]=(pixels[i*4+ch]/255-means[ch])/std[ch];
  return dinoPixels(a);
}
export async function dinoPixels(a){
  await prepareDino();const input=new ort.Tensor('float32',a,[1,3,224,224]),t=performance.now();let out;
  try{out=await session.run({[session.inputNames[0]]:input});const tensor=out.pooler_output||Object.values(out).find(x=>x.dims.length===2)||Object.values(out).find(x=>x.dims.length===3);return {vector:PrecisionCore.normalize(Array.from(tensor.data.slice(0,384))),ms:performance.now()-t};}
  finally{input.dispose();if(out)Object.values(out).forEach(x=>x.dispose());}
}
