(function(root){'use strict';
function normalize(v){const n=Math.hypot(...v);if(!Number.isFinite(n)||!n)throw Error('Invalid embedding');return Array.from(v,x=>x/n);}
function cosine(a,b){if(a.length!==b.length)throw Error('Embedding shape mismatch');return a.reduce((s,x,i)=>s+x*b[i],0);}
// Every pixel outside the selected object is a constant, never the camera background.
function foreground(rgba,w,h,mask,mw,mh,threshold=.5){if(mask.length!==mw*mh||rgba.length!==w*h*4)throw Error('Mask shape mismatch');let x0=w,y0=h,x1=-1,y1=-1,count=0;const pixels=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,inside=Number.isFinite(mask[Math.min(mh-1,Math.floor(y*mh/h))*mw+Math.min(mw-1,Math.floor(x*mw/w))])&&mask[Math.min(mh-1,Math.floor(y*mh/h))*mw+Math.min(mw-1,Math.floor(x*mw/w))]>=threshold;pixels[i*4]=inside?rgba[i*4]:128;pixels[i*4+1]=inside?rgba[i*4+1]:128;pixels[i*4+2]=inside?rgba[i*4+2]:128;pixels[i*4+3]=255;if(inside){count++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
if(!count)return null;return {pixels,box:[x0,y0,x1-x0+1,y1-y0+1],count,fraction:count/(w*h)};}
function validRegion(box,w,h,fraction){return box.every(Number.isFinite)&&fraction>=.006&&fraction<=.72&&box[2]/w<.96&&box[3]/h<.96;}
function identify(dino,mobile,bank,limits={dino:.75,mobile:.70}){if(!bank.length)return {match:false,dino:-1,mobile:-1};const scores=bank.map(r=>({referenceName:r.name,dino:cosine(dino,r.dino),mobile:cosine(mobile,r.mobile)}));const best=scores.sort((a,b)=>(b.dino+b.mobile)-(a.dino+a.mobile))[0];return {...best,match:best.dino>=limits.dino&&best.mobile>=limits.mobile};}
function stable({frames=3,holdMs=1400,maxGapMs=1000}={}){let last=null,since=null,n=0;return {reset(){last=since=null;n=0;},update(ok,now,processingMs=0){if(!ok||last!==null&&now-last>maxGapMs+processingMs){since=null;n=0;}last=ok?now:null;if(ok){since??=now;n++;}return ok&&n>=frames&&now-since>=holdMs;}};}
root.PrecisionCore={normalize,cosine,foreground,validRegion,identify,stable};if(typeof module!=='undefined')module.exports=root.PrecisionCore;
})(globalThis);
