import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduleVoyage045,ferryPose045,FERRY_HEADWAY_045 as D,FERRY_LEG_045 as T} from '../../voyage044.mjs';
function s(){return {world:{OUT:[[],[]]},clock:0,apronUse:[0,0],lanes:[0,0],lastUse:new Map(),berthReady:new Map(),arrivals:new Map(),events:[],boatJobs:[],seaTail:0,
  state:{ferries:[[{},{}],[{},{}]]},ferries:new Map([['0:0',{}],['0:1',{}],['1:0',{}],['1:1',{}]]),schedule(t,fn){this.events.push([t,fn])}}}
test('replacement vessels physically overlap sailing; dual active berths keep one moored',()=>{
 const sc=s();
 for(const d of [0,1]){scheduleVoyage045(sc,d+':0',d,true,.025);scheduleVoyage045(sc,d+':1',d,false,.025)}
 const [out0,in0,out1,in1]=sc.boatJobs;assert(in0.start<out0.end&&in1.start<out1.end);assert(out1.start>=in0.end);
 assert.equal(in0.start-out0.start,D);assert(Math.abs(in1.end-out1.start-(T+D))<1e-10);
});
test('a concurrent tap during in-flight approach still sees sister-berth reservation after old departure job expires',()=>{
 const sc=s();scheduleVoyage045(sc,'0:0',0,true,.025);scheduleVoyage045(sc,'0:1',0,false,.025);
 const [,in0]=sc.boatJobs;const now=.025+T+.005;sc.boatJobs=sc.boatJobs.filter(j=>j.end>now);
 scheduleVoyage045(sc,'1:0',1,true,now);assert(sc.boatJobs.at(-1).start>=in0.end);
});
test('new split is continuous, heading retained at berth and ramp folded in open water',()=>{
 for(const d of [0,1])for(const out of [true,false]){
  const berth={x:d?1.46:-.78,z:-3.985};const a=ferryPose045(berth,d,out?0:T,out),b=ferryPose045(berth,d,out?T:0,out);
  assert.deepEqual([a.x,a.z,a.yaw||0,a.fold],[berth.x,berth.z,0,0]);assert(b.z<-13&&b.fold===1);
  let p;for(let i=0;i<1001;i++){const f=ferryPose045(berth,d,i*T/1000,out);if(i)assert(Math.hypot(p.x-f.x,p.z-f.z)<.05);p=f;}
 }
});

test('terminal grants at most one physical queue clearance; a queued car already en route does not count',()=>{
 for(const wait of [false,true]){
  const sc=s();sc.cars=new Map([['C',{visible:true,userData:{status:'waiting'}}]]);
  sc.jobs=wait?[]:[{from:'wait',start:.2,id:'C'}];scheduleVoyage045(sc,'0:0',0,true,.25);scheduleVoyage045(sc,'0:1',0,false,.25);
  scheduleVoyage045(sc,'1:0',1,true,.52,{hasReplacement:false});
  const terminal=sc.boatJobs.at(-1),arrival=sc.boatJobs[1];
  if(wait){assert(terminal.start>=arrival.end);assert(terminal.clearanceHold<=T+D+1e-10);}
  else assert.equal(terminal.start,.52);
 }
});
