import fs from 'node:fs';import * as THREE from 'three';import {pathToFileURL} from 'node:url';
import {initial,dispatch,legalMoves} from '../../rework-core.mjs';
import {gridPoint,waitPoint,atlasGeometry,atlasKey,maskFor} from '../../three-paths.mjs';import {levels} from '../../rework-levels.mjs';import {chooseWaitingSlot,restoreWaitingSlots} from '../../waiting-slots.mjs';
const CAM=[0,15.97,12.38885],C=new THREE.PerspectiveCamera(28.0725,9/16,1,60);C.position.set(...CAM);C.rotation.x=-52.1972*Math.PI/180;C.updateMatrixWorld();
function P(x,y){const v=new THREE.Vector3(x/450-1,1-y/800,.5).unproject(C).sub(C.position),k=-CAM[1]/v.y;return new THREE.Vector3(k*v.x,0,CAM[2]+k*v.z)}
const EDGE=-1.42,STERN=1.903*2.5*.70/2-.03,berth=px=>new THREE.Vector3(P(px,560).x,0,EDGE-.93-STERN);
export const w={THREE,P,STERN,EDGE,A:berth(334),B:berth(668),SLOTS:[[-.35,-.14],[.35,-.14],[-.35,1.01],[.35,1.01]].map(([x,z])=>new THREE.Vector3(x,0,z))};
const DIR={N:0,W:Math.PI/2,S:Math.PI,E:-Math.PI/2},cat=atlasGeometry(w).list;
export const spec=(k,m)=>{const [f,d,t]=k.split('/');const from={...cat.find(o=>o.key===f),yaw:+d*Math.PI/2},dest=t[0]==='d'?{type:'boat',dock:+t[1],slot:+t[2]}:{type:'wait',slot:+t[1]};
 return {from,dest,obstacles:cat.filter(o=>o.bit&m).map(o=>({...o,id:o.key})),end:cat.find(o=>o.key===t)};};
const cp=(type,p,props)=>({type,x:p.x,z:p.z,...props}),g=(c)=>cp('grid',gridPoint(w,c.x,c.y),{yaw:DIR[c.dir]}),wait=(i)=>cp('wait',waitPoint(w,i),{yaw:0,slot:i}),deck=(d,i)=>cp('boat',[w.A,w.B][d].clone().add(w.SLOTS[i]),{yaw:0,slot:i,dock:d});
export function collect(l,{slotOrder=l.waitingLayout}={}){
 const start=initial(l);if(slotOrder)start.waitingLayout=slotOrder;const seen=new Set(),pending=[[start,new Map()]],needs=new Map();let moves=0,drives=0,invalid=0;
 function add(f,d,ob){const k=atlasKey(w,f,d),m=maskFor(w,ob).toString(16);if(!needs.has(k))needs.set(k,new Set);needs.get(k).add(m);drives++;}
 while(pending.length){
 const [s,places]=pending.pop(),key=JSON.stringify([s.cars.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.waiting.map(c=>[c.id,places.get(c.id)]),s.relays]);if(seen.has(key))continue;seen.add(key);
 const restored=restoreWaitingSlots(s);if(s.waiting.some(c=>restored.get(c.id)!==places.get(c.id))&&[...restored.values()].every(i=>i>=0))pending.push([s,restored]);
 for(const [id] of legalMoves(s)){let r=dispatch(s,id),ok=true,q=new Map(places),loc=new Map(s.cars.map(c=>[c.id,g(c)]));for(const c of s.waiting)loc.set(c.id,wait(q.get(c.id)));
 let boats=s.boats.map(b=>b?.loaded||0);moves++;
 for(const e of r.events){if(e.type==='depart'||e.type==='arrive'){boats[e.dock]=0;continue}if(!['wait','board'].includes(e.type))continue;
 const f=loc.get(e.id);loc.delete(e.id);let ob=[...loc.values()];
 if(e.type==='board'){for(let i=0;i<boats[e.dock];i++)ob.push(deck(e.dock,i)); add(f,{type:'boat',dock:e.dock,slot:e.slot},ob);boats[e.dock]++;q.delete(e.id);}
 else{const j=chooseWaitingSlot(s,e,q);if(j<0){invalid++;ok=false;break;}add(f,{type:'wait',slot:j},ob);q.set(e.id,j);loc.set(e.id,wait(j));}
 }if(ok)pending.push([r.after,q]);}
 }return {level:l.number,states:seen.size,moves,drives,invalid,needs:Object.fromEntries([...needs].map(([k,v])=>[k,[...v]]))};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const ls=process.env.QA_LEVELS?JSON.parse(fs.readFileSync(process.env.QA_LEVELS)):levels;const rows=ls.slice(0,20).map(collect);fs.writeFileSync(process.argv[2]||'/tmp/dockside043-masks.json',JSON.stringify(rows));console.table(rows.map(({needs,...r})=>r));}
