import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,dispatch,extraBay,solve} from '../../rework-core.mjs';
import {levels} from '../../rework-levels.mjs';
import {ruleRoofMarks,isQuayEmblem,signalBoards} from '../../quay-rule-art.mjs';
import {firstLessonCar,ruleLessonAt,expressDemoBay,pendingTandem,turnCounterOffset,balanceCatchup} from '../../quay-rule-guides.mjs';
const types=['express','tandem','deadline','balance'];
test('tutorials and roof signs identify all four rules without modifying the physical state',()=>{
 types.forEach((type,i)=>{
  const l=levels[20+i*20],s=initial(l),r=s.rules[0],source=structuredClone(s);
  assert.equal(ruleLessonAt(s,l),r);assert.equal(firstLessonCar(r,l),l.demoCar);
  for(const id of [r.first,r.second,r.car,...r.left||[],...r.right||[]].filter(Boolean)){
   const marks=ruleRoofMarks(s.rules,id,s);assert(marks.some(m=>isQuayEmblem(m.kind)),'unique roof emblem');
   assert(marks.every(m=>m.id===id));assert(!marks.some(m=>['key','lock','ticket'].includes(m.kind)));
  }
  assert.deepEqual(s,source);
 });
});
test('tide dial moves on committed dispatch only, recovers on Undo, and extra bay costs no turn',()=>{
 const l=levels[60],s=initial(l),r=s.rules.find(r=>r.type==='deadline'),show=s=>signalBoards(s.rules,s,'deadline').map(m=>m.kind);
 assert.deepEqual(show(s),['turnboard:'+r.by+':'+r.by]);assert.deepEqual(show(extraBay(s)),show(s));
 let current=s;
 for(const [id] of solve(s).path){const move=dispatch(current,id);assert(move.ok);
  if(id===r.car){assert.deepEqual(show(move.after),[]);break}
  assert.deepEqual(show(move.after),['turnboard:'+(r.by-move.after.moves)+':'+r.by]);assert.deepEqual(show(move.before),show(current));current=move.after;
 }
});
test('balance sign describes signed dispatch, including waiting, and returns to level',()=>{
 const l=levels[80],s=initial(l),r=s.rules.find(r=>r.type==='balance'),show=s=>signalBoards(s.rules,s,'balance')[0]?.kind;
 assert.equal(show(s),'scaleboard:0');let current=s,lcount=0,rcount=0;
 for(const [id] of solve(s).path){const move=dispatch(current,id);assert(move.ok);
  lcount+=r.left.includes(id);rcount+=r.right.includes(id);
  assert.equal(show(move.after),lcount===r.left.length&&rcount===r.right.length?undefined:'scaleboard:'+(lcount-rcount));
  assert.equal(ruleRoofMarks(move.after.rules,id,move.after).length,0);current=move.after;
 }
 assert.equal(show(s),'scaleboard:0');
});
test('entrance and legacy levels gain no new signals',()=>{for(const l of levels.slice(0,20)){const s=initial(l);assert.equal(ruleLessonAt(s,l),null);assert.deepEqual(signalBoards(s.rules,s),[]);}});

import {openWaitingSlots} from '../../waiting-slots.mjs';
test('no-parking demonstration is anchored above a real open waiting space, not between ramps',()=>{const s=initial(levels[20]);assert(openWaitingSlots(s).includes(expressDemoBay(s)));});

test('all tandem levels point to the second linked car until next legal dispatch, even outside lessons',()=>{
 let confirmed=0;
 for(const l of levels.filter(l=>l.rules?.some(r=>r.type==='tandem'))){
  let s=initial(l);const path=solve(s).path;
  assert.equal(pendingTandem(s),null);
  for(const [id] of path){const pending=pendingTandem(s);if(pending){assert.equal(pending.car,id);assert(!pending.blocker);confirmed++;}s=dispatch(s,id).after;}
  assert.equal(pendingTandem(s),null);
 }
 assert(confirmed>3);
});

test('deadline counter stays with its flagged car on the asphalt after the tutorial setup move',()=>{
 const l=levels[60],s=initial(l),r=s.rules.find(r=>r.type==='deadline'),car=s.cars.find(c=>c.id===r.car),offset=turnCounterOffset(car,l.cars,s.width,s.height);
 assert(Math.hypot(offset.dx,offset.dz)<=.64);
 const setup=dispatch(s,l.demoCar);assert(setup.ok);assert.notEqual(l.demoCar,car.id);
 const parked=setup.after.cars.find(c=>c.id===car.id);assert(parked);assert.deepEqual(turnCounterOffset(parked,l.cars,s.width,s.height),offset);
 assert.equal(signalBoards(s.rules,setup.after)[0].kind,'turnboard:'+(r.by-1)+':'+r.by);
});

test('a scale tip gently spotlights only legally dispatchable cars of the lighter cargo group',()=>{
 const l=levels[80],s=initial(l),r=s.rules.find(r=>r.type==='balance'),sol=solve(s).path;
 assert.deepEqual(balanceCatchup(s),[]);const moved=dispatch(s,sol[0][0]).after;
 const active=balanceCatchup(moved);assert(active.length);assert(active.every(id=>(r.left.includes(sol[0][0])?r.right:r.left).includes(id)));
 assert.equal(signalBoards(moved.rules,moved)[0].kind,'scaleboard:'+(r.left.includes(sol[0][0])?1:-1));assert.deepEqual(balanceCatchup(dispatch(moved,active[0]).after),[]);
});
