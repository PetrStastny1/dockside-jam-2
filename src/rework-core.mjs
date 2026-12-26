/**
 * MOLO • Deterministic quay puzzles.
 * Cars have no invisible facing lock: if their nose can reach the waterfront
 * through empty grid cells they can lead. Players may draw any same-paint
 * orthogonal trail behind that leader, or tap for the longest fitting trail.
 * Validation, ferry changes and queue transfers are one atomic transaction.
 */
const N4 = [[0,-1],[-1,0],[1,0],[0,1]];
const point = c => ({x:c.x,y:c.y});
const ctxCache = new WeakMap();
const pos = (s,x,y)=>y*s.width+x;
const within = (s,x,y)=>x>=0&&y>=0&&x<s.width&&y<s.height;
const manhattan = (a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const liveBoat=(s,d,k)=>{
 const spec=s.ferries[d][k];
 return spec ? {key:d+':'+k,dock:d,index:k,color:spec.color,capacity:spec.capacity,loaded:0} : null;
};
function need(condition,message){if(!condition)throw Error('Invalid quay: '+message);}
export function validate(level){
 const {width:w,height:h,cars,ferries}=level;
 need(Number.isInteger(w)&&w>0&&w<=8&&Number.isInteger(h)&&h>0&&h<=8,'dimensions');
 need(Array.isArray(cars)&&cars.length>0&&Array.isArray(ferries)&&ferries.length===2,'inventory');
 const tile=new Set(),ids=new Set(),net=new Map();
 for(const c of cars){
  need(typeof c.id==='string'&&c.id.length&&!ids.has(c.id),'car identity');
  need(typeof c.color==='string'&&c.color&&Number.isInteger(c.x)&&Number.isInteger(c.y)&&within(level,c.x,c.y),'car properties');
  const k=pos(level,c.x,c.y);need(!tile.has(k),'overlapping cars');tile.add(k);ids.add(c.id);net.set(c.color,(net.get(c.color)||0)+1);
 }
 for(const dock of ferries){
  need(Array.isArray(dock)&&dock.length,'empty timetable');
  for(const f of dock){
   need(typeof f.color==='string'&&Number.isInteger(f.capacity)&&f.capacity>=2&&f.capacity<=5,'invalid ferry');
   net.set(f.color,(net.get(f.color)||0)-f.capacity);
  }
 }
 need([...net.values()].every(v=>v===0),'vehicle/seat mismatch '+JSON.stringify([...net]));
 return true;
}
export function initial(level){
 validate(level);
 const s={levelId:level.id,width:level.width,height:level.height,cars:level.cars.map(c=>({...c})),ferries:level.ferries.map(d=>d.map(f=>({...f}))),boats:[null,null],waiting:[],waitingCapacity:5,status:'playing',moves:0,bonuses:0,delivered:0,totalCars:level.cars.length,departed:[0,0],extraSlotUsed:false};
 s.boats=s.ferries.map((_,d)=>liveBoat(s,d,0));return s;
}
function context(s){
 let cached=ctxCache.get(s);if(cached)return cached;
 const {width:w,height:h}=s,items=new Map(s.cars.map(c=>[c.id,c])),board=Array(w*h).fill(null),prev=Array(w*h).fill(-3),paths=new Map();
 for(const c of s.cars)board[pos(s,c.x,c.y)]=c;
 const todo=[];
 for(let x=0;x<w;x++){
  if(board[x])paths.set(board[x].id,[point(board[x]),{x,y:-1}]);
  else {todo.push(x);prev[x]=-1;}
 }
 // Multi-source flood from every top gate. Fixed column/direction traversal
 // picks one stable shortest physical path; no dependence on animation time.
 for(let t=0;t<todo.length;t++){
  const i=todo[t],x=i%w,y=Math.floor(i/w);
  for(const [dx,dy] of N4){
   const nx=x+dx,ny=y+dy;if(!within(s,nx,ny))continue;
   const j=pos(s,nx,ny),c=board[j];
   if(c){if(paths.has(c.id))continue;
    const run=[point(c)];let p=i;
    while(p>=0){run.push({x:p%w,y:Math.floor(p/w)});p=prev[p];}
    run.push({x:run.at(-1).x,y:-1});paths.set(c.id,run);
   }else if(prev[j]===-3){prev[j]=i;todo.push(j);}
  }
 }
 cached={items,board,paths,chains:new Map(),maxByColor:new Map(),legal:null};ctxCache.set(s,cached);return cached;
}
export function reachable(s,id){return s.status==='playing'&&context(s).paths.has(id);}
function longestCapacity(s,color){
 const ctx=context(s);if(ctx.maxByColor.has(color))return ctx.maxByColor.get(color);
 const matching=s.cars.filter(c=>c.color===color),simulation=begin(s);
 let count=0;for(const c of matching){if(!takeCar(simulation,c,null))break;count++;}
 ctx.maxByColor.set(color,count);return count;
}
function allChains(s,id){
 const ctx=context(s),lead=ctx.items.get(id);
 if(!lead||!ctx.paths.has(id)||s.status!=='playing')return [];
 if(ctx.chains.has(id))return ctx.chains.get(id);
 const result=[],trail=[id],used=new Set(trail),limit=Math.min(s.cars.length,longestCapacity(s,lead.color));
 const walk=c=>{
  if(trail.length>limit)return;
  result.push(trail.slice());
  if(trail.length===limit)return;
  for(const [dx,dy] of N4){
   const x=c.x+dx,y=c.y+dy;if(!within(s,x,y))continue;
   const n=ctx.board[pos(s,x,y)];
   if(n&&n.color===lead.color&&!used.has(n.id)){trail.push(n.id);used.add(n.id);walk(n);used.delete(n.id);trail.pop();}
  }
 };
 if(limit>0)walk(lead);
 result.sort((a,b)=>b.length-a.length);ctx.chains.set(id,result);return result;
}
export function autoChain(s,id){return (allChains(s,id)[0]??[]).slice();}
export function legalMoves(s){
 if(s.status!=='playing')return [];
 const ctx=context(s);if(!ctx.legal){
  const found=new Map();for(const id of ctx.paths.keys())for(const trail of allChains(s,id)){
   const k=[...trail].sort().join('|');if(!found.has(k))found.set(k,trail);
  }
  ctx.legal=[...found.values()];
 }
 return ctx.legal.map(trail=>trail.slice());
}
function validateTrail(s,action){
 if(s.status!=='playing')return {reason:'finished'};
 const ctx=context(s),tap=!Array.isArray(action),trail=tap?autoChain(s,action):[...action],first=tap?action:trail[0],lead=ctx.items.get(first);
 if(!lead)return {reason:'missing'};
 if(!ctx.paths.has(first))return {reason:'blocked'};
 if(!trail.length)return {reason:'full'};
 let previous=null;const seen=new Set();
 for(const id of trail){const c=ctx.items.get(id);
  if(!c||seen.has(id)||c.color!==lead.color||(previous&&manhattan(previous,c)!==1))return {reason:'chain'};
  seen.add(id);previous=c;
 }
 if(trail.length>longestCapacity(s,lead.color))return {reason:'full'};
 return {trail,ctx};
}
function pathsFor(ctx,trail){
 let front=ctx.paths.get(trail[0]);const paths={};
 for(let i=0;i<trail.length;i++){if(i)front=[point(ctx.items.get(trail[i])),...front];paths[trail[i]]=front.map(p=>({...p}));}
 return paths;
}
export function preview(s,action){
 const {trail,ctx,reason}=validateTrail(s,action);
 if(!trail)return {ok:false,reason,carIds:[],paths:{}};
 return {ok:true,reason:null,carIds:trail,paths:pathsFor(ctx,trail)};
}
function begin(s){
 return {...s,boats:s.boats.map(b=>b?{...b}:null),waiting:s.waiting.map(c=>({...c})),departed:s.departed.slice()};
}
function destination(s,c){return s.boats.findIndex(b=>b?.color===c.color);}
function board(s,d,c,record,source){
 const b=s.boats[d],slot=b.loaded++,dest={type:'boat',dock:d,slot,boatKey:b.key,color:b.color};
 s.delivered++;
 if(record){
  record.events.push({type:'board',id:c.id,color:c.color,dock:d,boatKey:b.key,slot,source});
  if(source==='convoy'){record.destinations.push(dest);record.fill.set(b.key,(record.fill.get(b.key)||0)+1);}
  else record.autoBoards.push({id:c.id,color:c.color,from:source.slot,...dest});
 }
 if(b.loaded!==b.capacity)return;
 s.departed[d]++;const next=liveBoat(s,d,b.index+1);s.boats[d]=next;
 if(record){
  record.departures.push(d);record.events.push({type:'depart',dock:d,boatKey:b.key,boat:{...b}});
  if((record.fill.get(b.key)||0)===b.capacity){record.bonus++;record.events.push({type:'bonus',dock:d,boatKey:b.key});}
  if(next){record.arrivals.push({...next});record.events.push({type:'arrive',dock:d,boat:{...next}});}
 }
}
function takeCar(s,c,record){
 const d=destination(s,c);
 if(d<0){
  if(s.waiting.length>=s.waitingCapacity)return false;
  const slot=s.waiting.length;s.waiting.push({id:c.id,color:c.color});
  if(record){record.destinations.push({type:'wait',slot,color:c.color});record.events.push({type:'wait',id:c.id,color:c.color,slot});}
 }else board(s,d,c,record,'convoy');
 // A newly arrived boat admits older eligible tickets before another
 // arriving convoy member. Service order is deterministic between docks.
 for(;;){
  const slot=s.waiting.findIndex(c=>destination(s,c)>=0);
  if(slot===-1)break;
  const [w]=s.waiting.splice(slot,1);board(s,destination(s,w),w,record,{slot});
 }
 return true;
}
function hasMove(s){const ctx=context(s);for(const id of ctx.paths.keys()){const c=ctx.items.get(id);if(destination(s,c)>=0||s.waiting.length<s.waitingCapacity)return true;}return false;}
function apply(s,trail,ctx,full=true){
 const after=begin(s),taken=new Set(trail);after.cars=s.cars.filter(c=>!taken.has(c.id));after.moves++;after.status='playing';
 const result={ok:true,reason:null,before:s,after,carIds:trail,destinations:[],departures:[],arrivals:[],autoBoards:[],events:[],bonus:0,paths:full?pathsFor(ctx,trail):{},fill:new Map()};
 for(const id of trail)if(!takeCar(after,ctx.items.get(id),result))throw Error('non-atomic move');
 delete result.fill;after.bonuses+=result.bonus;
 after.status=!after.cars.length&&!after.waiting.length&&after.boats.every(b=>!b)?'won':hasMove(after)?'playing':'lost';
 return result;
}
export function dispatch(s,action){
 const {trail,ctx,reason}=validateTrail(s,action);
 if(!trail)return {ok:false,reason,before:s,after:s,carIds:[],destinations:[],departures:[],arrivals:[],autoBoards:[],events:[],paths:{},bonus:0};
 return apply(s,trail,ctx);
}
/** Extra bay is one reversible accommodation per attempt; no ad required. */
export function extraBay(s){
 if(s.status==='won'||s.extraSlotUsed)return s;
 const after={...s,waitingCapacity:s.waitingCapacity+1,extraSlotUsed:true,status:'playing'};
 after.status=hasMove(after)?'playing':'lost';return after;
}
export function key(s){
 // Numeric visual counters do not affect future legality. Within a colour all
 // tickets are interchangeable, but FIFO across colours can affect cascades.
 return [s.levelId,s.cars.map(c=>c.id).join('/'),s.boats.map(b=>b?b.index+'.'+b.loaded:'_').join('/'),s.waiting.map(c=>c.color).join('/'),s.waitingCapacity].join(':');
}
/** Complete deterministic depth-first witness search unless nodeLimit is hit.
 * capped ≠ dead: never report an unresolved search as insoluble.
 */
export function solve(s,{nodeLimit=100000}={}){
 const seen=new Set(),path=[];let capped=false;
 const visit=state=>{
  if(state.status==='won')return true;
  if(state.status==='lost')return false;
  const k=key(state);if(seen.has(k))return false;
  if(seen.size>=nodeLimit){capped=true;return false;}seen.add(k);
  const ctx=context(state);
  const choices=legalMoves(state).sort((a,b)=>{
   const dock=v=>destination(state,ctx.items.get(v[0]))>=0?1:0;
   return dock(b)-dock(a)||b.length-a.length;
  });
  for(const tr of choices){path.push(tr);if(visit(apply(state,tr,ctx,false).after))return true;path.pop();if(capped)return false;}
  return false;
 };
 const solved=visit(s);return {solved:solved?true:capped?null:false,path:solved?path.slice():[],visited:seen.size,capped};
}
/** Shortest-turn certificate by iterative-deepening search. A connected
 * same-paint component cannot merge with another as cars only disappear.
 * Thus the number of such components is an admissible lower bound. Each
 * complete iteration excludes all shorter solutions, not just tap routes.
 * tapOnly:true constrains to one-touch dispatches for discovery tests.
 */
export function optimum(s,{tapOnly=false,nodeLimit=200000}={}){
 let visited=0,capped=false;const path=[],lowerMemo=new Map();
 function lower(a){
  const k=a.cars.map(c=>c.id).join('/');if(lowerMemo.has(k))return lowerMemo.get(k);
  let count=0;const cells=context(a).board,seen=new Set();
  for(const c of a.cars)if(!seen.has(c.id)){count++;seen.add(c.id);const stack=[c];while(stack.length){const q=stack.pop();for(const [dx,dy] of N4){const x=q.x+dx,y=q.y+dy;if(!within(a,x,y))continue;const n=cells[pos(a,x,y)];if(n?.color===c.color&&!seen.has(n.id)){seen.add(n.id);stack.push(n);}}}}
  lowerMemo.set(k,count);return count;
 }
 for(let budget=lower(s);budget<=s.cars.length;budget++){
  const best=new Map();
  function visit(a,left){
   if(a.status==='won')return true;
   if(a.status==='lost'||!left||lower(a)>left)return false;
   const k=key(a);if((best.get(k)??-1)>=left)return false;
   if(visited++>=nodeLimit){capped=true;return false;}best.set(k,left);
   const ctx=context(a),trails=tapOnly?[...ctx.paths.keys()].map(id=>autoChain(a,id)).filter(t=>t.length):legalMoves(a);
   trails.sort((p,q)=>q.length-p.length||(destination(a,ctx.items.get(q[0]))>=0)-(destination(a,ctx.items.get(p[0]))>=0));
   for(const trail of trails){
    path.push(trail);if(visit(apply(a,trail,ctx,false).after,left-1))return true;path.pop();if(capped)return false;
   }return false;
  }
  if(visit(s,budget))return {solved:true,moves:path.length,path:path.slice(),visited,capped:false};
  if(capped)return {solved:null,moves:null,path:[],visited,capped};
 }
 return {solved:false,moves:null,path:[],visited,capped:false};
}
