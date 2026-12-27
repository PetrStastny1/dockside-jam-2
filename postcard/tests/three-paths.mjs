import fs from 'node:fs';
import * as THREE from 'three';
import {initial,optimum,dispatch,preview,legalMoves} from '../rework-core.mjs';
import {levels} from '../rework-levels.mjs';
import {planDrive,gridPoint,waitPoint} from '../three-paths.mjs';
import {gap,box,clipZ} from './three-math.mjs';
const CAM=[0,15.97,12.38885],camera=new THREE.PerspectiveCamera(28.0725,9/16,1,60);camera.position.set(...CAM);camera.rotation.x=-52.1972*Math.PI/180;camera.updateMatrixWorld();
function P(x,y){const v=new THREE.Vector3(x/450-1,1-y/800,.5).unproject(camera).sub(camera.position),k=-CAM[1]/v.y;return new THREE.Vector3(k*v.x,0,CAM[2]+k*v.z)}
const EDGE=-1.42,STERN=1.903*2.5*.70/2-.03,berth=px=>new THREE.Vector3(P(px,560).x,0,EDGE-.93-STERN);
const w={THREE,P,STERN,EDGE,A:berth(334),B:berth(668),SLOTS:[[-.35,-.14],[.35,-.14],[-.35,1.01],[.35,1.01]].map(([x,z])=>new THREE.Vector3(x,0,z))};
const file=new URL('../three-path-cache.json',import.meta.url),baked=process.env.BAKE_ROUTES?JSON.parse(fs.readFileSync(file,'utf8')):null;
const recordRoute=baked?(id,data)=>{baked[id]=data;}:undefined;
let failures=0,frames=0,drives=0,tWorst=0,allMin=1,worstYaw=0,planTimes=[];
function run(commands){
let state=initial(levels[0]),where=new Map(state.cars.map(c=>[c.id,{...gridPoint(w,c.x,c.y),yaw:((q)=>q?Math.atan2(q[0].x-q[1].x,q[0].y-q[1].y):({N:0,E:-Math.PI/2,W:Math.PI/2,S:Math.PI})[c.dir])(preview(state,[c.id]).paths?.[c.id]),kind:'park'}]));
for(const trail of commands||optimum(state,{tapOnly:true}).path){
 const r=dispatch(state,trail);if(!r.ok)throw Error('failed dispatch');state=r.after;
 for(const e of r.events){
  if(e.type==='board'||e.type==='wait'){
   const src=where.get(e.id),obstacles=[...where].filter(([id,p])=>id!==e.id&&(p.kind!=='boat'||(e.type==='board'&&p.boatKey===e.boatKey))).map(([,p])=>p);
   const freeSlot=[0,1,2,3,4,5].find(i=>!obstacles.some(c=>c.kind==='wait'&&c.slot===i));
   const dest=e.type==='board'?{type:'boat',slot:e.slot,dock:e.dock}:{type:'wait',slot:!obstacles.some(c=>c.kind==='wait'&&c.slot===e.slot)?e.slot:freeSlot};
   const t=performance.now();let q=planDrive(w,{from:src,path:r.paths[e.id]||[],dest,obstacles,recordRoute}); if(!q&&dest.type==='wait'){for(let i=0;i<5;i++){if(i===dest.slot||obstacles.some(o=>o.kind==='wait'&&o.slot===i))continue;let trial=planDrive(w,{from:src,path:r.paths[e.id]||[],dest:{type:'wait',slot:i},obstacles,recordRoute});if(trial){q=trial;dest.slot=i;break;}}} if(!q){console.log('FAILED',src,dest,obstacles,commands);failures++;return;}const par=q.T;planTimes.push(performance.now()-t);
   let m=1,rm=1,mismatch='';
   const actualObs=obstacles.map(o=>q.yields?.find(k=>k.id===o.id)?.to||o);
   const deck=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
   let previousYaw=src.yaw;for(let j=0;j<=Math.ceil(par*30);j++){
    const p=q.pose(Math.min(j/30,par)),bb=box(p.x,p.z,p.yaw);worstYaw=Math.max(worstYaw,Math.abs(Math.atan2(Math.sin(p.yaw-previousYaw),Math.cos(p.yaw-previousYaw)))*180/Math.PI);previousYaw=p.yaw;
    for(const o of actualObs)m=Math.min(m,gap(bb,box(o.x,o.z,o.yaw)));
    let sub=clipZ(bb,w.EDGE,-1);if(deck)sub=clipZ(sub,deck.z+STERN,1);
    if(sub.length)rm=Math.min(rm,deck?.x!==undefined?.69-Math.max(...sub.map(k=>Math.abs(k[0]-deck.x))):-.1);
    frames++;
   }
   if(m<0||rm<0||q.clearance<0)failures++;
   const fin=deck?deck.clone().add(w.SLOTS[dest.slot]):q.pose(q.duration);
   where.set(e.id,{...fin,yaw:deck?0:fin.yaw,kind:dest.type,type:dest.type,id:e.id,boatKey:e.boatKey,slot:dest.slot});
   drives++;tWorst=Math.max(performance.now()-t,tWorst);allMin=Math.min(allMin,m,rm); if(process.env.VERBOSE||q.verified===false||m<0||rm<0)console.log(e.id,e.type,e.source||'',dest.slot,q.method,q.clearance.toFixed(3),'actual',m.toFixed(3),rm.toFixed(3),'ms',Math.round(performance.now()-t),q.verified===false?'FAILED':'',JSON.stringify(commands));
  }
  if(e.type==='depart')for(const [id,p] of where)if(p.boatKey===e.boatKey)where.delete(id);
 }
}
if(baked)fs.writeFileSync(file,JSON.stringify(baked));
console.log('end',state.status,'failures',failures,'frames',frames,'drives',drives,'worstMs',Math.round(tWorst),'minGap',allMin,'maxDegPer30Hz',worstYaw.toFixed(2),'planP95Ms',planTimes.toSorted((a,b)=>a-b)[Math.floor(planTimes.length*.95)].toFixed(2));
}
run();run(['c0_0','c3_0','c3_1','c2_1','c0_2','c3_2','c2_0']);
let seed=17; const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let test=0;test<Number(process.argv[2]||0);test++){
 let state=initial(levels[0]),actions=[]; while(state.status==='playing'){
 let avail=state.cars.filter(c=>dispatch(state,c.id).ok);if(!avail.length)break;
 let action=avail[Math.floor(rnd()*avail.length)].id;actions.push(action);state=dispatch(state,action).after;
 }run(actions);
}
if(failures)process.exitCode=1;
