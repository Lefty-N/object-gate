import {prepareFeatures,features} from './feature-runtime.js';
self.onmessage=async({data})=>{const {id,action,input}=data;try{const result=action==='prepare'?(await prepareFeatures(),{ready:true}):await features(input);self.postMessage({id,result});}catch(e){self.postMessage({id,error:e.message});}};
