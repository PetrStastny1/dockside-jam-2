// Exact reference comparison for the display scheduler's two ramp envelopes.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
import {spec,w} from '../campaign043/geometry-masks.mjs';import {forwardMotion044} from '../../motion044.mjs';import {apronIntervals044 as candidate} from '../../voyage044.mjs';
const base=execFileSync('git',['show','c984cc69d9ecf6d9de63ec1cace186c020da5e6e:postcard/voyage044.mjs']);const {apronIntervals044:reference}=await import('data:text/javascript;base64,'+base.toString('base64'));
const bank=JSON.parse(fs.readFileSync('three-forward-atlas.json')),old=JSON.parse(fs.readFileSync('three-atlas.json'));let count=0,samples=0,a0=0,a1=0;
for(const[k,rr]of Object.entries(bank))for(const r of rr){const {from,end,dest}=spec(k,0n),dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null,raw=Buffer.from(r.data??old[k][r.ref].data,'base64'),p=[];
 for(let n=0;n<raw.length;n+=7)p.push({x:raw.readInt16BE(n)/2000,z:raw.readInt16BE(n+2)/2000,yaw:raw.readInt16BE(n+4)/4000,dir:raw.readInt8(n+6)});
 Object.assign(p[0],{x:from.x,z:from.z,yaw:from.yaw});Object.assign(p.at(-1),{x:end.x,z:end.z,yaw:0});let q=forwardMotion044(w,p,dock);
 let t=performance.now(),a=reference(w,q);a0+=performance.now()-t;t=performance.now();let b=candidate(w,q);a1+=performance.now()-t;assert.deepEqual(a,b,k);
 if(q.sampleFootprint)for(let i=0;i<=64;i++){const t=q.T*i/64,a=q.sample(t),b=q.sampleFootprint(t);for(const v of ['x','z','yaw'])assert(Object.is(a[v],b[v]),k+' '+v);samples++;}count++;
}
const report={method:'All retained 0.4.5 certified raw tracks. Strict deep equality of original and candidate ramp reservation intervals, Object.is equality for 65 footprint samples each. Timings unthrottled node; not actual browser input latency.',count,samples,referenceMS:a0,candidateMS:a1,pass:true};fs.writeFileSync('evidence/campaign046/apron-equivalence.json',JSON.stringify(report,null,2));console.log(report);
