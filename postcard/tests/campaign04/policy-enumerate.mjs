/** Verify every future legal ROAD MOVE after operable rescue targets. One tow
 * per attempt. Start with one extra bay: this covers the smaller queue until it
 * fills, and all states if an extra is bought later. At every state include
 * restore/undo's compact waiting arrangement. Compute the bad-target table
 * conservatively across any physical arrangements sharing the same logical key. */
import fs from 'node:fs';import {levels} from '../../rework-levels.mjs';import {initial,extraBay,dispatch,tow,legalMoves} from '../../rework-core.mjs';import {permitKey,canLift} from '../../three-tow-policy.mjs';
const [atlasFile,start,end,out]=process.argv.slice(2),atlas=JSON.parse(fs.readFileSync(atlasFile));
const masks=Object.fromEntries(Object.entries(atlas).map(([k,a])=>[k,a.map(q=>BigInt('0x'+q.mask))])),maskCache=new Map(),table={},report={levels:[],untowedUncovered:[],allMissing:[],blocked:0,targets:0,roadStates:0,rescueStates:0};
const ids={N:0,W:1,S:2,E:3},nm=(k,m,path,l,normal=false)=>{const key=k+':'+m.toString(16);
 if(!maskCache.has(key))maskCache.set(key,!!masks[k]?.some(q=>(q&m)===0n));const accept=maskCache.get(key);
 if(!accept){const rec={key:k,mask:m.toString(16),path,level:l};if(!report.allMissing.some(p=>p.key===k&&p.mask===rec.mask))report.allMissing.push(rec);if(normal&&!report.untowedUncovered.some(p=>p.key===k&&p.mask===rec.mask))report.untowedUncovered.push(rec);}
 return accept;};
const bit=n=>1n<<BigInt(n),seat=(d,i)=>bit(30+4*d+i),wb=i=>bit(24+i);
for(const level of levels.slice(+start-1,+end)){
 const initialState=extraBay(initial(level)),idsByCar=new Map(level.cars.map(c=>{
  const dir=ids[c.dir],tile=4*c.y+c.x,ori=dir%2;return [c.id,{bit:bit(tile*2+ori),key:'g'+c.x+c.y+ori+'/'+dir,index:tile}];
 }));
 function signature(s,slots){return permitKey(s)+';'+s.waiting.map(c=>slots.get(c.id)).join('');}
 function compact(s,slots){return s.waiting.some((c,i)=>slots.get(c.id)!==i)?new Map(s.waiting.map((c,i)=>[c.id,i])):null}
 function geometric(s,r,places,lift,normal){
  const slots=new Map(places);let m=0n;for(const c of s.cars)m|=idsByCar.get(c.id).bit;for(const i of slots.values())m|=wb(i);
  const ships=s.boats.map(b=>{let q=0n;if(b)for(let i=0;i<b.loaded;i++)q|=seat(b.dock,i);return q});
  let safe=true;for(const e of r.events){
   if(e.type==='depart'||e.type==='arrive'){ships[e.dock]=0n;continue}
   if(e.type!=='board'&&e.type!=='wait')continue;
   const i=slots.get(e.id),wait=i!=null,source=wait?'w'+i+'/0':idsByCar.get(e.id).key;
   m&=~(wait?wb(i):idsByCar.get(e.id).bit);if(wait)slots.delete(e.id);let dst,ob=m;
   if(e.type==='board'){dst='d'+e.dock+e.slot;ob|=ships[e.dock];ships[e.dock]|=seat(e.dock,e.slot);}
   else{let j=e.slot;if(m&wb(j)){j=0;while(m&wb(j))j++;}dst='w'+j;m|=wb(j);slots.set(e.id,j);}
   if(!(lift&&!wait&&e.id===r.carIds[0]))safe=nm(source+'/'+dst,ob,r.paths[e.id]||[],level.number,normal)&&safe;
  }
  return {safe,slots};
 }
 const memo=new Map(),before=new Set(),bad={},counts={n:level.number,normal:0,post:0,choices:0,blocked:0,actuallyUnavailable:0,invalidPermits:0};
 function future(s,slots){
  const key=signature(s,slots);if(memo.has(key))return memo.get(key);let valid=true;
  const c=compact(s,slots);if(c)valid=future(s,c)&&valid;
  for(const a of legalMoves(s)){const r=dispatch(s,a),e=geometric(s,r,slots,false,false);if(!e.safe)valid=false;
   // Do not short circuit: all misses belong in the evidence/repair list.
   const child=future(r.after,e.slots);if(!child)valid=false;
  }
  memo.set(key,valid);return valid;
 }
 function walk(s,slots){
  const key=signature(s,slots);if(before.has(key))return;before.add(key);const c=compact(s,slots);if(c)walk(s,c);
  for(const a of legalMoves(s)){const r=dispatch(s,a),e=geometric(s,r,slots,false,true);walk(r.after,e.slots);}
  for(const car of s.cars){const r=tow(s,car.id);if(!r.ok)continue;
   const e=geometric(s,r,slots,true,false);const safe=future(r.after,e.slots)&&e.safe;counts.choices++;if(process.env.MOTION_GUARD_VERIFY){const permits=canLift(s,car.id);if(!permits)counts.actuallyUnavailable++;if(permits&&!safe)counts.invalidPermits++;}if(!safe){counts.blocked++;const k=permitKey(s);bad[k]=(bad[k]||0)|(1<<idsByCar.get(car.id).index);}
  }
 }
 walk(initialState,new Map());counts.normal=before.size;counts.post=memo.size;if(Object.keys(bad).length)table[level.id]=bad;
 report.levels.push(counts);report.blocked+=counts.blocked;report.targets+=counts.choices;report.roadStates+=before.size;report.rescueStates+=memo.size;
}
fs.writeFileSync(out,JSON.stringify(table));fs.writeFileSync(out+'.report.json',JSON.stringify(report));console.log('normal errors',report.untowedUncovered.length,'mixed errors',report.allMissing.length,'blocked/targets',report.blocked,report.targets,'normal/post states',report.roadStates,report.rescueStates);
