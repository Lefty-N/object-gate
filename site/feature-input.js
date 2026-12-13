// Preserve the exact training crop and normalization; no canvas is needed in the worker.
let resized;
export function featureInput(cut){
  resized??=document.createElement('canvas');resized.width=resized.height=256;
  const cx=resized.getContext('2d',{willReadFrequently:true});cx.drawImage(cut,0,0,256,256);
  const pixels=cx.getImageData(16,16,224,224).data,dino=new Float32Array(3*224*224),means=[.485,.456,.406],std=[.229,.224,.225];
  for(let i=0;i<224*224;i++)for(let ch=0;ch<3;ch++)dino[ch*224*224+i]=(pixels[i*4+ch]/255-means[ch])/std[ch];
  return {dino,mobile:cut.getContext('2d',{willReadFrequently:true}).getImageData(0,0,224,224).data};
}
