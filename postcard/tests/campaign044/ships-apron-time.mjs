// Independent timed regression across every forward atlas variant (not a
// gameplay frame-rate measurement). Compare every 120 Hz geometric crossing
// with the production continuous reservation envelope. All permitted apron
// events must be contained in the reserved interval, including arrival by
// another quay or a drive to a wait slot.
import fs from 'node:fs';import assert from 'node:assert/strict';import {w,spec} from '../campaign043/geometry-masks.mjs';import {forwardMotion044} from '../../motion044.mjs';import {apronIntervals044} from '../../voyage044.mjs';import {carCorners} from '../../three-paths.mjs';
const a=JSON.parse(fs.readFileSync('three-forward-atlas.json')),b=JSON.parse(fs.readFileSync('three-atlas.json')),docks=[w.A,w.B],out={paths:0,relativeTimeSamples:0,touchSamples:0,otherBerthOrWaitSamples:0,missing:[],method:'120 Hz rounded certified car tracks vs oriented 4-corner body clipped to each real quayside ramp apron. Tests time-gate containment only, not scheduling or physical frame rate.'};
function edge(poly,k,n,hi){const p=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],e=(a[k]-n)*hi>=0,f=(b[k]-n)*hi>=0;if(e)p.push(a);if(e!==f){const u=(n-a[k])/(b[k]-a[k]);p.push({x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u})}}return p}
function touch(q,d){
 if(Math.abs(q.x-d.x)>1.285||q.z-.587>w.EDGE+.12||q.z+.587<d.z+w.STERN)return false;
 return edge(edge(edge(edge(carCorners(q),'x',d.x-.69,1),'x',d.x+.69,-1),'z',w.EDGE+.12,-1),'z',d.z+w.STERN,1).length>0;
}
for(const [k,variants] of Object.entries(a)){const {from,end,dest}=spec(k,0n);
 for(const [v,r] of variants.entries()){const bytes=Buffer.from(r.data??b[k][r.ref].data,'base64'),n=bytes.length/7,points=[];
  for(let j=0;j<n;j++){const i=j*7;points.push(j===0?from:j===n-1?{...end,yaw:0}:{x:bytes.readInt16BE(i)/2000,z:bytes.readInt16BE(i+2)/2000,yaw:bytes.readInt16BE(i+4)/4000})}
  const drive=forwardMotion044(w,points,docks[dest.dock]),intervals=apronIntervals044(w,drive);out.paths++;
  const nsteps=Math.ceil(drive.duration*120);
  for(let i=0;i<=nsteps;i++){const t=drive.duration*i/nsteps,q=drive.sample(t);out.relativeTimeSamples++;
   for(let d=0;d<2;d++)if(touch(q,docks[d])){out.touchSamples++;if(dest.dock!==d)out.otherBerthOrWaitSamples++;const iv=intervals[d];if(!iv||t<iv.first-1e-8||t>iv.last+1e-8){out.missing.push({k,v,d,t,interval:iv});break}}
  }
 }}
fs.writeFileSync(process.env.QA_APRON_REPORT||'evidence/campaign044/apron-guard.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify(out,null,2));assert.equal(out.missing.length,0);assert(out.otherBerthOrWaitSamples>0,'must cover non-target apron overlap');assert(out.paths>=1363,'all certified atlas variants');
