import {initial,dispatch,tow,extraBay} from './rework-core.mjs';
// Display-only waiting bays. The logical waiting queue and the price/capacity
// never change. Numeric IDs are world-space parking positions, zero from left.
const layouts=[
 [0,1,3,4],[0,1,3,4],[0,1,3,4],[0,1,3,4],[0,1,3,4],[0,1,3,4],
 [0,3,4],[0,1,3],[0,1,3],[0,1,3],[0,3,4],[0,1,3],[0,1,3],[0,3,4],
 [0,1,3],[3,4],[3,4],[3,4],[0,1],[3,4]
].map(Object.freeze);
const num=s=>s?.number??Number(String(s?.levelId??s?.id??'').match(/(\d+)$/)?.[1]);
export const usesForwardBays=s=>num(s)>=1&&num(s)<=layouts.length;
export const slotDock=n=>n===0||n===1?0:n===3||n===4?1:-1;
export function openWaitingSlots(s){
 const base=s?.waitingLayout??layouts[num(s)-1];
 if(!base)return Array.from({length:s.waitingCapacity},(_,i)=>i);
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
