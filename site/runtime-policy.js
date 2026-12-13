// Apple devices use CPU features; segmentation workers are capability-tested with a main-thread fallback.
export function runtimePolicy(nav=globalThis.navigator||{}){
  const ua=nav.userAgent||'',appleMobile=/iPhone|iPad|iPod/.test(ua)||(nav.platform==='MacIntel'&&nav.maxTouchPoints>1);
  const safari=/AppleWebKit/.test(ua)&&!/Chrome|Chromium|Edg|OPR|Firefox|FxiOS|CriOS/.test(ua);
  return {appleMobile,preferMainThread:appleMobile||safari,tensorBackend:appleMobile||safari?'cpu':null};
}
export function deadline(promise,ms,message='Operation timed out'){
  let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})]).finally(()=>clearTimeout(timer));
}
