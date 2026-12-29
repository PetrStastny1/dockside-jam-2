/** Test the previous public 0.4.2 board-stamped attempts against new data. No fabricated prior coin values or records required by app; this fixture simply verifies their preservation. */
import assert from 'node:assert/strict';import fs from 'node:fs';
import {levels} from '../../rework-levels.mjs';import {compatibleAttempt,boardStamp,restoreProfile} from '../../campaign-economy.mjs';import {initial,legalMoves,dispatch,solve} from '../../rework-core.mjs';import {replayWaitingSlots} from '../../waiting-slots.mjs';
const old=JSON.parse(fs.readFileSync(new URL('../../evidence/campaign041/first20.json',import.meta.url)));let retained=[],changed=[],prefixes=0;
for(let i=0;i<20;i++){
 const o=old[i],l=levels[i];const route=solve(initial(o)).path.map(([id])=>({kind:'drive',id}));assert(route.length===o.cars.length);
 const a={id:o.id,board:boardStamp(o),commands:route.slice(0,-1),undos:2,assists:0,tows:0};const retain=compatibleAttempt(l,a);
 const oldSave={version:4,edition:'0.4.2',coins:65,lastLevel:i+1,attempts:{['c:'+(i+1)]:a},owned:['flag-star'],records:{1:{stars:3,score:400,moves:6}}};const p=restoreProfile(structuredClone(oldSave),null);assert.equal(p.coins,oldSave.coins);assert.equal(p.records[1].stars,3);assert.equal(p.attempts['c:'+(i+1)].commands.length,a.commands.length);
 if(retain){retained.push(i+1);let state=initial(l);for(let n=0;n<route.length;n++){const q=replayWaitingSlots(l,route.slice(0,n));assert.deepEqual([...q.keys()].sort(),state.waiting.map(c=>c.id).sort());let r=dispatch(state,route[n].id);assert(r.ok);state=r.after;prefixes++;}}
 else changed.push(i+1);
}
assert.deepEqual(retained,[1,2,16,17]); // 0.6.0 changed level 5console.log('Previous board-stamped active attempts retained:',retained.join(','),'; opened fresh on changed dispatch:',changed.join(','),'; valid route prefixes: '+prefixes+'; records and wallet preserved in all 20 profiles.');
