// CPU-only feature worker: no WebGL, OffscreenCanvas or camera access on iPhone.
importScripts('./precision-core.js','./tf.min.js');
import('./feature-worker.js').then(()=>self.postMessage({loaded:true})).catch(e=>self.postMessage({startupError:e.message}));
