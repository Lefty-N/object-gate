export const FEATURE_SPACE='dinov2-small-fp32_mobilenetv1-224_magictouch-v2';
export const ID=/^[a-z0-9][a-z0-9-]{0,63}$/;
function string(value,max=120){if(typeof value!=='string'||!value.trim()||value.length>max)throw Error('Invalid text');return value;}
export function destination(value){const url=new URL(string(value,2048));if(url.protocol!=='https:'||url.username||url.password)throw Error('HTTPS URL required');return url.href;}
export function validateBank(bank){
  if(bank.schemaVersion!==1||bank.featureSpace!==FEATURE_SPACE||!Array.isArray(bank.references)||bank.references.length<3||bank.references.length>60)throw Error('Invalid reference bank');
  for(const ref of bank.references){string(ref.name);for(const [key,size] of [['dino',384],['mobile',1024]]){const v=ref[key];if(!Array.isArray(v)||v.length!==size||v.some(n=>typeof n!=='number'||!Number.isFinite(n))||Math.abs(Math.hypot(...v)-1)>.002)throw Error('Invalid feature vector');}}
  return bank;
}
export function validateCatalog(catalog){
  if(catalog.schemaVersion!==1||!Array.isArray(catalog.products)||!Array.isArray(catalog.gates)||!catalog.gates.length)throw Error('Invalid catalog');
  const ids=new Set();for(const p of catalog.products){if(!ID.test(p.id)||ids.has(p.id)||p.bank!==`products/${p.id}/references.json`)throw Error('Invalid product');ids.add(p.id);string(p.name);for(const k of ['dino','mobile'])if(typeof p.thresholds?.[k]!=='number'||p.thresholds[k]<0||p.thresholds[k]>1)throw Error('Invalid threshold');}
  const gates=new Set();for(const g of catalog.gates){if(!ID.test(g.id)||gates.has(g.id))throw Error('Invalid gate');gates.add(g.id);string(g.brand,80);string(g.instruction,160);if(!Array.isArray(g.headline)||g.headline.length<1||g.headline.length>2)throw Error('Invalid headline');g.headline.forEach(s=>string(s,80));if(!Array.isArray(g.routes)||!g.routes.length)throw Error('Empty gate');const routes=new Set();for(const route of g.routes){if(!ids.has(route.productId)||routes.has(route.productId))throw Error('Unknown or duplicated product');routes.add(route.productId);destination(route.destination);}}
  if(!gates.has(catalog.defaultGate))throw Error('Unknown default gate');return catalog;
}
export function selectGate(catalog,id){const gate=catalog.gates.find(g=>g.id===(id||catalog.defaultGate));if(!gate)throw Error('Unknown gate');return gate;}
export function matchProducts(dino,mobile,products,margin=.035){
  const ranked=products.map(p=>({...PrecisionCore.identify(dino,mobile,p.references,p.thresholds),productId:p.id,destination:p.destination})).map(p=>({...p,score:(p.dino+p.mobile)/2})).sort((a,b)=>b.score-a.score);
  const best=ranked[0];if(!best)return {match:false};
  if(ranked[1]&&best.score-ranked[1].score<margin)return {match:false,ambiguous:true};
  return {match:best.match,productId:best.match?best.productId:null,destination:best.match?best.destination:null};
}
