// Reproducible, stand-alone tests on perpendicular/curved synthetic roads.
// These measurements describe the scheduler, not the campaign geometry or any phone.
import assert from 'node:assert/strict';
import {reserveDrive044 as reserve} from '../../traffic044.mjs';
let seed=0x44ca451; const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function drive(i){
 const side=(rand()*4)|0,X=side%2===0,sign=side>=2?-1:1,offset=rand()*6-3,off2=rand()*.6-.3,A=rand()*.8-.4,V=2.3+rand()*2.2,D=11,T=D/V;
 const sample=t=>{const f=Math.max(0,Math.min(1,t/T)),der=(off2+2*Math.PI*A*Math.cos(f*2*Math.PI))/T,axis=sign*(f*D-D/2),lat=offset+off2*f+A*Math.sin(2*Math.PI*f);
 const dx=X?sign*V:der,dz=X?der:sign*V;
 return {x:X?axis:lat,z:X?lat:axis,yaw:Math.atan2(dx,dz),speed:Math.hypot(dx,dz),acceleration:0,turn:0};};
 return {T,maxLinear:Math.hypot(V,(Math.abs(off2)+2*Math.PI*Math.abs(A))/T),maxAngular:(4*Math.PI*Math.PI*Math.abs(A))/(V*T*T),sample,pose:sample};
}
function axes(p){const a=Math.cos(p.yaw),b=Math.sin(p.yaw);return [[a,-b],[b,a]];}
function gap(p,q){
 const A=axes(p),B=axes(q),dx=q.x-p.x,dz=q.z-p.z; let g=-Infinity;
 for(const [ux,uz] of [...A,...B]){
   const range=M=>.247*Math.abs(M[0][0]*ux+M[0][1]*uz)+.531*Math.abs(M[1][0]*ux+M[1][1]*uz);
   g=Math.max(g,Math.abs(ux*dx+uz*dz)-range(A)-range(B));
 }
 return g;
}
const count={scenarios:400,requests:0,accepted:0,refused:0,rolling:0,pairSamples:0,minimumClearance:Infinity,seed:'0x44ca451',sampleHz:240};
for(let sc=0;sc<count.scenarios;sc++){
 const jobs=[];for(let i=0;i<4;i++){const d=drive(i),r=reserve({id:i,jobs,now:0,earliest:i*.12,drive:d});count.requests++;
 if(!r){count.refused++;continue;}const j={...r,id:i};count.accepted++;if(r.drive.yieldDelay>0)count.rolling++;
 for(const a of jobs){const end=Math.max(j.end,a.end),N=Math.ceil(end*240);
 for(let k=0;k<=N;k++){const t=k/240,g=gap(a.drive.sample(t-a.start),j.drive.sample(t-j.start));count.minimumClearance=Math.min(count.minimumClearance,g);count.pairSamples++;
 assert.ok(g>0,'collision '+JSON.stringify({seed,sc,i,k,a:a.id,g}));}}
 jobs.push(j);}
}
assert.ok(count.rolling>0&&count.accepted>=800);
console.log(JSON.stringify(count,null,2));
