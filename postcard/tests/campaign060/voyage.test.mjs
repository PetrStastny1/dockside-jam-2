/** 0.6.0: what the player sees of a voyage. The planned course is unchanged; the drawn hull shrinks towards the painted horizon. */
import test from 'node:test';import assert from 'node:assert/strict';
import {ferryPose045,seenVoyage,HARBOUR_MOUTH,FERRY_LEG_045 as T,FERRY_HEADWAY_045 as D} from '../../voyage044.mjs';
import {harbours,HORIZON} from '../../harbours.mjs';
const berths=[{x:-.78,z:-3.985},{x:1.46,z:-3.985}],far=[-9.8,-11,-12,-13.8,-15,-17.7];
const seen=(d,out,t,f)=>seenVoyage(berths[d],ferryPose045(berths[d],d,t,out),f);
const corners=h=>{const c=Math.cos(h.yaw),s=Math.sin(h.yaw);return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>{const x=a*.92*h.scale,z=b*1.68*h.scale;return [h.x+x*c+z*s,h.z-x*s+z*c]})};
const apart=(a,b)=>{const A=corners(a),B=corners(b);let best=-Infinity;for(const h of [a,b])for(const u of [[Math.cos(h.yaw),-Math.sin(h.yaw)],[Math.sin(h.yaw),Math.cos(h.yaw)]]){const p=A.map(q=>q[0]*u[0]+q[1]*u[1]),r=B.map(q=>q[0]*u[0]+q[1]*u[1]);best=Math.max(best,Math.min(...p)-Math.max(...r),Math.min(...r)-Math.max(...p))}return best};
test('every painted harbour has a waterline',()=>{for(const h of harbours)if(h.id!=='home')assert(HORIZON[h.id]>120&&HORIZON[h.id]<400,h.id)});
test('full size and the planned course inside the harbour, a dot at the horizon, no jump on the way',()=>{
 for(const f of far)for(const d of [0,1])for(const out of [true,false]){let last;
  for(let i=0;i<=1000;i++){const t=i*T/1000,p=ferryPose045(berths[d],d,t,out),s=seenVoyage(berths[d],p,f);
   if(p.z>=HARBOUR_MOUTH)assert.deepEqual(s,{x:p.x,z:p.z,yaw:p.yaw,scale:1});
   if(last){assert(Math.hypot(s.x-last.x,s.z-last.z)<.075);assert(Math.abs(s.scale-last.scale)<.012)}last=s}
  const end=seen(d,out,out?T:0,f);assert(Math.abs(end.z-f)<1e-6&&end.scale<.07&&Math.abs(end.x)<4.9)}
});
test('a leaving and an arriving ferry never overlap, in one berth or in both',()=>{
 for(const f of far)for(const d of [0,1])for(let t=0;t<=T+D;t+=.004){
  const own=t<=T?seen(d,true,t,f):null,next=t>=D?seen(d,false,t-D,f):null,other={...berths[1-d],yaw:0,scale:1};
  if(own&&next)assert(apart(own,next)>0,`berth ${d} t ${t} far ${f}: ${apart(own,next)}`);
  for(const h of [own,next])if(h)assert(apart(h,other)>0,`berth ${d} against its neighbour, t ${t} far ${f}`)}
});
