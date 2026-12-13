import * as recognition from './recognition-engine.js';
import {attachCamera,openStableCamera} from './camera-session.js';
import {deadline} from './runtime-policy.js';

export async function mountGate({engine=recognition,media=navigator.mediaDevices}={}){
  const $=id=>document.getElementById(id),gate=document.querySelector('.gate'),video=$('camera');
  const latch=PrecisionCore.stable({frames:2,holdMs:450});
  let loaded=false,modelsReady=false,preparing=null,stream=null,generation=0,inFlight=false,requesting=false,facing='environment',multiple=false,success=false,candidateId=null,restartWhenIdle=false;
  function warm(){
    preparing??=deadline(Promise.resolve().then(()=>engine.prepareModels?.()),240000,'Preparation timed out').then(()=>{modelsReady=true;}).catch(e=>{preparing=null;throw e;});
    return preparing;
  }
  function status(text){if($('status').textContent!==text)$('status').textContent=text;}
  function controls(){
    $('start').hidden=!!stream||requesting||success;$('start').disabled=!loaded||inFlight||requesting;
    $('stop').hidden=!stream&&!requesting;$('switch').hidden=!stream||!multiple;$('switch').disabled=requesting;
  }
  function stop(){
    generation++;restartWhenIdle=false;if(stream)stream.getTracks().forEach(track=>track.stop());
    stream=null;requesting=false;video.pause();video.srcObject=null;video.hidden=true;$('placeholder').hidden=success;candidateId=null;latch.reset();controls();
  }
  async function scan(id){
    if(id!==generation||!stream||inFlight)return;inFlight=true;controls();
    try{
      const result=await engine.recognize(video);if(id!==generation)return;
      if(candidateId!==result.productId){latch.reset();candidateId=result.productId;}
      if(latch.update(result.match,performance.now(),result.ms)){
        success=true;stop();gate.dataset.state='success';$('found').hidden=false;$('enter').href=result.destination;$('enter').hidden=false;
        status('鍵が見つかりました。物語の向こうへ。');return;
      }
      status(result.match?'そのまま、少しお待ちください。':result.regionOK?'手元の鍵を枠の中央に映してください。':'手元の鍵が、枠に入るように映してください。');
    }catch{if(id===generation){stop();gate.dataset.state='ready';status('もう一度、カメラをひらいてお試しください。');}}
    finally{inFlight=false;controls();if(restartWhenIdle){restartWhenIdle=false;start();}}
    if(id===generation&&stream)setTimeout(()=>scan(id),160);
  }
  async function start(){
    if(!loaded||inFlight||requesting)return;success=false;stop();$('found').hidden=true;$('enter').hidden=true;
    const id=generation;requesting=true;controls();status('カメラの使用を許可してください。');
    try{
      if(!isSecureContext||!media?.getUserMedia){const e=Error();e.name='UnsupportedCamera';throw e;}
      const opened=await openStableCamera(media,facing,()=>id!==generation);
      if(id!==generation){opened.stream.getTracks().forEach(track=>track.stop());return;}
      stream=opened.stream;multiple=opened.multiple;$('placeholder').hidden=true;await attachCamera(video,stream);if(id!==generation)return;
      requesting=false;video.hidden=false;$('placeholder').hidden=true;gate.dataset.state='scanning';controls();
      status(modelsReady?'手元の鍵を枠の中央に映してください。':'カメラはそのままで、少しお待ちください。');
      await warm();if(id!==generation)return;status('手元の鍵を枠の中央に映してください。');scan(id);
    }catch(e){
      if(id!==generation)return;stop();gate.dataset.state='ready';
      status(e.name==='NotAllowedError'?'カメラの使用を許可して、もう一度お試しください。':e.name==='UnsupportedCamera'?'このブラウザではカメラをひらけません。別のブラウザでお試しください。':'カメラをひらけませんでした。もう一度お試しください。');
    }
  }
  $('start').onclick=start;
  $('stop').onclick=()=>{stop();gate.dataset.state='ready';status('準備ができたら、もう一度かざしてください。');};
  $('switch').onclick=()=>{if(requesting)return;facing=facing==='environment'?'user':'environment';stop();status('カメラを切り替えています…');if(inFlight)restartWhenIdle=true;else start();};
  $('enter').onclick=stop;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&(stream||requesting)){stop();gate.dataset.state='ready';status('準備ができたら、もう一度かざしてください。');}});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
  const patience=setTimeout(()=>{if(!modelsReady)status('はじめての準備には、少し時間がかかります。このままお待ちください。');},7000);
  try{const config=await deadline(engine.prepare(),30000,'Preparation timed out');document.querySelector('.brand p').textContent=config.brand;document.title=config.brand+'｜物語の入口';const heading=$('gate-title');heading.replaceChildren();config.headline.forEach((line,i)=>{if(i)heading.append(document.createElement('br'));heading.append(document.createTextNode(line));});document.querySelector('.instruction').textContent=config.instruction;loaded=true;gate.dataset.state='ready';status('カメラをひらいて、手元の鍵をかざしてください。');controls();
    // Paint the available camera control before any heavy model initialization.
    setTimeout(()=>warm().catch(()=>{if(!stream)status('カメラをひらいて、もう一度お試しください。');}).finally(()=>clearTimeout(patience)),0);}
  catch{gate.dataset.state='error';status('準備ができませんでした。Safariでページを再読み込みしてお試しください。');}
  finally{if(!loaded)clearTimeout(patience);}
}
if(document.body.dataset.qaManual!=='true')mountGate();
