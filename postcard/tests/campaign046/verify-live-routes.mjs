/** Exhaustively compares the chosen spatial route for the certified campaign
 * inputs (including assists). Input is a prefix produced by the independent
 * tests/campaign045/aid-masks.mjs 1 100 PREFIX. Old planner is the unchanged
 * reference; no path-solving / route generation occurs during the release. */
import fs from'node:fs';import assert from'node:assert/strict';import {createHash}from'node:crypto';
import {spec,w} from'../campaign043/geometry-masks.mjs';import {lookupForwardAtlas as baseline} from'../../three-paths.mjs';import {lookupForwardAtlas as release}from'../../forward-paths046.mjs';
const prefix=process.argv[2];if(!prefix)throw Error('Supply the prefix of 100 aid-masks outputs.');
const byKey=new Map(),res={source:'tests/campaign045/aid-masks.mjs; all 100 campaign levels including legal extra-bay/crane states',levels:0,states:0,legalTransitions:0,perLevelTicketSets:0,distinctTickets:0,direct:0,spliced:0,profileChecks:0,missing:0,differences:0};
for(let l=1;l<=100;l++){
 const a=JSON.parse(fs.readFileSync(prefix+'-'+l+'.json'));assert.equal(a.level,l);assert.equal(a.invalid,0);res.levels++;res.states+=a.states;res.legalTransitions+=a.moves;
 for(const[k,ms]of Object.entries(a.needs)){if(!byKey.has(k))byKey.set(k,new Set);const set=byKey.get(k);for(const m of ms)set.add(m);res.perLevelTicketSets+=ms.length;}
}
// Compare every ticket's exact chosen knot coordinates, duration, distance,
// ramp entry time and route kind. Cache the reference for equivalent record
// choices only for direct paths (this name is verified independently against
// the ordered original masks). The legacy planner still handles every splice.
const source=JSON.parse(fs.readFileSync('three-forward-atlas.json'));const sig=createHash('sha256');
for(const [k,inputs]of byKey){
 const recs=(source[k]||[]).map(r=>BigInt('0x'+r.mask)),old=new Map;
 for(const m of inputs){
  const mask=BigInt('0x'+m),{from,dest,obstacles:o}=spec(k,mask);
  if(from.yaw>Math.PI)from.yaw-=Math.PI*2;
  const id=recs.findIndex(v=>(v&mask)===0n);
  let a=id>=0&&old.get(id);if(!a){a=baseline(w,from,dest,o);if(id>=0){assert.equal(a?.method,'forward-atlas');old.set(id,a);}}
  const b=release(w,from,dest,o);res.distinctTickets++;if(!a||!b){res.missing++;continue;}
  assert.equal(a.method,b.method);assert.equal(a.T,b.T);assert.equal(a.len,b.len);assert.equal(a.rampEntryTime,b.rampEntryTime);assert.equal(a.sampled.length,b.sampled.length);
  for(let i=0;i<a.sampled.length;i++){const u=a.sampled[i],v=b.sampled[i];for(const n of ['x','z','yaw','dir'])if(!Object.is(u[n],v[n]))throw Error('different '+k+':'+m+' @ '+i+' '+n);}
  res.profileChecks+=a.sampled.length;res[a.method==='forward-atlas'?'direct':'spliced']++;sig.update(k+';'+m+';'+a.method+';'+a.T+';'+a.len+'\n');
 }
}
res.selectionDigest=sig.digest('hex');res.pass=!res.missing&&!res.differences;
fs.mkdirSync('evidence/campaign046',{recursive:true});fs.writeFileSync('evidence/campaign046/atlas-live-equivalence.json',JSON.stringify(res,null,2)+'\n');console.log(JSON.stringify(res));assert.ok(res.pass);
