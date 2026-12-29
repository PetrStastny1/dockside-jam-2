/** Dockside Jam 0.4 • immutable, deterministic harbour rules. No visual,
 * wall clock, payment, randomness, or mutable renderer state in a decision.
 * The two quays have independent schedules. A semaphore at one quay can be
 * released by the actual boarding (NOT merely dispatch) of a pilot elsewhere.
 */
const D={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},N4=Object.values(D);
const cache=new WeakMap(),p=c=>({x:c.x,y:c.y}),index=(s,x,y)=>y*s.width+x;
const inside=(s,x,y)=>x>=0&&y>=0&&x<s.width&&y<s.height;
const need=(b,msg)=>{if(!b)throw Error('Invalid quay: '+msg)};
export function validate(l){
 const {width:w,height:h,cars,ferries}=l;
 need(Number.isInteger(w)&&w>0&&w<=8&&Number.isInteger(h)&&h>0&&h<=8,'dimensions');
 need(Array.isArray(cars)&&cars.length>0&&Array.isArray(ferries)&&ferries.length===2,'inventory');
 const tiles=new Set(),ids=new Map(),net=new Map(),tickets=new Set();
 for(const c of cars){
  need(typeof c.id==='string'&&c.id.length&&!ids.has(c.id),'car id');
  need(typeof c.color==='string'&&c.color&&Object.hasOwn(D,c.dir??'N')&&Number.isInteger(c.x)&&Number.isInteger(c.y)&&inside(l,c.x,c.y),'car properties');
  const i=index(l,c.x,c.y);need(!tiles.has(i),'overlapping cars');tiles.add(i);ids.set(c.id,c);net.set(c.color,(net.get(c.color)||0)+1);
 }
 // Hatching means NO PARKING, not a physical wall: tyres may cross the asphalt.
 const closed=l.closedCells??[];need(Array.isArray(closed)&&new Set(closed).size===closed.length&&closed.every(i=>Number.isInteger(i)&&i>=0&&i<w*h&&!tiles.has(i)),'closed parking bays');
 need(l.waitingPolicy==null||['eligible','fifo'].includes(l.waitingPolicy),'waiting policy');
 need(Number.isInteger(l.waitingCapacity??5)&&(l.waitingCapacity??5)>=1&&(l.waitingCapacity??5)<=5,'waiting spaces');
 for(const dock of ferries){
  need(Array.isArray(dock)&&dock.length,'empty timetable');
  for(const f of dock){
   need(typeof f.color==='string'&&Number.isInteger(f.capacity)&&f.capacity>=1&&f.capacity<=4,'ferry capacity');
   net.set(f.color,(net.get(f.color)||0)-f.capacity);
   if(f.releaseBy!=null)need(ids.has(f.releaseBy),'unknown semaphore pilot');
   if(f.manifest!=null){
    need(Array.isArray(f.manifest)&&f.manifest.length<=f.capacity,'reserved berths');
    for(const id of f.manifest)if(id!=null){need(ids.get(id)?.color===f.color&&!tickets.has(id),'invalid or duplicate berth ticket');tickets.add(id)}
   }
  }
 }
 need([...net.values()].every(n=>n===0),'car and seat counts');return true;
}
function live(s,d,i){const f=s.ferries[d][i];return f?{...f,key:d+':'+i,dock:d,index:i,loaded:0,clean:true}:null}
export function initial(l){
 validate(l);const ferries=l.ferries.map(d=>d.map(f=>({...f,...(f.manifest?{manifest:f.manifest.slice()}:{})})));
 const s={levelId:l.id,width:l.width,height:l.height,closedCells:[...(l.closedCells??[])],cars:l.cars.map(c=>({...c,dir:c.dir??'N'})),ferries,boats:[],waiting:[],waitingPolicy:l.waitingPolicy??'eligible',waitingCapacity:l.waitingCapacity??5,status:'playing',moves:0,bonuses:0,delivered:0,totalCars:l.cars.length,departed:[0,0],extraSlotUsed:false,relays:[],pilots:[],tickets:[]};
 for(const d of ferries)for(const f of d){if(f.releaseBy&&!s.pilots.includes(f.releaseBy))s.pilots.push(f.releaseBy);for(const id of f.manifest||[])if(id)s.tickets.push(id)}
 s.boats=ferries.map((_,d)=>live(s,d,0));s.status=hasMove(s)?'playing':'lost';return s;
}
function ctx(s){
 let k=cache.get(s);if(k)return k;
 const {width:w,height:h}=s,items=new Map(),grid=Array(w*h).fill(null),prev=new Int16Array(w*h).fill(-3),todo=[],paths=new Map(),blockers=new Map();
 for(const c of s.cars){items.set(c.id,c);grid[index(s,c.x,c.y)]=c}
 for(let x=0;x<w;x++)if(!grid[x]){todo.push(x);prev[x]=-1}
 for(let j=0;j<todo.length;j++){let i=todo[j],x=i%w,y=i/w|0;
  for(const [dx,dy] of N4){let a=x+dx,b=y+dy;if(!inside(s,a,b))continue;let v=index(s,a,b);if(!grid[v]&&prev[v]===-3){prev[v]=i;todo.push(v)}}
 }
 for(const c of s.cars){
  const [dx,dy]=D[c.dir??'N'],x=c.x+dx,y=c.y+dy,path=[p(c)];
  if(c.y===0&&dy===-1)path.push({x,y:-1});
  else if(!inside(s,x,y))continue;
  else {
   const f=index(s,x,y);if(grid[f]){blockers.set(c.id,grid[f].id);continue}
   if(prev[f]===-3)continue;
   for(let j=f;j>=0;j=prev[j])path.push({x:j%w,y:j/w|0});
   path.push({x:path.at(-1).x,y:-1});
  }
  paths.set(c.id,path);
 }
 k={items,paths,blockers,legal:null};cache.set(s,k);return k;
}
// If the first cell is clear but the car is trapped in a pocket, show the
// *first real vehicle* along a minimum-obstruction escape; never nominate
// an unrelated adjacent car. Used only on rejected inputs and cached.
function obstruction(s,c){
 const q=ctx(s);if(q.blockers.has(c.id))return q.blockers.get(c.id);
 const [dx,dy]=D[c.dir],X=c.x+dx,Y=c.y+dy;if(!inside(s,X,Y))return null;
 const n=s.width*s.height,occ=Array(n).fill(null),dist=new Int32Array(n).fill(1e9),origin=index(s,c.x,c.y),f=index(s,X,Y);
 for(const a of s.cars)occ[index(s,a.x,a.y)]=a.id;
 const queue=[{i:f,score:0,first:null}];dist[f]=0;
 let first=null;
 while(queue.length){
  queue.sort((a,b)=>a.score-b.score||a.i-b.i);const p=queue.shift(),x=p.i%s.width,y=p.i/s.width|0;
  if(p.score!==dist[p.i])continue;if(y===0){first=p.first;break}
  for(const [a,b] of N4){let u=x+a,v=y+b;if(!inside(s,u,v))continue;let j=index(s,u,v);if(j===origin)continue;
   const score=p.score+1+(occ[j]?n+1:0);if(score>=dist[j])continue;
   dist[j]=score;queue.push({i:j,score,first:p.first??occ[j]});
  }
 }
 q.blockers.set(c.id,first);return first;
}
export function destination(s,c){if(typeof c==='string')c=ctx(s).items.get(c)||s.waiting.find(a=>a.id===c);if(!c)return -1;
 return s.boats.findIndex(b=>{if(!b||b.color!==c.color||(b.releaseBy&&!s.relays?.includes(b.releaseBy)))return false;
  const named=b.manifest?.[b.loaded];return named?named===c.id:!s.tickets?.includes(c.id);
 });
}
export function reachable(s,id){return s.status==='playing'&&ctx(s).paths.has(id)}
function hasMove(s){const c=ctx(s);for(const id of c.paths.keys())if(s.waiting.length<s.waitingCapacity||destination(s,c.items.get(id))>=0)return true;return false}
export function legalMoves(s){
 if(s.status!=='playing')return [];
 const c=ctx(s);if(!c.legal)c.legal=[...c.paths.keys()].filter(id=>s.waiting.length<s.waitingCapacity||destination(s,c.items.get(id))>=0);
 return c.legal.map(id=>[id]);
}
function inspect(s,action,tow=false){
 if(s.status!=='playing'&&!(tow&&s.status==='lost'))return {reason:'finished'};
 if(Array.isArray(action)&&action.length!==1)return {reason:'single'};
 const id=Array.isArray(action)?action[0]:action,c=ctx(s),car=c.items.get(id);
 if(!car)return {reason:'missing'};
 if(!tow&&!c.paths.has(id))return {reason:'blocked',blocker:obstruction(s,car)};
 if(s.waiting.length>=s.waitingCapacity&&destination(s,car)<0)return {reason:'full'};
 return {id,car,path:c.paths.get(id)||[p(car)]};
}
export function autoChain(s,id){return inspect(s,id).car?[id]:[]}
export function preview(s,action){const v=inspect(s,action);
 return v.car?{ok:true,reason:null,carIds:[v.id],paths:{[v.id]:v.path.map(p)}}:{ok:false,reason:v.reason,blockerId:v.blocker??null,blocker:v.blocker??null,carIds:[],paths:{}};
}
function begin(s){return {...s,boats:s.boats.map(b=>b&&{...b}),waiting:s.waiting.slice(),relays:(s.relays||[]).slice(),departed:s.departed.slice()}}
function board(s,d,c,record,source){
 const b=s.boats[d],slot=b.loaded++,src=source==='convoy',dest={type:'boat',dock:d,slot,boatKey:b.key,color:b.color};s.delivered++;
 if(!src)b.clean=false;
 if(s.pilots?.includes(c.id)&&!s.relays.includes(c.id))s.relays.push(c.id);
 if(record){record.events.push({type:'board',id:c.id,color:c.color,dock:d,boatKey:b.key,slot,source});if(src)record.destinations.push(dest);else record.autoBoards.push({id:c.id,color:c.color,from:source.slot,...dest})}
 if(b.loaded!==b.capacity)return;
 s.departed[d]++;const next=live(s,d,b.index+1);s.boats[d]=next;
 // A clean full ship is a real property of its entire trip across taps.
 if(b.clean)s.bonuses++;
 if(record){
  record.departures.push(d);record.events.push({type:'depart',dock:d,boatKey:b.key,boat:{...b}});
  if(b.clean){record.bonus++;record.events.push({type:'bonus',dock:d,boatKey:b.key})}
  if(next){record.arrivals.push({...next});record.events.push({type:'arrive',dock:d,boat:{...next}})}
 }
}
function evolve(s,v,r){
 const a=begin(s),c=v.car; a.cars=s.cars.filter(x=>x.id!==c.id);a.moves++;a.status='playing';
 const d=destination(a,c);
 if(d>=0)board(a,d,c,r,'convoy');
 else {const slot=a.waiting.length;a.waiting.push({id:c.id,color:c.color});if(r){r.destinations.push({type:'wait',slot,color:c.color});r.events.push({type:'wait',id:c.id,color:c.color,slot})}}
 for(;;){const slot=a.waitingPolicy==='fifo'?(a.waiting.length&&destination(a,a.waiting[0])>=0?0:-1):a.waiting.findIndex(c=>destination(a,c)>=0);if(slot<0)break;
  const [w]=a.waiting.splice(slot,1);board(a,destination(a,w),w,r,{slot});}
 a.status=(!a.cars.length&&!a.waiting.length&&a.boats.every(b=>!b))?'won':hasMove(a)?'playing':'lost';return a;
}
function transact(s,action,tow=false){
 const v=inspect(s,action,tow);const r={ok:!!v.car,reason:v.reason??null,blockerId:v.blocker??null,blocker:v.blocker??null,before:s,after:s,carIds:v.car?[v.id]:[],destinations:[],departures:[],arrivals:[],autoBoards:[],events:[],paths:v.car?{[v.id]:v.path.map(p)}:{},bonus:0};
 if(v.car){r.after=evolve(s,v,r);if(tow)r.towed=true}return r;
}
export const dispatch=(s,a)=>transact(s,a),tow=(s,a)=>transact(s,a,true);
export function step(s,a){const v=inspect(s,a);return v.car?evolve(s,v,null):null}
export function extraBay(s){if(s.status==='won'||s.extraSlotUsed)return s;const a={...s,extraSlotUsed:true,waitingCapacity:s.waitingCapacity+1,status:'playing'};a.status=hasMove(a)?'playing':'lost';return a}
export function key(s){return JSON.stringify([s.levelId,s.cars.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.waiting.map(c=>s.tickets?.includes(c.id)||s.pilots?.includes(c.id)?[c.id]:c.color),s.waitingCapacity])}
export function solve(s,{nodeLimit=100000}={}){
 const seen=new Set(),path=[];let capped=false;
 function visit(a){
  if(a.status==='won')return true;if(a.status==='lost')return false;
  const k=key(a);if(seen.has(k))return false;if(seen.size>=nodeLimit){capped=true;return false}seen.add(k);
  const c=ctx(a);const m=legalMoves(a).sort((u,v)=>Number(destination(a,c.items.get(v[0]))>=0)-Number(destination(a,c.items.get(u[0]))>=0));
  for(const t of m){path.push(t);if(visit(step(a,t)))return true;path.pop();if(capped)return false}return false;
 }
 const win=visit(s);return {solved:win?true:capped?null:false,path:win?path.slice():[],visited:seen.size,capped};
}
/** Every winning action removes exactly one parked car and all must leave.
 * Thus any complete witness exactly matches the structural lower bound. */
export function optimum(s,opts){const r=solve(s,opts);return {...r,moves:r.solved?r.path.length:null}}

export const extraSeat=extraBay;
