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
const args=process.argv.slice(2),limit=Number(args[0]||10),start=Number(args[1]||1),chunk=args[2],groups=new Map(),rows=[];
const root=fileURLToPath(new URL('../..',import.meta.url));
const file=process.env.MOTION_FILE||path.join(root,'three-atlas.json'),evidence=process.env.MOTION_EVIDENCE||path.join(root,'evidence/campaign04');fs.mkdirSync(evidence,{recursive:true});
const copyP=(type,p,props)=>({type,x:p.x,z:p.z,...props}),g=(c)=>copyP('grid',gridPoint(w,c.x,c.y),{yaw:DIR[c.dir]}),wait=(i)=>copyP('wait',waitPoint(w,i),{yaw:0,slot:i}),deck=(d,i)=>copyP('boat',[w.A,w.B][d].clone().add(w.SLOTS[i]),{yaw:0,slot:i,dock:d});
const traceQuery=process.env.MOTION_TRACE||'';let activeTrace=null;
function note(from,dest,obstacles,path,lvl){
 const k=atlasKey(w,from,dest),m=maskFor(w,obstacles);if(m===null)throw Error('wrong geometry');
 let group=groups.get(k);if(!group){group={from,dest,items:new Map()};groups.set(k,group)}const hex=m.toString(16);
 if(traceQuery===k+':'+hex){console.log('REPRODUCED',JSON.stringify({level:lvl,key:k,mask:hex,commands:activeTrace}));process.exit(0)}
 if(!group.items.has(hex))group.items.set(hex,{m,path,lvl});
}
// A tow of an already drivable car has the same logical aftermath, and its
// crane arc does not use a road. Enumerate only additional blocked-car lifts.
// If a node was reached with fewer tows, it dominates visits with more spent.
const towBudget=Number(process.env.MOTION_TOW_BUDGET)||0,allowResume=process.env.MOTION_RESUME==='1';
const records=process.env.MOTION_LEVELS?JSON.parse(fs.readFileSync(process.env.MOTION_LEVELS,'utf8')):levels;
for(const l of records.slice(start-1,limit)){
 let states=0,taps=0,drives=0,totalSlots=0;const seen=new Map(),init=initial(l),work=[[init,new Map(),0,[]]];
 while(work.length){
  const [s,places,spent,history]=work.pop(),key=JSON.stringify([s.cars.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.waiting.map(c=>[c.id,places.get(c.id)]),s.relays]);if((seen.get(key)??Infinity)<=spent)continue;seen.set(key,spent);states++;totalSlots=Math.max(totalSlots,places.size);
  if(allowResume&&s.waiting.some((c,i)=>places.get(c.id)!==i))work.push([s,new Map(s.waiting.map((c,i)=>[c.id,i])),spent,traceQuery?[...history,'resume']:undefined]);
  const normal=legalMoves(s),normalIds=new Set(normal.map(x=>x[0]));
  const actions=normal.map(a=>[a,false]);if(spent<towBudget&&s.status!=='won')for(const c of s.cars)if(!normalIds.has(c.id))actions.push([[c.id],true]);
  for(const [a,crane] of actions){
   const r=crane?tow(s,a):dispatch(s,a);if(!r.ok){if(crane)continue;throw Error('inconsistent legal');}taps++;
   activeTrace=traceQuery?[...history,(crane?'tow:':'tap:')+r.carIds[0]]:undefined;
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
    if(!(crane&&r.carIds[0]===ev.id&&from.type==='grid')){note(from,dest,ob,r.paths[ev.id]||[],l.number);drives++;}if(ev.type==='board')spots.delete(ev.id);
   }
   work.push([r.after,spots,spent+(crane?1:0),activeTrace]);
  }
 }
 rows.push({level:l.number,states,taps,drives,maxWait:totalSlots});if(process.env.LOG||l.number===limit)console.log('enumerated',rows.at(-1),'groups',groups.size);
}
const atl=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
const keys=[...groups.keys()].sort(),chunkSize=+(process.env.MOTION_PARTS||1),part=+(chunk||0);
const sorted=keys.filter((k,i)=>i%chunkSize===part);
const reverseCache=new Map(),marked=q=>{if(reverseCache.has(q.data))return reverseCache.get(q.data);const a=Buffer.from(q.data,'base64');let last=a.readInt16BE(2)/2000,yes=false;for(let i=7;i<a.length;i+=7){const z=a.readInt16BE(i+2)/2000;if(a.readInt8(i+6)<0&&Math.max(z,last)>.36)yes=true;last=z}reverseCache.set(q.data,yes);return yes};
const failures=[],stats={tested:0,new:0,clear:0,chosenGridInLotReverse:0,chosenYield:0},allMasks={};
for(const [gi,k] of sorted.entries()){
 let {from,dest,items}=groups.get(k),list=atl[k]||(atl[k]=[]);
 const pop=n=>{let c=0;for(;n;n&=(n-1n))c++;return c};
 let ordered=[...items.values()].sort((a,b)=>pop(b.m)-pop(a.m));
 for(const item of ordered){stats.tested++;const match=list.find(v=>(BigInt('0x'+v.mask)&item.m)===0n);if(match){stats.clear++;if(k[0]==='g'&&marked(match))stats.chosenGridInLotReverse++;if(match.yield)stats.chosenYield++;continue}
  const ob=cat.filter(p=>(p.bit&item.m)!==0n).map(p=>({...p,id:p.key}));
  if(process.env.MOTION_VERIFY_ONLY){failures.push({key:k,mask:item.m.toString(16),level:item.lvl,path:item.path});continue}
  const ts=performance.now();let q,rec;for(const val of [0,.03,.044,.014,-.023,-.040,-.010]){
   const clearance=Math.abs(val);w.forceYield=val<0;w.strictLot=process.env.MOTION_STRICT==='1';w.atlasSafety=clearance;w.atlasDense=clearance!==0;q=planDrive(w,{from,dest,obstacles:ob,path:item.path,noAtlas:true,disableYield:!w.forceYield});
   rec=q&&atlasCandidate(w,q,dest,from);if(rec&&process.env.MOTION_CONTINUOUS){const v=recheck(k,{...rec,mask:'0'});if(!v.valid||(w.strictLot&&k[0]==='g'&&v.reverse))rec=null;else rec.mask=v.mask.toString(16);}
   if(rec&&(BigInt('0x'+rec.mask)&item.m)===0n)break;
  }
  if(!rec||(BigInt('0x'+rec.mask)&item.m)!==0n){failures.push({key:k,mask:item.m.toString(16),level:item.lvl,path:item.path,method:q?.method||null,margin:q?.clearance,conflict:rec?(BigInt('0x'+rec.mask)&item.m).toString(16):'no route',ms:Math.round(performance.now()-ts)});if(failures.length<=3)console.error('UNCERTIFIED',failures.at(-1));continue}
  list.push(rec);stats.new++;stats.clear++;
 }
 if(gi%8===0){console.log('atlas',part,gi+'/'+sorted.length,stats,'failed',failures.length);if(!process.env.MOTION_VERIFY_ONLY)fs.writeFileSync(file,JSON.stringify(atl));}
}
if(!process.env.MOTION_VERIFY_ONLY)fs.writeFileSync(file,JSON.stringify(atl));const rep={kind:'static oriented swept-footprint proof by reachable geometry masks',towBudget,allowResume,start,limit,part,parts:chunkSize,rows,geometryGroups:sorted.length,stats,failures};
fs.writeFileSync(path.join(evidence,(towBudget?'motion-tow'+towBudget+'-':'motion-')+(allowResume?'resume-':'')+start+'-'+limit+'-'+part+'.json'),JSON.stringify(rep));console.log('RESULT',stats,failures.length);if(failures.length)process.exitCode=2;
