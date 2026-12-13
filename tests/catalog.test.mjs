import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../site/precision-core.js';
import {validateCatalog,validateBank,selectGate,destination,matchProducts} from '../site/catalog.js';
const catalog=JSON.parse(fs.readFileSync(new URL('../site/catalog.json',import.meta.url)));
const bank=JSON.parse(fs.readFileSync(new URL('../site/products/cream-charm/references.json',import.meta.url)));
test('published catalog and references resolve without a game-specific engine',()=>{assert.equal(validateCatalog(catalog),catalog);assert.equal(validateBank(bank),bank);assert.equal(selectGate(catalog).id,'lyrical-scape');assert.throws(()=>selectGate(catalog,'unknown'));});
test('only configured HTTPS destinations may be used',()=>{assert.equal(destination('https://example.org/game/'),'https://example.org/game/');for(const s of ['javascript:alert(1)','data:text/html,test','http://example.org','https://user:pass@example.org'])assert.throws(()=>destination(s));});
test('product bank paths cannot escape their directory',()=>{const c=structuredClone(catalog);c.products[0].bank='../secrets';assert.throws(()=>validateCatalog(c));});
test('feature spaces and malformed vectors are rejected before inference',()=>{const b=structuredClone(bank);b.featureSpace='another-model';assert.throws(()=>validateBank(b));b.featureSpace=bank.featureSpace;b.references[0].dino[0]=NaN;assert.throws(()=>validateBank(b));});
test('different products map to their own destination and ambiguous products stay closed',()=>{const a={id:'one',destination:'https://example.org/one',thresholds:{dino:.75,mobile:.7},references:[{name:'a',dino:[1,0],mobile:[1,0]}]},b={id:'two',destination:'https://example.org/two',thresholds:a.thresholds,references:[{name:'b',dino:[0,1],mobile:[0,1]}]};assert.equal(matchProducts([1,0],[1,0],[a,b]).destination,a.destination);assert.equal(matchProducts([0,1],[0,1],[a,b]).destination,b.destination);assert.equal(matchProducts([1,0],[1,0],[a,{...a,id:'duplicate'}]).match,false);});
test('a single product retains the prototype decision rule',()=>{const ref=bank.references[0],p={...catalog.products[0],references:bank.references,destination:catalog.gates[0].routes[0].destination};assert.equal(matchProducts(ref.dino,ref.mobile,[p]).match,true);});
test('the page does not contain diagnostics, registration controls or a hard-coded game URL',()=>{const html=fs.readFileSync(new URL('../site/index.html',import.meta.url),'utf8');for(const s of ['id="output"','id="score"','id="report"','id="gallery"','<input','<details','<canvas','lyrical-scape-pilot'])assert.equal(html.includes(s),false,s);});

test('Lyrical Scape camera route explicitly enters the teaser before music and story',()=>{const route=selectGate(catalog,'lyrical-scape').routes.find(r=>r.productId==='cream-charm');const url=new URL(route.destination);assert.equal(url.origin,'https://lefty-n.github.io');assert.equal(url.pathname,'/lyrical-scape-pilot/');assert.equal(url.searchParams.get('teaser'),'1');});
