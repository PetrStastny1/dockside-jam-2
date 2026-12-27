/** Reproduce the first-release geometry gate. Run from postcard/.
 * No dependency on .motion041 or on historical generated scratch reports.
 * Enumerate every reachable grid/queue deck occupancy with & without an extra
 * bay, including collapsed queues after a restore. Check optional one-tow
 * continuations separately. Verification does not mutate shipped atlas/guard. */
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';import {levels} from '../../rework-levels.mjs';import {recheck} from '../campaign04/audit-sweeps.mjs';
const dir='evidence/campaign041',scratch=fs.mkdtempSync(path.join(os.tmpdir(),'dockside-motion041-')),atlas=JSON.parse(fs.readFileSync('three-atlas.json')),priority={};
fs.mkdirSync(dir,{recursive:true});let tracks=0,unsafe=0,unmarked=0;
for(const[k,v]of Object.entries(atlas)){
 for(const q of v){tracks++;const proof=recheck(k,{...q,mask:'0'});if(!proof.valid||(proof.mask&~BigInt('0x'+q.mask))!==0n)unsafe++;
  if(k[0]==='g'&&proof.reverse!==!!q.parkingTurn)unmarked++;
 }priority[k]=v.filter(q=>!q.parkingTurn).concat(v.filter(q=>q.parkingTurn));}
assert.equal(unsafe,0,'unsafe stored route/insufficient occupancy exclusion');assert.equal(unmarked,0,'on-lot manoeuvre metadata drift');
let input=path.join(scratch,'ranked.json');fs.writeFileSync(input,JSON.stringify(priority));
function run(args,env){const k=spawnSync(process.execPath,args,{env:{...process.env,...env},encoding:'utf8'});if(k.status!==0)throw Error(args[0]+': '+(k.stderr+k.stdout).slice(-1800));}
const summary={description:'All stored physical trajectories continuously rechecked between pose samples (conservative OBB + pivot/ramp coverage). Logical sweeps are exhaustive, not player-skill estimates.',tracks,unsafe,unmarked,normal:{},extraBay:{}};
for(const [extra,key] of [[0,'normal'],[1,'extraBay']]){
 let l=path.join(scratch,key+'.json');fs.writeFileSync(l,JSON.stringify(levels.slice(0,20).map(o=>({...o,waitingCapacity:o.waitingCapacity+extra}))));
 run(['tests/campaign04/motion-atlas.mjs','20','1','0'],{MOTION_RESUME:'1',MOTION_FILE:input,MOTION_LEVELS:l,MOTION_VERIFY_ONLY:'1',MOTION_EVIDENCE:scratch});
 const data=JSON.parse(fs.readFileSync(path.join(scratch,'motion-resume-1-20-0.json')));
 assert.equal(data.failures.length,0);summary[key]={...data.stats,geometryGroups:data.geometryGroups,states:data.rows.reduce((a,b)=>a+b.states,0),legalTransitions:data.rows.reduce((a,b)=>a+b.taps,0),driveReservations:data.rows.reduce((a,b)=>a+b.drives,0),rows:data.rows};
}
let guard=path.join(scratch,'guard.json');run(['tests/campaign04/policy-enumerate.mjs',input,'1','20',guard],{MOTION_GUARD_VERIFY:'1'});
const p=JSON.parse(fs.readFileSync(guard+'.report.json'));assert.equal(p.untowedUncovered.length,0);
assert(!p.levels.some(l=>l.invalidPermits),'sold tow can cause impossible future manoeuvre');
summary.rescue={targets:p.targets,actuallyUnavailable:p.levels.reduce((a,b)=>a+b.actuallyUnavailable,0),invalidPermits:0,statesBefore:p.roadStates,statesAfter:p.rescueStates};
fs.writeFileSync(dir+'/physical-coverage.json',JSON.stringify(summary,null,2));console.log(JSON.stringify({tracks,normal:summary.normal.tested,bay:summary.extraBay.tested,rescue:summary.rescue}));
