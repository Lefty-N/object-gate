import test from 'node:test';import assert from 'node:assert/strict';import '../site/precision-core.js';
const flush=()=>new Promise(r=>setTimeout(r,0));
function deferred(){let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};}
const init=deferred(),nodes=new Map(),listeners=new Map();
for(const id of ['start','stop','switch','enter','status','camera','placeholder','found','gate-title'])nodes.set(id,{hidden:false,disabled:true,textContent:'',replaceChildren(){},append(){},setAttribute(){},readyState:2,videoWidth:720,videoHeight:1280,play(){return Promise.resolve();},pause(){}});
const gate={dataset:{}},brand={},instruction={};
globalThis.document={body:{dataset:{qaManual:'true'}},getElementById:id=>nodes.get(id),querySelector:s=>s==='.gate'?gate:s==='.brand p'?brand:instruction,createTextNode:s=>s,createElement:()=>({}),addEventListener:(name,fn)=>listeners.set(name,fn)};
globalThis.window={addEventListener(){}};globalThis.isSecureContext=true;
const {mountGate}=await import('../site/player.js');
test('camera opens while models are still loading; stopping cannot scan or re-open after warmup',async()=>{
 let captures=0,scans=0,stopped=0;const track={stop(){stopped++;},getSettings:()=>({deviceId:'wide'})},stream={getTracks:()=>[track],getVideoTracks:()=>[track]};
 const engine={prepare:async()=>({brand:'Test',headline:['Test'],instruction:'Test'}),prepareModels:()=>init.promise,recognize:async()=>{scans++;return{match:false};}},media={enumerateDevices:async()=>[{kind:'videoinput',deviceId:'wide',label:'Back Camera'}],getUserMedia:async()=>{captures++;return stream;}};
 await mountGate({engine,media});assert.equal(nodes.get('start').disabled,false);const start=nodes.get('start').onclick();await flush();await flush();assert.equal(nodes.get('camera').srcObject,stream);assert.equal(nodes.get('camera').hidden,false);assert.equal(captures,1);assert.equal(scans,0);
 nodes.get('stop').onclick();init.resolve();await start;await flush();assert.equal(scans,0);assert.equal(captures,1);assert.equal(stopped,1);assert.equal(nodes.get('camera').srcObject,null);assert.equal(nodes.get('enter').hidden,true);assert.equal(nodes.get('start').disabled,false);
});
test('two consistent observations save one expensive model pass, but one frame or mismatches never open',()=>{const latch=PrecisionCore.stable({frames:2,holdMs:450});assert.equal(latch.update(true,5000,5000),false);assert.equal(latch.update(false,10000,5000),false);assert.equal(latch.update(true,15000,5000),false);assert.equal(latch.update(true,20000,5000),true);});
test('camera controls load without statically loading model runtimes or TensorFlow',async()=>{
 const fs=await import('node:fs'),path=await import('node:path'),{fileURLToPath}=await import('node:url'),root=path.dirname(fileURLToPath(new URL('../site/player.js',import.meta.url))),visited=new Set();
 function walk(name){if(visited.has(name))return;visited.add(name);const text=fs.readFileSync(path.join(root,name),'utf8');for(const m of text.matchAll(/^import\s+(?:[^'"\n]+?\s+from\s+)?['"]\.\/([^'"]+)['"]/gm))walk(m[1]);}
 walk('player.js');for(const name of ['tf.min.js','segmentation.js','descriptors.js','feature-runtime.js','vendor/vision_bundle.mjs','ort/ort.wasm.min.mjs'])assert.equal(visited.has(name),false,name);
 assert.equal(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('src="tf.min.js"'),false);
});
