import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runtimePolicy,deadline} from '../site/runtime-policy.js';
import {attachCamera} from '../site/camera-session.js';
test('iPhone, desktop-mode iPad and Safari use the main-thread/CPU compatibility path',()=>{
  for(const nav of [{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 Version/27.2 Mobile Safari/604.1'},{userAgent:'CriOS AppleWebKit Safari iPhone'},{userAgent:'AppleWebKit Version/18 Safari',platform:'MacIntel',maxTouchPoints:5},{userAgent:'Macintosh AppleWebKit Version/18.2 Safari/605.1.15'}]){const p=runtimePolicy(nav);assert.equal(p.preferMainThread,true);assert.equal(p.tensorBackend,'cpu');}
  assert.equal(runtimePolicy({userAgent:'Linux Android AppleWebKit Chrome/130 Safari/537.36'}).preferMainThread,false);
});
test('camera is visible, muted and inline before play is invoked',async()=>{
  const video={hidden:true,readyState:2,videoWidth:720,videoHeight:1280,setAttribute(name,value){this[name]=value;},play(){assert.equal(this.hidden,false);assert.equal(this.muted,true);assert.equal(this.playsInline,true);assert.equal(this.srcObject,stream);return Promise.resolve();}},stream={};
  await attachCamera(video,stream);assert.equal(video.defaultMuted,true);
});
test('inference cannot start until the video has actual decoded dimensions',async()=>{
  const listeners=new Map(),video={hidden:true,readyState:0,videoWidth:0,videoHeight:0,setAttribute(){},play(){return Promise.resolve();},addEventListener(name,fn){listeners.set(name,fn);},removeEventListener(name){listeners.delete(name);}};
  const started=attachCamera(video,{},1000);await new Promise(r=>setTimeout(r,0));video.readyState=2;video.videoWidth=720;video.videoHeight=1280;listeners.get('loadeddata')();await started;assert.equal(listeners.size,0);
});
test('a stalled playback reports a failure rather than leaving permission UI stuck',async()=>{const video={setAttribute(){},play(){return new Promise(()=>{});}};await assert.rejects(attachCamera(video,{},5),/playback timed out/);});
test('operation deadlines resolve/reject without changing successful results',async()=>{assert.equal(await deadline(Promise.resolve(42),10),42);await assert.rejects(deadline(new Promise(()=>{}),5),/timed out/);});
