/** Continuous collision certificate for baked chassis trajectories.
 * Between two baked poses playback linearly interpolates x,z and shortest yaw.
 * During each half-interval a chassis point moves at most half the centre travel
 * plus half the yaw travel times its circumradius. Apply conservative separating
 * axes and inflated ramp bounds, bisect ambiguities, reject unresolved leaves.
 * The same test applies to all acceleration curves; it needs no frame-rate assumption.
 */
import fs from 'node:fs';import * as THREE from 'three';
import {atlasGeometry,carSeparation} from '../../three-paths.mjs';
const CAM=[0,15.97,12.38885],C=new THREE.PerspectiveCamera(28.0725,9/16,1,60);C.position.set(...CAM);C.rotation.x=-52.1972*Math.PI/180;C.updateMatrixWorld();function P(x,y){const v=new THREE.Vector3(x/450-1,1-y/800,.5).unproject(C).sub(C.position),k=-CAM[1]/v.y;return new THREE.Vector3(k*v.x,0,CAM[2]+k*v.z)}
const EDGE=-1.42,STERN=1.903*2.5*.70/2-.03,berth=px=>new THREE.Vector3(P(px,560).x,0,EDGE-.93-STERN),w={THREE,P,STERN,EDGE,A:berth(334),B:berth(668),SLOTS:[[-.35,-.14],[.35,-.14],[-.35,1.01],[.35,1.01]].map(([x,z])=>new THREE.Vector3(x,0,z))};
const cat=atlasGeometry(w).list,R=Math.hypot(.247,.531),extra=.0015,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));let checks=0,intervals=0,deepest=0;
function shore(mid,d,rad){
 const sw=.247+rad,sl=.531+rad,c=Math.cos(mid.yaw),s=Math.sin(mid.yaw);
 const dz=sw*Math.abs(s)+sl*Math.abs(c);if(mid.z-dz>w.EDGE)return true;
 if(!d)return false;const origin=d===1?w.A:w.B;if(mid.z+dz<origin.z+w.STERN)return true;
 const dx=sw*Math.abs(c)+sl*Math.abs(s);if(Math.abs(mid.x-origin.x)+dx<.69)return true;
 let a=[[-sw,-sl],[sw,-sl],[sw,sl],[-sw,sl]].map(([x,z])=>({x:mid.x+x*c+z*s,z:mid.z-x*s+z*c}));
 for(const [z,sign] of [[w.EDGE,-1],[origin.z+w.STERN,1]]){const out=[];for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length],b=sign*(p.z-z)>=0,c=sign*(q.z-z)>=0;if(b)out.push(p);if(b!==c)out.push({x:p.x+(q.x-p.x)*(z-p.z)/(q.z-p.z),z})}a=out;}
 return a.every(p=>Math.abs(p.x-origin.x)<.69);
}
function visit(a,b,obj,d,depth=0){
 checks++;deepest=Math.max(deepest,depth);const dx=(b.x-a.x)/2,dz=(b.z-a.z)/2,dy=wrap(b.yaw-a.yaw)/2,m={x:a.x+dx,z:a.z+dz,yaw:a.yaw+dy},half=Math.hypot(dx,dz)+R*Math.abs(dy);
 if(obj){if(Math.abs(m.x-obj.x)>2*R+half+extra||Math.abs(m.z-obj.z)>2*R+half+extra)return true;
  const sep=carSeparation(m,obj);if(sep>half+extra)return true;if(sep<=extra)return false;
 }else {if(shore(m,d,half+extra))return true;if(!shore(m,d,extra))return false;}
 if(depth>=13)return false;return visit(a,m,obj,d,depth+1)&&visit(m,b,obj,d,depth+1);
}
export function recheck(k,q){
 const d=k.split('/').at(-1),dock=d[0]==='d'?Number(d[1])+1:0;
 const raw=Buffer.from(q.data,'base64'),p=[];for(let i=0;i<raw.length;i+=7)p.push({x:raw.readInt16BE(i)/2000,z:raw.readInt16BE(i+2)/2000,yaw:raw.readInt16BE(i+4)/4000,dir:raw.readInt8(i+6)});
  let valid=true,mask=BigInt('0x'+q.mask),cost=(q.yield?.length||0)*2,reverse=false;
 const shifts=new Map(q.yield||[]),objects=cat.map(o=>o.type==='wait'&&shifts.has(o.slot)?{...o,z:o.z+shifts.get(o.slot)}:o);
 // Yielding cars roll backwards along their individual bay axis and return.
 // Guard the road vehicle's START and END as well as every other stationary
 // actor. Different wait bays never share x because slot separation exceeds width.
 for(const [slot,dz] of shifts){const from=cat.find(o=>o.key==='w'+slot),to={...from,z:from.z+dz};
  if(!visit(from,to,null,0)||!visit(from,to,p[0],0)||!visit(from,to,p.at(-1),0)){mask|=from.bit;continue}
  for(const obs of cat)if(obs!==from&&!visit(from,to,obs,0))mask|=obs.bit;
 }
  for(let i=1;i<p.length&&valid;i++){intervals++;const a=p[i-1],b=p[i],ll=Math.hypot(b.x-a.x,b.z-a.z);const rev=b.dir<0;
   reverse||=rev&&Math.max(a.z,b.z)>.36;cost+=ll*(rev?3.9:1)+.09*Math.abs(wrap(b.yaw-a.yaw))+(a.dir*b.dir<0?.6:0);
   if(!visit(a,b,null,dock)){valid=false;break}
   for(const o of objects){if(mask&o.bit)continue;if(!visit(a,b,o,0)){mask|=o.bit}}
  }
return {valid,mask,cost,reverse};
}
if(process.argv[1]&&import.meta.url.endsWith('/'+process.argv[1].split('/').at(-1))){
const [source,output,report]=process.argv.slice(2);if(!report)throw Error('usage: node audit-sweeps.mjs atlas-in atlas-out report');
const original=JSON.parse(fs.readFileSync(source)),next={},summary={source,groups:0,before:0,after:0,shoreRemoved:0,obstacleAmendments:0,laterReversesOnLot:0,helperReversesOnLot:0};
for(const [k,list] of Object.entries(original)){
 summary.groups++;let kept=[];
 for(const q of list){summary.before++;let {valid,mask,reverse,cost}=recheck(k,q);
  if(!valid){summary.shoreRemoved++;continue}if(mask!==BigInt('0x'+q.mask))summary.obstacleAmendments++;
  if(k[0]==='g'&&reverse)cost+=1000;
  if(kept.some(t=>t.mask===mask&&t.cost<cost&&t.data===q.data))continue;
  kept.push({mask,cost,data:q.data,reverse,yield:q.yield});
 }
 kept.sort((a,b)=>a.cost-b.cost);let best=[];for(const x of kept){if(best.some(b=>(b.mask&x.mask)===b.mask))continue;best.push(x);}
 next[k]=best.map(x=>({mask:x.mask.toString(16),data:x.data,...(x.yield?{yield:x.yield}:{})}));summary.after+=best.length;summary.laterReversesOnLot+=best.filter(x=>x.reverse&&k[0]==='g').length;
}
Object.assign(summary,{checks,intervals,deepest,tolerance:extra,method:'Exact segment hull-displacement bound; adaptive interval subdivision; unresolved intervals rejected. All fixed car obstacles & moving chassis v. physical ramp footprint. Ship/schedule tests separate.'});
fs.writeFileSync(output,JSON.stringify(next));fs.writeFileSync(report,JSON.stringify(summary,null,2));console.log(summary);
 }
