import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,move,preview,getLegalMoves,getConvoy,hasClearRay,key} from '../src/core.mjs';
import {LEVELS} from '../src/levels.mjs';
test('every reachable state and every potential clicked leader of the first harbor',()=>{
 let stateCount=0,acceptedCount=0,rejectedCount=0;
 for(const lev of LEVELS){
  const first=initial(lev),done=new Set(),front=[first];let accepted=0,rejected=0;
  while(front.length){
   const q=front.pop(),k=key(q);if(done.has(k))continue;done.add(k);
   const predicted=new Map(getLegalMoves(q).map(m=>[m.group.slice().sort().join(','),m]));
   for(const c of q.cars){
    const group=getConvoy(q,c.id),groupKey=group.slice().sort().join(','),ok=hasClearRay(q,c.id)&&predicted.has(groupKey);
    const a=move(q,c.id),b=preview(q,c.id,{detail:false});
    assert.equal(a.ok,ok,`${lev.id} ${c.id} ${a.reason}`);
    if(a.ok){
     accepted++;
     for(let i=0;i<a.paths.length;i++){
      const p=a.paths[i],left=q.cars.filter(v=>!a.group.slice(0,i).includes(v.id)&&v.id!==p.id);
      for(let n=1;n<p.cells.length;n++){
       const {x,y}=p.cells[n],prev=p.cells[n-1];
       assert.equal(Math.abs(prev.x-x)+Math.abs(prev.y-y),1,'non-cardinal path');
       assert.ok(!left.some(v=>v.x===x&&v.y===y),'path crossed occupied car');
       assert.ok(!q.rocks.some(v=>v.x===x&&v.y===y),'path crossed rock');
      }
     }
     assert.deepEqual(a.after,b.after,'logical and detailed resolutions diverged');
     if(predicted.get(groupKey).id===c.id)front.push(a.after);
    }else{
     rejected++;assert.equal(a.after,q);assert.equal(a.events.length,0);assert.equal(a.paths.length,0);
    }
   }
  }
  stateCount+=done.size;acceptedCount+=accepted;rejectedCount+=rejected;
  console.log(lev.id,done.size,'states;',accepted,'accepted leads;',rejected,'atomic rejected taps');
 }
 console.log('TOTAL',stateCount,'states;',acceptedCount,'accepted leads;',rejectedCount,'rejected taps;',acceptedCount+rejectedCount,'click transitions');
});
