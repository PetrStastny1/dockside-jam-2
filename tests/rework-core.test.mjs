import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,validate,reachable,autoChain,preview,dispatch,extraBay,legalMoves,solve,optimum,key} from '../src/rework-core.mjs';
import {levels} from '../src/rework-levels.mjs';

const level=n=>initial(levels[n-1]), applyPath=(s,path)=>path.reduce((a,t)=>{const r=dispatch(a,t);assert.equal(r.ok,true);return r.after},s);
const adjacent=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
function conserved(s){
 assert.equal(s.cars.length+s.waiting.length+s.delivered,s.totalCars);
 assert.ok(s.waiting.length<=s.waitingCapacity);
 assert.ok(s.boats.every(b=>!b||(b.loaded>=0&&b.loaded<b.capacity)));
 assert.equal(s.waiting.some(c=>s.boats.some(b=>b?.color===c.color)),false);
 const ids=[...s.cars,...s.waiting].map(c=>c.id);assert.equal(new Set(ids).size,ids.length);
}
test('real first delivery: tap dispatches three cars, entire vessel, one bonus; independent of parked direction',()=>{
 const s=level(1),snap=JSON.stringify(s),a=dispatch(s,'c0_0');
 assert.equal(a.ok,true);assert.equal(JSON.stringify(s),snap);
 assert.deepEqual(a.carIds,['c0_0','c0_1','c1_1']);assert.equal(a.bonus,1);
 assert.deepEqual(a.departures,[0]);assert.equal(a.after.boats[0],null);
 assert.equal(a.after.bonuses,1);assert.equal(a.after.delivered,3);assert.equal(a.after.status,'playing');
 const rotated={...s,cars:s.cars.map(c=>({...c,dir:'S'}))};
 assert.deepEqual(preview(rotated,'c0_0'),preview(s,'c0_0'));
 assert.equal(dispatch(a.after,'c3_0').after.status,'won');
});
test('all legal states of the opening have a path home; no unmarked death on tutorial',()=>{
 let states=0,ended=0;const work=[level(1)],seen=new Set();
 while(work.length){const a=work.pop(),k=key(a);if(seen.has(k))continue;seen.add(k);conserved(a);states++;
  assert.notEqual(a.status,'lost');if(a.status==='won'){ended++;continue;}
  const choices=legalMoves(a);assert.ok(choices.length);for(const tr of choices)work.push(dispatch(a,tr).after);
 }
 assert.equal(ended,1);assert.ok(states>20);
});
test('path starts at each actual car, never jumps, follows vacated cells to waterfront',()=>{
 for(const L of levels){
  let s=initial(L);for(const t of solve(s).path){const r=dispatch(s,t);const gone=new Set();
   for(const id of t){
    const c=s.cars.find(c=>c.id===id),route=r.paths[id];
    assert.deepEqual(route[0],{x:c.x,y:c.y});assert.equal(route.at(-1).y,-1);
    const blocked=new Set(s.cars.filter(v=>!gone.has(v.id)&&v.id!==id).map(c=>c.x+','+c.y));
    for(let i=1;i<route.length;i++){assert.ok(adjacent(route[i-1],route[i]));assert.ok(!blocked.has(route[i].x+','+route[i].y));}
    gone.add(id);
   }s=r.after;conserved(s);
  }assert.equal(s.status,'won');
 }
});
test('rejects inaccessible leader, repeated car, diagonal or mixed paint, rejected transaction returns identical state',()=>{
 const s=level(3);
 for(const [t,reason] of [[['c0_2'],'blocked'],[['absent'],'missing'],[['c0_0','c1_1'],'chain'],[['c0_0','c1_0','c0_0'],'chain'],[['c1_0','c2_0'],'chain']]){
  const snap=JSON.stringify(s),r=dispatch(s,t);assert.equal(r.ok,false);assert.equal(r.reason,reason);assert.strictEqual(r.after,s);assert.equal(JSON.stringify(s),snap);
 }
});
test('full dock dispatch triggers FIFO ticket cascade; no duplicate bonus for waiting passengers',()=>{
 const a=dispatch(level(3),'c0_0');assert.equal(a.after.waiting.length,3);assert.equal(a.after.delivered,0);
 const b=dispatch(a.after,'c3_0');assert.equal(b.carIds.length,4);assert.deepEqual(b.departures,[1,1]);
 assert.equal(b.arrivals[0].color,'yellow');assert.deepEqual(b.autoBoards.map(c=>c.id),a.after.waiting.map(c=>c.id));
 assert.deepEqual(b.autoBoards.map(c=>c.slot),[0,1,2]);assert.equal(b.after.waiting.length,0);assert.equal(b.after.delivered,7);assert.equal(b.bonus,1);
 conserved(b.after);
});
test('physically connected but overlong groups stay parked; auto selection can shorten to remaining room',()=>{
 let s=level(4);s=dispatch(s,['c0_0','c1_0']).after;s=dispatch(s,['c0_1']).after;
 s=dispatch(s,['c2_0']).after;
 const a=s.cars.find(c=>reachable(s,c.id)&&!s.boats.some(b=>b?.color===c.color)&&autoChain(s,c.id).length>0);
 assert.ok(a);assert.equal(s.waiting.length,4);assert.equal(autoChain(s,a.id).length,1);
 // Exact overfull branch can vary with road opening; substitute another
 // verified board with one extra occupied ticket for an explicit rejection.
 const B=level(1),synthetic={...B,boats:[null,null],waiting:Array.from({length:4},(_,i)=>({id:'ticket'+i,color:'green'}))};
 assert.equal(dispatch(synthetic,['c0_0','c0_1']).reason,'full');assert.equal(synthetic.waiting.length,4);
 assert.equal(dispatch(synthetic,'c0_0').after.waiting.length,5);
});
const forks=[
 [4,[['c0_0','c1_0'],['c0_1']],['c2_0']],
 [5,[['c0_0','c1_0']],['c3_0']],
 [7,[['c2_0','c2_1','c1_1']],['c1_2']],
 [8,[['c1_0','c2_0']],['c3_0','c3_1']],
 [9,[['c1_0','c2_0','c2_1']],['c3_0']],
 [10,[['c0_0','c0_1','c1_1']],['c2_0']]
];
test('six real decisions: smaller explicit convoy can rescue a route that auto-dispatch would actually strand',()=>{
 for(const [n,before,shorter] of forks){
  const state=applyPath(level(n),before),large=autoChain(state,shorter[0]);
  assert.ok(large.length>shorter.length);
  const a=dispatch(state,shorter),b=dispatch(state,large);
  assert.ok(a.ok&&b.ok);assert.equal(solve(a.after).solved,true);
  const bad=solve(b.after);assert.equal(bad.capped,false);assert.equal(bad.solved,false);
  assert.deepEqual(state,applyPath(level(n),before));
 }
});
test('extra space is limited to one per attempt; invariants preserved',()=>{
 const s=level(10),e=extraBay(s);assert.equal(e.waitingCapacity,6);assert.equal(s.waitingCapacity,5);
 assert.equal(e.extraSlotUsed,true);assert.strictEqual(extraBay(e),e);assert.equal(solve(e).solved,true);
});
test('invalid board manifests rejected and bounded solver never reports unproved defeat',()=>{
 assert.throws(()=>validate({...levels[0],cars:levels[0].cars.slice(1)}),/mismatch/);
 assert.equal(solve(level(5),{nodeLimit:0}).solved,null);assert.equal(optimum(level(7),{nodeLimit:0}).solved,null);
});
for(const L of levels)test('validated authored chart + exact shortest road '+L.id,()=>{
 const s=initial(L);assert.equal(validate(L),true);
 const a=optimum(s),b=optimum(s,{tapOnly:true});
 assert.equal(a.solved,true);assert.equal(a.moves,L.par);assert.equal(a.capped,false);
 assert.equal(b.solved,true,'tap-only accessible route');assert.ok(b.moves>=a.moves);
 const end=applyPath(s,a.path);assert.equal(end.status,'won');conserved(end);
 const decoded=JSON.parse(JSON.stringify(s));assert.deepEqual(applyPath(decoded,a.path),end);
 assert.equal(dispatch(end,L.cars[0].id).reason,'finished');
});

// Optional reproducible strategy census (1000 matched seeds per level/policy):
// DOCK_SIMULATE=1 node --test tests/rework-core.test.mjs
if(process.env.DOCK_SIMULATE==='1')test('20,000 seeded first-attempt dispatch pilots',()=>{
 console.log('level,policy,runs,wins,meanMovesOnWin');
 for(const L of levels)for(const cautious of [false,true]){
  let wins=0,moves=0;
  for(let seed=1;seed<=1000;seed++){
   let word=(seed*2654435761+L.number*0x85ebca6b)>>>0;
   const rand=()=>{word^=word<<13;word^=word>>>17;word^=word<<5;return(word>>>0)/4294967296};
   let s=initial(L);
   while(s.status==='playing'){
    let options=s.cars.filter(c=>reachable(s,c.id)&&autoChain(s,c.id).length>0);
    const matching=options.filter(c=>s.boats.some(b=>b?.color===c.color));
    if(cautious&&matching.length&&rand()>.2)options=matching;
    const c=options[Math.floor(rand()*options.length)];
    assert.ok(c);const r=dispatch(s,c.id);assert.ok(r.ok);s=r.after;
   }
   if(s.status==='won'){wins++;moves+=s.moves;}
  }
  console.log([L.id,cautious?'cautious':'random',1000,wins,(moves/Math.max(1,wins)).toFixed(2)].join(','));
  if(L.number===1)assert.equal(wins,1000);
  if(L.difficulty==='hard'&&cautious)assert.ok(wins>=300&&wins<=500);
 }
});
