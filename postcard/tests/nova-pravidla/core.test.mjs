import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,validate,ruleBlock,ruleIssue,destination,legalMoves,autoChain,preview,dispatch,tow,step,extraBay,solve,key,optimum} from '../../rework-core.mjs';

function openBoard(rules=[],layout){
 const cars=layout??[['a','red',0,0],['b','blue',1,0],['c','blue',2,0],['d','gold',3,0]];
 return {id:'rule-test',width:4,height:2,waitingCapacity:2,
  ferries:[[{color:'red',capacity:1},{color:'blue',capacity:2}],[{color:'gold',capacity:1}]],
  cars:cars.map(([id,color,x,y])=>({id,color,x,y,dir:'N'})),rules};
}
const ids=s=>legalMoves(s).map(([id])=>id);
test('express: only straight to an open matching seat; never consumes a turn or a bay on rejection',()=>{
 const s=initial(openBoard([{type:'express',car:'b'}]));
 assert.equal(ruleBlock(s,'b').code,'express');assert.equal(ruleBlock(s,'b').dock,0);assert(!ids(s).includes('b'));
 assert(!autoChain(s,'b').length);assert.equal(preview(s,'b').reason,'express');
 const r=dispatch(s,'b');assert(!r.ok);assert.equal(r.after,s);assert.equal(tow(s,'b').reason,'express');
 assert.equal(ruleBlock(s,'c'),null);assert(dispatch(s,'c').ok);
 const u=step(s,'a');assert(ids(u).includes('b'));assert.equal(dispatch(u,'b').destinations[0].type,'boat');
 assert.equal(s.moves,0);assert.equal(s.waiting.length,0);assert.deepEqual(ids(initial(openBoard())),['a','b','c','d']);
});
test('tandem: separate taps with separate routes; choose when to trigger the pair',()=>{
 const s=initial(openBoard([{type:'tandem',first:'d',second:'b'}]));
 assert.equal(ruleBlock(s,'b').code,'tandem-first');assert.equal(ruleBlock(s,'b').blockingCarId,'d');
 assert.equal(dispatch(s,'b').ok,false);
 assert(ids(s).includes('c'));const u=step(s,'d');assert.deepEqual(ids(u),['b']);
 assert.equal(ruleBlock(u,'c').code,'tandem-next');assert.equal(tow(u,'a').reason,'tandem-next');
 const r=dispatch(u,'b');assert(r.ok);assert.deepEqual(r.carIds,['b']);assert.equal(r.after.moves,2);
 assert.equal(ruleBlock(r.after,'a'),null);assert(solve(s).solved);
});
test('a premature tandem can lock the quay; undo and crane can recover without breaking order',()=>{
 const l=openBoard([{type:'tandem',first:'d',second:'b'}],[['a','red',0,0],['b','blue',0,1],['c','blue',1,0],['d','gold',2,0]]);
 const s=initial(l),u=step(s,'d');assert.equal(u.status,'lost');assert.deepEqual(ids(u),[]);
 assert.equal(ruleIssue(u).code,'tandem-next');assert.equal(ruleIssue(u).blockingCarId,'b');
 assert.equal(extraBay(u).status,'lost');assert(!tow(u,'a').ok);const lift=tow(u,'b');
 assert(lift.ok);assert(lift.towed);assert(solve(lift.after).solved);
 assert.deepEqual(ids(s),ids(initial(l)));assert(solve(s).solved);
});
test('deadline runs on accepted dispatches only, never on clicking or use of an extra bay',()=>{
 const s=initial(openBoard([{type:'deadline',car:'c',by:2}]));
 assert(dispatch(s,'d').ok);const u=step(s,'d');assert.equal(u.moves,1);assert.deepEqual(ids(u),['c']);
 assert.equal(ruleBlock(u,'a').remaining,1);assert.equal(dispatch(u,'a').after,u);assert.equal(tow(u,'a').reason,'deadline');
 const v=extraBay(u);assert.equal(v.moves,1);assert.deepEqual(ids(v),['c']);const t=step(v,'c');
 assert.equal(t.moves,2);assert.equal(t.waiting[0].id,'c');assert(solve(t).solved);
});
test('balance counts marked dispatches on the two sides, not ferry arrivals or real time',()=>{
 const l=openBoard([{type:'balance',left:['a','c'],right:['b','d']}]);
 const s=initial(l),u=step(s,'c');assert.equal(u.waiting[0].id,'c');
 assert.equal(ruleBlock(u,'a').code,'balance');assert(['b','d'].includes(ruleBlock(u,'a').blockingCarId));
 assert.deepEqual(ids(u),['b','d']);const v=step(u,'d');assert.equal(ruleBlock(v,'a'),null);
 const r=dispatch(v,'a');assert(r.ok);assert.deepEqual(r.autoBoards.map(x=>x.id),['c']);
 assert.deepEqual(ids(r.after),['b']);assert.equal(step(r.after,'b').status,'won');
});
test('all rules validate referenced IDs, groups and turn markers; no undocumented ID shares within balance',()=>{
 for(const r of [{type:'express',car:'missing'},{type:'tandem',first:'a',second:'a'},{type:'deadline',car:'a',by:5},{type:'balance',left:['a','b'],right:['a','d']},{type:'bogus'}]){
  assert.throws(()=>validate(openBoard([r])),/Invalid quay/);
 }
});
test('mixed rules: every legal step, tow and replay projects onto the same physical move as the original rules',()=>{
 const l=openBoard([{type:'express',car:'a'},{type:'tandem',first:'a',second:'c'},{type:'balance',left:['a','d'],right:['c','b']},{type:'deadline',car:'a',by:3}],[['a','red',0,0],['b','blue',1,0],['c','blue',3,1],['d','gold',3,0]]);
 const s=initial(l);const visited=new Set(),todo=[s];let accepted=0,towed=0,dead=0;
 const projection=x=>{const y={...x};delete y.rules;delete y.status;return y};
 while(todo.length){const here=todo.pop(),k=key(here);if(visited.has(k))continue;visited.add(k);
  if(here.status==='won')continue;const bare={...here,rules:[],status:'playing'};
  for(const c of here.cars){
   const ps=preview(here,c.id);assert.equal(ps.ok,ids(here).includes(c.id));
   for(const action of [dispatch,tow]){
    const r=action(here,c.id);if(!r.ok){assert.equal(r.after,here);continue}
    const base=action(bare,c.id);assert(base.ok);assert.deepEqual(r.paths,base.paths);
    for(const field of ['arrivals','departures','destinations','autoBoards','events','bonus'])assert.deepEqual(r[field],base[field]);
    assert.deepEqual(projection(r.after),projection(base.after));todo.push(r.after);
    if(action===dispatch){assert.deepEqual(r.after,step(here,c.id));accepted++}else towed++;
   }
  }
  if(here.status==='lost')dead++;
  const b=extraBay(here);if(b!==here)todo.push(b);
 }
 assert(accepted>0&&towed>0&&dead>0);const win=optimum(s);assert(win.solved);assert.equal(win.moves,l.cars.length);
 let cur=s;for(const m of win.path)cur=step(cur,m);assert.equal(cur.status,'won');
});
test('a saved tandem in flight and its voluntary undo restore identically, without hidden rule state',()=>{
 const board=openBoard([{type:'tandem',first:'d',second:'b'},{type:'deadline',car:'a',by:3}]);
 let live=initial(board);const history=[live];
 live=dispatch(live,'d').after;history.push(live);const saved=JSON.parse(JSON.stringify(live));
 assert.equal(key(saved),key(live));assert.deepEqual(ids(saved),['b']);
 assert.equal(ruleBlock(saved,'a').code,'tandem-next');assert.deepEqual(solve(saved),solve(live));
 live=dispatch(saved,'b').after;assert.deepEqual(ids(live),['a']);
 const undone=history.pop();assert.deepEqual(ids(undone),ids(saved));assert.deepEqual(ruleBlock(undone,'a'),ruleBlock(saved,'a'));
 board.rules[0].second='a';assert.deepEqual(ids(undone),['b'],'snapshots do not alias the level definition');
});
