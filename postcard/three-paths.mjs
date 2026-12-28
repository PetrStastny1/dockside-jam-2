import {forwardMotion044} from './motion044.mjs';
import atlas from './three-atlas.json' with {type:'json'};
import forwardAtlas from './three-forward-atlas.json' with {type:'json'};
import extra043 from './three-extra-043.json' with {type:'json'};
import precomputed from './three-path-cache.json' with {type:'json'};
// Cars use the donor's centreline, arc-length speed law and .58 wheelbase.
// Plan (not render) against reserved, oriented physical footprints. No scale changes.
const clip=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)), smooth=v=>(v=clip(v))*v*(3-2*v);
const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const v=(w,x,z)=>new w.THREE.Vector3(x,0,z);
export function gridPoint(w,x,y){return v(w,-1.8+1.2*x,y<0?.29:1+1.24*y)}
// Capacity is logical, not physical geometry. Each waiting center falls between
// parking columns; occupied bays never choke the entire exit lane of a column.
// The same physical stopping line applies to every bay and every chapter.
export const WAIT_LINE_045=-.16;
export const WAIT_X_045=Object.freeze([-2.4,-1.2,0,1.2,2.4,2.92]);
export function waitPoint(w,i){return new w.THREE.Vector3(WAIT_X_045[i]??WAIT_X_045[5],0,WAIT_LINE_045)}
export function carSeparation(a,b){
  const ax=Math.cos(a.yaw),az=-Math.sin(a.yaw),bx=Math.cos(b.yaw),bz=-Math.sin(b.yaw),dx=b.x-a.x,dz=b.z-a.z;
  const c=Math.abs(ax*bx+az*bz),s=Math.abs(az*bx-ax*bz);
  return Math.max(Math.abs(dx*ax+dz*az)-.247-.247*c-.531*s,
  Math.abs(-dx*az+dz*ax)-.531-.247*s-.531*c,
  Math.abs(dx*bx+dz*bz)-.247-.247*c-.531*s,
  Math.abs(-dx*bz+dz*bx)-.531-.247*s-.531*c);
}
export function carCorners(p,grow=0){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 return [[-.247-grow,-.531-grow],[.247+grow,-.531-grow],[.247+grow,.531+grow],[-.247-grow,.531+grow]].map(([x,z])=>({x:p.x+x*c+z*s,z:p.z-x*s+z*c}));
}
function rampMargin(w,p,dock,grow=0) {
 // Clip the oriented car to the transverse ramp interval; even the leading
 // corner crossing the quay must be supported. Deck and asphalt are separate.
 if(p.z-.587-2*grow>w.EDGE||(dock&&p.z+.587+2*grow<dock.z+w.STERN))return 1;
 let pts=carCorners(p,grow);
 if(!dock)return w.EDGE<=Math.min(...pts.map(c=>c.z))?.05:-.1;
 for(const [z,sign] of [[w.EDGE,-1],[dock.z+w.STERN,1]]) {
   const cut=[];
   for(let i=0;i<pts.length;i++){
     const a=pts[i],b=pts[(i+1)%pts.length],ia=sign*(a.z-z)>=0,ib=sign*(b.z-z)>=0;
     if(ia)cut.push(a);
     if(ia!==ib){let u=(z-a.z)/(b.z-a.z);cut.push({x:a.x+(b.x-a.x)*u,z});}
   }pts=cut;
 }return pts.length? .69-Math.max(...pts.map(q=>Math.abs(q.x-dock.x))):1;
}
function margin(w,p,dock,obs){
 let m=rampMargin(w,p,dock);
 for(const o of obs)if(Math.abs(o.x-p.x)<1.19&&Math.abs(o.z-p.z)<1.19)m=Math.min(m,carSeparation(p,o));
 return m;
}
function simple(w,p){return v(w,p.x,p.z)}
function controls(w,points){
 const unique=[];
 for(const a of points)if(!unique.length||Math.hypot(a.x-unique.at(-1).x,a.z-unique.at(-1).z)>.024)unique.push(simple(w,a));
 return unique;
}
function makeTrip(w,raw,start,speed=3.055) {
 const pts=controls(w,raw); if(pts.length<2)return null;
 const curve=new w.THREE.CatmullRomCurve3(pts,false,'centripetal');curve.arcLengthDivisions=600;
 const len=curve.getLength(),ramp=Math.min(.42/1.3,len/speed),T=len/speed+ramp;
 const dir0=v(w,-Math.sin(start.yaw),-Math.cos(start.yaw)),endDir=curve.getTangentAt(1);
 const pt=d=>d<0?pts[0].clone().addScaledVector(dir0,d): d>len?pts.at(-1).clone().addScaledVector(endDir,d-len):curve.getPointAt(clip(d/len));
 const rawPose=d=>{const a=pt(d+.29),b=pt(d-.29),p=a.clone().add(b).multiplyScalar(.5);return {p,x:p.x,z:p.z,yaw:Math.atan2(-(a.x-b.x),-(a.z-b.z)),a,b};};
 const distance=t=>{t=clip(t,0,T);return t<ramp?speed*t*t/(2*ramp): t>T-ramp? len-speed*(T-t)*(T-t)/(2*ramp):speed*(t-ramp/2);};
 return {curve,len,T,duration:T,atDistance:rawPose,pose(t){
   const o=rawPose(distance(t));const next=rawPose(distance(Math.min(T,t+.08)));
   return {...o,turn:turn(next.yaw,o.yaw)/.08,acc:smooth(t/.18)*(1-smooth((t-.2)/.5))-smooth((t-T+.5)/.3)*(1-smooth((t-T+.15)/.15))};
 }};
}
function check(w,trip,dock,obs,threshold=.012){
 if(!trip)return -Infinity;let m=1,steps=Math.ceil(trip.len/.035);
 for(let i=0;i<=steps;i++){let p=trip.atDistance(trip.len*i/steps); m=Math.min(m,margin(w,p,dock,obs));if(m<threshold)return m;}
 return m;
}
// Heap for fallback motion-primitive search through tight parking/queue geometries.
class Heap{constructor(){this.a=[]}push(n){const a=this.a;a.push(n);let i=a.length-1;while(i>0){const j=(i-1)>>1;if(a[j].f<=n.f)break;a[i]=a[j];i=j}a[i]=n}pop(){const a=this.a,r=a[0],n=a.pop();if(!a.length)return r;let i=0;for(;;){let j=2*i+1;if(j>=a.length)break;if(j+1<a.length&&a[j+1].f<a[j].f)j++;if(a[j].f>=n.f)break;a[i]=a[j];i=j}a[i]=n;return r}}
const memorized=new WeakMap();
let alternatives;
const geoKey=(a,b)=>[a.x,a.z,Math.atan2(Math.sin(a.yaw||0),Math.cos(a.yaw||0)),b.x,b.z].map(x=>Math.round(x*100)).join(',');
function alternativesFor(a,b){
 if(!alternatives){alternatives=new Map();for(const data of Object.values(precomputed)){const pts=fromData(data),k=geoKey(pts[0],pts.at(-1)),group=alternatives.get(k)||[];
 if(!alternatives.has(k))alternatives.set(k,group);group.push(pts);}
 for(const group of alternatives.values())group.sort((x,y)=>x.length-y.length);
 }return alternatives.get(geoKey(a,b))||[];
}
function signature(from,end,ob){
 const n=x=>Math.round(x*1000),pose=p=>[n(p.x),n(p.z),n(Math.atan2(Math.sin(p.yaw||0),Math.cos(p.yaw||0)))].join('/');
 return [pose(from),pose(end),...ob.map(pose).sort()].join(';');
}
function idFor(str){let a=2166136261,b=7;for(let i=0;i<str.length;i++){a=Math.imul(a^str.charCodeAt(i),16777619);b=(Math.imul(b,31)+str.charCodeAt(i))|0;}return (a>>>0).toString(36)+'.'+(b>>>0).toString(36);}
function toData(pts){const a=new Uint8Array(pts.length*7),d=new DataView(a.buffer);pts.forEach((p,i)=>{const j=i*7;d.setInt16(j,Math.round(p.x*2000));d.setInt16(j+2,Math.round(p.z*2000));d.setInt16(j+4,Math.round(Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw))*4000));d.setInt8(j+6,p.dir||1);});return btoa(String.fromCharCode(...a));}
function fromData(str){let a=Uint8Array.from(atob(str),c=>c.charCodeAt(0)),d=new DataView(a.buffer),out=[];for(let j=0;j<a.length;j+=7)out.push({x:d.getInt16(j)/2000,z:d.getInt16(j+2)/2000,yaw:d.getInt16(j+4)/4000,dir:d.getInt8(j+6)});return out;}
// A release atlas stores swept-footprint certificates, not solver suggestions.
// Entries are reusable when ANY subset of originally admissible obstacles is present.
const physicalCatalog=new WeakMap();
export function atlasGeometry(w){
 let g=physicalCatalog.get(w);if(g)return g;const list=[],loc=new Map(),add=(p,key)=>{p={...p,key,bit:1n<<BigInt(list.length)};list.push(p);loc.set(cellGeometryKey(p),p)};
 for(let y=0;y<3;y++)for(let x=0;x<4;x++)for(let ori=0;ori<2;ori++){const p=gridPoint(w,x,y);add({x:p.x,z:p.z,yaw:ori*Math.PI/2,type:'grid'},'g'+x+y+ori);}
 for(let i=0;i<6;i++){const p=waitPoint(w,i);add({x:p.x,z:p.z,yaw:0,slot:i,type:'wait'},'w'+i);}
 for(let d=0;d<2;d++)for(let i=0;i<4;i++){const a=d?w.B:w.A,b=w.SLOTS[i];add({x:a.x+b.x,z:a.z+b.z,yaw:0,slot:i,dock:d,type:'boat'},'d'+d+i);}
 g={list,loc};physicalCatalog.set(w,g);return g;
}
function cellGeometryKey(p){return [Math.round(p.x*100),Math.round(p.z*100),Math.abs(Math.sin(p.yaw||0))>.5?1:0].join(':')}
export function atlasKey(w,from,dest){return [atlasGeometry(w).loc.get(cellGeometryKey(from))?.key,((Math.round((from.yaw||0)/(Math.PI/2))%4)+4)%4,dest.type==='boat'?'d'+dest.dock+dest.slot:'w'+dest.slot].join('/')}
export function maskFor(w,ob){let b=0n;for(const p of ob){const item=atlasGeometry(w).loc.get(cellGeometryKey(p));if(!item)return null;b|=item.bit;}return b;}
export function atlasCandidate(w,q,dest,from){
 // Quantisation and resampling use the same path interpolator as playback.
 let pts=q.sampled;
 if(!pts){const N=Math.max(2,Math.ceil(q.len/(w.atlasDense?.028:.080)));pts=Array.from({length:N+1},(_,i)=>({...q.atDistance(i*q.len/N),dir:1}));}
 if(!pts||pts.length<2)return null;
 const data=toData(pts),ps=fromData(data),dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 const tr=fromSamples(w,ps,3.055,[],dock,0);if(tr.clearance<.003)return null;
 if(!startsForward(tr,from))return null;
 const shifted=new Map((q.yields||[]).map(y=>['w'+y.from.slot,{...y.to}]));
 const cat=atlasGeometry(w).list.map(o=>shifted.has(o.key)?{...o,...shifted.get(o.key)}:o),N=Math.max(3,Math.ceil(tr.len/.016));let m=0n;
 for(let i=0;i<=N;i++){const p=tr.atDistance(i*tr.len/N);for(const obj of cat){if((m&obj.bit)===0n&&Math.abs(obj.z-p.z)<1.20&&Math.abs(obj.x-p.x)<1.20&&carSeparation(p,obj)<.007)m|=obj.bit;}}
 return {mask:m.toString(16),data,...(q.yields?.length?{yield:q.yields.map(y=>[y.from.slot,Math.round((y.to.z-y.from.z)*1000)/1000])}:{})};
}
const forwardOnLot=(w,q)=>!w.strictLot||!q.sampled?.some((p,i,a)=>i&&p.dir<0&&Math.max(a[i-1].z,p.z)>.36);
function startsForward(q,from){
 if(from.type==='wait'||from.kind==='wait')return true;if(!q?.atDistance)return false;
 const a=q.atDistance(0),b=q.atDistance(Math.min(q.len,.074)),dx=b.x-a.x,dz=b.z-a.z,ya=from.yaw;
 return Math.hypot(a.x-from.x,a.z-from.z)<.043&&Math.abs(turn(a.yaw,ya))<.095&&(-dx*Math.sin(ya)-dz*Math.cos(ya))>.045&&Math.abs(dx*Math.cos(ya)-dz*Math.sin(ya))<.055;
}
export function lookupAtlas(w,from,dest,ob,entries=atlas,speed=3.055){
 const k=atlasKey(w,from,dest),list=entries[k];if(!list)return null;
 const mask=maskFor(w,ob);if(mask===null)return null;const compatible=e=>(BigInt('0x'+e.mask)&mask)===0n;const record=(entries===atlas&&w.chapter041&&from.type==='grid'?list.find(e=>!e.parkingTurn&&compatible(e)):null)||list.find(compatible);if(!record)return null;
 // A compact reference reuses immutable, individually re-certified path bytes; its mask belongs to the forward bank.
 const item=record.ref==null?record:atlas[k][record.ref];
 const pts=fromData(item.data),dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 Object.assign(pts[0],{x:from.x,z:from.z,yaw:from.yaw});
 const end=dock?{x:dock.x+w.SLOTS[dest.slot].x,z:dock.z+w.SLOTS[dest.slot].z}:waitPoint(w,dest.slot);
 Object.assign(pts.at(-1),{x:end.x,z:end.z,yaw:0});
 const q=entries===forwardAtlas?forwardMotion044(w,pts,dock):fromSamples(w,pts,speed,[],dock,0,true);
 if(item.yield){q.yields=item.yield.flatMap(([slot,dz])=>{const car=ob.find(o=>(o.type||o.kind)==='wait'&&o.slot===slot);return car?[{id:car.id,from:{...car},to:{...car,z:car.z+dz}}]:[]});}
 q.verified=true;q.method=entries===forwardAtlas?'forward-atlas':'release-atlas';return q;
}
// A grid ticket need not have its own baked point-to-deck record. If two
// certified pieces use a vacant bay as their shared knot, all obstacles
// remain static at the exact same poses. Decode both endpoints before
// splicing: no gear change, stop, jump or new geometric corridor is added.
export function lookupForwardAtlas(w,from,dest,ob,speed=3.055){
 const direct=lookupAtlas(w,from,dest,ob,forwardAtlas,speed);if(direct)return direct;
 if(from.type!=='grid'||dest.type!=='boat')return null;
 const mask=maskFor(w,ob);if(mask==null)return null;const cat=atlasGeometry(w),dock=dest.dock?w.B:w.A;
 const candidates=[];
 for(let i=0;i<5;i++){
  const p=waitPoint(w,i),mid={type:'wait',slot:i,x:p.x,z:p.z,yaw:0},mk=atlasKey(w,from,mid),tk=atlasKey(w,mid,dest);
  if(mask&cat.loc.get(cellGeometryKey(mid)).bit)continue;
  const fit=q=>(BigInt('0x'+q.mask)&mask)===0n,a=forwardAtlas[mk]?.find(fit),b=forwardAtlas[tk]?.find(fit);
  if(a&&b)candidates.push({i,mid,mk,tk,a,b,d:Math.hypot(p.x-from.x,p.z-from.z)+Math.hypot(p.x-dock.x,p.z-dock.z)});
 }
 for(const v of candidates.sort((a,b)=>a.d-b.d)){
  const read=(k,r)=>fromData(r.data??atlas[k][r.ref].data),l=read(v.mk,v.a),r=read(v.tk,v.b);
  Object.assign(l[0],{x:from.x,z:from.z,yaw:from.yaw});Object.assign(l.at(-1),v.mid);
  const end=w.SLOTS[dest.slot];Object.assign(r.at(-1),{x:dock.x+end.x,z:dock.z+end.z,yaw:0});
  const q=forwardMotion044(w,l.concat(r.slice(1)),dock);
  if(q.minNose>0){q.method='forward-bay-through';return q;}
 }
 return null;
}
export function lookupOverflowAtlas(w,from,dest,ob,speed=3.055){return lookupForwardAtlas(w,from,dest,ob,speed)||lookupAtlas(w,from,dest,ob,extra043,speed);}
export function planDrive(w,{from,path=[],dest,obstacles=[],speed=3.055,recordRoute,noAtlas=false,disableYield=false,forwardOnly=w.forward043}){
 if(forwardOnly)return lookupForwardAtlas(w,from,dest,obstacles,speed); // Never fall back to a shunt or to a reversing cached path.
 if(w.chapter041&&!noAtlas)return lookupOverflowAtlas(w,from,dest,obstacles,speed); // Only pre-certified optional manoeuvres with a bought overflow bay.
 const dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null, s=dock?w.SLOTS[dest.slot]:null;
 const end=dock?v(w,dock.x+s.x,dock.z+s.z):waitPoint(w,dest.slot),start=simple(w,from);
 const ob=obstacles.filter(o=>Number.isFinite(o.x)&&Number.isFinite(o.z)).map(o=>({...o,yaw:o.yaw??0}));
 const sig=signature(from,end,ob),id=idFor(sig),memKey=sig+'@'+speed+':'+(w.atlasSafety||0)+':'+(w.forceYield?1:0)+':'+(w.strictLot?1:0)+':'+(w.yieldMode||'');let memo=memorized.get(w);if(!memo){memo=new Map();memorized.set(w,memo);}
 if(!noAtlas){const a=lookupAtlas(w,from,dest,ob,atlas,speed);if(a)return a;}
 if(memo.has(memKey))return memo.get(memKey);
 const keep=q=>{q.verified=true;if(!q.yields?.length){if(memo.size>=192)memo.delete(memo.keys().next().value);memo.set(memKey,q);if(recordRoute&&q.sampled)recordRoute(id,toData(q.sampled));}return q;};
 // Baked routes are candidate geometry, not an exemption from collision checking:
 // confirm origin, slot and full swept envelope again against this exact scene.
 const data=precomputed[id];
 if(data&&!w.forceYield){let pts=fromData(data),a=pts[0],b=pts.at(-1);
  if(Math.hypot(a.x-from.x,a.z-from.z)<.001&&Math.abs(turn(a.yaw,from.yaw))<.001&&Math.hypot(b.x-end.x,b.z-end.z)<.001){
  Object.assign(a,{x:from.x,z:from.z,yaw:from.yaw});Object.assign(b,{x:end.x,z:end.z,yaw:0});
  const q=fromSamples(w,pts,speed,ob,dock,0);if(q.clearance>=(w.atlasSafety||.007)&&startsForward(q,from)&&forwardOnLot(w,q)){q.method='saved-turn';return keep(q);}
  }
 }
 const approach=dock?v(w,end.x,w.EDGE+.1):v(w,end.x,end.z+.35);
 const suffix=dock?[approach,v(w,end.x,dock.z+w.STERN+.31),end]:[approach,v(w,end.x,end.z+.27),v(w,end.x,end.z+.15),end];
 const offset=(p,d,h)=>v(w,p.x-d*Math.sin(h),p.z-d*Math.cos(h));
 const initial=offset(start,.32,from.yaw);
 function test(points,method='reference'){
   const q=makeTrip(w,points,from,speed);if(!q)return;let m=check(w,q,dock,ob); if(m>=.012){
    let last=q.pose(0);if(Math.abs(turn(last.yaw,from.yaw))>.10||Math.hypot(last.x-from.x,last.z-from.z)>.04)m=-1;
    for(let i=1,n=Math.ceil(q.T*35);i<=n&&m>=.012;i++){const cur=q.pose(i*q.T/n);if(Math.abs(turn(cur.yaw,last.yaw))>.31||cur.a.distanceTo(cur.b)<.37)m=-1;last=cur;}
    if(Math.abs(turn(last.yaw,0))>.085||Math.hypot(last.x-end.x,last.z-end.z)>.029)m=-1;
   }
   if(m>=(w.atlasSafety||.012)&&startsForward(q,from)){q.clearance=m;q.method=method;return q;}
 }
 const prefix=[start,initial,...path.slice(1).filter(p=>p.y>=0).map(p=>gridPoint(w,p.x,p.y))];
 const xc=path.length?gridPoint(w,path.at(-1).x,0).x:from.x;
 for(const via of (w.forceYield?[]:[
  [], [v(w,xc,.27)], [v(w,xc,.20),v(w,end.x,.15)], 
  [v(w,xc,-.83),v(w,end.x,-.89)],
  ...[-2.4,2.4,-2.14,2.14,0,-.41,.5,1.08,-1.23].flatMap(x=>[.33,.12,.62].map(z=>[v(w,xc,z+.18),v(w,x,z),v(w,x,-.89),v(w,end.x,-1.07)])),
 ])){const q=test([...prefix,...via,...suffix]);if(q)return keep(q);}
 // A full waiting row leaves one narrow lateral aisle in front. Quantised
 // car-centre motion uses an exact horizontal guide through it, and can back
 // up for a three-point manoeuvre rather than sliding through a parked car.
 // The packing pattern can differ while the actual lane still fits. Before
 // running A*, try short trajectories previously verified between these bays;
 // certify each against the CURRENT obstacles, never just a matching colour.
 for(const trial of (w.forceYield?[]:alternativesFor(from,end))){
   const pts=trial.slice(),a=pts[0],b=pts.at(-1);
   if(Math.hypot(a.x-from.x,a.z-from.z)>.006||Math.abs(turn(a.yaw,from.yaw))>.008)continue;
   pts[0]={...a,x:from.x,z:from.z,yaw:from.yaw};pts[pts.length-1]={...b,x:end.x,z:end.z,yaw:0};
   const q=fromSamples(w,pts,speed,ob,dock,0);
   if(q.clearance>=(w.atlasSafety||.007)&&startsForward(q,from)&&forwardOnLot(w,q)){q.method='shared-lane';return keep(q);}
 }
 const trip=w.forceYield?null:searchTrip(w,from,end,dock,ob,speed);
 if(trip)return keep(trip);
 // Sometimes a bumper entirely masks the turning throat. A queue car may
 // ease back within its marked bay to yield; certify its move AND its return
 // before permitting the manoeuvre. Occupants/colours and logical FIFO stay put.
 if(disableYield)return null;
 const configurations=w.yieldMode?[w.yieldMode]:['back','front','checker','outer','inner'];
 for(const mode of configurations)for(const shift of [.24,.40,.48,.15]){

  const yields=[],moved=ob.map(o=>({...o}));
  for(let i=0;i<ob.length;i++){const o=ob[i];if((o.type||o.kind)!=='wait'||!o.id)continue;
   const polarity=mode==='back'?1:mode==='front'?-1:mode==='checker'?(o.slot%2?1:-1):mode==='outer'?(Math.abs(o.x-from.x)<.80?-1:1):(Math.abs(o.x-end.x)<.80?1:-1);
   let amount=shift;const rear=amount=>({...o,x:o.x+Math.sin(o.yaw)*amount*polarity,z:o.z+Math.cos(o.yaw)*amount*polarity});
   const others=ob.filter((_,k)=>k!==i);const endpoint={x:end.x,z:end.z,yaw:0};
   while(amount>=.07){let clear=true;
    for(let n=0;n<=12&&clear;n++){const q=rear(amount*n/12);
     if(margin(w,q,null,[...others,from,endpoint])<.009)clear=false;}
    if(clear)break;amount-=.035;
   }
   if(amount>=.07){const to=rear(amount);moved[i]=to;yields.push({id:o.id,from:{...o},to});}
  }
  if(!yields.length)continue;
  const q=searchTrip(w,from,end,dock,moved,speed);
  if(q){q.yields=yields;q.method='yield-turn';return keep(q);}
 }
 return null;
}

function searchTrip(w,from,end,dock,obs,speed){
 const Y=32, ds=.16,guide=(w.EDGE+waitPoint(w,0).z-.531)/2;
 const minZ=dock?end.z-.55:w.EDGE+.24, xmin=-2.86,xmax=2.86;
 const key=(x,z,a)=>(Math.round((x+3)/.10)*180+Math.round((z+5)/.056))*Y+((Math.round(a*Y/(2*Math.PI))%Y+Y)%Y);
 const lo=w.atlasSafety||.019;
 const pre=obs.map(o=>({...o,c:Math.cos(o.yaw),s:Math.sin(o.yaw)}));
 const check=(x,z,yaw)=>{
  if(x<xmin||x>xmax||z>4.22||z<minZ)return false;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const o of pre){
    let dx=o.x-x,dz=o.z-z;if(Math.abs(dx)>1.18||Math.abs(dz)>1.18)continue;
    const k=Math.abs(c*o.c+s*o.s),u=Math.abs(s*o.c-c*o.s);
    if(Math.abs(dx*c-dz*s)>=.247+.247*k+.531*u+lo||Math.abs(dx*s+dz*c)>=.531+.247*u+.531*k+lo||
      Math.abs(dx*o.c-dz*o.s)>=.247+.247*k+.531*u+lo||Math.abs(dx*o.s+dz*o.c)>=.531+.247*u+.531*k+lo)continue;
    return false;
  }
  const iz=z-.247*Math.abs(s)-.531*Math.abs(c);
  if(iz>w.EDGE+.028)return true;
  if(!dock||Math.abs(x-dock.x)>1.29)return false;
  if(z+ .247*Math.abs(s)+.531*Math.abs(c)<dock.z+w.STERN)return Math.abs(x-dock.x)+.247*Math.abs(c)+.531*Math.abs(s)<.80;
  return rampMargin(w,{x,z,yaw},dock,Math.max(.008,lo*.5))>=lo;
 };
 // Cheap centre-space field around parked cars guides the more expensive
 // full-pose planner into the correct side aisle; it never replaces SAT.
 const gw=66,gh=112,cs=.088;
 const ii=(x,z)=>Math.max(0,Math.min(gw-1,Math.round((x-xmin)/cs)))+gw*Math.max(0,Math.min(gh-1,Math.round((z-minZ)/cs)));
 const dist=new Float32Array(gw*gh).fill(999),ghp=new Heap(),block=new Uint8Array(gw*gh);
 for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){let x=xmin+i*cs,z=minZ+j*cs,k=i+gw*j;
 if(x>xmax||z>4.22||(z<w.EDGE+.16&&(!dock||Math.abs(x-dock.x)>.50)))block[k]=1;
 for(const o of pre){const dx=x-o.x,dz=z-o.z; const a=Math.max(0,Math.abs(dx*o.c-dz*o.s)-.247),b=Math.max(0,Math.abs(dx*o.s+dz*o.c)-.531); if(a*a+b*b<.20*.20){block[k]=1;break;}}}
 let tk=ii(end.x,end.z);ghp.push({k:tk,f:0});dist[tk]=0;
 const steps=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
 while(ghp.a.length){let {k,f}=ghp.pop();if(f>dist[k]+1e-4)continue;let i=k%gw,j=(k-i)/gw;
 for(const [a,b] of steps){let I=i+a,J=j+b;if(I<0||I>=gw||J<0||J>=gh)continue;let q=I+gw*J,n=f+cs*(a&&b?1.414:1);
 if(!block[q]&&n<dist[q]-.0001){dist[q]=n;ghp.push({k:q,f:n});}}}
 const H=p=>{let v=dist[ii(p.x,p.z)];return v<990?v:Math.hypot(p.x-end.x,p.z-end.z)+.9;};
 let root={x:from.x,z:from.z,yaw:from.yaw,dir:1,g:0};const hp=new Heap(),seen=new Map();
 if(from.type!=='wait'&&from.kind!=='wait'){// mandatory nose-first launch, even when later tight parking uses reverse
  for(let i=0;i<1;i++){const p={x:root.x-.074*Math.sin(root.yaw),z:root.z-.074*Math.cos(root.yaw),yaw:root.yaw,dir:1,g:root.g+.074,prev:root};if(!check(p.x,p.z,p.yaw))return null;root=p}
 }
 root.f=H(root);hp.push(root);seen.set(key(root.x,root.z,root.yaw),root.g);
 let count=0;
 while(hp.a.length&&count++<145000){
  let a=hp.pop();if(a.g>seen.get(key(a.x,a.z,a.yaw))+.00001)continue;
  const dx=end.x-a.x,dz=end.z-a.z,rd=Math.hypot(dx,dz),da=turn(0,a.yaw);
  if(rd<.47&&Math.abs(da)<.68&&Math.abs(dx)<.145){
   const finish=[],sgn=dz<0?1:-1;let ok=true;
   // Cubic Hermite finish reaches exactly the lane centre and is straight
   // along the boat, so boarding never snaps the car sideways or changes size.
   const N=Math.max(4,Math.ceil(rd/.024));
   for(let j=1;j<=N;j++){let t=j/N,t2=t*t,t3=t2*t;
    let x=(2*t3-3*t2+1)*a.x+(t3-2*t2+t)*(-Math.sin(a.yaw)*rd*sgn)+(-2*t3+3*t2)*end.x;
    let z=(2*t3-3*t2+1)*a.z+(t3-2*t2+t)*(-Math.cos(a.yaw)*rd*sgn)+(-2*t3+3*t2)*end.z+(t3-t2)*(-rd*sgn);
    let yaw=a.yaw+da*(3*t2-2*t3);
    if(!check(x,z,yaw)){ok=false;break;}finish.push({x,z,yaw,dir:sgn});}
   if(ok){const path=[];for(let p=a;p;p=p.prev)path.push(p);path.reverse();
    const q=fromSamples(w,[...path,...finish],speed,obs,dock,count);if(q.clearance>=.007)return q;}
  }
  for(const stride of (a.g<.61?[.09,ds]:[ds]))for(const dir of (a.g<.20&&from.type!=='wait'&&from.kind!=='wait'?[1]:[1,-1]))for(const steer of ((a.z<-.6&&a.z>-1.6)?[0,1,-1,2,-2,4,-4]:[0,2,-2,4,-4])){
   if(w.strictLot&&dir<0&&a.z>.26)continue;const dy=steer*Math.PI*2/Y, yaw=a.yaw+dy,mid=a.yaw+dy/2,L=stride*dir;
   const pivot=.40; let nx=a.x-L*Math.sin(mid)+pivot*(Math.sin(a.yaw)-Math.sin(yaw)),nz=a.z-L*Math.cos(mid)+pivot*(Math.cos(a.yaw)-Math.cos(yaw));
   const horizontal=Math.abs(Math.cos(yaw))<.001;
   if(horizontal&&Math.abs(nz-guide)<.065)nz=guide;
   if(!check(nx,nz,yaw)||!check((nx+a.x)/2,(nz+a.z)/2,mid))continue;
   const samples=Math.ceil(Math.max(Math.abs(dy)/.063,Math.hypot(nx-a.x,nz-a.z)/.04));let safe=true;
   for(let j=1;j<samples;j++){const f=j/samples;if(!check(a.x+f*(nx-a.x),a.z+f*(nz-a.z),a.yaw+f*dy)){safe=false;break;}}
   if(!safe)continue;
   const g=a.g+stride+(dir<0?.033:0)+(dir!==a.dir?.51:0)+.025*Math.abs(steer);
   const k=key(nx,nz,yaw);if((seen.get(k)??Infinity)<=g)continue;
   let n={x:nx,z:nz,yaw,prev:a,dir,g};n.f=g+2.05*H(n)+Math.min(.7,.12*Math.abs(turn(yaw,0))/(.1+rd));seen.set(k,g);hp.push(n);
  }
 }
 return null;
}
function fromSamples(w,points,speed,obs,dock,count,certified=false){
 // Every change between forward/reverse is a genuine stop. Use the same
 // .42-second accel/brake envelope as the supplied scene on each leg.
 const seg=[];let leg=[];
 for(let i=1;i<points.length;i++){const p=points[i];if(leg.length&&p.dir!==leg.at(-1).dir){seg.push(leg);leg=[];}
 if(!leg.length)leg.push({...points[i-1],dir:p.dir});leg.push(p);}if(leg.length>1)seg.push(leg);
 let T=0,len=0;
 const legs=seg.map(run=>{let d=[0];for(let i=1;i<run.length;i++)d.push(d.at(-1)+Math.hypot(run[i].x-run[i-1].x,run[i].z-run[i-1].z));
 const l=d.at(-1),v=run[0].dir<0?Math.min(speed,1.235):speed,r=Math.min(.42/1.3,l/v),dur=l/v+r,o={run,d,l,v,r,t0:T,d0:len,dur};T+=dur;len+=l;return o;});
 const at=(g,dis)=>{let {run,d}=g,i=1;while(i<d.length-1&&dis>d[i])i++;
 const a=run[i-1],b=run[i],t=clip((dis-d[i-1])/(d[i]-d[i-1]||1));
 let x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,yaw=a.yaw+turn(b.yaw,a.yaw)*t;
 return {x,z,yaw,p:v(w,x,z),a:v(w,x-.29*Math.sin(yaw),z-.29*Math.cos(yaw)),b:v(w,x+.29*Math.sin(yaw),z+.29*Math.cos(yaw))};};
 const atTime=t=>{t=clip(t,0,T);const g=legs.find(a=>t<=a.t0+a.dur+1e-8)||legs.at(-1),u=clip(t-g.t0,0,g.dur);return {...at(g,u<g.r?g.v*u*u/(2*g.r):u>g.dur-g.r?g.l-g.v*(g.dur-u)**2/(2*g.r):g.v*(u-g.r/2)),u,g};};
 const atDistance=d=>{d=clip(d,0,len);const g=legs.find(a=>d<=a.d0+a.l)||legs.at(-1);return at(g,d-g.d0)};
 let clearance=1;for(let i=0;!certified&&i<=Math.ceil(len/.025);i++){let o=atDistance(len*i/Math.ceil(len/.025));clearance=Math.min(clearance,margin(w,o,dock,obs));}
 return {T,duration:T,len,atDistance,clearance,method:'three-point',searched:count,sampled:points.map(p=>({x:p.x,z:p.z,yaw:p.yaw,dir:p.dir})),
 curve:{getPointAt:u=>atDistance(clip(u)*len).p},pose(t){const o=atTime(t),n=atTime(t+.07);return {...o,turn:turn(n.yaw,o.yaw)/.07,acc:(smooth(o.u/.18)*(1-smooth((o.u-.2)/.5))-smooth((o.u-o.g.dur+.5)/.3)*(1-smooth((o.u-o.g.dur+.15)/.15)))*o.g.run[0].dir};}};
}
