// Feed real 0.4.5 scheduling requests into either checkout; independent of visual rendering.
// Usage: QA_ROOT=/checkout/postcard node tests/campaign046/replay-reservations.mjs
import fs from 'node:fs/promises';import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const fixture=JSON.parse(await fs.readFile(process.env.QA_FIXTURE||'/tmp/dockside046-reservations.json')), root=resolve(process.env.QA_ROOT||'.'),load=f=>import(pathToFileURL(join(root,f)));
const {reserveDrive044}=await load('traffic044.mjs'),{forwardMotion044}=await load('motion044.mjs'),{apronIntervals044}=await load('voyage044.mjs');const w={...fixture.w,THREE:{Vector3:class {constructor(x,y,z){Object.assign(this,{x,y,z})}}}};
let completed=0,all=[],last,requests=fixture.cases,poses=0,h=createHash('sha256');const times=[],jobs=[];
for(const [i,row] of requests.entries()){
 const r=row,drive=forwardMotion044(w,r.points,r.aboard?{}:null);const {now,id,earliest,gateOffset,extraUntil,windows}=r;
 const refs=r.refs.map(b=>({...b,drive:jobs[b.idx].drive}));const o={jobs:refs,now,earliest,gateOffset,extraUntil,id,drive,minEnd:r.minEnd??-Infinity,gateTime:r.gateTime??-Infinity,releaseAt:j=>j.release??Infinity,
 blocked(p,s){if(!windows.length)return null;const swept=apronIntervals044(w,p);for(const v of windows){const a=swept[v.d];if(!a)continue;const lo=s+a.first,hi=s+a.last;if(lo<v.end&&hi>v.start)return {time:Math.max(lo,v.start),lo:Math.max(lo,v.start),hi:Math.min(hi,v.end),active:true};}return null;}};
 const t=performance.now(),a=reserveDrive044(o),ms=performance.now()-t;times.push(ms);jobs[i]=a;const res=a&&[a.start,a.end,a.drive.stageLocal??null,a.drive.stageWait??null,a.drive.approachDelay??null,a.drive.yieldDelay??null];
 try{assert.ok(res?.every((x,k)=>x===r.truth[k]||(Number.isFinite(x)&&Number.isFinite(r.truth[k])&&Math.abs(x-r.truth[k])<1e-7)),JSON.stringify([res,r.truth]));h.update(JSON.stringify(res))}catch(e){console.error('Mismatch at fixture index',i,'level',r.n,'tap',r.i,r.id);throw e;}
 for(let k=0;k<=60;k++){let s=a.drive.sample(k*(a.end-a.start)/60);h.update(JSON.stringify([s.x,s.z,s.yaw,s.turn,s.speed,s.acc,s.acceleration]));poses++}
 if(process.env.QA_DETAIL&&ms>10)console.log(JSON.stringify({n:r.n,i:r.i,id:r.id,ms}));completed++;
}
const sorted=times.slice().sort((a,b)=>a-b), report={completed,poses,poseHash:h.digest('hex'),elapsedMs:times.reduce((a,b)=>a+b,0),unthrottledMedianMs:sorted[sorted.length>>1],unthrottledMaxMs:sorted.at(-1),method:'Node, synchronous reserveDrive044 only, route objects reconstructed fresh per request from a real chronological 0.4.5 Chrome session; not a CDP/phone/tap benchmark.'};console.log(JSON.stringify(report));
