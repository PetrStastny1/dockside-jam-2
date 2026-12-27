/** Enumerate every reachable legal dispatch (not just winning routes). Physical FIFO
 * storage is stable by identity; every reachable subset contributes a collision mask.
 * Maximal masks form a covering antichain, but every distinct mask is also checked. */
import * as THREE from 'three';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {initial,dispatch,legalMoves} from '../../rework-core.mjs';
import {gridPoint,waitPoint,planDrive,atlasKey,atlasCandidate,atlasGeometry,maskFor} from '../../.motion-lab/three-paths.mjs';
import {levels} from '../../rework-levels.mjs';
const CAM=[0,15.97,12.38885],camera=new THREE.PerspectiveCamera(28.0725,9/16,1,60);camera.position.set(...CAM);camera.rotation.x=-52.1972*Math.PI/180;camera.updateMatrixWorld();
function P(x,y){const v=new THREE.Vector3(x/450-1,1-y/800,.5).unproject(camera).sub(camera.position),k=-CAM[1]/v.y;return new THREE.Vector3(k*v.x,0,CAM[2]+k*v.z)}
const EDGE=-1.42,STERN=1.903*2.5*.70/2-.03,berth=px=>new THREE.Vector3(P(px,560).x,0,EDGE-.93-STERN);
const w={THREE,P,STERN,EDGE,A:berth(334),B:berth(668),SLOTS:[[-.35,-.14],[.35,-.14],[-.35,1.01],[.35,1.01]].map(([x,z])=>new THREE.Vector3(x,0,z))};
const DIR={N:0,W:Math.PI/2,S:Math.PI,E:-Math.PI/2},cat=atlasGeometry(w).list;
const args=process.argv.slice(2),limit=Number(args[0]||10),start=Number(args[1]||1),chunk=args[2],groups=new Map(),rows=[];
const root=fileURLToPath(new URL('../..',import.meta.url));
const file=process.env.MOTION_FILE||path.join(root,'three-atlas.json'),evidence=path.join(root,'evidence/campaign04');fs.mkdirSync(evidence,{recursive:true});
const copyP=(type,p,props)=>({type,x:p.x,z:p.z,...props}),g=(c)=>copyP('grid',gridPoint(w,c.x,c.y),{yaw:DIR[c.dir]}),wait=(i)=>copyP('wait',waitPoint(w,i),{yaw:0,slot:i}),deck=(d,i)=>copyP('boat',[w.A,w.B][d].clone().add(w.SLOTS[i]),{yaw:0,slot:i,dock:d});
function note(from,dest,obstacles,path,lvl){
 const k=atlasKey(w,from,dest),m=maskFor(w,obstacles);if(m===null)throw Error('wrong geometry');
 let group=groups.get(k);if(!group){group={from,dest,items:new Map()};groups.set(k,group)}const hex=m.toString(16);
 if(!group.items.has(hex))group.items.set(hex,{m,path,lvl});
}
const records=process.env.MOTION_LEVELS?JSON.parse(fs.readFileSync(process.env.MOTION_LEVELS,'utf8')):levels;
for(const l of records.slice(start-1,limit)){
 let states=0,taps=0,drives=0,totalSlots=0;const seen=new Set(),init=initial(l),work=[[init,new Map()]];
 while(work.length){
  const [s,places]=work.pop(),key=JSON.stringify([s.cars.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.waiting.map(c=>[c.id,places.get(c.id)]),s.relays]);if(seen.has(key))continue;seen.add(key);states++;totalSlots=Math.max(totalSlots,places.size);
  for(const a of legalMoves(s)){
   const r=dispatch(s,a);if(!r.ok)throw Error('inconsistent legal');taps++;
   const spots=new Map(places),loc=new Map(s.cars.map(c=>[c.id,g(c)]));
   for(const c of s.waiting)loc.set(c.id,wait(spots.get(c.id)));
   const boats=s.boats.map(b=>b?{key:b.key,n:b.loaded}:null);
   for(const ev of r.events){
    if(ev.type==='depart'){boats[ev.dock]=null;continue}if(ev.type==='arrive'){boats[ev.dock]={key:ev.boat.key,n:0};continue}
    if(ev.type!=='board'&&ev.type!=='wait')continue;
    const from=loc.get(ev.id);if(!from)throw Error('no source '+ev.id);loc.delete(ev.id);
    let dest,ob=[...loc.values()];
    if(ev.type==='board'){dest={type:'boat',dock:ev.dock,slot:ev.slot};for(let k=0;k<boats[ev.dock].n;k++)ob.push(deck(ev.dock,k));boats[ev.dock].n++;}
    else {const occupied=new Set(spots.values()),i=occupied.has(ev.slot)?Array.from({length:s.waitingCapacity},(_,j)=>j).find(k=>!occupied.has(k)):ev.slot;dest={type:'wait',slot:i};loc.set(ev.id,wait(i));spots.set(ev.id,i);}
    note(from,dest,ob,r.paths[ev.id]||[],l.number);if(ev.type==='board')spots.delete(ev.id);drives++;
   }
   work.push([r.after,spots]);
  }
 }
 rows.push({level:l.number,states,taps,drives,maxWait:totalSlots});if(process.env.LOG||l.number===limit)console.log('enumerated',rows.at(-1),'groups',groups.size);
}
const atl=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
const keys=[...groups.keys()].sort(),chunkSize=+(process.env.MOTION_PARTS||1),part=+(chunk||0);
const sorted=keys.filter((k,i)=>i%chunkSize===part);
const failures=[],stats={tested:0,new:0,clear:0},allMasks={};
for(const [gi,k] of sorted.entries()){
 let {from,dest,items}=groups.get(k),list=atl[k]||(atl[k]=[]);
 const pop=n=>{let c=0;for(;n;n&=(n-1n))c++;return c};
 let ordered=[...items.values()].sort((a,b)=>pop(b.m)-pop(a.m));
 for(const item of ordered){stats.tested++;if(list.some(v=>(BigInt('0x'+v.mask)&item.m)===0n)){stats.clear++;continue}
  const ob=cat.filter(p=>(p.bit&item.m)!==0n);
  const ts=performance.now();let q,rec;for(const clearance of [0,.03,.044,.014]){
   w.atlasSafety=clearance;w.atlasDense=clearance!==0;q=planDrive(w,{from,dest,obstacles:ob,path:item.path,noAtlas:true,disableYield:true});
   rec=q&&atlasCandidate(w,q,dest,from);if(rec&&(BigInt('0x'+rec.mask)&item.m)===0n)break;
  }
  if(!rec||(BigInt('0x'+rec.mask)&item.m)!==0n){failures.push({key:k,mask:item.m.toString(16),level:item.lvl,path:item.path,method:q?.method||null,margin:q?.clearance,conflict:rec?(BigInt('0x'+rec.mask)&item.m).toString(16):'no route',ms:Math.round(performance.now()-ts)});if(failures.length<=3)console.error('UNCERTIFIED',failures.at(-1));continue}
  list.push(rec);stats.new++;stats.clear++;
 }
 if(gi%8===0){console.log('atlas',part,gi+'/'+sorted.length,stats,'failed',failures.length);fs.writeFileSync(file,JSON.stringify(atl));}
}
fs.writeFileSync(file,JSON.stringify(atl));const rep={kind:'static oriented swept-footprint proof by reachable geometry masks',start,limit,part,parts:chunkSize,rows,geometryGroups:sorted.length,stats,failures};
fs.writeFileSync(path.join(evidence,'motion-'+start+'-'+limit+'-'+part+'.json'),JSON.stringify(rep));console.log('RESULT',stats,failures.length);if(failures.length)process.exitCode=2;
