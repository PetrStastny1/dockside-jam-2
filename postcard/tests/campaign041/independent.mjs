/** Independent release gate. Exact unsampled probability over actual game transactions.
 * Starts from main 4e6e3d3, computes old AND revised cohorts. No generator policy imported.
 * Rejects accidentally changed unapproved 21–100, checks witnesses, no-help win,
 * conservation, capacities, no-cost refusals, every accepted first step, new rules
 * isolated, no dead-end on intro. A closed-P is a no-parking area, not a road barrier. */
import * as C from '../../rework-core.mjs';import {levels} from '../../rework-levels.mjs';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const base='4e6e3d30908ec02ab711ed5bf451e5cdc7df00a1',pick=p=>execFileSync('git',['show',base+':postcard/'+p],{maxBuffer:40e6});
const moduleOf=b=>import('data:text/javascript;base64,'+b.toString('base64')),oldC=await moduleOf(pick('rework-core.mjs')),oldL=(await moduleOf(pick('rework-levels.mjs'))).levels;
const sha=x=>createHash('sha256').update(x).digest('hex'),out=process.env.QA_OUT||'evidence/campaign041/independent';fs.mkdirSync(out,{recursive:true});
const rows=[],checks=[],errors=[];const eq=(msg,b,ctx)=>{checks.push({msg,ok:!!b,ctx});if(!b)errors.push({msg,ctx});};
const dirs={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},tag=(x,y)=>x+','+y;
function graph(core,level){
 const memo=new Map();let edges=0,refusals=0,dead=0,winningEnd=0;let examples={};
 function key(s){return [s.cars.map(c=>c.id).join('-'),s.boats.map(b=>b?[b.index,b.loaded].join('.'):'.').join('-'),s.waiting.map(c=>c.id).join('-'),[...s.relays].sort().join('-')].join('|');}
 function visit(s){
  if(s.status==='won'){winningEnd++;return {u:1,d:1,len:0,path:[]};}
  if(s.status==='lost'){dead++;return {u:0,d:0,len:Infinity,path:null};}
  let k=key(s);if(memo.has(k))return memo.get(k);
  let mov=core.legalMoves(s).map(a=>a[0]),allowed=new Set(mov),cars=new Set(s.cars.map(c=>tag(c.x,c.y))),cs=[];
  for(const car of s.cars){
   let t=core.dispatch(s,car.id);assert.equal(t.ok,allowed.has(car.id));if(!t.ok){assert.equal(t.after,s);refusals++;continue;}
   const q=t.after,path=t.paths[car.id];assert.equal(q.moves,s.moves+1);assert.equal(q.cars.length,s.cars.length-1);assert.deepEqual(t.carIds,[car.id]);const [dx,dy]=dirs[car.dir];assert.deepEqual(path[1],{x:car.x+dx,y:car.y+dy});for(let i=1;i<path.length;i++){assert(!cars.has(tag(path[i].x,path[i].y)));assert.equal(Math.abs(path[i].x-path[i-1].x)+Math.abs(path[i].y-path[i-1].y),1);}
   assert.equal(q.cars.length+q.delivered+q.waiting.length,q.totalCars);assert(q.waiting.length<=q.waitingCapacity);assert(s.boats.every(b=>!b||b.loaded<=b.capacity));assert(t.destinations.length===1);
   const direct=t.destinations[0].type==='boat';assert.equal(direct,core.destination(s,car)>=0);cs.push({id:car.id,direct,sub:visit(q)});edges++;
  }
  assert(cs.length);const direct=cs.filter(c=>c.direct),dd=direct.length?direct:cs,best=cs.filter(c=>c.sub.path).sort((a,b)=>a.sub.len-b.sub.len)[0];let v={u:cs.reduce((v,c)=>v+c.sub.u,0)/cs.length,d:dd.reduce((v,c)=>v+c.sub.d,0)/dd.length,len:best?1+best.sub.len:Infinity,path:best?[best.id,...best.sub.path]:null};
  memo.set(k,v);return v;
 }const s=core.initial(level),v=visit(s);assert.equal(v.len,level.cars.length);let q=s;for(const id of v.path)q=core.dispatch(q,id).after;assert.equal(q.status,'won');return {id:level.id,level:level.number,wait:s.waitingCapacity,cars:s.cars.length,colors:new Set(s.cars.map(c=>c.color)).size,shortest:v.len,witness:v.path,random:v.u,directFirst:v.d,states:memo.size,edges,refusals,deadEndEdges:dead,winEdges:winningEnd};
}
const oldCache=out+'/baseline.json';let old={};
const list=[...Array.from({length:20},(_,i)=>i),59,69];if(fs.existsSync(oldCache))old=JSON.parse(fs.readFileSync(oldCache));for(const i of list){if(old[i+1])continue;let r=graph(oldC,oldL[i]);old[i+1]=r;console.log('old',i+1,Math.round(r.directFirst*100),r.states);fs.writeFileSync(oldCache,JSON.stringify(old,null,2));}
if(process.argv.includes('--baseline'))process.exit(0);
eq('all 100 old stable IDs unchanged',levels.length===100&&levels.every((l,i)=>l.id===oldL[i].id));
const tail=ls=>JSON.stringify(ls.slice(20));eq('L21–100 serialized level records byte-identical',tail(levels)===tail(oldL),{before:sha(tail(oldL)),after:sha(tail(levels))});
const all=[...new Set(execFileSync('git',['ls-tree','-r','--name-only',base,':(top)postcard/public'],{encoding:'utf8'}).trim().split('\n').filter(Boolean))];const changed=[];for(let p of all){let abs=p.replace(/^postcard\//,'');if(!fs.existsSync(abs)||sha(fs.readFileSync(abs))!==sha(pick(abs)))changed.push(abs);}
eq('every previously shipped public art/model/sound file is byte-identical',!changed.length,{n:all.length,changed});
for(let i=0;i<20;i++){let l=levels[i],n=i+1,r=graph(C,l);rows.push(r);eq('L'+n+' car/palette/slot range',r.cars>=6&&r.cars<=12&&r.colors>=2&&r.colors<=4&&r.wait>=2&&r.wait<=4);let low=n<6?0:n===10?.4:n<10?.7:n===20?.15:.5,high=n<11?1:n===20?.30:.75;
 eq('L'+n+' direct-first range',r.directFirst>=low-1e-10&&r.directFirst<=high+1e-10,{actual:r.directFirst,low,high});if(n>=11)eq('L'+n+' uniform random ≤50%',r.random<=.5+1e-10,r.random);if(n>1&&n%10!==0)eq('L'+n+' adjacent drop ≤25pp',rows[i-1].directFirst-r.directFirst<=.25+1e-10);if([1,3,5].includes(n))eq('L'+n+' no possible losing branch',r.deadEndEdges===0);if(n>1)eq('L'+n+' waiting non-increasing',rows[i-1].wait>=r.wait);eq('L'+n+' at most two special rule families',Number(l.ferries.flat().some(f=>f.releaseBy))+Number(l.ferries.flat().some(f=>f.manifest?.some(Boolean)))<=2);console.log('new',n,r.directFirst.toFixed(5),r.random.toFixed(5),r.states);}
eq('visible footprint variety',new Set(levels.slice(0,20).map(l=>JSON.stringify(l.closedCells))).size>=6);
eq('two safe textless introductions and next-level tests authored',levels[2].demo==='lock'&&!levels[3].demo&&levels[3].ferries.flat().some(f=>f.releaseBy)&&levels[4].demo==='ticket'&&!levels[5].demo&&levels[5].ferries.flat().some(f=>f.manifest?.length));
let l=levels[2],f=l.ferries.flat().find(f=>f.releaseBy),init=C.initial(l),d=l.ferries.findIndex(arr=>arr.includes(f));eq('level 3 starts with closed physical ferry, directly sendable key on opposite dock',l.ferries[d][0]===f&&C.destination(init,f.releaseBy)===1-d&&C.legalMoves(init).some(([id])=>id===f.releaseBy));
const report={method:'Absorption by exhaustive DAG over unmodified dispatch, independent of generator. Uniform legal tap or uniformly choose direct-to-ship if any else uniform. Direction, single-car transitions, no-cost refusals, delivered and queue conservation checked at every reachable state. No human subjects.',base,checks,errors,rows};fs.writeFileSync(out+'/rules.json',JSON.stringify(report,null,2));if(errors.length){console.error(errors);process.exitCode=1;}
