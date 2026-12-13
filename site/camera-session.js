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

// Prefer the physical 1× rear camera over a virtual multi-lens/ultra-wide device.
// Keep the selected device for the complete scan; never reconfigure it per frame.
export function selectCameraDevice(devices,facing='environment',currentId=null){
  const cameras=devices.filter(d=>d.kind==='videoinput'&&d.deviceId),current=cameras.find(d=>d.deviceId===currentId);
  const rear=/back|rear|environment|背面|後面|后置|arrière|rück|trasera|posteriore/i,front=/front|user|前面|前置|facetime|avant/i;
  const candidates=cameras.filter(d=>(facing==='environment'?rear:front).test(d.label||''));
  const score=d=>(/ultra|超広角|triple|dual|デュアル|トリプル|fusion|0[.,]5|tele|望遠/i.test(d.label)?-10:0)+(/^(back camera|rear camera|背面カメラ|後面カメラ)$/i.test(d.label.trim())?5:0)+(d.deviceId===currentId?1:0);
  return candidates.sort((a,b)=>score(b)-score(a))[0]?.deviceId||current?.deviceId||null;
}
const stopTracks=stream=>stream?.getTracks().forEach(track=>track.stop());
export async function openStableCamera(media,facing='environment',cancelled=()=>false){
  const enumerate=async()=>{try{return await deadline(Promise.resolve(media.enumerateDevices?.()||[]),2500,'Camera listing timed out');}catch{return [];}};
  const supported=media.getSupportedConstraints?.()||{},base={width:{ideal:1280},height:{ideal:720},frameRate:{ideal:15,max:30},...(supported.resizeMode?{resizeMode:'none'}:{})};
  let devices=await enumerate(),chosen=selectCameraDevice(devices,facing),stream;
  const acquire=async id=>media.getUserMedia({video:{...base,...(id?{deviceId:{exact:id}}:{facingMode:{ideal:facing}})},audio:false});
  const check=()=>{if(cancelled()){stopTracks(stream);const e=Error('Camera request cancelled');e.name='AbortError';throw e;}};
  try{
    check();try{stream=await acquire(chosen);}catch(e){if(!chosen||!['OverconstrainedError','NotFoundError'].includes(e.name))throw e;stream=await acquire(null);}
    check();devices=await enumerate();check();
    const current=stream.getVideoTracks?.()[0]?.getSettings?.().deviceId,physical=selectCameraDevice(devices,facing,current);
    if(physical&&physical!==current){stopTracks(stream);stream=null;try{stream=await acquire(physical);}catch(e){if(!['OverconstrainedError','NotFoundError'].includes(e.name))throw e;stream=await acquire(current);}check();}
    const track=stream.getVideoTracks?.()[0],zoom=track?.getCapabilities?.().zoom;
    if(zoom&&zoom.min<=1&&zoom.max>=1&&track.getSettings?.().zoom!==1){try{await track.applyConstraints({advanced:[{zoom:1}]});}catch{/* Unsupported camera controls retain native focus and zoom. */}}
    check();return {stream,multiple:devices.filter(d=>d.kind==='videoinput').length>1};
  }catch(e){stopTracks(stream);throw e;}
}
