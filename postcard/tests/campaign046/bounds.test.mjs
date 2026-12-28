import test from 'node:test';import assert from 'node:assert/strict';import {forwardMotion044} from '../../motion044.mjs';import {occupiedDrive,occupiedStop,sweptClear} from '../../traffic-bounds046.mjs';
const world={EDGE:-1.42,THREE:{Vector3:class{constructor(x,y,z){Object.assign(this,{x,y,z})}}}};
let seed=0x46574550;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function road(x,z,yaw,curv){
 const ps=[];for(let i=0;i<35;i++){ps.push({x,z,yaw,dir:1});const a=curv*(.5+.5*Math.sin(i/8));x-=.11*Math.sin(yaw+a*.5);z-=.11*Math.cos(yaw+a*.5);yaw+=a;}
 return forwardMotion044(world,ps);
}
function moving(d,start){return {d,start,end:start+d.T,V:d.maxLinear,omega:d.maxAngular,sweep:occupiedDrive(d)}}
function stop(q){const p={x:q.x,z:q.z,c:Math.cos(q.yaw),s:Math.sin(q.yaw)};return {p,box:occupiedStop(p),V:0,omega:0,start:-Infinity,end:Infinity};}
const W=.247+.022,L=.531+.022;
function gap(a,b){const p=typeof a.yaw==='number'?{x:a.x,z:a.z,c:Math.cos(a.yaw),s:Math.sin(a.yaw)}:a,q=typeof b.yaw==='number'?{x:b.x,z:b.z,c:Math.cos(b.yaw),s:Math.sin(b.yaw)}:b,dx=q.x-p.x,dz=q.z-p.z,cc=Math.abs(p.c*q.c+p.s*q.s),ss=Math.abs(p.c*q.s-p.s*q.c);return Math.max(Math.abs(dx*p.c-dz*p.s)-W-W*cc-L*ss,Math.abs(dx*p.s+dz*p.c)-L-W*ss-L*cc,Math.abs(dx*q.c-dz*q.s)-W-W*cc-L*ss,Math.abs(dx*q.s+dz*q.c)-L-W*ss-L*cc);}
test('certified broad-phase intervals are disjoint by independent padded OBB samples; uncertain & colliding regions are never treated as clear',()=>{
 let clear=0,non=0,samples=0;for(let i=0;i<40;i++){const a=moving(road(rand()*2-1,rand()*3-1,rand()*6.28,rand()*.16-.08),rand()*.5),dr=road(rand()*2-1,rand()*3-1,rand()*6.28,rand()*.16-.08);
 const b=i%3?moving(dr,rand()*.5):stop(dr.sample(dr.T/2));for(let j=0;j<20;j++){const lo=Math.max(a.start,b.start)+rand()*.5,hi=Math.min(a.end,b.end,lo+rand()*.7);if(hi<lo)continue;
 if(!sweptClear(a,b,lo,hi,.008)){non++;continue;}clear++;for(let k=0;k<=32;k++){const t=lo+(hi-lo)*k/32,p=a.d.sample(t-a.start),q=b.d?b.d.sample(t-b.start):b.p;assert.ok(gap(p,q)>.00025);samples++;}}}
 assert.ok(clear>200&&non>20&&samples>6000);
});
