/** Independent release representation / route-selection / motion equivalence.
 * Start from 0.4.5 source and the actual production entry; never look up
 * expected values through the new codec. Run from postcard/. */
import fs from 'node:fs';import assert from'node:assert/strict';import {createHash} from'node:crypto';import {gzipSync}from'node:zlib';
import {w,spec} from '../campaign043/geometry-masks.mjs';
import {forwardMotion044} from '../../motion044.mjs';
import {atlasGeometry, lookupForwardAtlas as oldPlan} from '../../three-paths.mjs';
import {decodeForwardPoints046, lookupForwardAtlas as newPlan} from '../../forward-paths046.mjs';
const file=k=>fs.readFileSync(k),json=k=>JSON.parse(file(k)),sha=b=>createHash('sha256').update(b).digest('hex');
const src=json('three-forward-atlas.json'),legacy=json('three-atlas.json'),packed=json('forward-bank046.json');
const report={method:'Lossless re-encode every ordered key, mask and original signed integer. Check all profile constants and sample every path over its complete duration at 120 Hz (including endpoints). Also compare the two planners on each route mask complement, empty mask and reproducible mixed occupancies. Local CPU replay, not device or visual tests.',files:Object.fromEntries(['three-atlas.json','three-paths.mjs','three-forward-atlas.json','forward-bank046.json','forward-paths046.mjs','motion044.mjs'].map(k=>[k,sha(file(k))])),keys:0,records:0,legacyReferences:0,points:0,timedSamples:0,plannerComparisons:0,direct:0,spliced:0,unavailable:0}; 
// The comparison represents c984cc6 (0.4.5), not two arbitrary copies of newer code.
// 0.9.3 drives the same roads faster on purpose. Put the original limits back: nothing else in the motion may differ.
const originalMotion=String(file('motion044.mjs')).replace(',sampleFootprint:t=>arc(distanceAtTime(t))','')
 .replace(/EASE=\.00052;\n[\s\S]*?const BRAKE=ACC;/,'EASE=.00052,MAX_V=4.5,MAX_W=319.99994*Math.PI/180,ACC=17,BRAKE=17;').replace('MAX_V-2*TEMPO*bend','MAX_V-2*bend');
assert.equal(sha(originalMotion),'1b0864790ea82a65c89123f6656e58437d945d644b5f3a2ae3ec24775adc2333');
assert.equal(report.files['three-paths.mjs'],'a65a7cfbe5b4ca3d2b6dbe06af1d8b4324f05caa256f54beeda58232beb7efd4');
assert.equal(report.files['three-forward-atlas.json'],'408f70ce444917844f4d8ee892adbca36477ad8515bc69c0859a672e007ef350');
assert.equal(report.files['three-atlas.json'],'577b96b3447f267ef1def1338162646e5825892ed8d726fc9690401647abe511');
const fullMask=(1n<<BigInt(atlasGeometry(w).list.length))-1n;
assert.deepEqual(Object.keys(packed),Object.keys(src));
const same=(a,b,k)=>{if(!Object.is(a,b))throw Error(k+': '+a+' != '+b);};
const scalarProps=['T','duration','len','maxDeviation','rampEntryTime','minNose','clearance'],motionProps=['x','z','yaw','speed','turn','acc','acceleration','distance'];
const cacheTests=[0,.031,.13,.29,.43,.65,.82,.97,1];
function compareSelected(key,mask,shiftYaw){
 const {from,dest,obstacles:o}=spec(key,mask);
 if(shiftYaw&&from.yaw>Math.PI)from.yaw-=Math.PI*2;
 const a=oldPlan(w,from,dest,o),b=newPlan(w,from,dest,o),c=newPlan(w,from,dest,o);
 report.plannerComparisons++;
 if(!a){same(b,null,key);report.unavailable++;return;}
 assert.ok(b&&c,key);same(a.method,b.method,key);
 for(const p of scalarProps)same(a[p],b[p],key);
 for(const t of cacheTests){
  const pa=a.sample(a.T*t),pb=b.sample(b.T*t),pc=c.sample(c.T*t);
  for(const p of motionProps){same(pa[p],pb[p],key);same(pb[p],pc[p],key);}
 }
 report[a.method==='forward-atlas'?'direct':'spliced']++;
}
let seed=0x594821f5;const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
for(const [k,recs] of Object.entries(src)){
 report.keys++;const {from,end,dest}=spec(k,0n),dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 same(packed[k].length,recs.length,k);
 for(const [i,rec]of recs.entries()){
  const id=k+'@'+i,raw=Buffer.from(rec.data??legacy[k][rec.ref].data,'base64'),p=decodeForwardPoints046(packed[k][i][1]);
  report.records++;report.legacyReferences+=Number(rec.ref!=null);
  same(packed[k][i][0],rec.mask,id);
  const old=[],back=Buffer.alloc(p.length*7);same(raw.length,back.length,id); 
  for(let n=0;n<p.length;n++){
   const off=n*7,a=p[n];
   old.push({x:raw.readInt16BE(off)/2000,z:raw.readInt16BE(off+2)/2000,yaw:raw.readInt16BE(off+4)/4000,dir:raw.readInt8(off+6)});
   same(a.x,old[n].x,id);same(a.z,old[n].z,id);same(a.yaw,old[n].yaw,id);same(a.dir,old[n].dir,id);
   back.writeInt16BE(Math.round(a.x*2000),off);back.writeInt16BE(Math.round(a.z*2000),off+2);back.writeInt16BE(Math.round(a.yaw*4000),off+4);back.writeInt8(a.dir,off+6);
  }
  assert.ok(raw.equals(back),id);report.points+=p.length;
  for(const pt of [old,p]){Object.assign(pt[0],{x:from.x,z:from.z,yaw:from.yaw});Object.assign(pt.at(-1),{x:end.x,z:end.z,yaw:0});}
  const a=forwardMotion044(w,old,dock),b=forwardMotion044(w,p,dock);
  for(const n of scalarProps)same(a[n],b[n],id);
  const frames=Math.max(2,Math.ceil(a.T*120));
  for(let j=0;j<=frames;j++){
   const t=a.T*j/frames,pa=a.sample(t),pb=b.sample(t),foot=b.sampleFootprint(t);
   for(const n of motionProps)same(pa[n],pb[n],id);
   for(const n of ['x','z','yaw'])same(foot[n],pa[n],id);
   report.timedSamples++;
  }
  compareSelected(k,fullMask^BigInt('0x'+rec.mask),true);
 }
 compareSelected(k,0n,false);
 for(let j=0;j<20;j++){const m=(BigInt(rng()&63)<<32n)|BigInt(rng()&rng());compareSelected(k,m,(j&1)===1);}
}
assert.ok(report.spliced>0,'Need a splice witness');report.packedRawBytes=file('forward-bank046.json').length;report.packedGzipBytes=gzipSync(file('forward-bank046.json')).length;report.pass=true;
fs.mkdirSync('evidence/campaign046',{recursive:true});fs.writeFileSync('evidence/campaign046/atlas-parity.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
