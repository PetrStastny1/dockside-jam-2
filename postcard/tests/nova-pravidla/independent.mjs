/**
 * Independent campaign oracle (pass --helpers to cover one tow + one extra bay). Re-implements the board as a bit
 * mask, FIFO list of waiting IDs, and TWO flattened seat inventories. It does
 * not use the game's pathfinder, legal-move list, destinations, ruleBlock or
 * solver to decide a move. At each reached state we compare the full set of
 * legal moves with the live game. Each edge must emit the identical route and
 * physical events in the pinned 0.8.1 engine when given that same position.
 * This is a geometric input/trajectory-selection invariant, not a frame test.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {initial,legalMoves,dispatch,tow,extraBay,solve} from '../../rework-core.mjs';
import {dispatch as oldDispatch,tow as oldTow} from '../fixtures/v0.8.1/rework-core.mjs';
import {levels as baseline} from '../fixtures/v0.8.1/rework-levels.mjs';
import {levels} from '../../rework-levels.mjs';
import {dailyLevels,dailyForProgress} from '../../daily-levels.mjs';
import {starGoals} from '../../star-goals.mjs';
import {fresh,award,observation,restoreProfile,compatibleAttempt,boardStamp} from '../../campaign-economy.mjs';

const helpers=process.argv.includes('--helpers');
const inputSHA=createHash('sha256').update(fs.readFileSync(new URL('../../new-rules-data.json',import.meta.url))).digest('hex');
// Optional private checkpoint for long --helpers runs while authoring. Default
// CI and reproduction always execute every board. Invalidate per board when
// its effective definition, goal, oracle or rule/score implementation changes.
const ci=process.argv.indexOf('--cache'),cacheDir=ci>=0?process.argv[ci+1]:null;
const sourceHash=createHash('sha256');
for(const f of ['./independent.mjs','../../rework-core.mjs','../fixtures/v0.8.1/rework-core.mjs','../../campaign-economy.mjs','../../preview-profile.mjs','../../star-goals.mjs'])sourceHash.update(fs.readFileSync(new URL(f,import.meta.url)));
const logicSHA=sourceHash.digest('hex');
if(cacheDir)fs.mkdirSync(cacheDir,{recursive:true,mode:0o700});
function certified(l,g){
 const k=createHash('sha256').update(JSON.stringify([logicSHA,helpers,l,g])).digest('hex');
 const file=cacheDir&&cacheDir+'/'+k+'.json';
 if(file&&fs.existsSync(file))return JSON.parse(fs.readFileSync(file,'utf8'));
 const result=check(l,g);
 if(file){const tmp=file+'.'+process.pid;fs.writeFileSync(tmp,JSON.stringify(result));fs.renameSync(tmp,file)}
 return result;
}

function check(l, expectedWaits=starGoals[l.id]){
 const {width:w,height:h,cars}=l;
 assert.equal(w,4);assert.equal(h,3);
 const p=cars.map(c=>c.x+w*c.y),idx=new Map(cars.map((c,i)=>[c.id,i])),all=(1<<cars.length)-1;
 const bit=i=>1<<i,one=id=>bit(idx.get(id)),maskIds=ids=>ids.reduce((m,id)=>m|one(id),0);
 const req=(l.rules||[]).map(r=>r.type==='tandem'?{t:'pair',a:one(r.first),b:one(r.second)}:r.type==='balance'?{t:'balance',a:maskIds(r.left),b:maskIds(r.right)}:{t:r.type,a:one(r.car),by:r.by});
 const len=x=>{let n=0;for(;x;x&=x-1)n++;return n};
 let tickets=0;
 const manifests=l.ferries.map(d=>d.flatMap((f,i)=>Array.from({length:f.capacity},(_,j)=>{
  const ticket=f.manifest?.[j];if(ticket)tickets|=one(ticket);
  return {ship:i,seat:j,color:f.color,lock:f.releaseBy?one(f.releaseBy):0,ticket:ticket?one(ticket):0};
 })));
 const dockFor=(i,num,park,wait)=>{
  const b=bit(i),pending=wait.reduce((m,j)=>m|bit(j),park);
  return manifests.findIndex((list,d)=>{const slot=list[num[d]];return slot&&slot.color===cars[i].color&&!(slot.lock&pending)&&(slot.ticket?slot.ticket===b:!(tickets&b))});
 };
 // A forward first step is compulsory; after it, flood empty cells only.
 // This search starts at the nose (the production version floods from quay).
 const deltas={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},reachable=new Map();
 function exits(park){
  if(reachable.has(park))return reachable.get(park);
  const occ=new Uint8Array(w*h);for(let i=0;i<cars.length;i++)if(park&bit(i))occ[p[i]]=1;
  let m=0;
  for(let i=0;i<cars.length;i++){
   if(!(park&bit(i)))continue;
   const car=cars[i],[dx,dy]=deltas[car.dir||'N'],x=car.x+dx,y=car.y+dy;
   if(y<0){if(car.y===0&&dy===-1)m|=bit(i);continue}
   if(x<0||x>=w||y>=h||occ[x+y*w])continue;
   const seen=new Set(),todo=[x+y*w];while(todo.length){const n=todo.pop();if(seen.has(n))continue;seen.add(n);
    const a=n%w,b=(n/w)|0;if(!b){m|=bit(i);break}
    for(const [u,v] of Object.values(deltas)){const X=a+u,Y=b+v,N=X+w*Y;if(X>=0&&X<w&&Y>=0&&Y<h&&!occ[N]&&!seen.has(N))todo.push(N)}
   }
  }
  reachable.set(park,m);return m;
 }
 const stable=(i,d,m)=>{
  const next=m^bit(i),turn=cars.length-len(m)+1;
  for(const r of req){
   if(r.t==='express'&&r.a===bit(i)&&d<0)return false;
   if(r.t==='deadline'&&(next&r.a)&&turn>=r.by)return false;
   if(r.t==='pair'&&((m&r.a)&&(r.b===bit(i))||!(m&r.a)&&(next&r.b)))return false;
   if(r.t==='balance'&&Math.abs(len(next&r.a)-len(next&r.b))>1)return false;
  }
  return true;
 };
 const signature=(m,berth,wait,used,plus)=>m+';'+berth+';'+wait.join('/')+';'+Number(used)+Number(plus);
 const memo=new Map();let edges=0,losing=0,physical=0,lifts=0,expanded=0;
 function visit(m,berth,wait,s,used=false,plus=false){
  assert.equal(s.waitingCapacity,l.waitingCapacity+Number(plus));assert.equal(s.extraSlotUsed,plus);
  const k=signature(m,berth,wait,used,plus);if(memo.has(k))return memo.get(k);
  assert.deepEqual(s.cars.map(c=>c.id),cars.filter((_,i)=>m&bit(i)).map(c=>c.id),l.id+' parked');
  assert.deepEqual(s.waiting.map(c=>c.id),wait.map(i=>cars[i].id),l.id+' queue');
  for(const d of [0,1]){const next=manifests[d][berth[d]],live=s.boats[d];assert.deepEqual(next?[next.ship,next.seat]:null,live?[live.index,live.loaded]:null,l.id+' ferry')}
  const path=exits(m),opts=[],liftOpts=[];
  for(let i=0;i<cars.length;i++)if(m&bit(i)){
   const d=dockFor(i,berth,m,wait);
   if((d>=0||wait.length<l.waitingCapacity+Number(plus))&&stable(i,d,m)){
    if(path&bit(i))opts.push([i,d]);
    if(helpers&&!used)liftOpts.push([i,d]);
   }
  }
  const won=m===0&&wait.length===0&&berth.every((n,d)=>n===manifests[d].length);
  assert.equal(s.status,won?'won':opts.length?'playing':'lost',l.id+' outcome');
  assert.deepEqual(legalMoves(s).map(x=>x[0]).sort(),opts.map(([i])=>cars[i].id).sort(),l.id+' legal');
  const result={win:won?1:0,cost:won?0:Infinity,via:-1,next:null};memo.set(k,result);
  if(!opts.length&&!won)losing++;
  if(helpers&&!used)assert.deepEqual(s.cars.filter(c=>tow(s,c.id).ok).map(c=>c.id).sort(),liftOpts.map(([i])=>cars[i].id).sort(),l.id+' tow choices');
  for(const [i,d,lift] of [...opts.map(e=>[...e,false]),...liftOpts.map(e=>[...e,true])]){
   const b=[...berth],q=[...wait],n=m^bit(i);
   if(d<0)q.push(i);else b[d]++;
   for(;;){let j=q.findIndex(p=>dockFor(p,b,n,q)>=0);
    if(l.waitingPolicy==='fifo'&&j>0)j=-1;if(j<0)break;
    const dest=dockFor(q[j],b,n,q);b[dest]++;q.splice(j,1);
   }
   const id=cars[i].id,r=(lift?tow:dispatch)(s,id);assert(r.ok,l.id+' dispatch/tow '+id);if(lift)lifts++;else edges++;
   // No v0.8.1 condition knows these new rules; compare only physical
   // payloads, not status (lost is allowed to occur earlier by design).
   const old=(lift?oldTow:oldDispatch)({...s,rules:undefined},id);assert(old.ok);
   for(const name of ['carIds','destinations','autoBoards','events','paths','arrivals','departures'])assert.deepEqual(r[name],old[name],name+' '+l.id);
   physical++;
   const child=visit(n,b,q,r.after,used||lift,plus);if(!lift){result.win+=child.win/opts.length;
    const cost=Number(d<0)+child.cost;if(cost<result.cost){result.cost=cost;result.via=i;result.next=signature(n,b,q,used,plus)}}
  }
  if(helpers&&!plus&&!won){expanded++;const bigger=extraBay(s);visit(m,berth,wait,bigger,used,true)}
  return result;
 }
 const start=initial(l),begin=visit(all,[0,0],[],start);assert(Number.isFinite(begin.cost),l.id+' has no complete independent route');
 assert.equal(begin.cost,expectedWaits,l.id+' star goal');
 let curr=start,node=begin;const moves=[],commands=[];while(node.via>=0){
  const id=cars[node.via].id,r=dispatch(curr,id);assert(r.ok);moves.push(id);commands.push({direct:r.destinations[0].type==='boat'});curr=r.after;node=memo.get(node.next);
 }
 assert.equal(curr.status,'won');assert.equal(moves.length,cars.length);assert.equal(commands.filter(x=>!x.direct).length,begin.cost);
 const production=solve(start);assert.equal(production.solved,true,l.id+' game solver');assert.equal(production.path.length,moves.length);
 const stats=observation(curr,commands,0,0,expectedWaits);assert.equal(stats.stars,3,l.id+' minimum-wait witness');
 return {id:l.id,level:l.number,rules:req.length,states:memo.size,edges,losing,physical,lifts,expanded,random:begin.win,waits:begin.cost,moves,stats};
}

assert.equal(levels.length,100);assert(dailyLevels.length>=60);
assert.deepEqual(levels.slice(0,20),baseline.slice(0,20),'L1–20 must be deep-identical to current shipping baseline');
const tableFile=new URL('../../evidence/nova-pravidla/levels.json',import.meta.url);
const table=fs.existsSync(tableFile)?JSON.parse(fs.readFileSync(tableFile,'utf8')):[];
const p=fresh(),rows=[],summary={boards:0,states:0,edges:0,physical:0,losing:0,lifts:0,expanded:0,won:0};
const veteran=dailyLevels.map(l=>dailyForProgress(l,100));
assert(veteran.every((l,i)=>l.rules?.length&&!dailyForProgress(dailyLevels[i],0).rules?.length),'novice and veteran daily variants differ');
for(const [i,l] of [...levels,...dailyLevels,...veteran].entries()){
 const r=certified(l,l.starGoal??starGoals[l.id]);r.variant=i<levels.length?'campaign':i<levels.length+dailyLevels.length?'daily-novice':'daily-veteran';rows.push(r);if(process.argv.includes('--progress')&&(i+1)%10===0)console.log('Verified',i+1,'boards, latest',l.id);summary.boards++;for(const k of ['states','edges','physical','losing','lifts','expanded'])summary[k]+=r[k];
 if(i<levels.length){
  if(l.rules?.length){const record=table.find(v=>v.n===l.number);assert(record,l.id+' missing design evidence');
   assert(Math.abs(record.random-100*r.random)<.000051,l.id+' author/random oracle mismatch');assert.equal(record.minWaits,r.waits,l.id+' author minimum waits')}
  const old=baseline[i],oldStamp=JSON.stringify([old.width,old.height,old.cars.map(c=>[c.id,c.x,c.y,c.dir,c.color]),old.ferries,old.waitingPolicy||'eligible',old.waitingCapacity]);
  assert.equal(compatibleAttempt(l,{id:l.id,board:oldStamp}),oldStamp===boardStamp(l),'old v0.8.1 attempt '+l.id);
  const gain=award(p,{number:i+1,day:'2026-12-29',stats:r.stats});assert(gain.coins>0);summary.won++;
  const restored=restoreProfile(JSON.parse(JSON.stringify(p)));assert.deepEqual(restored.records,p.records);assert.equal(restored.coins,p.coins);
 }
}
assert.equal(summary.won,100);assert.equal(Object.keys(p.records).length,100);assert(Object.values(p.records).every(r=>r.stars===3));
const file=process.argv.indexOf('--report');if(file>=0)fs.writeFileSync(process.argv[file+1],JSON.stringify({inputSHA,logicSHA,helpers,baseline:'80636c9',method:'Independent nose-first bitboard search and flattened seat/queue graph. Uniform legal dispatches, no aids for win probability and minimum-wait witnesses. Optional graph includes one tow and one extra bay in either order. Compares every accepted movement payload with the legacy runtime on the same board state. No human, physical-device or continuous collision measurement in this report.',summary,levels:rows.map(({stats,...r})=>r)},null,2)+'\n');
console.log('PASS independent 4×3 occupancy + flattened-seat oracle, v0.8.1 physical projection, min-wait witnesses & 100 profile roundtrips:',JSON.stringify(summary));
