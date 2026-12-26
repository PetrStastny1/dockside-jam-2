import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,move,preview,getLegalMoves,getConvoy,hasClearRay,extraSlot,shuffle,undo,solve,key,validateLevel,cells,DIRS} from '../src/core.mjs';
function car(id,color,x,y,dir='N',length=1){return{id,color,x,y,dir,length}}
function boat(color,capacity){return{color,capacity}}
function level(cars,ferries,more={}){return{id:'fixture',width:8,height:5,cars,ferries,...more}}
const safe=state=>JSON.stringify(state);
function deepFreeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))deepFreeze(v)}return o;}
function verifyPaths(s,r){
 const gone=new Set(),orig=new Map(s.cars.map(c=>[c.id,c]));
 const component=new Set(r.group);
 for(const p of r.paths){
  const c=orig.get(p.id);assert.ok(c&&component.has(p.id));
  assert.deepEqual([p.cells[0].x,p.cells[0].y],[c.x,c.y]);
  for(let i=1;i<p.cells.length;i++){
   const a=p.cells[i-1],b=p.cells[i];
   assert.equal(Math.abs(a.x-b.x)+Math.abs(a.y-b.y),1,'path cannot teleport');
   for(const other of s.cars)if(other.id!==p.id&&!gone.has(other.id)){
    assert.ok(!cells(other).some(q=>q.x===b.x&&q.y===b.y),'path crosses occupied vehicle '+other.id);
   }
   for(const q of s.rocks)assert.ok(q.x!==b.x||q.y!==b.y,'path crosses obstacle');
  }
  const last=p.cells.at(-1);assert.ok(last.x<0||last.y<0||last.x>=s.width||last.y>=s.height);
  assert.ok(p.destination);gone.add(p.id);
 }
 assert.equal(gone.size,r.group.length);
}
test('side adjacency is transitive, diagonal-only neighbour stays parked; clicked direction must be clear',()=>{
 const s=deepFreeze(initial(level([
  car('r0','red',2,1,'N'),car('r1','red',2,2,'N'),car('r2','red',3,2,'E'),car('r3','red',3,3,'S'),car('diag','red',4,4,'E'),car('blue','blue',4,2,'N')
 ],[[boat('red',4),boat('red',1)],[boat('blue',1)]])));
 assert.deepEqual(getConvoy(s,'r1'),['r0','r1','r2','r3']);
 assert.equal(hasClearRay(s,'r1'),false);
 assert.equal(hasClearRay(s,'r2'),false);
 const before=safe(s);let bad=move(s,'r1');assert.equal(bad.ok,false);assert.equal(bad.reason,'blocked-ray');assert.equal(bad.after,s);
 const r=move(s,'r0');assert.ok(r.ok);assert.deepEqual(r.group,['r0','r1','r2','r3']);
 assert.equal(r.after.cars.length,2);assert.equal(r.after.bonus,1);assert.equal(r.after.delivered,4);
 verifyPaths(s,r);assert.equal(safe(s),before);
 assert.deepEqual(preview(s,'r0',{detail:false}).after,r.after);
});
test('a different clear member of a component chooses its own exit for the whole convoy',()=>{
 const s=initial(level([car('r0','red',2,1,'N'),car('r1','red',2,2,'S'),car('r2','red',3,2,'E')],[[boat('red',3)],[]]));
 const north=move(s,'r0'),south=move(s,'r1'),east=move(s,'r2');
 assert.ok(north.ok&&south.ok&&east.ok);
 assert.ok(north.paths.every(p=>p.cells.at(-1).y===-1));
 assert.ok(south.paths.every(p=>p.cells.at(-1).y===s.height));
 assert.ok(east.paths.every(p=>p.cells.at(-1).x===s.width));
 for(const r of [north,south,east]){verifyPaths(s,r);assert.equal(r.after.status,'won');assert.equal(r.after.bonus,1);}
 assert.equal(getLegalMoves(s).length,1,'solver deduplicates equivalent root choices');
});
test('foreign blocking, rock, unknown id are no-op and do not count moves',()=>{
 const s=deepFreeze(initial(level([car('r','r',2,2,'N'),car('g','g',4,2,'N'),car('b','b',4,1,'E')],[[boat('r',1),boat('g',1)],[boat('b',1)]],{rocks:[{x:2,y:1}]})));
 let before=safe(s);
 assert.equal(move(s,'r').reason,'blocked-ray');assert.equal(move(s,'g').reason,'blocked-ray');assert.equal(move(s,'bogus').reason,'unknown-car');
 assert.equal(safe(s),before);assert.equal(s.moves,0);assert.deepEqual(getLegalMoves(s).map(x=>x.id),['b']);
});
test('auto boarding is FIFO over compatible waiters, departures immediately advance finite schedule',()=>{
 const s=initial(level([car('r0','r',0,1,'W'),car('r1','r',0,2,'W'),car('b0','b',2,1,'N'),car('b1','b',2,2,'S'),car('g','g',4,4,'S')],[[boat('r',2),boat('b',2)],[boat('g',1)]]));
 let wait=move(s,'b0');assert.ok(wait.ok);assert.deepEqual(wait.after.waiting.map(c=>c.id),['b0','b1']);assert.equal(wait.after.moves,1);
 let refill=move(wait.after,'r0');assert.ok(refill.ok);assert.deepEqual(refill.after.waiting,[]);
 assert.equal(refill.after.boats[0],null);assert.equal(refill.after.next[0],2);assert.equal(refill.after.delivered,4);
 assert.deepEqual(refill.events.filter(e=>e.type==='board'&&e.from==='waiting').map(e=>[e.id,e.waitingIndex]),[['b0',0],['b1',0]]);
 assert.equal(refill.events.filter(e=>e.type==='depart').length,2);assert.equal(refill.after.bonus,2,'each boat exactly one convoy, even after waiting');
 const done=move(refill.after,'g').after;assert.equal(done.status,'won');assert.equal(done.delivered,5);
});
test('a partial boat loaded by multiple convoys earns no full-convoy bonus',()=>{
 let s=initial(level([car('r0','r',0,0,'W'),car('r1','r',3,3,'S')],[[boat('r',2)],[]]));
 s=move(s,'r0').after;assert.equal(s.boats[0].loaded.length,1);assert.equal(s.bonus,0);
 const end=move(s,'r1');assert.equal(end.after.status,'won');assert.equal(end.after.bonus,0);
 assert.equal(end.events.find(e=>e.type==='depart').bonus,false);
});
test('atomic reserve across departure + overflow: no partial state/event mutation on failure',()=>{
 const cars=Array.from({length:7},(_,i)=>car('r'+i,'r',i,0,'N'));
 cars.push(car('b','b',3,3,'S'),car('g','g',5,4,'S'));
 const s=deepFreeze(initial(level(cars,[[boat('r',1),boat('b',1),boat('r',6)],[boat('g',1)]])));
 const before=safe(s);const bad=move(s,'r0');assert.equal(bad.ok,false);assert.equal(bad.reason,'waiting-full');assert.equal(bad.after,s);assert.deepEqual(bad.events,[]);assert.deepEqual(bad.paths,[]);assert.equal(safe(s),before);
 assert.equal(getLegalMoves(s).some(e=>e.id.startsWith('r')),false);
 let plus=extraSlot(s);assert.ok(plus.ok);assert.equal(plus.after.waitingCapacity,6);assert.equal(plus.after.moves,0);
 assert.equal(extraSlot(plus.after).reason,'already-used');
 let convoy=move(plus.after,'r0');assert.ok(convoy.ok);assert.equal(convoy.after.waiting.length,6);assert.equal(convoy.after.delivered,1);assert.equal(convoy.after.boats[0].color,'b');
 verifyPaths(plus.after,convoy);
 let next=move(convoy.after,'b');assert.ok(next.ok);assert.equal(next.after.boats[0],null);assert.deepEqual(next.after.waiting,[]);assert.equal(next.after.delivered,8);
 assert.equal(move(next.after,'g').after.status,'won');assert.equal(safe(s),before);
});
test('capacity applies to the whole batch and may recover when same-slot next boat accepts older waiting cars',()=>{
 const cars=[car('r0','r',0,0,'N'),car('r1','r',1,0,'N'),car('r2','r',2,0,'N'),car('b0','b',4,2,'N'),car('b1','b',5,2,'N'),car('b2','b',6,2,'N')];
 let s=initial(level(cars,[[boat('r',1),boat('b',3),boat('r',2)],[]],{waitingCapacity:3}));
 s=move(s,'b0').after;assert.equal(s.waiting.length,3);
 const r=move(s,'r0');assert.ok(r.ok);assert.equal(r.after.status,'won');assert.equal(r.after.delivered,6);assert.equal(r.after.waiting.length,0);assert.equal(r.after.bonus,3);
 assert.deepEqual(r.events.filter(e=>e.type==='depart').map(e=>e.boatId),['0:0','0:1','0:2']);
});
test('matching boat tie uses first slot; a convoy spans multiple boats without extra taps',()=>{
 let s=initial(level([car('a','r',0,0,'N'),car('b','r',1,0,'N'),car('c','r',2,0,'N')],[[boat('r',1)],[boat('r',2)]]));
 const r=move(s,'b');assert.ok(r.ok);assert.equal(r.after.status,'won');assert.equal(r.after.moves,1);assert.equal(r.after.bonus,2);
 assert.equal(r.paths[0].destination.slot,0);assert.equal(r.paths[1].destination.slot,1);
});
test('loss iff actual legal move absent; solver result replay uses identical state transition',()=>{
 const s=initial(level([car('r','r',1,1,'E'),car('b','b',2,1,'W')],[[boat('r',1)],[boat('b',1)]]));
 assert.equal(s.status,'lost');assert.equal(getLegalMoves(s).length,0);assert.equal(solve(s).solved,false);
 const refused=extraSlot(s);assert.equal(refused.ok,false);assert.equal(refused.reason,'no-extra-slot-benefit');assert.equal(refused.after,s);assert.equal(s.extraSlotUsed,false);
 const t=initial(level([car('r','r',1,1,'N'),car('b','b',2,1,'N')],[[boat('r',1),boat('b',1)],[]],{waitingCapacity:0}));
 assert.equal(t.status,'playing');assert.deepEqual(getLegalMoves(t).map(c=>c.id),['r']);
 const sol=solve(t);assert.equal(sol.solved,true);let replay=t;
 for(const id of sol.path)replay=move(replay,id).after;
 assert.equal(replay.status,'won');assert.notEqual(key(replay),key(t));
});
test('fair seeded shuffle is deterministic and witnessed; undo never touches old state',()=>{
 const s=deepFreeze(initial(level([car('a','r',0,1,'N'),car('b','g',1,1,'N'),car('c','r',3,2,'N'),car('d','g',4,2,'S')],[[boat('r',2)],[boat('g',2)]])));
 const encoded=safe(s);let a=shuffle(s,42),b=shuffle(s,42);
 assert.equal(a.ok,true);assert.equal(b.ok,true);assert.deepEqual(a.after,b.after);assert.notEqual(key(a.after),key(s));
 assert.deepEqual(a.after.boats,s.boats);assert.deepEqual(a.after.waiting,s.waiting);
 assert.equal(a.after.moves,s.moves);assert.equal(a.after.shuffles,1);
 let replay=a.after;for(const id of a.solution)replay=move(replay,id).after;assert.equal(replay.status,'won');
 assert.equal(safe(s),encoded);const hist=[s,a.after];const u=undo(hist);assert.equal(u.state,a.after);assert.deepEqual(u.history,[s]);assert.equal(hist.length,2);
});
test('long footprints extend backwards, side adjacency and forward-ray egress remain true',()=>{
 const s=initial(level([car('long','r',3,1,'E',2),car('simple','r',2,2,'S')],[[boat('r',2)],[]]));
 assert.deepEqual(cells(s.cars.find(c=>c.id==='long')),[{x:3,y:1},{x:2,y:1}]);
 assert.deepEqual(getConvoy(s,'long'),['long','simple']);
 let r=move(s,'long');assert.ok(r.ok);assert.equal(r.paths[0].cells.at(-1).x,s.width+1);assert.equal(r.after.status,'won');verifyPaths(s,r);
});
test('validate impossible manifest, overlaps, board edges',()=>{
 assert.throws(()=>validateLevel(level([car('a','r',1,1)],[[boat('r',2)],[]])),/manifest/);
 assert.throws(()=>validateLevel(level([car('a','r',1,1),car('b','r',1,1)],[[boat('r',2)],[]])),/overlap/);
 assert.throws(()=>validateLevel(level([car('a','r',0,0,'E',2)],[[boat('r',1)],[]])),/outside/);
});
