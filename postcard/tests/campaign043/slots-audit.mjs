/** Exact exhaustive finite DAG: every reachable legal action and every physical
 * allocation, including terminal losing branches. This checks only parking
 * side/seat reservations, NOT swept geometry, which is independently audited. */
import {initial,legalMoves,dispatch} from '../../rework-core.mjs';
import {openWaitingSlots,chooseWaitingSlot,restoreWaitingSlots,slotDock,preferredDock} from '../../waiting-slots.mjs';
import {levels} from '../../rework-levels.mjs';
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const fixedBays=JSON.parse(fs.readFileSync(new URL('../../open-bays060.json',import.meta.url)));
// 0.6.0 keeps the same bays open instead of one side per ferry, so crossing over is allowed there; its routes are proved in tests/campaign050/verify.mjs and verify-forward.mjs.
export function auditSlots(level,{onEvent=null,includeRestores=true,stopEarly=false}={}){
 const init=initial(level);if(level.waitingLayout)init.waitingLayout=[...level.waitingLayout];const seen=new Set(),pending=[[init,new Map(),[]]],failures=new Map();
 let edges=0,waitEvents=0,autoEvents=0,win=0,lost=0,restoreAlternatives=0;
 function add(kind,s,seq,details){const k=kind+':'+JSON.stringify(details);if(!failures.has(k)&&failures.size<60)failures.set(k,{kind,seq,...details});}
 function physKey(s,m){return JSON.stringify([s.cars.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.waiting.map(c=>[c.id,m.get(c.id)??-1]),[...s.relays].sort(),s.extraSlotUsed]);}
 while(pending.length){
  const [s,m,path]=pending.pop(),k=physKey(s,m);if(seen.has(k))continue;seen.add(k);
  if(includeRestores&&s.waiting.length){const rm=restoreWaitingSlots(s);for(const [id,n] of rm)if(n<0)add('unplaceable-on-restore',s,path,{id,forecast:preferredDock(s,id),occupied:[...m]});if(physKey(s,rm)!==k&&[...rm.values()].every(n=>n>=0)){restoreAlternatives++;pending.push([s,rm,path]);}}
  if(!['playing'].includes(s.status)){s.status==='won'?win++:lost++;continue;}
  for(const [id] of legalMoves(s)){
   let r=dispatch(s,id),mm=new Map(m),p=[...path,id],ok=true;edges++;
   for(const e of r.events){
    onEvent?.({s,r,event:e,level,physical:new Map(mm)});
    if(e.type==='wait'){waitEvents++;const slot=chooseWaitingSlot(s,e,mm);if(slot<0){add('wrong-side-overflow',s,p,{id:e.id,forecast:preferredDock(s,e),occupied:[...mm]});ok=false;break;}mm.set(e.id,slot);}
    else if(e.type==='board'&&e.source!=='convoy'){autoEvents++;if(!mm.has(e.id)||!fixedBays[level.id]&&slotDock(mm.get(e.id))!==e.dock){add('wrong-side-board',s,p,{id:e.id,slot:mm.get(e.id),dock:e.dock});ok=false;break;}mm.delete(e.id);}
   }
   if(stopEarly&&failures.size)return {pass:false,level:level.number,failures:[...failures.values()],states:seen.size,edges};
   if(ok)pending.push([r.after,mm,p]);
  }
 }
 return {pass:failures.size===0,level:level.number,open:openWaitingSlots(init),states:seen.size,edges,waitEvents,autoEvents,win,lost,restoreAlternatives,failures:[...failures.values()]};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const path=process.env.QA_SLOT_REPORT,results=levels.slice(0,20).map(l=>auditSlots(l));if(path)fs.writeFileSync(path,JSON.stringify(results,null,2)+'\n');
 console.table(results.map(r=>({n:r.level,pass:r.pass,states:r.states,edges:r.edges,wait:r.waitEvents,auto:r.autoEvents,unplace:r.failures.filter(f=>f.kind==='wrong-side-overflow').length,restore:r.failures.filter(f=>f.kind==='unplaceable-on-restore').length,shift:r.failures.filter(f=>f.kind==='wrong-side-board').length})));if(results.some(r=>!r.pass))process.exitCode=1;
}
