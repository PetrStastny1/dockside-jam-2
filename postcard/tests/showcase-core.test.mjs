import test from 'node:test';
import assert from 'node:assert/strict';
import {levels} from '../rework-levels.mjs';
import {initial,validate,reachable,autoChain,preview,dispatch,extraBay,legalMoves,solve,optimum,key} from '../rework-core.mjs';

export const WITNESS=['c0_0','c0_3','c2_3','c1_0','c3_0','c3_2','c3_1','c2_2'];
const base=()=>initial(levels[0]);
const accepted=(s,a)=>{
 const before=JSON.stringify(s),r=dispatch(s,a);
 assert.equal(JSON.stringify(s),before,'immutable state');
 assert.ok(r.ok,r.reason);
 const b=r.after;
 assert.equal(b.cars.length+b.waiting.length+b.delivered,16,'no lost/duplicated cars');
 assert.ok(b.waiting.length<=b.waitingCapacity);
 assert.ok(b.boats.every(f=>!f||(f.loaded>=0&&f.loaded<f.capacity)));
 assert.ok(!b.waiting.some(c=>b.boats.some(f=>f?.color===c.color)));
 return r;
};
const play=(s,actions)=>actions.reduce((b,a)=>accepted(b,a).after,s);

test('one authored postcard; inventory and exact optimal solution (8 moves)',()=>{
 assert.equal(levels.length,1);const l=levels[0];
 assert.equal(validate(l),true);assert.equal(l.width,4);assert.equal(l.height,4);assert.equal(l.cars.length,16);
 const all=optimum(base()),tap=optimum(base(),{tapOnly:true});
 assert.equal(all.solved,true);assert.equal(all.capped,false);assert.equal(all.moves,l.par);
 assert.equal(tap.solved,true);assert.equal(tap.moves,8);assert.equal(all.moves,8);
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
   assert.deepEqual(r.carIds,['c0_0','c0_1','c0_2']);
   assert.deepEqual(r.departures,[0]);assert.equal(r.bonus,1);
   assert.equal(s.boats[0].color,'green');
  }else if(i===1){
   assert.equal(r.carIds.length,5);assert.ok(s.waiting.every(c=>c.color==='purple'));assert.equal(s.waiting.length,5);
  }else if(i===2){
   assert.deepEqual(r.departures,[1,1],'two sequential east-dock departures');
   assert.equal(r.autoBoards.length,5);assert.equal(s.waiting.length,0);
   assert.deepEqual(r.events.filter(e=>e.type==='arrive').map(e=>[e.boat.color,e.boat.capacity]),[['purple',5]]);
   assert.deepEqual(r.autoBoards.map(c=>c.slot),[0,1,2,3,4]);
  }
 }
 assert.deepEqual(ships,[[0,'blue',3,3],[1,'yellow',2,2],[1,'purple',5,5],[0,'green',2,2],[0,'red',4,4]]);
 assert.deepEqual(wait,[0,5,0,2,2,0,0,0]);assert.equal(delivery,16);
 assert.equal(s.status,'won');assert.equal(s.moves,8);assert.equal(s.bonuses,2);
 assert.equal(s.waiting.length,0);assert.equal(s.delivered,16);assert.equal(s.cars.length,0);assert.ok(s.boats.every(f=>!f));
 assert.strictEqual(dispatch(s,'c0_0').after,s);
 const restored=play(JSON.parse(JSON.stringify(base())),WITNESS);
 assert.deepEqual(restored,s);
});

test('actual two-car drag prevents a real trap compared with automatic three-car tap',()=>{
 // Two red cars now wait. Tapping the reachable violet car chooses the long
 // upper branch and crowds the five bays before the remaining route opens.
 // Dragging down through the lower violet neighbor instead opens a corridor.
 const state=play(base(),['c0_0','c1_0']);
 assert.equal(state.waiting.length,2);
 const short=['c1_2','c1_3'],long=autoChain(state,short[0]);
 assert.deepEqual(long,['c1_2','c1_1','c2_1']);
 const a=accepted(state,short),b=accepted(state,short[0]);
 assert.equal(a.after.waiting.length,4);assert.equal(b.after.waiting.length,5);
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
 for(const a of ['c0_3','absent',['c0_0','c1_0'],['c0_0','c0_0']]){
  const r=dispatch(s,a);assert.equal(r.ok,false);assert.strictEqual(r.after,s);
 }
 const w=play(s,['c0_0','c0_3']);assert.equal(w.waiting.length,5);
 const blocked=dispatch(w,'c1_0');assert.equal(blocked.ok,false);assert.equal(blocked.reason,'full');assert.strictEqual(blocked.after,w);
 const e=extraBay(w);assert.equal(e.waitingCapacity,6);assert.strictEqual(extraBay(e),e);assert.equal(solve(e).solved,true);
});

test('exact reachable state graph, including both manual and auto convoy selection',()=>{
 const seen=new Map(),stats={states:0,edges:0,dead:0,won:0,solvable:0,unsolvable:0};
 function visit(s){
  const k=key(s);if(seen.has(k))return seen.get(k);stats.states++;
  if(s.status==='won'){stats.won++;stats.solvable++;seen.set(k,true);return true;}
  if(s.status==='lost'){stats.dead++;stats.unsolvable++;seen.set(k,false);return false;}
  let possible=false;
  for(const a of legalMoves(s)){
   let r=dispatch(s,a);assert.ok(r.ok);stats.edges++;
   if(visit(r.after))possible=true;
  }
  seen.set(k,possible);stats[possible?'solvable':'unsolvable']++;return possible;
 }
 assert.equal(visit(base()),true);
 assert.deepEqual(stats,{states:21110,edges:108562,dead:49,won:1,solvable:20956,unsolvable:154});
 console.log('Exact game state equivalence classes:',JSON.stringify(stats));
 // These counts classify distinct rule states, not actual player odds.
});

test('9000 reproducible matched-seed simulated legal native-tap attempts',()=>{
 const n=3000,expected={random:[2016,945,1071],cautious:[2350,2043,307],'guided-cautious':[2442,2137,305]};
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
   if(s.status==='won'){wins++;moves+=s.moves;bonuses+=s.bonuses;stars[s.moves<=9?3:s.moves<=12?2:1]++;}else if(s.moves<=3)deadEarly++;
  }
  console.log('Simulated taps only:',JSON.stringify({policy,n,wins,meanMoves:moves/wins,meanBonus:bonuses/wins,stars,deadEarly}));
  assert.deepEqual([wins,stars[3],stars[2]],expected[policy]);assert.equal(deadEarly,0);
 }
});
