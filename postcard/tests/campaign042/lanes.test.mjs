import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HarborScene} from '../../photo-scene.mjs';
import {FERRY_LEG_045,FERRY_HEADWAY_045} from '../../voyage044.mjs';

function scene(){
  const s=Object.create(HarborScene.prototype);
  Object.assign(s,{world:{OUT:[[null,3.7,0],[null,3.7,0]]},clock:0,lanes:[0,0],seaTail:0,roadTail:0,roadBarrier:0,tail:0,events:[],jobs:[],boatJobs:[],yieldJobs:[],pilotBoardAt:new Map,plan:new Map,boatPlan:['0:0','1:0'],arrivals:new Map,berthReady:new Map,lastUse:new Map,ferries:new Map});
  for(const key of ['0:0','0:1','1:0','1:1'])s.ferries.set(key,{});
  return s;
}
// 0.4.5 intentionally replaces 0.4.2's serial same-quay handoff with an
// offshore passing pocket. Physical loading of the current boat is still a gate.
test('sister quays are independent, incoming ship can start before its predecessor leaves the sea lane',()=>{
  const s=scene();s.lastUse.set('0:0',1.25);
  s.voyage('0:0',0,true,.025,{hasReplacement:false});s.voyage('1:0',1,true,.025,{hasReplacement:true});
  const [a,b]=s.boatJobs;
  assert.equal(a.start,1.25);assert.equal(b.start,.025);
  assert(b.end>a.start,'simultaneous independent voyages');
  s.voyage('1:1',1,false,.025);
  const c=s.boatJobs[2];assert(c.start<b.end);assert.equal(c.start,b.start+FERRY_HEADWAY_045);
  assert.equal(s.berthReady.get('1:1'),c.end+.02);
  assert.equal(s.seaTail,Math.max(a.end,c.end)+.02);
});
test('a failed reservation restores both water lanes and queued events',()=>{
  const s=scene();s.voyage('0:0',0,true,.1);
  const lanes=[...s.lanes],seaTail=s.seaTail,events=s.events.length,jobs=s.boatJobs.length;
  s.scheduleMove=()=>{s.voyage('1:0',1,true,.1);throw Error('test failure');};
  assert.equal(s.animate({ok:true}),false);
  assert.deepEqual(s.lanes,lanes);assert.equal(s.seaTail,seaTail);
  assert.equal(s.events.length,events);assert.equal(s.boatJobs.length,jobs);
});
