import {deadline} from './runtime-policy.js';
export async function attachCamera(video,stream,timeoutMs=12000){
  video.muted=true;video.defaultMuted=true;video.autoplay=true;video.playsInline=true;
  video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
  // A hidden video can defer playback/frames in WebKit. Show it before play().
  video.hidden=false;video.srcObject=stream;
  await deadline(Promise.resolve(video.play()),timeoutMs,'Camera playback timed out');
  if(video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0)return;
  await new Promise((resolve,reject)=>{
    const events=['loadeddata','loadedmetadata','canplay','resize'];
    const cleanup=()=>{clearTimeout(timer);events.forEach(name=>video.removeEventListener(name,check));};
    const check=()=>{if(video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0){cleanup();resolve();}};
    const timer=setTimeout(()=>{cleanup();reject(Error('Camera frame timed out'));},timeoutMs);
    events.forEach(name=>video.addEventListener(name,check));check();
  });
}
