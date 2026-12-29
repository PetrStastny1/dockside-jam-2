import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,dispatch,extraBay,solve} from '../../rework-core.mjs';
import {levels} from '../../rework-levels.mjs';
import {ruleRoofMarks,isQuayEmblem,signalBoards} from '../../quay-rule-art.mjs';
import {firstLessonCar,ruleLessonAt} from '../../quay-rule-guides.mjs';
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
