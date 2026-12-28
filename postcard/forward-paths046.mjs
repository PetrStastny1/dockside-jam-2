// Production is forward-only. Keep the offline reverse/search bank and tooling
// out of the shipped game. Keys, certificate masks and order match 0.4.5.
// The canonical data live in three-forward-atlas.json; see pack-forward.mjs.
import bank from './forward-bank046.json' with {type:'json'};
import {atlasGeometry,atlasKey,maskFor,waitPoint} from './three-paths.mjs';
import {forwardMotion044} from './motion044.mjs';
export {gridPoint,waitPoint} from './three-paths.mjs';

export function decodeForwardPoints046(data){
 const s=atob(data),v=[0,0,0],d=[0,0,0],pts=[];
 let p=0;while(p<s.length){
  for(let i=0;i<3;i++){
   let c=s.charCodeAt(p++),z=c&127;
   if(c>=128){c=s.charCodeAt(p++);z|=(c&127)<<7;if(c>=128)z|=s.charCodeAt(p++)<<14;}
   d[i]+=(z>>>1)^-(z&1);v[i]+=d[i];
  }
  pts.push({x:v[0]/2000,z:v[1]/2000,yaw:v[2]/4000,dir:1});
 }
 return pts;
}
const index=new Map(), worlds=new WeakMap(), CACHE_SIZE=48;
for(const [k,recs] of Object.entries(bank))index.set(k,recs.map(([m,d],i)=>({mask:BigInt('0x'+m),data:d,id:k+'@'+i})));
const fit=(k,m)=>index.get(k)?.find(r=>(m&r.mask)===0n);
function cooked(w,k,make){
 let memo=worlds.get(w);if(!memo){memo=new Map();worlds.set(w,memo);}
 if(memo.has(k)){const q=memo.get(k);memo.delete(k);memo.set(k,q);return q;}
 const q=make();memo.set(k,q);if(memo.size>CACHE_SIZE)memo.delete(memo.keys().next().value);
 return q;
}
// An entry belongs to a world; all mutable ticket data belongs to the scheduler.
// Physical key matching rounds, whereas endpoints may differ at the last bit
// (e.g. -pi/2 vs 3pi/2). Never memoize across differing exact endpoints.
function endpointKey(from,x,z,w){return [from.x,from.z,from.yaw,x,z,w.RAMP_FOOT??(w.EDGE+.12)].map(v=>Object.is(v,-0)?'-0':v).join(',');}
export function lookupForwardAtlas(w,from,dest,ob){
 const mask=maskFor(w,ob);if(mask===null)return null;
 const dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 const end=dock?{x:dock.x+w.SLOTS[dest.slot].x,z:dock.z+w.SLOTS[dest.slot].z}:waitPoint(w,dest.slot);
 const key=endpointKey(from,end.x,end.z,w),rec=fit(atlasKey(w,from,dest),mask);
 const setFrom=p=>Object.assign(p,{x:from.x,z:from.z,yaw:from.yaw});
 const setEnd=p=>Object.assign(p,{x:end.x,z:end.z,yaw:0});
 if(rec)return cooked(w,rec.id+';'+key,()=>{const p=decodeForwardPoints046(rec.data);setFrom(p[0]);setEnd(p.at(-1));return forwardMotion044(w,p,dock);});
 if(from.type!=='grid'||!dock)return null;
 const candidates=[],cat=atlasGeometry(w);
 for(let i=0;i<5;i++){
  // Use catalogue bits rather than treating logical queue capacity as geometry.
  const item=cat.list[24+i];if(mask&item.bit)continue;
  const mid={type:'wait',slot:i,x:item.x,z:item.z,yaw:0},mk=atlasKey(w,from,{type:'wait',slot:i}),tk=atlasKey(w,mid,dest);
  const a=fit(mk,mask),b=fit(tk,mask);
  if(a&&b)candidates.push({i,mid,a,b,d:Math.hypot(mid.x-from.x,mid.z-from.z)+Math.hypot(mid.x-dock.x,mid.z-dock.z)});
 }
 for(const v of candidates.sort((a,b)=>a.d-b.d)){
  const q=cooked(w,v.a.id+';'+v.b.id+';'+key,()=>{
   const p=decodeForwardPoints046(v.a.data),r=decodeForwardPoints046(v.b.data);
   setFrom(p[0]);Object.assign(p.at(-1),v.mid);setEnd(r.at(-1));
   const q=forwardMotion044(w,p.concat(r.slice(1)),dock);q.method='forward-bay-through';return q;
  });
  if(q.minNose>0)return q;
 }
 return null;
}
export function planDrive(w,{from,dest,obstacles=[],forwardOnly=true}){
 if(!forwardOnly)throw Error('Release planner requires a certified forward-only route');
 return lookupForwardAtlas(w,from,dest,obstacles);
}
