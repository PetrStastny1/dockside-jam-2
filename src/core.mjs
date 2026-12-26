/**
 * Dockside Jam 2 / pure deterministic puzzle rules.
 *
 * The board is an orthogonal grid; car x,y refers to its front cell.
 * A clear ray must contain no other parked car (even a same-colour one)
 * and no obstacle. The convoy is the complete orthogonally connected
 * component of same-colour parked cars, irrespective of headings.
 *
 * Lay-down, ferry reservation, waiting reboarding and departure all resolve
 * as a single transaction. No animation callback can modify game state.
 */
export const DIRS=Object.freeze({N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]});
export const WAITING_CAPACITY=5;
const directions=Object.keys(DIRS),cellKey=(x,y)=>x+','+y;
const compare=(a,b)=>a<b?-1:a>b?1:0;
const carOrder=(a,b)=>compare(String(a.id),String(b.id));
const inside=(s,x,y)=>x>=0&&y>=0&&x<s.width&&y<s.height;
const integer=Number.isInteger;
function assert(ok,message){if(!ok)throw new Error('Invalid level: '+message);}
function copyCar(car){return {...car};}
function copyBoat(boat){return boat?{...boat,loaded:boat.loaded.map(copyCar)}:null;}
function copyState(state){
 return {...state,cars:state.cars.map(copyCar),boats:state.boats.map(copyBoat),waiting:state.waiting.map(copyCar),next:[...state.next],departed:[...state.departed]};
}
function normalizeCar(c,i){return {...c,id:c.id??('car-'+i),dir:String(c.dir??'N').toUpperCase(),length:c.length??1};}
export function cells(car){
 const d=DIRS[car.dir]||DIRS.N;
 return Array.from({length:car.length??1},(_,i)=>({x:car.x-d[0]*i,y:car.y-d[1]*i}));
}
function occupancy(s,cars=s.cars){
 const map=new Map();
 for(const rock of s.rocks)map.set(cellKey(rock.x,rock.y),rock);
 for(const car of cars)for(const p of cells(car))map.set(cellKey(p.x,p.y),car);
 return map;
}
function isRock(v){return v?.kind==='rock';}
function validateLevelInner(level){
 assert(level&&integer(level.width)&&integer(level.height)&&level.width>=1&&level.height>=1&&level.width<=24&&level.height<=24,'board dimensions');
 assert(Array.isArray(level.cars)&&level.cars.length>0,'nonempty cars');
 const cars=level.cars.map(normalizeCar).sort(carOrder),rocks=(level.rocks??[]).map(r=>({x:r.x,y:r.y,kind:'rock'})),all=new Set(),ids=new Set(),counts=new Map();
 for(const rock of rocks){assert(integer(rock.x)&&integer(rock.y)&&inside(level,rock.x,rock.y),'obstacle outside board');let k=cellKey(rock.x,rock.y);assert(!all.has(k),'overlapping obstacles');all.add(k);}
 for(const c of cars){
  assert(['string','number'].includes(typeof c.id)&&(typeof c.id!=='number'||Number.isSafeInteger(c.id))&&!ids.has(c.id),'duplicate/invalid car id');ids.add(c.id);
  assert(typeof c.color==='string'&&c.color.length>0,'car color');
  assert(integer(c.length)&&c.length>=1&&c.length<=3&&directions.includes(c.dir)&&integer(c.x)&&integer(c.y),'car direction, length or anchor');
  for(const p of cells(c)){assert(inside(level,p.x,p.y),'car outside board: '+c.id);const k=cellKey(p.x,p.y);assert(!all.has(k),'overlap at '+k);all.add(k);}
  counts.set(c.color,(counts.get(c.color)||0)+1);
 }
 const schedule=level.ferries||level.schedules;
 assert(Array.isArray(schedule)&&schedule.length===2&&schedule.every(Array.isArray),'two ordered ferry schedules required');
 const ferries=schedule.map(slot=>slot.map(f=>{
  const capacity=f.capacity??f.cap;
  assert(typeof f.color==='string'&&f.color.length>0&&integer(capacity)&&capacity>=1&&capacity<=50,'invalid ferry color/capacity');
  counts.set(f.color,(counts.get(f.color)||0)-capacity);
  return {...f,color:f.color,capacity};
 }));
 assert([...counts.values()].every(n=>n===0),'finite manifest seats per color must exactly match cars');
 const cap=level.waitingCapacity??WAITING_CAPACITY;
 assert(integer(cap)&&cap>=0&&cap<=20,'invalid waiting capacity');
 return {cars,rocks,ferries,cap};
}
export function validateLevel(level){validateLevelInner(level);return true;}
function makeBoat(s,slot,index){let spec=s.ferries[slot][index];return spec?{id:`${slot}:${index}`,slot,scheduleIndex:index,color:spec.color,capacity:spec.capacity,loaded:[]}:null;}
export function initial(level){
 const v=validateLevelInner(level);
 const state={
  levelId:level.id??'',width:level.width,height:level.height,cars:v.cars,rocks:v.rocks,
  ferries:v.ferries,boats:[null,null],next:[0,0],departed:[0,0],
  waiting:[],waitingCapacity:v.cap,originalWaitingCapacity:v.cap,
  extraSlotUsed:false,shuffles:0,moves:0,bonus:0,delivered:0,totalCars:v.cars.length,status:'playing'
 };
 for(let i=0;i<2;i++){state.boats[i]=makeBoat(state,i,0);state.next[i]=state.boats[i]?1:0;}
 state.status=statusOf(state);return state;
}
function carById(s,id){return s.cars.find(c=>c.id===id);}
function component(s,id,map=occupancy(s)){
 const start=carById(s,id);if(!start)return [];
 const group=[],seen=new Set([id]),queue=[start];
 for(let i=0;i<queue.length;i++){
  const car=queue[i];group.push(car);
  for(const p of cells(car))for(const d of Object.values(DIRS)){
   const n=map.get(cellKey(p.x+d[0],p.y+d[1]));
   if(n&&!isRock(n)&&n.color===start.color&&!seen.has(n.id)){seen.add(n.id);queue.push(n);}
  }
 }
 return group.sort(carOrder);
}
export function getConvoy(s,id){return component(s,id).map(c=>c.id);}
function clearRay(s,car,map=occupancy(s)){
 if(!car)return false;
 const [dx,dy]=DIRS[car.dir];let x=car.x+dx,y=car.y+dy;
 for(;inside(s,x,y);x+=dx,y+=dy){const item=map.get(cellKey(x,y));if(item&&item.id!==car.id)return false;}
 return true;
}
export function hasClearRay(s,id){return clearRay(s,carById(s,id));}
function rayCells(s,lead){const [dx,dy]=DIRS[lead.dir],out=[];let x=lead.x,y=lead.y;
 while(inside(s,x,y)){out.push({x,y,dir:lead.dir});x+=dx;y+=dy;}
 // A long vehicle's entire footprint leaves the board before its dock turn.
 for(let i=0;i<(lead.length??1);i++){out.push({x,y,dir:lead.dir});x+=dx;y+=dy;}
 return out;
}
/**
 * Follower routes use only original component cells vacated by earlier
 * vehicles, plus that follower's own cells. Lead clears its own forward ray;
 * members advance nearest-first via a cardinal BFS to the lead's anchor.
 * Distinct groups and obstacles are never crossed. Long-vehicle tail cells
 * must fit behind their instantaneous heading; the first harbor uses singles.
 */
function lightweightOrder(lead,group){
 // All unit vehicles have a predecessor one Manhattan step nearer the
 // root. Sorting connected-graph distances guarantees the exact same
 // nearest-first order as the detailed vacant-cell routing.
 const at=new Map(group.map(c=>[cellKey(c.x,c.y),c])),distance=new Map([[lead.id,0]]),queue=[lead];
 for(let i=0;i<queue.length;i++)for(const d of Object.values(DIRS)){
  const q=at.get(cellKey(queue[i].x+d[0],queue[i].y+d[1]));
  if(q&&!distance.has(q.id)){distance.set(q.id,distance.get(queue[i].id)+1);queue.push(q);}
 }
 return group.slice().sort((a,b)=>distance.get(a.id)-distance.get(b.id)||carOrder(a,b));
}
function routing(s,lead,group){
 const groupCells=new Set(group.flatMap(c=>cells(c).map(p=>cellKey(p.x,p.y))));
 const left=new Map(group.map(c=>[c.id,c])),paths=[],ray=rayCells(s,lead);
 const occupied=occupancy(s);
 paths.push({id:lead.id,dir:lead.dir,cells:ray});
 for(const p of cells(lead))occupied.delete(cellKey(p.x,p.y));
 left.delete(lead.id);
 function pathOf(car){
  const origin={x:car.x,y:car.y,dir:car.dir},queue=[{...origin,parent:-1}],visited=new Set([cellKey(origin.x,origin.y)+':'+origin.dir]);
  const free=(x,y)=>{const k=cellKey(x,y),q=occupied.get(k);return groupCells.has(k)&&(!q||q.id===car.id);};
  function nextFits(x,y,dir){
   const [dx,dy]=DIRS[dir];for(let j=0;j<car.length;j++)if(!free(x-j*dx,y-j*dy))return false;
   return true;
  }
  for(let i=0;i<queue.length;i++){
   const p=queue[i];
   if(p.x===lead.x&&p.y===lead.y){
    // Validate the follower's body as it leaves via the lead ray, including a
    // possibly long tail during the first turn out of the selected root.
    if(car.length>1){
     let ok=true;const [dx,dy]=DIRS[lead.dir];
     for(let step=1;step<car.length&&ok;step++)for(let j=1;j<car.length;j++){
      const tx=p.x+dx*(step-j),ty=p.y+dy*(step-j);
      if(inside(s,tx,ty)&&step-j<0&&!free(tx,ty)){ok=false;break;}
     }
     if(!ok)continue;
    }
    const route=[];
    for(let k=i;k>=0;k=queue[k].parent){let a=queue[k];route.push({x:a.x,y:a.y,dir:a.dir});}
    route.reverse();return route.concat(ray.slice(1));
   }
   for(const dir of directions){const d=DIRS[dir],x=p.x+d[0],y=p.y+d[1],key=cellKey(x,y)+':'+dir;
    if(!visited.has(key)&&nextFits(x,y,dir)){visited.add(key);queue.push({x,y,dir,parent:i});}
   }
  }
  return null;
 }
 while(left.size){
  let candidate=null;
  for(const car of left.values()){
   const route=pathOf(car);
   if(route&&(!candidate||route.length<candidate.route.length||route.length===candidate.route.length&&carOrder(car,candidate.car)<0))candidate={car,route};
  }
  if(!candidate)return null;
  const {car,route}=candidate;
  paths.push({id:car.id,dir:car.dir,cells:route});
  for(const p of cells(car))occupied.delete(cellKey(p.x,p.y));left.delete(car.id);
 }
 return paths;
}
const matchingSlot=(s,color)=>s.boats.findIndex(b=>b&&b.color===color&&b.loaded.length<b.capacity);
function appendBoard(s,car,slot,events,from,waitingIndex){
 const b=s.boats[slot],index=b.loaded.length; b.loaded.push(car);
 const ref={type:'boat',slot,index,boatId:b.id};
 if(events)events.push({type:'board',id:car.id,car:copyCar(car),slot,index,boatId:b.id,from,...(waitingIndex!==undefined?{waitingIndex}:{})});
 return ref;
}
function settle(s,events){
 // A departure opens that timetable's next ferry; queued compatible cars
 // reboard oldest-first, automatically. Never skip a scheduled ship.
 let guard=0;
 while(++guard<=s.totalCars*3+s.ferries.length+10){
  const full=s.boats.findIndex(b=>b&&b.loaded.length===b.capacity);
  if(full>=0){
   const b=s.boats[full],convoy=b.loaded[0]?.convoy;
   const bonus=convoy!==undefined&&b.loaded.every(c=>c.convoy===convoy);
   if(bonus){s.bonus++;if(events)events.push({type:'bonus',slot:full,boatId:b.id,points:1});}
   s.delivered+=b.loaded.length;s.departed[full]++;
   if(events)events.push({type:'depart',slot:full,boatId:b.id,boat:copyBoat(b),bonus});
   const next=makeBoat(s,full,s.next[full]);s.boats[full]=next;if(next)s.next[full]++;
   if(events)events.push({type:'arrive',slot:full,boatId:next?.id??null,boat:copyBoat(next)});
   continue;
  }
  const i=s.waiting.findIndex(c=>matchingSlot(s,c.color)>=0);
  if(i<0)return;
  const [car]=s.waiting.splice(i,1),slot=matchingSlot(s,car.color); appendBoard(s,car,slot,events,'waiting',i);
 }
 throw Error('Ferry settlement invariant violated');
}
function reserve(s,ordered,withEvents){
 // Clone first; failure (including partial candidate departure or waiting)
 // never leaks into the caller's state, score, or animation events.
 const after=copyState(s),ids=new Set(ordered.map(c=>c.id));
 const token=(s.moves+1)+':'+ordered.map(c=>String(c.id)).sort().join('|');
 const events=withEvents?[]:null,destinations=new Map();
 after.cars=after.cars.filter(c=>!ids.has(c.id));
 after.moves++;settle(after,events);
 for(const c of ordered){
  const car={...c,convoy:token};
  const slot=matchingSlot(after,car.color);
  if(slot>=0)destinations.set(car.id,appendBoard(after,car,slot,events,'convoy'));
  else {
   const index=after.waiting.length;if(index>=after.waitingCapacity)return {ok:false,reason:'waiting-full'};
   after.waiting.push(car);destinations.set(car.id,{type:'waiting',index});
   if(events)events.push({type:'wait',id:car.id,car:copyCar(car),index});
  }
  settle(after,events);
 }
 return {ok:true,after,events:events||[],destinations};
}
function rawLegal(s){
 if(!s.cars.length)return [];
 const map=occupancy(s),seen=new Set(),out=[];
 for(const car of s.cars){
  if(seen.has(car.id))continue;
  const group=component(s,car.id,map);for(const mem of group)seen.add(mem.id);
  // Allocation depends on color and number, not which compatible group root
  // is tapped. Avoid making a copy for every candidate lead in the same group.
  if(!group.some(m=>clearRay(s,m,map)))continue;
  if(!reserve(s,group,false).ok)continue;
  for(const lead of group)if(clearRay(s,lead,map)){
   if(group.some(c=>c.length>1)&&!routing(s,lead,group))continue;
   out.push({id:lead.id,group:group.map(c=>c.id),size:group.length});break;
  }
 }
 return out;
}
function statusOf(s){
 if(!s.cars.length&&!s.waiting.length&&s.boats.every(b=>!b)&&s.delivered===s.totalCars)return 'won';
 return rawLegal(s).length?'playing':'lost';
}
export function getLegalMoves(s){return rawLegal(s);}
function failure(s,id,reason,group=[]){return {ok:false,id,reason,group,paths:[],events:[],after:s};}
export function preview(s,id,{detail=true}={}){
 const lead=carById(s,id);if(!lead)return failure(s,id,'unknown-car');
 const map=occupancy(s),group=component(s,id,map),ids=group.map(c=>c.id);
 if(!clearRay(s,lead,map))return failure(s,id,'blocked-ray',ids);
 const routes=detail||group.some(c=>c.length>1)?routing(s,lead,group):null;
 if(!routes&&(detail||group.some(c=>c.length>1)))return failure(s,id,'route-blocked',ids);
 const byId=new Map(group.map(c=>[c.id,c]));
 const ordered=routes?routes.map(r=>byId.get(r.id)):lightweightOrder(lead,group);
 const result=reserve(s,ordered,detail);if(!result.ok)return failure(s,id,result.reason,ids);
 const paths=routes&&detail?routes.map(p=>({...p,destination:result.destinations.get(p.id)})):[];
 result.after.status=statusOf(result.after);
 return {ok:true,id,reason:null,group:ordered.map(c=>c.id),size:ordered.length,paths,after:result.after,events:result.events,bonus:result.after.bonus-s.bonus};
}
export function move(s,id,options){return preview(s,id,options);}
/** Solver key: score does not alter legality; order and boat fill counts do. */
export function key(s){
 return JSON.stringify([s.cars.map(c=>[c.id,c.color,c.x,c.y,c.dir,c.length]).sort((a,b)=>compare(String(a[0]),String(b[0]))),
  s.boats.map(b=>b?[b.id,b.loaded.length]:null),s.next,s.waiting.map(c=>c.color),s.waitingCapacity]);
}
/** Returns a witnessed deterministic solution or null; no optimistic timeout. */
export function solve(s,{maxNodes=30000}={}){
 const seen=new Set();let nodes=0,exhausted=false;
 function visit(z){
  if(z.status==='won')return [];
  if(z.status==='lost')return null;
  if(++nodes>maxNodes){exhausted=true;return null;}
  const k=key(z);if(seen.has(k))return null;seen.add(k);
  const candidates=[];
  for(const x of rawLegal(z)){const r=preview(z,x.id,{detail:false});if(r.ok)candidates.push(r);}
  candidates.sort((a,b)=>compare(a.after.waiting.length,b.after.waiting.length)||compare(b.after.delivered,a.after.delivered)||compare(b.group.length,a.group.length)||compare(String(a.id),String(b.id)));
  for(const r of candidates){const route=visit(r.after);if(route!==null)return [r.id,...route];if(exhausted)break;}
  return null;
 }
 const path=visit(s);return {solved:path!==null,path,steps:path,nodes,exhausted};
}
function rand(seed){
 let x=(Number(seed)>>>0)||0x7f4a7c15;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
}
function mixed(array,r){const out=array.slice();for(let i=out.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
/** Construct a color assignment in parking-cell release order against
 * the public ferry schedule. Nothing moves outside its existing compatible
 * parking footprint. A same-color component may combine several planned
 * releases; independent witness testing is still mandatory. */
function guidedLayout(s,r){
 const open=s.cars.slice(),order=[];
 while(open.length){
  const map=occupancy(s,open),choices=open.filter(c=>clearRay(s,c,map));
  if(!choices.length)return null;
  const slot=choices[Math.floor(r()*choices.length)];order.push(slot);
  open.splice(open.findIndex(c=>c.id===slot.id),1);
 }
 const market=s.cars.slice(),sim=copyState(s),answer=[];
 settle(sim,null);
 for(const where of order){
  const options=market.filter(c=>c.length===where.length&&matchingSlot(sim,c.color)>=0);
  if(!options.length)return null;
  // Completing an earlier boat expands available colors. Mix ties by seeded
  // choice, without altering cars, ferry order, capacity or waiting count.
  const colors=[...new Set(options.map(c=>c.color))];
  const color=colors[Math.floor(r()*colors.length)],same=options.filter(c=>c.color===color),c=same[Math.floor(r()*same.length)],slot=matchingSlot(sim,color);
  answer.push({...c,x:where.x,y:where.y,dir:where.dir});
  market.splice(market.findIndex(q=>q.id===c.id),1);
  appendBoard(sim,{...c,convoy:'shuffle-spec'},slot,null,'convoy');
  settle(sim,null);
 }
 return answer.sort(carOrder);
}
function localLayout(s,r,strength){
 const list=s.cars.map(copyCar),pairs=[];
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)
  if(list[i].color!==list[j].color&&list[i].length===list[j].length)pairs.push([i,j]);
 if(!pairs.length)return null;
 for(let i=0;i<strength;i++){
  const [a,b]=pairs[Math.floor(r()*pairs.length)],u=list[a],v=list[b],p={x:u.x,y:u.y,dir:u.dir};
  Object.assign(u,{x:v.x,y:v.y,dir:v.dir});Object.assign(v,p);
 }
 return list.sort(carOrder);
}
/** Pure fair shuffle: preserve manifest, orientations of parking slots and
 * the complete non-board state. Accept only a NEW layout with a witnessed win.
 * The deterministic total node budget keeps an unsuccessful search bounded.
 */
export function shuffle(s,seed=(s.moves+1)*7919+s.shuffles*104729,{attempts=36,maxNodes=1100}={}){
 if(s.status==='won'||s.cars.length<2)return failure(s,null,'terminal');
 const original=key(s),r=rand(seed),byLength=new Map();let remaining=maxNodes;
 for(const c of s.cars){if(!byLength.has(c.length))byLength.set(c.length,[]);byLength.get(c.length).push(c);}
 for(let i=0;i<attempts&&remaining>0;i++){
  const after=copyState(s);let list=i%3===0?guidedLayout(s,r):i%3===1?localLayout(s,r,i<12?3:1):null;
  if(!list&&i%3===0)list=localLayout(s,r,2);
  if(!list){
   list=[];
   for(const group of byLength.values()){
    const destinations=mixed(group,r);
    for(let j=0;j<group.length;j++){let target=destinations[j];list.push({...group[j],x:target.x,y:target.y,dir:target.dir});}
   }
   list.sort(carOrder);
  }
  after.cars=list;if(key(after)===original)continue;
  // Merely swapping two visually identical car IDs is not a useful shuffle.
  if(after.cars.every(c=>s.cars.some(q=>q.color===c.color&&q.length===c.length&&q.x===c.x&&q.y===c.y&&q.dir===c.dir)))continue;
  after.status=statusOf(after);if(after.status==='lost')continue;
  const solution=solve(after,{maxNodes:Math.min(remaining,180)});
  remaining-=Math.max(1,solution.nodes);
  if(!solution.solved)continue;
  after.shuffles++;
  return {ok:true,id:null,group:[],paths:[],events:[{type:'shuffle',seed}],after,solution:solution.path};
 }
 return failure(s,null,'no-solvable-shuffle');
}
export function extraSlot(s){
 if(s.status==='won')return failure(s,null,'terminal');
 if(s.extraSlotUsed)return failure(s,null,'already-used');
 const after=copyState(s);after.waitingCapacity++;after.extraSlotUsed=true;after.status=statusOf(after);
 if(s.status==='lost'&&after.status==='lost')return failure(s,null,'no-extra-slot-benefit');
 return {ok:true,id:null,group:[],paths:[],events:[{type:'extraSlot',capacity:after.waitingCapacity}],after};
}
export function undo(history){const states=history.slice();const state=states.pop()??null;return {state,history:states};}
// Easily discoverable aliases. State remains owned by the UI/history.
export const create=initial,legalMoves=getLegalMoves,apply=move,addWaitingSlot=extraSlot,stateKey=key;
