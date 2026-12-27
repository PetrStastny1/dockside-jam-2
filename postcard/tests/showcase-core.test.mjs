import test from 'node:test';
import assert from 'node:assert/strict';
import {levels} from './fixtures/v0.3.0/rework-levels.mjs';
import {initial,validate,reachable,autoChain,preview,dispatch,extraBay,legalMoves,solve,optimum,key} from './fixtures/v0.3.0/rework-core.mjs';

export const WITNESS=['c0_0','c2_0','c3_0','c3_1','c3_2','c2_1','c0_2'];
const base=()=>initial(levels[0]);
const accepted=(s,a)=>{
 const before=JSON.stringify(s),r=dispatch(s,a);
 assert.equal(JSON.stringify(s),before,'immutable state');
 assert.ok(r.ok,r.reason);
 const b=r.after;
 assert.equal(b.cars.length+b.waiting.length+b.delivered,b.totalCars,'no lost/duplicated cars');
 assert.ok(b.waiting.length<=b.waitingCapacity);
 assert.ok(b.boats.every(f=>!f||(f.loaded>=0&&f.loaded<f.capacity)));
 assert.ok(!b.waiting.some(c=>b.boats.some(f=>f?.color===c.color)));
 return r;
};
const play=(s,actions)=>actions.reduce((b,a)=>accepted(b,a).after,s);

test('one authored postcard; inventory and exact optimal solution (7 moves)',()=>{
 assert.equal(levels.length,1);const l=levels[0];
 assert.equal(validate(l),true);assert.equal(l.width,4);assert.equal(l.height,3);assert.equal(l.cars.length,12);
 const all=optimum(base()),tap=optimum(base(),{tapOnly:true});
 assert.equal(all.solved,true);assert.equal(all.capped,false);assert.equal(all.moves,l.par);
 assert.equal(tap.solved,true);assert.equal(tap.moves,7);assert.equal(all.moves,7);
 assert.equal(play(base(),all.path).status,'won');
 assert.equal(optimum(base(),{nodeLimit:0}).solved,null,'capped search cannot label board lost');
});

test('native tap witness: first convoy, five-bay queue, all five actual ferry sailings',()=>{
 let s=base(),ships=[],wait=[],delivery=0;
 for(let i=0;i<WITNESS.length;i++){
  const r=accepted(s,WITNESS[i]);s=r.after;
  for(const e of r.events)if(e.type==='depart')ships.push([e.dock,e.boat.color,e.boat.capacity,e.boat.loaded]);else if(e.type==='board')delivery++;
  wait.push(s.waiting.length);
  if(i===0){
   assert.deepEqual(r.carIds,['c0_0','c0_1']);
   assert.deepEqual(r.departures,[0]);assert.equal(r.bonus,1);
   assert.equal(s.boats[0],null);assert.equal(s.boats[1].color,'yellow');
  }else if(i===3){
   assert.ok(s.waiting.every(c=>c.color==='green'));assert.equal(s.waiting.length,5);
  }else if(i===6){
   assert.deepEqual(r.departures,[1,1,1],'three sequential east-dock departures');
   assert.equal(r.autoBoards.length,5);assert.equal(s.waiting.length,0);
   assert.deepEqual(r.events.filter(e=>e.type==='arrive').map(e=>[e.boat.color,e.boat.capacity]),[['green',2],['green',3]]);
   assert.deepEqual(r.autoBoards.map(c=>c.slot),[0,1,0,1,2]);
  }
 }
 assert.deepEqual(ships,[[0,'blue',2,2],[1,'yellow',2,2],[1,'red',3,3],[1,'green',2,2],[1,'green',3,3]]);
 assert.deepEqual(wait,[0,4,4,5,5,5,0]);assert.equal(delivery,12);
 assert.equal(s.status,'won');assert.equal(s.moves,7);assert.equal(s.bonuses,1);
 assert.equal(s.waiting.length,0);assert.equal(s.delivered,12);assert.equal(s.cars.length,0);assert.ok(s.boats.every(f=>!f));
 assert.strictEqual(dispatch(s,'c0_0').after,s);
 const restored=play(JSON.parse(JSON.stringify(base())),WITNESS);
 assert.deepEqual(restored,s);
});

test('actual two-car drag rescues the quay compared with automatic four-car tap',()=>{
 // One red car is waiting. The usual green convoy fills all remaining bays
 // while the second yellow car is still blocked. Cutting the convoy down
 // to two leaves two bays for the red pair blocking the second yellow.
 const state=play(base(),['c0_0','c3_0','c0_2']);
 assert.equal(state.waiting.length,1);
 const short=['c2_0','c1_0'],long=autoChain(state,short[0]);
 assert.deepEqual(long,['c2_0','c1_0','c1_1','c1_2']);
 const a=accepted(state,short),b=accepted(state,short[0]);
 assert.equal(a.after.waiting.length,3);assert.equal(b.after.waiting.length,5);
 assert.equal(solve(a.after).solved,true);
 const hopeless=solve(b.after);assert.equal(hopeless.solved,false);assert.equal(hopeless.capped,false);
 // Revert by restoring the prior immutable state (the UI's normal undo).
 assert.deepEqual(accepted(state,short).after,a.after);
});

test('one valid route through cleared tiles: no teleport through parked cars',()=>{
 let s=base();
 const all=optimum(s).path;
 for(const trail of all){
  const p=preview(s,trail);assert.ok(p.ok);
  let departed=new Set();
  for(const id of trail){
   const c=s.cars.find(c=>c.id===id),route=p.paths[id];assert.deepEqual(route[0],{x:c.x,y:c.y});assert.equal(route.at(-1).y,-1);
   const blocks=new Set(s.cars.filter(c=>c.id!==id&&!departed.has(c.id)).map(c=>c.x+','+c.y));
   route.forEach((v,i)=>{assert.ok(!blocks.has(v.x+','+v.y));if(i){const a=route[i-1];assert.equal(Math.abs(v.x-a.x)+Math.abs(v.y-a.y),1);}});
   departed.add(id);
  }s=accepted(s,trail).after;
 }
 assert.equal(s.status,'won');
});

test('invalid input is a true no-op; optional extra bay cannot exceed one',()=>{
 const s=base();
 for(const a of ['c0_2','absent',['c0_0','c1_0'],['c0_0','c0_0']]){
  const r=dispatch(s,a);assert.equal(r.ok,false);assert.strictEqual(r.after,s);
 }
 const w=play(s,WITNESS.slice(0,4));assert.equal(w.waiting.length,5);
 const blocked=dispatch(w,'c0_2');assert.equal(blocked.ok,false);assert.equal(blocked.reason,'full');assert.strictEqual(blocked.after,w);
 const e=extraBay(w);assert.equal(e.waitingCapacity,6);assert.strictEqual(extraBay(e),e);assert.equal(solve(e).solved,true);
});

test('exact reachable state graph, including both manual and auto convoy selection',()=>{
 const seen=new Map(),distance=new Map(),stats={states:0,edges:0,dead:0,won:0,solvable:0,unsolvable:0};
 function visit(s){
  const k=key(s);if(seen.has(k))return seen.get(k);stats.states++;
  if(s.status==='won'){stats.won++;stats.solvable++;seen.set(k,true);distance.set(k,0);return true;}
  if(s.status==='lost'){stats.dead++;stats.unsolvable++;seen.set(k,false);return false;}
  let possible=false,best=Infinity;
  for(const a of legalMoves(s)){
   let r=dispatch(s,a);assert.ok(r.ok);stats.edges++;
   if(visit(r.after)){possible=true;best=Math.min(best,1+distance.get(key(r.after)));}
  }
  distance.set(k,best);seen.set(k,possible);stats[possible?'solvable':'unsolvable']++;return possible;
 }
 assert.equal(visit(base()),true);assert.equal(distance.get(key(base())),7,'independent shortest path across the entire graph');
 assert.deepEqual(stats,{states:2315,edges:8477,dead:44,won:1,solvable:2157,unsolvable:158});
 console.log('Exact game state equivalence classes:',JSON.stringify(stats));
 // These counts classify distinct rule states, not actual player odds.
});

test('9000 reproducible matched-seed simulated legal native-tap attempts',()=>{
 const n=3000,expected={random:[1765,227,1538],cautious:[1990,453,1537],'guided-cautious':[1976,435,1541]};
 const first=dispatch(base(),'c0_0').after;
 for(const policy of Object.keys(expected)){
  let wins=0,moves=0,bonuses=0,deadEarly=0,stars=Array(4).fill(0);
  for(let seed=1;seed<=n;seed++){
   let word=(seed*2654435761+0x85ebca6b)>>>0;
   const rand=()=>{word^=word<<13;word^=word>>>17;word^=word<<5;return(word>>>0)/4294967296};
   let s=policy==='guided-cautious'?first:base();
   while(s.status==='playing'){
    let options=s.cars.filter(c=>reachable(s,c.id)&&autoChain(s,c.id).length>0);
    const direct=options.filter(c=>s.boats.some(f=>f?.color===c.color));
    if(policy!=='random'&&direct.length&&rand()>.2)options=direct;
    const r=dispatch(s,options[Math.floor(rand()*options.length)].id);assert.ok(r.ok);s=r.after;
   }
   if(s.status==='won'){wins++;moves+=s.moves;bonuses+=s.bonuses;stars[s.moves<=levels[0].par?3:s.moves<=levels[0].par+3?2:1]++;}else if(s.moves<=3)deadEarly++;
  }
  console.log('Simulated taps only:',JSON.stringify({policy,n,wins,meanMoves:moves/wins,meanBonus:bonuses/wins,stars,deadEarly}));
  assert.deepEqual([wins,stars[3],stars[2]],expected[policy]);assert.equal(deadEarly,0);
 }
});

test('saved v0.2.3 command histories replay under new manifests, at every move prefix',()=>{
 // Persisted data is a list of car-ID selections, not a mutable vessel snapshot.
 // Compare all equivalent command branches, including manual selection and losing paths.
 const oldLevel=structuredClone(levels[0]);
 oldLevel.ferries[1].splice(2,2,{color:'green',capacity:5});
 const checked=new Set();
 const walk=(oldState,newState)=>{
  const k=key(oldState)+'|'+key(newState);if(checked.has(k))return;checked.add(k);
  assert.deepEqual(oldState.cars,newState.cars);assert.deepEqual(oldState.waiting,newState.waiting);
  assert.equal(oldState.status,newState.status);assert.equal(oldState.delivered,newState.delivered);
  const a=legalMoves(oldState);assert.deepEqual(a,legalMoves(newState));
  for(const trail of a){const r=dispatch(oldState,trail),q=dispatch(newState,trail);assert.ok(r.ok&&q.ok);walk(r.after,q.after);}
 };
 walk(initial(oldLevel),base());assert.equal(checked.size,2315);
});
