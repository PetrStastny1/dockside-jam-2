import fs from 'node:fs';import{dirname}from'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {w,spec} from '../campaign043/geometry-masks.mjs';import {geometryCertificate} from '../campaign043/geometry-proof.mjs';import {forwardMotion044,TEMPO} from '../../motion044.mjs';
const a=JSON.parse(fs.readFileSync('three-forward-atlas.json')),legacy=JSON.parse(fs.readFileSync('three-atlas.json'));
const report={method:'Recompute original continuous OBB certificate for every record, including obstacles à mask and quay/ramp/deck. Rounding is bounded by the OBB displacement budget; run each rebuilt timed route at 120 Hz, measuring yaw, speed and nose displacement. Not physical-phone or visual-tilt testing.',routes:0,samples:0,negativeSamples:0,earlyRampSamples:0,minForward:1,maxReverse:0,maxDeviation:0,maxAngularDeg:0,maxLinear:0,errors:[],hashes:{}};
for(const name of ['motion044.mjs','three-paths.mjs','three-forward-atlas.json'])report.hashes[name]=createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const lin=[],curve=[],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));let active;
for(const [k,recs] of Object.entries(a)){const {from,end,dest}=spec(k,0n),dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 for(const [idx,rec] of recs.entries()){active=k+'@'+idx;const data=rec.data??legacy[k][rec.ref].data,raw=Buffer.from(data,'base64'),cert=geometryCertificate(k,data);
  assert.ok(cert.valid,active+' original certificate');assert.equal(cert.mask&~BigInt('0x'+rec.mask),0n,active+' obstacle certificate');
  const ps=Array.from({length:raw.length/7},(_,i)=>({x:raw.readInt16BE(i*7)/2000,z:raw.readInt16BE(i*7+2)/2000,yaw:raw.readInt16BE(i*7+4)/4000,dir:raw.readInt8(i*7+6)}));
  Object.assign(ps[0],{x:from.x,z:from.z,yaw:from.yaw});Object.assign(ps.at(-1),{x:end.x,z:end.z,yaw:0});
  let q;try{q=forwardMotion044(w,ps,dock);}catch(e){throw Error(active+' '+e);}
  assert(q.minNose>0,active+' nonpositive forward lower bound');assert(q.maxDeviation<.000521);assert(q.rampEntryTime>=-1e-10);
  report.minForward=Math.min(report.minForward,q.minNose);report.maxDeviation=Math.max(report.maxDeviation,q.maxDeviation);report.routes++;
  let prev=null;const N=Math.max(2,Math.ceil(q.T*120));
  for(let i=0;i<=N;i++){const t=i*q.T/N,p=q.sample(t),omega=Math.abs(p.turn)*180/Math.PI;
   if(omega>320.0001||p.speed>4.5*TEMPO+1e-5||!Number.isFinite(p.speed+omega+p.z)){report.errors.push({k,idx,t,omega,v:p.speed});break;}
   if(p.speed>.10&&omega<4)lin.push(p.speed);if(omega>75&&omega<175)curve.push(p.speed);
   report.maxAngularDeg=Math.max(report.maxAngularDeg,omega);report.maxLinear=Math.max(report.maxLinear,p.speed);report.samples++;
   if(prev){const yaw=prev.yaw+wrap(p.yaw-prev.yaw)/2,n=-(p.x-prev.x)*Math.sin(yaw)-(p.z-prev.z)*Math.cos(yaw);
    if(n<-1e-7)report.negativeSamples++;report.maxReverse=Math.max(report.maxReverse,-n);}
   if(dock&&t<q.rampEntryTime-1e-7&&p.z-.531*Math.abs(Math.cos(p.yaw))-.247*Math.abs(Math.sin(p.yaw))<w.EDGE+.12-1e-6)report.earlyRampSamples++;
   prev=p;
  }
 }
}
const median=l=>(l.sort((a,b)=>a-b),l[Math.floor(l.length/2)]);
report.medianStraightSpeed=median(lin);report.medianBendSpeed=median(curve);
const output=process.env.QA_MOTION_REPORT||'evidence/campaign044/motion-bank.json';fs.mkdirSync(dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,errors:report.errors.slice(0,5)},null,2));assert.equal(report.errors.length+report.negativeSamples+report.earlyRampSamples,0);
