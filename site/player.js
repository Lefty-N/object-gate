import * as recognition from './recognition-engine.js';

export async function mountGate({engine=recognition,media=navigator.mediaDevices}={}){
  const $=id=>document.getElementById(id),gate=document.querySelector('.gate'),video=$('camera');
  const latch=PrecisionCore.stable();
  let loaded=false,stream=null,generation=0,inFlight=false,requesting=false,facing='environment',multiple=false,success=false,candidateId=null;
  function status(text){if($('status').textContent!==text)$('status').textContent=text;}
  function controls(){
    $('start').hidden=!!stream||requesting||success;$('start').disabled=!loaded||inFlight||requesting;
    $('stop').hidden=!stream&&!requesting;$('switch').hidden=!stream||!multiple;$('switch').disabled=inFlight||requesting;
  }
  function stop(){
    generation++;if(stream)stream.getTracks().forEach(track=>track.stop());
    stream=null;requesting=false;video.srcObject=null;video.hidden=true;$('placeholder').hidden=success;candidateId=null;latch.reset();controls();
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
    finally{inFlight=false;controls();}
    if(id===generation&&stream)setTimeout(()=>scan(id),160);
  }
  async function start(){
    if(!loaded||inFlight||requesting)return;success=false;stop();$('found').hidden=true;$('enter').hidden=true;
    const id=generation;requesting=true;controls();status('カメラの使用を許可してください。');
    try{
      if(!isSecureContext||!media?.getUserMedia){const e=Error();e.name='UnsupportedCamera';throw e;}
      const received=await media.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:720}},audio:false});
      if(id!==generation){received.getTracks().forEach(track=>track.stop());return;}
      stream=received;video.srcObject=stream;await video.play();if(id!==generation)return;
      requesting=false;video.hidden=false;$('placeholder').hidden=true;gate.dataset.state='scanning';controls();status('手元の鍵を枠の中央に映してください。');
      media.enumerateDevices?.().then(devices=>{multiple=devices.filter(d=>d.kind==='videoinput').length>1;if(id===generation)controls();}).catch(()=>{});
      scan(id);
    }catch(e){
      if(id!==generation)return;stop();gate.dataset.state='ready';
      status(e.name==='NotAllowedError'?'カメラの使用を許可して、もう一度お試しください。':e.name==='UnsupportedCamera'?'このブラウザではカメラをひらけません。別のブラウザでお試しください。':'カメラをひらけませんでした。もう一度お試しください。');
    }
  }
  $('start').onclick=start;
  $('stop').onclick=()=>{stop();gate.dataset.state='ready';status('準備ができたら、もう一度かざしてください。');};
  $('switch').onclick=()=>{if(inFlight)return;facing=facing==='environment'?'user':'environment';start();};
  $('enter').onclick=stop;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&(stream||requesting)){stop();gate.dataset.state='ready';status('準備ができたら、もう一度かざしてください。');}});
  window.addEventListener('pagehide',stop);
  try{const config=await engine.prepare();document.querySelector('.brand p').textContent=config.brand;document.title=config.brand+'｜物語の入口';const heading=$('gate-title');heading.replaceChildren();config.headline.forEach((line,i)=>{if(i)heading.append(document.createElement('br'));heading.append(document.createTextNode(line));});document.querySelector('.instruction').textContent=config.instruction;loaded=true;gate.dataset.state='ready';status('カメラをひらいて、手元の鍵をかざしてください。');controls();}
  catch{gate.dataset.state='error';status('準備ができませんでした。ページを再読み込みしてください。');}
}
if(document.body.dataset.qaManual!=='true')mountGate();
