/** Enumerate every reachable legal dispatch (not just winning routes). Physical FIFO
 * storage is stable by identity; every reachable subset contributes a collision mask.
 * Maximal masks form a covering antichain, but every distinct mask is also checked. */
import * as THREE from 'three';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {initial,dispatch,legalMoves,tow} from '../../rework-core.mjs';
import {gridPoint,waitPoint,planDrive,atlasKey,atlasCandidate,atlasGeometry,maskFor} from '../../three-paths.mjs';
import {levels} from '../../rework-levels.mjs';
import {recheck} from './audit-sweeps.mjs';
const CAM=[0,15.97,12.38885],camera=new THREE.PerspectiveCamera(28.0725,9/16,1,60);camera.position.set(...CAM);camera.rotation.x=-52.1972*Math.PI/180;camera.updateMatrixWorld();
function P(x,y){const v=new THREE.Vector3(x/450-1,1-y/800,.5).unproject(camera).sub(camera.position),k=-CAM[1]/v.y;return new THREE.Vector3(k*v.x,0,CAM[2]+k*v.z)}
const EDGE=-1.42,STERN=1.903*2.5*.70/2-.03,berth=px=>new THREE.Vector3(P(px,560).x,0,EDGE-.93-STERN);
const w={THREE,P,STERN,EDGE,A:berth(334),B:berth(668),SLOTS:[[-.35,-.14],[.35,-.14],[-.35,1.01],[.35,1.01]].map(([x,z])=>new THREE.Vector3(x,0,z))};
const DIR={N:0,W:Math.PI/2,S:Math.PI,E:-Math.PI/2},cat=atlasGeometry(w).list;
const [source,output,report,...inputs]=process.argv.slice(2),catalog=atlasGeometry(w).list,atlas=JSON.parse(fs.readFileSync(source));
let all=[];for(const f of inputs){const r=JSON.parse(fs.readFileSync(f));all.push(...(r.failures||r));}
w.strictLot=process.env.MOTION_STRICT==='1';const targetIndex=+(process.env.MOTION_PART||0),parts=+(process.env.MOTION_PARTS||1),keys=[...new Set(all.map(x=>x.key))].sort().filter((_,i)=>i%parts===targetIndex),remaining=[];let n=0,fixed=0,viaYield=0;
for(const k of keys){
 const [kfrom,ya,kto]=k.split('/'),from={...catalog.find(o=>o.key===kfrom),yaw:(+ya)*Math.PI/2};
 const dest=kto[0]==='d'?{type:'boat',dock:+kto[1],slot:+kto[2]}:{type:'wait',slot:+kto[1]},list=atlas[k]||(atlas[k]=[]);
 const known=all.filter(o=>o.key===k);
 for(const f of known){const m=BigInt('0x'+f.mask);n++;if(list.some(q=>!(BigInt('0x'+q.mask)&m)))continue;
  const obs=catalog.filter(o=>o.bit&m).map(o=>({...o,id:o.key}));let ok=false;
  // Try broad proof for existing tracks before spending CPU on a fresh turning manoeuvre.
  for(const q of list.slice()){
   const x=recheck(k,{...q,mask:'0'});if(x.valid&&!(x.mask&m)&&(!w.strictLot||k[0]!=='g'||!x.reverse)){list.push({...q,mask:x.mask.toString(16)});ok=true;break;}
  }
  for(const mode of ['ordinary','front','back','checker','outer','inner']){if(ok)break;
   for(const clearance of [0,.025,.014,.045]){w.atlasSafety=clearance;w.atlasDense=!!clearance;w.forceYield=mode!=='ordinary';w.yieldMode=mode;
    const q=planDrive(w,{from,dest,obstacles:obs,path:f.path||[],noAtlas:true,disableYield:!w.forceYield});
    let rec=q&&atlasCandidate(w,q,dest,from);if(!rec)continue;
    const x=recheck(k,{...rec,mask:'0'});if(x.valid&&!(x.mask&m)&&(!w.strictLot||k[0]!=='g'||!x.reverse)){rec.mask=x.mask.toString(16);list.push(rec);if(rec.yield)viaYield++;ok=true;break}
   }
  }
  if(!ok){remaining.push(f);console.error('still unresolved',k,f.mask,f.level);}else {fixed++;console.log('fixed',k,f.mask,'yields',viaYield);}
 }
 fs.writeFileSync(output,JSON.stringify(atlas));
}
fs.writeFileSync(output,JSON.stringify(atlas));fs.writeFileSync(report,JSON.stringify({n,fixed,viaYield,failures:remaining},null,2));console.log('done',n,fixed,remaining.length);
