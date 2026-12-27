import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,legalMoves,autoChain,preview,dispatch,tow,extraBay,step,key,solve,optimum,validate} from '../rework-core.mjs';
function level(){
 const cars=[['pilot','blue',0,1,'N'],['helper','red',0,0,'N'],['second','red',2,0,'N'],['spare','blue',3,0,'N']].map(([id,color,x,y,dir])=>({id,color,x,y,dir}));
 return {id:'signal',width:4,height:3,cars,waitingCapacity:1,ferries:[[{color:'blue',capacity:2}],[{color:'red',capacity:2,releaseBy:'pilot'}]]};
}
test('tap removes just one car; a convoy request is rejected even if both cars match',()=>{
 let s=initial(level());assert.deepEqual(autoChain(s,'helper'),['helper']);
 assert.equal(dispatch(s,['helper','second']).after,s);assert.equal(dispatch(s,'helper').after.cars.length,s.cars.length-1);
});
test('blocked nose gives exact blocker with no state change; route first segment matches real nose',()=>{
 let s=initial(level());assert.equal(preview(s,'pilot').blockerId,'helper');assert.equal(dispatch(s,'pilot').after,s);
 s=step(s,'helper');assert.deepEqual(preview(s,'pilot').paths.pilot,[{x:0,y:1},{x:0,y:0},{x:0,y:-1}]);
});
test('cannot reverse into the lot from a side boundary; can steer after going forwards into an empty cell',()=>{
 let l=level(),a=l.cars.find(c=>c.id==='pilot');a.dir='W';assert.equal(preview(initial(l),'pilot').ok,false);
 a.dir='E';assert.deepEqual(preview(initial(l),'pilot').paths.pilot.slice(0,2),[{x:0,y:1},{x:1,y:1}]);
});
test('cross-berth relay: filling the only bay with wrong red strands the pilot; no timer or random recovery',()=>{
 let s=initial(level()),lose=step(step(s,'second'),'spare');
 assert.equal(lose.status,'lost');assert.equal(solve(lose).solved,false);
 let r1=dispatch(s,'helper');assert.equal(r1.events[0].type,'wait');
 let r2=dispatch(r1.after,'pilot');assert.deepEqual(r2.events.map(e=>[e.type,e.id]),[['board','pilot'],['board','helper']]);
 assert.equal(r2.after.relays.includes('pilot'),true);assert.equal(r2.after.waiting.length,0);
 let opt=optimum(s);assert.equal(opt.moves,4);let a=s;for(const t of opt.path)a=step(a,t);assert.equal(a.status,'won');
});
test('queued relay car does not release its opposite berth until its own ticket is called',()=>{
 let l=level();let b=l.ferries[0][0];b.manifest=['spare','pilot'];l.waitingCapacity=4;
 let s=step(initial(l),'helper'),r=dispatch(s,'pilot');assert.equal(r.events[0].type,'wait');assert.deepEqual(r.after.relays,[]);
 let next=dispatch(r.after,'spare');assert.deepEqual(next.events.filter(e=>e.type==='board').map(e=>e.id),['spare','pilot','helper']);
});
test('future reserved ticket cannot board a matching anonymous slot; wait-to-ship disqualifies clean bonus',()=>{
 let l=level();delete l.ferries[1][0].releaseBy;l.ferries[0]=[{color:'blue',capacity:1},{color:'blue',capacity:1,manifest:['spare']}];
 let s=initial(l),r=dispatch(s,'spare');assert.equal(r.events[0].type,'wait');r=dispatch(r.after,'helper');r=dispatch(r.after,'pilot');
 assert.equal(r.after.departed[0],2);assert.equal(r.bonus,1);
});
test('a direct full ship earns one bonus across separate taps, never globally on merely selecting a car',()=>{
 let l=level();delete l.ferries[1][0].releaseBy;let s=initial(l),r=dispatch(s,'helper');assert.equal(r.bonus,0);r=dispatch(r.after,'second');assert.equal(r.bonus,1);
 assert.equal(r.events.filter(e=>e.type==='bonus').length,1);assert.equal(r.after.bonuses,1);
});
test('tow / extra bay are voluntary; no silent impossible dispatch or second extra bay',()=>{
 let s=initial(level());let r=tow(s,'pilot');assert.equal(r.ok,true);assert.equal(r.towed,true);assert.deepEqual(r.after.relays,['pilot']);
 let a=extraBay(s);assert.equal(a.waitingCapacity,2);assert.equal(extraBay(a),a);
});
test('solver replay, optimization and immutability survive serialization',()=>{
 let s=initial(level()),encoded=JSON.stringify(s),a=JSON.parse(encoded),q=solve(a);
 assert.equal(q.solved,true); for(const t of q.path){assert.equal(key(step(a,t)),key(dispatch(a,t).after));a=step(a,t)}
 assert.equal(a.status,'won');assert.equal(JSON.stringify(s),encoded);assert.equal(solve(s,{nodeLimit:0}).solved,null);
});
test('invalid capacity, foreign pilot, duplicate reserved ID rejected before loading',()=>{
 let a=level();a.ferries[0][0].capacity=5;assert.throws(()=>validate(a));
 a=level();a.ferries[0][0].releaseBy='unknown';assert.throws(()=>validate(a));
 a=level();a.ferries[0][0].manifest=['pilot','pilot'];assert.throws(()=>validate(a));
});
test('free nose in a closed pocket highlights an actual vehicle obstructing the quay route',()=>{
 const l={id:'pocket',width:2,height:3,waitingCapacity:2,cars:[{id:'p',color:'red',x:0,y:2,dir:'N'},{id:'a',color:'blue',x:0,y:0,dir:'N'},{id:'b',color:'blue',x:1,y:0,dir:'N'}],ferries:[[{color:'red',capacity:1}],[{color:'blue',capacity:2}]]};
 const s=initial(l);assert.equal(preview(s,'p').ok,false);const id=preview(s,'p').blockerId;assert.ok(id==='a'||id==='b');assert.equal(preview(step(s,id),'p').ok,true);
});
