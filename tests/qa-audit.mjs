/* Independent reachability enumerator, state/transaction audit, and reproducible
 * player policies for the 10-level Harbor 1 review milestone. No production edits.
 * State exploration through every candidate tap, not a stored solver answer. */
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {initial,move,getLegalMoves,key,getConvoy,hasClearRay,shuffle,extraSlot,cells} from '../src/core.mjs';
import {LEVELS} from '../src/levels.mjs';
const out=new URL('../evidence/qa/',import.meta.url), sha=s=>createHash('sha256').update(s).digest('hex');mkdirSync(out,{recursive:true});
assert.equal(LEVELS.length,10,'only first harbor is authorized in this phase');
const coresha=sha(readFileSync(new URL('../src/core.mjs',import.meta.url)));
const snapshot=s=>JSON.stringify(s), ids=x=>x.map(c=>typeof c==='string'?c:c.id);
let countTransitions=0,blockedRejected=0,fullRejected=0,events={},maxWait=0,boatBoards=0,ajax=0;
function compare(s,m){
 assert.ok(m&&typeof m.ok==='boolean');if(!m.ok)return;
 let t=m.after, departed=ids(m.group);assert.equal(new Set(departed).size,departed.length);
 assert.equal(t.cars.length,s.cars.length-departed.length,'group must remove exactly its members');
 assert.equal(s.cars.filter(c=>!departed.includes(c.id)).map(c=>c.id).sort().join(','), t.cars.map(c=>c.id).sort().join(','));
 assert.equal(t.moves,s.moves+1);assert(t.waiting.length<=t.waitingCapacity,'overflow accepted');maxWait=Math.max(maxWait,t.waiting.length);
 for(const boat of t.boats.filter(Boolean)){assert(boat.loaded.length<=boat.capacity);for(const car of boat.loaded)if(typeof car==='object'&&'color'in car)assert.equal(car.color,boat.color);}
 assert.equal(t.boats.length,2,'two ferry slots');
 const underway=t.boats.flatMap(b=>b?.loaded||[]),remain=t.cars.concat(t.waiting,underway);assert.equal(new Set(remain.map(c=>c.id)).size,remain.length,'duplicate parked/waiting/onboard vehicle');assert.equal(remain.length+t.delivered,t.totalCars,'car conservation');
 for(const c of new Set(t.ferries.flat().map(b=>b.color))){const manifest=t.ferries.flat().filter(b=>b.color===c).reduce((a,b)=>a+b.capacity,0),delivered=t.ferries.reduce((sum,route,slot)=>sum+route.slice(0,t.departed[slot]).filter(b=>b.color===c).reduce((a,b)=>a+b.capacity,0),0);assert.equal(remain.filter(x=>x.color===c).length+delivered,manifest,'per-color manifest conservation');}
 // Independently check all single-cell animation paths use only free cells,
 // or cells of vehicles that physically moved earlier in this convoy.
 if(s.cars.every(c=>c.length===1)){
  const parked=new Map(s.cars.map(c=>[c.x+','+c.y,c.id])),rock=new Set(s.rocks.map(c=>c.x+','+c.y));assert.equal(m.paths.length,departed.length);
  for(const path of m.paths){const car=s.cars.find(c=>c.id===path.id);assert.equal(path.cells[0].x,car.x);assert.equal(path.cells[0].y,car.y);for(let i=0;i<path.cells.length;i++){const p=path.cells[i],k=p.x+','+p.y,n=path.cells[i-1];if(n)assert.equal(Math.abs(p.x-n.x)+Math.abs(p.y-n.y),1,'path jumps a cell');const other=parked.get(k);assert(!rock.has(k)&&(!other||other===car.id),'motion path crosses parked blocker');}const last=path.cells.at(-1);assert(last.x<0||last.y<0||last.x>=s.width||last.y>=s.height);parked.delete(car.x+','+car.y);}
 }
assert(t.waitingCapacity===5||t.waitingCapacity===6);
 if(t.status==='won'){assert.equal(t.cars.length,0);assert.equal(t.waiting.length,0)}
 if(t.status==='lost')assert.equal(getLegalMoves(t).length,0);
 for(const e of m.events||[]){events[e.type]=(events[e.type]||0)+1;if(e.type==='board')boatBoards++}
 countTransitions++;
}
function candidates(s,verify=true){
 const result=[];if(s.status!=='playing')return result;const before=snapshot(s);let seen=new Set(), legal=new Set();
 for(const c of s.cars){const m=move(s,c.id);if(verify)assert.equal(snapshot(s),before,'Move mutated original state on '+c.id);if(!m.ok){if(m.reason.startsWith('blocked'))blockedRejected++;if(/capacity|full|room|waiting/i.test(m.reason))fullRejected++;continue}
 const group=ids(m.group).slice().sort().join(',');assert.ok(ids(m.group).includes(c.id));if(verify){compare(s,m);assert.equal(key(move(s,c.id).after),key(m.after));assert.equal(key(move(s,c.id,{detail:false}).after),key(m.after));}
 legal.add(group);const k=key(m.after);if(!seen.has(k)){seen.add(k);result.push({id:c.id,group,m,k})}}
 if(verify)assert.deepEqual([...new Set(getLegalMoves(s).map(x=>ids(x.group).slice().sort().join(',')))].sort(),[...legal].sort(),'enumerated taps and advertised legal groups differ');return result;
}
function graph(level){const begin=Date.now(),s=initial(level),start=key(s),nodes=new Map([[start,{s,from:null,tap:null,d:0,child:[]}]]),queue=[start],wins=[],loses=[],max=220000,time=40000;let cursor=0,capped=false,firstWin,earliestLoss;
 const route=k=>{const r=[];while(k!==start){const n=nodes.get(k);r.push(n.tap);k=n.from;}return r.reverse()};
 while(cursor<queue.length){if(nodes.size>max||Date.now()-begin>time){capped=true;break}const k=queue[cursor++],n=nodes.get(k);if(n.s.status==='won'){wins.push(k);firstWin??=k;continue}if(n.s.status==='lost'){loses.push(k);earliestLoss??=k;continue}let cs=candidates(n.s);assert(cs.length,'playing state has no accepted taps');for(const z of cs){n.child.push(z.k);if(!nodes.has(z.k)){nodes.set(z.k,{s:z.m.after,from:k,tap:z.id,d:n.d+1,child:[]});queue.push(z.k)}} }
 // Catalog all branches forcing loss, including losing states that still permit
 // intermediate legal moves. With complete graph, propagate backwards from wins.
 const good=new Set(wins);if(!capped){for(const k of [...queue].sort((a,b)=>nodes.get(a).s.cars.length-nodes.get(b).s.cars.length)){if(nodes.get(k).child.some(x=>good.has(x)))good.add(k)}}
 assert(firstWin,level.id+' no winning witness'+(capped?' within bounded exploration':''));
 return {id:level.id,carCount:s.cars.length,states:nodes.size,examined:cursor,complete:!capped,wins:wins.length,loses:loses.length,unwinnable:capped?null:nodes.size-good.size,optimum:nodes.get(firstWin).d,minWitness:route(firstWin),lossWitness:earliestLoss===undefined?null:route(earliestLoss),first:s.status,waitingCapacity:s.waitingCapacity,seconds:(Date.now()-begin)/1000}
}
// xorshift32 repeatably gives a matching random choice stream for all policies.
const rand=seed=>()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
function play(level,kind,seed){const r=rand(seed|1);let s=initial(level),taps=0,rejected=0,maxQueue=0;while(s.status==='playing'&&taps<250){
 const own=s.cars.slice();const opts=kind==='tap-any'?own.map(c=>({id:c.id})):getLegalMoves(s);if(!opts.length)break;
 let c=opts[Math.floor(r()*opts.length)];if(kind==='cautious'){const x=opts.map(v=>({v,after:move(s,v.id).after})),smallest=Math.min(...x.map(u=>u.after.waiting.length));let prefer=x.filter(u=>u.after.waiting.length===smallest);c=prefer[Math.floor(r()*prefer.length)].v;}
 taps++;const m=move(s,c.id);if(!m.ok){rejected++;continue} s=m.after;maxQueue=Math.max(maxQueue,s.waiting.length);
 }return {won:s.status==='won',lost:s.status==='lost',taps,rejected,moves:s.moves,maxQueue};}
const graphRows=[];for(const l of LEVELS){const v=graph(l);graphRows.push(v);console.log('graph',l.id,JSON.stringify(v));}
assert(graphRows[0].complete&&graphRows[0].loses===0&&graphRows[0].unwinnable===0,'tutorial can be lost');
const n=1000,simulation=[];
for(const l of LEVELS){let p={id:l.id};for(const kind of ['tap-any','random-legal','cautious']){const runs=[];for(let i=0;i<n;i++)runs.push(play(l,kind,Math.imul(i+1,0x9e3779b9)^0x3e13a2));const avg=key=>runs.reduce((sum,z)=>sum+Number(z[key]),0)/n;p[kind]={won:runs.filter(z=>z.won).length,lost:runs.filter(z=>z.lost).length,timeout:runs.filter(z=>!z.won&&!z.lost).length,meanTaps:avg('taps'),meanMoves:avg('moves'),meanRejected:avg('rejected'),meanMaxQueue:avg('maxQueue')};}simulation.push(p);console.log('policies',JSON.stringify(p));}
const report={coreSHA256:coresha,levelSHA256:sha(readFileSync(new URL('../src/levels.mjs',import.meta.url))),protocol:'BFS all individual tap candidates with production pure transitions, dedup by stable state key; independent graph, no pre-authored stored path; exact reachability if complete. No shuffled/undo branches. Random taps with 250 cap and seeded random legal; cautious greedily minimizes waiting after legal move, not human beginner.',graphRows,simulation,perPolicy:n,counts:{countTransitions,blockedRejected,fullRejected,events,maxWait,boatBoards}};
writeFileSync(new URL('model-audit.json',out),JSON.stringify(report,null,2));
