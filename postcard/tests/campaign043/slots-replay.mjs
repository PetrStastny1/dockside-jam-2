/** Independent save/undo lift+bay placement regression. With --helpers explores
 * BOTH unfiltered one-lift and one-extra commands at every distinct physical
 * state. Unfiltered lift-only branches may be physically impossible; these are
 * PRE-policy diagnostics, not offered lifts nor evidence about swept paths. */
import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {initial,dispatch,tow,legalMoves,extraBay} from '../../rework-core.mjs';
import {levels} from '../../rework-levels.mjs';
import {chooseWaitingSlot,restoreWaitingSlots,openWaitingSlots,replayWaitingSlots,slotDock} from '../../waiting-slots.mjs';
const fixedBays=JSON.parse(fs.readFileSync(new URL('../../open-bays060.json',import.meta.url)));
// 0.6.0 keeps the same bays open instead of one side per ferry, so crossing over is allowed there; its routes are proved in tests/campaign050/verify.mjs and verify-forward.mjs.
const permitted=process.argv.includes('--permitted'),assisted=permitted||process.argv.includes('--helpers'), report=process.env.QA_REPLAY_REPORT;
const {canLift,canBuyBay}=permitted?await import('../../three-tow-policy.mjs'):{};
const files=['rework-levels.mjs','waiting-slots.mjs',...(permitted?['three-tow-043.json']:[])];
const inputDigests=()=>Object.fromEntries(files.map(name=>[name,createHash('sha256').update(fs.readFileSync(new URL('../../'+name,import.meta.url))).digest('hex')]));const buildInputs=inputDigests();
const first=levels[0];assert(replayWaitingSlots(first) instanceof Map);assert(replayWaitingSlots(levels[20]) instanceof Map); // 0.4.5: later levels also restore physical bay order.
for(const bad of [{},{kind:'tunnel'},null,{kind:'drive',id:'missing'}])assert.equal(replayWaitingSlots(first,[bad]),null);
assert.equal(replayWaitingSlots(first,[{kind:'bay'},{kind:'bay'}]),null);
function sameSlots(m,q){return m instanceof Map&&q instanceof Map&&m.size===q.size&&[...m].every(([id,n])=>n===q.get(id))}
const rows=[];
for(const l of levels.slice(0,20)){
 const byKind=Object.fromEntries(['standard','towOnly','bayOnly','towAndBay'].map(k=>[k,{states:0,commands:0,saveReplay:0,restoredWithGaps:0,failedAllocations:0,crossDockBoardings:0,boughtBayBoardings:0,exampleFailures:[]}])),pending=[[initial(l),new Map(),[],false]],seen=new Set();
 while(pending.length){const [s,m,path,lifted]=pending.pop(),k=s.extraSlotUsed?(lifted?'towAndBay':'bayOnly'):(lifted?'towOnly':'standard'),row=byKind[k],sig=JSON.stringify([k,s.cars.map(c=>c.id),s.boats.map(b=>b&&[b.index,b.loaded]),s.waiting.map(w=>[w.id,m.get(w.id)]),[...s.relays].sort()]);if(seen.has(sig))continue;seen.add(sig);row.states++;
   assert.equal(m.size,s.waiting.length);assert.equal(new Set(m.values()).size,m.size);assert([...m.values()].every(n=>openWaitingSlots(s).includes(n)));
   // Check every ordinary state and at least every 31st assisted state of each type.
   const replay=!assisted||k==='standard'||row.states%31===1;
   if(replay){const rm=replayWaitingSlots(l,JSON.parse(JSON.stringify(path)));assert(sameSlots(m,rm),`reload differs L${l.number}: ${JSON.stringify(path)}`);row.saveReplay++;if(!sameSlots(restoreWaitingSlots(s),rm))row.restoredWithGaps++;}
   for(const cmd of [...legalMoves(s).map(([id])=>({kind:'drive',id})),...(assisted&&!lifted?s.cars.filter(c=>!permitted||canLift(s,c.id)).map(c=>({kind:'tow',id:c.id})):[]),...(assisted&&!s.extraSlotUsed&&s.status!=='won'&&(!permitted||canBuyBay(s))?[{kind:'bay'}]:[])]){
    const lift=lifted||cmd.kind==='tow',afterKind=s.extraSlotUsed||cmd.kind==='bay'?(lift?'towAndBay':'bayOnly'):(lift?'towOnly':'standard'),rec=byKind[afterKind];
    if(cmd.kind==='bay'){rec.commands++;pending.push([extraBay(s),m,[...path,cmd],lift]);continue;}
    const r=(cmd.kind==='tow'?tow:dispatch)(s,cmd.id);if(!r.ok)continue;rec.commands++;
    const mm=new Map(m);let ok=true;
    for(const e of r.events){if(e.type==='wait'){const i=chooseWaitingSlot(s,e,mm);if(i<0){rec.failedAllocations++;if(rec.exampleFailures.length<2)rec.exampleFailures.push({path:[...path,cmd],e});ok=false;break;}mm.set(e.id,i);}
      else if(e.type==='board'&&e.source!=='convoy'){const i=mm.get(e.id);assert.notEqual(i,undefined);if(fixedBays[l.id]);else if(i===2)rec.boughtBayBoardings++;else if(slotDock(i)!==e.dock)rec.crossDockBoardings++;mm.delete(e.id);}}
    if(ok)pending.push([r.after,mm,[...path,cmd],lift]);
   }
 }
 assert.equal(byKind.standard.failedAllocations+byKind.standard.crossDockBoardings+byKind.standard.boughtBayBoardings,0);if(permitted)assert.equal(byKind.bayOnly.failedAllocations+byKind.towAndBay.failedAllocations,0);
 if(permitted){for(const [kind,v] of Object.entries(byKind)){assert.equal(v.failedAllocations+v.crossDockBoardings,0,`unsafe ${kind} L${l.number}`);}}
 rows.push({level:l.number,byKind});
}
const sums={};for(const {byKind} of rows)for(const [k,v] of Object.entries(byKind)){const total=sums[k]??={};for(const [key,n] of Object.entries(v))if(typeof n==='number')total[key]=(total[key]||0)+n;}
assert.deepEqual(inputDigests(),buildInputs,'build inputs changed during this audit');
if(report)fs.writeFileSync(report,JSON.stringify({buildInputs,scope:permitted?'Reachable assisted states using final runtime permits; logical slot acceptance and command replay only, not a geometry test.':assisted?'Unfiltered hypothetical assists, BEFORE geometric permits. Positive alleged rejections are not live defects; see definitive assist policy.':'Every unaided physically distinct state including loss; save command replay compared to an independent incremental bay tracker.',sums,rows},null,2)+'\n');console.table(sums);
