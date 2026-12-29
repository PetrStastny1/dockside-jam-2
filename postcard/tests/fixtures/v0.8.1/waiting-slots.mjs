import {initial,dispatch,tow,extraBay} from './rework-core.mjs';
import parkingPolicy from './waiting-allocator045.json' with {type:'json'};
import canonicalLayout from './waiting-restore045.json' with {type:'json'};
import openBays from './open-bays060.json' with {type:'json'};
import {assistKey043} from './three-tow-policy.mjs';
// Display-only waiting bays. The logical waiting queue and the price/capacity
// never change. Numeric IDs are world-space parking positions, zero from left.
const layouts=[
 [0,1,3,4],[0,1,3,4],[0,1,3,4],[0,1,3,4],[0,1,3,4],[0,1,3,4],
 [0,3,4],[0,1,3],[0,1,3],[0,1,3],[0,3,4],[0,1,3],[0,1,3],[0,3,4],
 [0,1,3],[3,4],[3,4],[3,4],[0,1],[3,4]
].map(Object.freeze);
const num=s=>s?.number??Number(String(s?.levelId??s?.id??'').match(/(\d+)$/)?.[1]);
// All campaign states, including daily/replayed levels, use one traffic engine.
export const usesForwardBays=s=>!!s;
/**
 * 0.7.0: a level keeps the same open bays from the first car to the last, so the crosses never move. `open` are its
 * bays, `spare` the one an extra permit opens; tests/campaign060/open-bays.mjs proves a route for every move with them.
 * The few levels missing here (no fixed set works) still open whichever bays suit the traffic.
 */
const fixedBays=Object.fromEntries(Object.entries(openBays).map(([id,v])=>{const [a,b]=v.split('+');return [id,{open:Object.freeze([...a].map(Number)),spare:b===undefined?null:+b}]}));
const fixedFor=s=>s?.waitingLayout?null:fixedBays[s?.levelId??s?.id]??null;
const baysOf=s=>{const f=fixedFor(s);return f&&(s.extraSlotUsed||s.waitingCapacity>f.open.length)&&f.spare!==null?[...f.open,f.spare]:f?[...f.open]:null};
const adaptive=s=>!!fixedFor(s)||!(s?.waitingLayout??layouts[num(s)-1]);
const bestSlots=d=>d===1?[3,4,0,1,2]:[0,1,3,4,2];
export const slotDock=n=>n===0||n===1?0:n===3||n===4?1:-1;
export function openWaitingSlots(s,physicalSlots=null){
 const fixed=baysOf(s);if(fixed)return fixed;
 const base=s?.waitingLayout??layouts[num(s)-1];
 if(!base){
  const ids=physicalSlots instanceof Map?[...physicalSlots.values()]:s.waiting?[...restoreWaitingSlots(s).values()]:[];
  return [...new Set([...ids.filter(i=>Number.isInteger(i)&&i>=0),...bestSlots(0)])].slice(0,s.waitingCapacity);
 }
 if(s.extraSlotUsed||s.waitingCapacity>base.length)return [...base,2];
 return [...base];
}
// Forecast a free anonymous seat, or the unique berth of a named ticket. Rank
// by boarding events still required within each quay, not wall-clock seconds.
// Older anonymous waiters of a colour get first claim on that colour's seats.
export function preferredDock(s,car){
 const id=typeof car==='string'?car:car.id;
 const c=typeof car==='string'?s.waiting.find(a=>a.id===id)||s.cars.find(a=>a.id===id):car;
 if(!c)return -1;
 const candidates=[];
 for(let d=0;d<2;d++){
  const live=s.boats[d];if(!live)continue;
  let n=0;
  for(let i=live.index;i<s.ferries[d].length;i++){
   const f=s.ferries[d][i];for(let seat=i===live.index?live.loaded:0;seat<f.capacity;seat++,n++){
    const named=f.manifest?.[seat];if(named===id)return d;
    if(f.color===c.color&&!named)candidates.push({d,n});
   }
  }
 }
 if(!candidates.length)return -1;
 candidates.sort((a,b)=>a.n-b.n||a.d-b.d);
 let older=0;for(const w of s.waiting){if(w.id===id)break;if(w.color===c.color&&!s.tickets.includes(w.id))older++;}
 return candidates[Math.min(older,candidates.length-1)].d;
}
export function chooseWaitingSlot(s,car,occupied){
 const used=new Set(occupied instanceof Map?occupied.values():occupied||[]);
 if(adaptive(s)){
   const d=preferredDock(s,car),id=typeof car==='string'?car:car.id;
   const source=s.cars.find(c=>c.id===id);
   if(source&&occupied instanceof Map){const key=assistKey043(s)+';'+s.waiting.map(c=>occupied.get(c.id)??'x').join('')+';'+(4*source.y+source.x).toString(16);
    const n=parkingPolicy[s.levelId]?.[key];if(Number.isInteger(n)&&!used.has(n))return n;}
   const may=baysOf(s);return bestSlots(d).find(i=>!used.has(i)&&(!may||may.includes(i)))??-1;
 }
 const slots=openWaitingSlots(s);
 if(!usesForwardBays(s))return slots.find(i=>!used.has(i))??-1;
 const d=preferredDock(s,car);
 const matching=slots.filter(i=>slotDock(i)===d&&!used.has(i));
 if(matching.length)return matching[0];
 // Only an explicitly purchased extra bay may permit cross-quay manoeuvres.
 if(s.extraSlotUsed&&!used.has(2))return 2;
 return -1;
}
export function restoreWaitingSlots(s){
 // Old saves normally have full commands; this backup covers callers that
 // only have the current board. Use a physically reachable bay arrangement.
 const known=canonicalLayout[s.levelId]?.[assistKey043(s)];
 if(typeof known==='string'&&known.length===s.waiting.length)return new Map(s.waiting.map((v,i)=>[v.id,+known[i]]));
 const m=new Map();for(const car of s.waiting)m.set(car.id,chooseWaitingSlot(s,car,m));return m;
}

// Replay only on reset/undo/reload (never per frame). Preserve gaps left by
// previously boarded cars so survivors do not jump even on restoring a save.
export function replayWaitingSlots(level,commands=[]){
 let s=initial(level);const m=new Map();
 if(!usesForwardBays(s)||!Array.isArray(commands))return null;
 for(const cmd of commands){
  if(!cmd||s.status==='won')return null;
  if(cmd.kind==='bay'){const next=extraBay(s);if(s===next)return null;s=next;continue;}
  if(cmd.kind!=='drive'&&cmd.kind!=='tow')return null;
  const r=cmd.kind==='tow'?tow(s,cmd.id):dispatch(s,cmd.id);
  if(!r.ok)return null;
  for(const e of r.events){
   if(e.type==='wait'){const n=chooseWaitingSlot(s,e,m);if(n<0)return null;m.set(e.id,n);}
   else if(e.type==='board')m.delete(e.id);
  }
  s=r.after;
 }
 return m;
}
