import test from 'node:test';import assert from 'node:assert/strict';
import {featureInput} from '../site/feature-input.js';
test('moving descriptors to a worker preserves the training crop, RGB channels and ImageNet normalization',()=>{
 const large=new Uint8ClampedArray(224*224*4);for(let i=0;i<224*224;i++){large[i*4]=i%256;large[i*4+1]=255-i%256;large[i*4+2]=127;large[i*4+3]=255;}
 const calls=[];globalThis.document={createElement:()=>({getContext:()=>({drawImage(...args){calls.push(args);},getImageData(...args){assert.deepEqual(args,[16,16,224,224]);return{data:large};}})})};
 const mobile=new Uint8ClampedArray(224*224*4).fill(42),cut={getContext:()=>({getImageData(...args){assert.deepEqual(args,[0,0,224,224]);return{data:mobile};}})},input=featureInput(cut);
 assert.deepEqual(calls[0],[cut,0,0,256,256]);assert.equal(input.mobile,mobile);assert.equal(input.dino.length,3*224*224);assert.ok(Math.abs(input.dino[0]-(0-.485)/.229)<1e-6);assert.ok(Math.abs(input.dino[224*224]-(1-.456)/.224)<1e-6);assert.ok(Math.abs(input.dino[2*224*224]-(127/255-.406)/.225)<1e-6);
});
