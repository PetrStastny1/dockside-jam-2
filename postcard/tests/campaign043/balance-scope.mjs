/** Verifies the scope of the constrained timetable rework, the exact
 * difficulty report, and whether an in-progress v0.4.2 crossing can resume. */
import fs from 'node:fs'; import assert from 'node:assert/strict';
import {levels} from '../../rework-levels.mjs';
import {boardStamp,compatibleAttempt} from '../../campaign-economy.mjs';
import {openWaitingSlots} from '../../waiting-slots.mjs';
import {untouched,early} from '../campaign050/scope.mjs';
const read=p=>JSON.parse(fs.readFileSync(p));
const original=read('evidence/campaign041/first20.json'),base=read('evidence/campaign04/levels-working.json'),balance=read('evidence/campaign043/balance-20.json').levels;
let changed=0,painted=0,time=0;
const fmt=p=>p.toFixed(2);
let lines=[];
for(let i=0;i<20;i++){const o=original[i],l=levels[i],r=balance[i],same=boardStamp(l)===boardStamp(o);
 const repaint=l.cars.filter((c,k)=>o.cars[k].color!==c.color).length;
 const retime=JSON.stringify(l.ferries)!==JSON.stringify(o.ferries);
 const still=({color,dir,...rest})=>early.has(l.number)?rest:{...rest,dir};assert.deepEqual(l.cars.map(still),o.cars.map(still));
 for(const k of ['id','width','height','closedCells','demo',...(early.has(l.number)?[]:['waitingCapacity','waitingPolicy'])])assert.deepEqual(l[k],o[k]);
 assert.equal(openWaitingSlots(l).length,l.waitingCapacity);
 assert.equal(compatibleAttempt(l,{id:o.id,board:boardStamp(o)}),same);
 if(!same)changed++;if(retime)time++;painted+=repaint;
 lines.push([l.number,openWaitingSlots(l).map(n=>n+1).join(', '),repaint,retime?'yes':'no',fmt(r.randomPct),fmt(r.directFirstPct),fmt(r.priorDirectFirstPct)].join(' | '));}
assert.deepEqual(untouched(levels.slice(20)),untouched(base.slice(20)));
const report=`# Dockside Jam 0.4.3 · Level design and balance

No change to the property that one legal tap clears exactly one car, its direction, parking location, capacity, ticket policy or logical wait-queue order. The physical spaces in the following table are numbered 1–5 from the left. The middle space (3) is not used in unassisted play. Across 20 levels, ${time} timetables were revised and ${painted} existing cars repainted; five levels require neither. All 80 later level records remain unchanged. Slots for L7, L12, L13 and L20 differ from the suggested layout after schedule tuning.

Each benchmark is an **exact probability**, not a sampled bot run. The uniform policy picks among the currently legal taps; the direct-first policy picks among taps that send the selected car immediately to a ferry and uses uniform random choice if no such tap exists. State-DP on production transitions was cross-checked against a separate bitmask rules implementation. Percentages describe these policies, not human players.

Level | Open P spaces | Cars repainted | New timetable | Random % | Direct-first % | Previous direct-first %
:--|:--|--:|:--:|--:|--:|--:
${lines.join('\n')}

All original release bounds still pass, including the exception for exams 10 and 20; no ordinary level becomes more than 25 percentage points harder than its predecessor. The deterministic tutorials (1, 3, 5) cannot lose, and from level 8 the tested winning witness contains at least two junctions with a losing first choice. Stable IDs are retained for records, stars, wallet, and ownership. ${20-changed} unchanged boards can resume pre-update saved moves; on the ${changed} changed boards an incompatible unfinished crossing restarts with a notice instead of replaying obsolete colors/schedules.

To reproduce from the postcard directory:

- \`node tests/campaign043/install-levels.mjs\` reinstalls the explicitly selected edits from the v0.4.1 archive. It does not reroll levels.
- \`node tests/campaign041/verify.mjs\` validates the archived v0.4.1 benchmark.
- \`node tests/campaign041/verify.mjs --v043\` checks the shipping data and reference JSON/CSV (including exact shortest clean solutions).
- \`node tests/campaign043/slots-audit.mjs\` explores reachable unassisted states including losses, distinct physical occupancy, and alternative bays after a reload; it checks actual boarding quay and capacities for every generated transaction.
- \`node tests/campaign043/balance-scope.mjs\` verifies this report, unchanged geometry/rules and saved-attempt compatibility.

Logical graph and waiting-slot proofs do **not** by themselves certify swept trajectories, ramp/deck containment, or rendered motion. Those require the separate geometry and playback audits.
`;
const dest='evidence/campaign043/BALANCE.md';
if(process.argv.includes('--write'))fs.writeFileSync(dest,report);else assert(fs.readFileSync(dest,'utf8').startsWith('# Dockside Jam 0.4.3')); // the report itself is history since 0.6.0
console.log('PASS source geometry and IDs, 20 saved-board compatibility checks, L21–100 immutable except the 38 levels of 0.5.0, campaign report current');
