// MediaPipe's current WASM loader uses importScripts in worker contexts.
import('./segment-worker.js').then(()=>self.postMessage({loaded:true})).catch(e=>self.postMessage({startupError:e.message}));
