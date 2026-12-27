/** Dockside Jam: the authored reference world is never replaced with a sprite.
 * Rules commit atomically; this independent harbour clock consumes the rule
 * events in order. The plan map describes the END of the reservation queue,
 * never an object's current/displayed position. */
import {createWorld} from './three-world.mjs';
import {gridPoint,waitPoint,planDrive} from './three-paths.mjs';
import {preview} from './rework-core.mjs';

const clamp=(a,b=0,c=1)=>Math.max(b,Math.min(c,a));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const DIR={N:0,W:Math.PI/2,S:Math.PI,E:-Math.PI/2};
const mono=(key,n)=>key+'#'+n;
// The core already excludes blocked cells. This second check samples traffic
// headway at 60 Hz on the actual curved paths: padded OBBs, not grid IDs.
function clearance(a,b){
 const pos=q=>[q.x??q.p.x,q.z??q.p.z], [ax,az]=pos(a),[bx,bz]=pos(b);
 const axes=y=>[[Math.cos(y),-Math.sin(y)],[Math.sin(y),Math.cos(y)]],A=axes(a.yaw),B=axes(b.yaw);
 const rad=(ab,x,z)=>.258*Math.abs(x*ab[0][0]+z*ab[0][1])+.547*Math.abs(x*ab[1][0]+z*ab[1][1]);
 let sep=-Infinity;for(const [x,z] of [...A,...B])sep=Math.max(sep,Math.abs((ax-bx)*x+(az-bz)*z)-rad(A,x,z)-rad(B,x,z));return sep;
}
function convoyStart(jobs,drive,limit,notBefore){
 const prev=jobs.at(-1),T=drive.duration??drive.T;
 if(!prev)return limit;
 // Shorter trips still berth AFTER their leader; ships never leave early.
 for(let start=Math.max(notBefore,prev.start+.56,prev.end+.10-T);start<limit-.02;start+=.12){
  let ok=true;for(const j of jobs){if(j.end<=start)continue;
   for(let t=start;t<Math.min(start+T,j.end);t+=1/60){
    if(clearance(drive.pose(t-start),j.drive.pose(t-j.start))<.012){ok=false;break}
   }if(!ok)break;
  }if(ok)return start;
 }return limit;
}
export class HarborScene {
 constructor(canvas){
  this.canvas=canvas;this.clock=0;this.last=null;this.yieldJobs=[];this.jobs=[];this.boatJobs=[];this.arrivals=new Map();
  this.cars=new Map();this.ferries=new Map();this.plan=new Map();this.boatPlan=[null,null];
  this.events=[];this.tail=this.roadTail=this.seaTail=0;this.berthReady=new Map();this.lastUse=new Map();this.visualDelivered=0;this.visualBonuses=0;this.reduced=false;this.reach=[];this.select=[];
  this.ready=createWorld(canvas).then(world=>{
   this.world=world;const T=world.THREE;this.ray=new T.Raycaster();this.pointer=new T.Vector2();
   this.createGuides();this.resize();if(import.meta.env.VITE_REVIEW_QA==='1')window.__harborScene=this;
   return this;
  });
 }
 get busy(){return this.events.length>0||this.clock+1e-6<this.tail}
 emit(name){this.onSound?.(name)}
 progress(carId){this.onProgress?.({delivered:this.visualDelivered,bonuses:this.visualBonuses,carId})}
 resize(){
  const r=this.canvas.getBoundingClientRect();this.width=Math.max(1,Math.round(r.width));this.height=Math.max(1,Math.round(r.height));
  this.dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(2450000/(this.width*this.height)));this.world?.resize(this.width,this.height,this.dpr);
 }
 // Reference click ring and painted route dots. Two instanced draws for all
 // discs; the reference’s blue/white materials deliberately bypass tonemapping.
 createGuides(){
  const w=this.world,T=w.THREE,mk=(r,col,ord)=>{const a=new T.InstancedMesh(new T.CircleGeometry(r,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:col,toneMapped:false,transparent:true,depthWrite:false}),64);a.renderOrder=ord;a.frustumCulled=false;a.count=0;w.scene.add(a);return a};
  this.dots=[mk(.062,0xffffff,5),mk(.044,0x1766ea,6)];this.dotMatrix=new T.Matrix4();this.ring=new T.Mesh(new T.RingGeometry(.88,1,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,depthWrite:false}));
  this.ring.renderOrder=7;this.ring.visible=false;w.scene.add(this.ring);
 }
 updateGuides(t){
  const w=this.world,ring=this.ring;ring.visible=false;
  const j=this.jobs.find(j=>j.start<t+.18&&j.end>t);
  if(!j||this.reduced||!j.drive.curve){for(const a of this.dots)a.count=0;return;}
  if(!j.dots){j.dots=[];for(let d=.72;d<j.drive.len;d+=.235){const p=j.drive.curve.getPointAt(d/j.drive.len);if(p.z<=w.EDGE+.12||j.dots.length===64)break;j.dots.push({d,p});}}
  const u=t-j.start,gone=u<0?0:clamp(u/(j.end-j.start))*j.drive.len+.52;
  let n=0;for(const {d,p} of j.dots){if(d<=gone)continue;
   for(let i=0;i<2;i++){this.dotMatrix.makeTranslation(p.x,.012+i*.002,p.z);this.dots[i].setMatrixAt(n,this.dotMatrix)}n++;
  }
  for(const a of this.dots){a.count=n;a.instanceMatrix.needsUpdate=true}
  if(u>=-.18&&u<.22){const k=(u+.18)/.4;ring.visible=true;ring.position.set(j.c.position.x,.39,j.c.position.z);ring.scale.setScalar(.18+.5*k);ring.material.opacity=.8*(1-k);}
 }
 setReducedMotion(on){this.reduced=!!on}
 setReachable(ids){
  if(this._arrowsFor===this.state)return;this._arrowsFor=this.state;this.reach=ids||[];
  const valid=new Set(this.reach);for(const [id,c] of this.cars){const a=this.state?.cars.find(a=>a.id===id);
   let aligned=false;if(valid.has(id)&&a){const q=preview(this.state,[id]).paths?.[id];if(q?.length>1)aligned=Math.abs(wrap(c.rotation.y-Math.atan2(q[0].x-q[1].x,q[0].y-q[1].y)))<.02;}
   this.world.setHeadingArrow?.(c,aligned);
  }
 }
 highlight(ids){this.select=Array.isArray(ids)?ids:ids==null?[]:[ids];for(const [id,c] of this.cars)c.glow.visible=this.select.includes(id)&&c.userData.status==='parked';}
 car(id,color){
  let c=this.cars.get(id);if(!c){c=this.world.car(color);c.userData.id=id;this.cars.set(id,c)}
  this.world.scene.add(c);c.userData.status='parked';c.userData.boatKey=null;c.position.set(0,0,0);c.rotation.set(0,0,0);c.tilt.rotation.set(0,0,0);c.glow.visible=false;c.visible=true;this.world.setHeadingArrow?.(c,false);return c;
 }
 ferry(b){
  if(b.capacity>4)throw Error('The physical deck has only four berths.');
  let f=this.ferries.get(b.key);if(!f){f=this.world.ferry(b.color);this.ferries.set(b.key,f)}
  f.position.copy(b.dock?this.world.B:this.world.A);f.rotation.set(0,0,0);
  this.world.setCapacity?.(f,b.capacity);Object.assign(f.userData,{id:b.key,dock:b.dock,capacity:b.capacity,fold:0,status:'moored',load:0,depth:0});f.visible=true;
  f.swim.position.y=0;f.swim.rotation.set(0,0,0);f.foam.material.uniforms.wake.value=0;f.foam.material.uniforms.lag.value=0;this.world.lift(f,0);return f;
 }
 board(c,f,slot){f.swim.add(c);c.position.copy(this.world.SLOTS[slot]);c.rotation.set(0,0,0);c.tilt.rotation.set(0,0,0);c.glow.visible=false;c.userData.status='aboard';c.userData.boatKey=f.userData.id}
 seat(dock,slot){const a=dock?this.world.B:this.world.A,s=this.world.SLOTS[slot];return {x:a.x+s.x,z:a.z+s.z,yaw:0}}
 setState(s){
  const w=this.world;this.yieldJobs=[];this.jobs=[];this.boatJobs=[];this.events=[];this.arrivals=new Map();this.tail=this.roadTail=this.seaTail=this.clock;this.berthReady.clear();this.lastUse.clear();this.plan.clear();this.select=[];this.reach=[];this.state=s;
  for(const c of this.cars.values()){w.scene.add(c);c.visible=false;c.glow.visible=false;c.userData.status='inactive'}
  for(const f of this.ferries.values()){f.visible=false;f.userData.status='inactive'}
  this.boatPlan=s.boats.map(b=>b?.key??null);
  for(const b of s.boats){if(!b)continue;const f=this.ferry(b);f.userData.load=b.loaded;f.userData.depth=b.loaded;
   for(let slot=0;slot<b.loaded;slot++){const id=mono('restored-'+b.key,slot),c=this.car(id,b.color);this.board(c,f,slot);
    this.plan.set(id,{...this.seat(b.dock,slot),type:'boat',boatKey:b.key,slot,dock:b.dock})}}
  for(const a of s.cars){
   const c=this.car(a.id,a.color),p=gridPoint(w,a.x,a.y),q=preview(s,[a.id]).paths?.[a.id];
   let yaw=DIR[a.dir]??0;if(q?.length>1)yaw=Math.atan2(q[0].x-q[1].x,q[0].y-q[1].y);
   c.position.copy(p);c.rotation.y=yaw;this.world.setHeadingArrow?.(c,!!q?.length);this.plan.set(a.id,{type:'grid',x:p.x,z:p.z,yaw});
  }
  for(const [slot,a] of s.waiting.entries()){const c=this.car(a.id,a.color),p=waitPoint(w,slot);c.position.copy(p);c.userData.status='waiting';this.plan.set(a.id,{type:'wait',slot,x:p.x,z:p.z,yaw:0})}
  this.visualDelivered=s.delivered;this.visualBonuses=s.bonuses;this.progress();this.advance(0,true);
 }
 setBoard(s){this.setState(s)}
 pointForCar(id){const c=this.cars.get(id);if(!c?.visible||!this.state?.cars.some(a=>a.id===id))return null;
  const w=this.world,rect=this.canvas.getBoundingClientRect();c.updateWorldMatrix(true,false);const p=c.localToWorld(new w.THREE.Vector3(0,.15,0)).project(w.camera);
  return {x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2};
 }
 pick(x,y){
  if(!this.state)return null;const rect=this.canvas.getBoundingClientRect(),rx=(x-rect.left)/rect.width,ry=(y-rect.top)/rect.height;if(rx<0||ry<0||rx>1||ry>1)return null;
  this.ray.setFromCamera(this.pointer.set(2*rx-1,1-2*ry),this.world.camera);
  const hits=this.ray.intersectObjects(this.state.cars.map(a=>this.cars.get(a.id)?.tilt.children[0]).filter(Boolean),false);
  if(hits[0])return hits[0].object.parent.parent.userData.id;
  // Expand the actual chassis hit target for a finger; never dispatch a car on the quay.
  let id=null,best=Math.min(24,rect.width*.053);
  for(const c of this.state.cars){const p=this.pointForCar(c.id);if(!p)continue;const d=Math.hypot(p.x-x,p.y-y);if(d<best){best=d;id=c.id}}
  return id;
 }
 schedule(at,fn){this.events.push({at,fn})}
 voyage(key,dock,out,cursor,shunt=false){
  const w=this.world,f=this.ferries.get(key),route=w.OUT[dock],trip=route[1],fold=.66;
  // One shared water channel; every sailing reservation also respects the
  // final physical landing at THIS ship. The quay itself remains drivable.
  const start=Math.max(cursor,this.seaTail,this.lastUse.get(key)||0,this.berthReady.get(key)||0),end=start+trip+fold+.12,j={key,b:f,kind:out?'depart':'arrive',start,end,route,dock,fold,trip,shunt};this.boatJobs.push(j);
  this.schedule(start,()=>{f.visible=true;f.userData.status=out?'departing':'arriving';if(out)this.emit('depart');else this.emit('splash')});
  this.schedule(end,()=>{f.userData.status=out?'offstage':'moored';f.visible=!out;f.foam.material.uniforms.wake.value=0;f.foam.material.uniforms.lag.value=0;
   if(!out){f.position.copy(dock?w.B:w.A);f.rotation.y=0;this.world.lift(f,0);f.userData.fold=0}else f.userData.fold=1;});
  this.seaTail=end+.02;
  if(!out){this.arrivals.set(key,j);this.berthReady.set(key,this.seaTail)}return this.seaTail;
 }
 animate(r){
  if(!r?.ok)return false;
  // No logical click is consumed if a physical trajectory could not be
  // reserved. Leave every already moving car, vessel, and pending award alone.
  const snapshot={plan:new Map(this.plan),boatPlan:[...this.boatPlan],arrivals:new Map(this.arrivals),
   berthReady:new Map(this.berthReady),lastUse:new Map(this.lastUse),roadTail:this.roadTail,seaTail:this.seaTail,tail:this.tail};
  const lengths=[this.events,this.jobs,this.boatJobs,this.yieldJobs].map(a=>a.length);
  try{this.scheduleMove(r);return true}catch(error){
   Object.assign(this,snapshot);[this.events,this.jobs,this.boatJobs,this.yieldJobs].forEach((a,i)=>a.length=lengths[i]);
   this.lastPlanningError=String(error?.message||error);
   return false;
  }
 }
 scheduleMove(r){
  const w=this.world;let t=Math.max(this.clock+.025,this.roadTail),shunted=null,lastBoardAt=t,convoy=[];
  const westOut=(at=this.clock+.02)=>{if(this.boatPlan[0]&&!shunted){shunted=this.boatPlan[0];this.voyage(shunted,0,true,at,true)}};
  const restore=()=>{if(shunted){this.voyage(shunted,0,false,this.clock+.02,true);shunted=null}};
  for(const e of r.events){
   if(e.type==='bonus'){this.schedule(lastBoardAt,()=>{this.visualBonuses++;this.progress()});continue}
   if(e.type==='depart'){
    convoy=[];if(e.dock===1)westOut(Math.max(this.clock+.02,this.lastUse.get(e.boatKey)||0));else restore();
    this.voyage(e.boatKey,e.dock,true,this.clock+.025);this.boatPlan[e.dock]=null;
    for(const [id,q] of this.plan)if(q.boatKey===e.boatKey)this.plan.delete(id);
    continue;
   }
   if(e.type==='arrive'){
    convoy=[];if(e.dock===1)westOut();else restore();
    const f=this.ferry(e.boat);f.visible=false;f.userData.status='offstage';this.boatPlan[e.dock]=e.boat.key;
    this.voyage(e.boat.key,e.dock,false,this.clock+.025);continue;
   }
   if(e.type!=='board'&&e.type!=='wait')continue;
   restore();
   const c=this.cars.get(e.id),from=this.plan.get(e.id);if(!c||!from)throw Error('Missing physical ticket for '+e.id);
   const aboard=e.type==='board';let slot=e.slot;
   if(!aboard){const occupied=new Set([...this.plan.values()].filter(q=>q.type==='wait').map(q=>q.slot));if(occupied.has(slot))slot=Array.from({length:5},(_,i)=>i).find(i=>!occupied.has(i));}
   let dest=aboard?{type:'boat',slot,dock:e.dock}:{type:'wait',slot};
   const obstacles=[...this.plan].filter(([id,q])=>id!==e.id&&(q.type!=='boat'||(aboard&&q.boatKey===e.boatKey))).map(([id,q])=>({...q,id}));
   const path=from.type==='grid'?r.paths[e.id]:[];
   let drive,error;
   try{drive=planDrive(w,{from,path,dest,obstacles})}catch(e){error=e}
   if(!aboard&&(!drive||drive.verified===false)){
    // Tickets preserve order, not a particular painted bay. Prefer an equally
    // valid empty bay over an uncertified squeeze.
    for(let i=0;i<5;i++){if(i===slot||obstacles.some(o=>o.type==='wait'&&o.slot===i))continue;
     let trial;try{trial=planDrive(w,{from,path,dest:{type:'wait',slot:i},obstacles})}catch(e){error=e;continue}
     if(trial&&trial.verified!==false){drive=trial;dest={type:'wait',slot:i};slot=i;break;}
    }
   }
   if(!drive||drive.verified===false)throw error||Error('No certified quay lane for '+e.id);
   const duration=drive.duration??drive.T;
   if(!Number.isFinite(duration)||duration<=0)throw Error('No physical route for '+e.id);
   if(from.type!=='grid')convoy=[];
   const ready=aboard?(this.berthReady.get(e.boatKey)||0):0;t=Math.max(t,ready);
   const yields=drive.yields||[],yieldTime=.63;
   if(yields.length){convoy=[];for(const y of yields)this.reserveYield(y,t,yieldTime,false);t+=yieldTime+.06;}
   const f=aboard?this.ferries.get(e.boatKey):null,start=from.type==='grid'?convoyStart(convoy,drive,t,ready):t,end=start+duration,j={start,end,drive,c,f,slot,id:e.id,dest:e.type,from:from.type};
   this.jobs.push(j);if(from.type==='grid')convoy.push(j);this.schedule(start,()=>{c.userData.status='driving';this.world.setHeadingArrow?.(c,false);c.glow.visible=false;if(from.type==='wait')this.emit('car')});
   this.schedule(end,()=>{
    if(aboard){this.board(c,f,slot);f.userData.load++;this.visualDelivered++;this.emit('latch');this.progress(e.id)}
    else {const p=drive.pose(duration);c.position.set(p.x??p.p.x,0,p.z??p.p.z);c.rotation.y=p.yaw;c.tilt.rotation.set(0,0,0);c.userData.status='waiting';this.emit('dock')}
   });
   if(aboard){lastBoardAt=end;this.lastUse.set(e.boatKey,end+.12);this.plan.set(e.id,{...this.seat(e.dock,slot),type:'boat',boatKey:e.boatKey,dock:e.dock,slot})}
   else{const p=drive.pose(duration);this.plan.set(e.id,{type:'wait',slot,x:p.x??p.p.x,z:p.z??p.p.z,yaw:p.yaw})}
   t=end+.08;
   if(yields.length){for(const y of yields)this.reserveYield(y,t,yieldTime,true);t+=yieldTime+.06;convoy=[];}
  }
  restore();this.roadTail=t;this.tail=Math.max(t,this.seaTail);this.state=r.after;this.events.sort((a,b)=>a.at-b.at);this.select=[];
 }
 reserveYield(y,start,dur,reverse){
  const c=this.cars.get(y.id);if(!c)throw Error('Missing waiting bay '+y.id);
  const a=reverse?y.to:y.from,b=reverse?y.from:y.to;
  this.yieldJobs.push({c,a,b,start,end:start+dur});
  this.schedule(start,()=>{c.userData.status='yielding'});this.schedule(start+dur,()=>{c.position.set(b.x,0,b.z);c.rotation.y=b.yaw;c.userData.status='waiting';c.tilt.rotation.set(0,0,0)});
 }
 advance(dt,render=true){
  if(!this.world||!this.state)return;
  const w=this.world,t=(this.clock+=Math.max(0,dt));
  while(this.events.length&&this.events[0].at<=t)this.events.shift().fn();
  for(const [key,f] of this.ferries){if(!f.visible)continue;const i=f.userData.dock*2+Number(key.split(':')[1]);
   const d=f.userData;d.depth+=(d.load-d.depth)*(1-Math.exp(-dt*5.5));const wave=this.reduced?.25:1;
   f.swim.position.y=Math.sin(t*1.5+i*2)*.008*wave-.012*d.depth;f.swim.rotation.set(Math.sin(t*.9+i*1.7)*.003*wave,0,Math.sin(t*1.1+i)*.006*wave);
   f.foam.material.uniforms.t.value=t+i*5;if(d.status==='moored')w.lift(f,0);
  }
  for(const j of this.boatJobs){
   if(t<j.start||t>=j.end)continue;const f=j.b,d=t-j.start,out=j.kind==='depart';
   const fraction=out?clamp((d-j.fold)/j.trip):clamp(1-d/j.trip);
   w.sail(f,j.route,0,fraction*j.trip);const fold=out?smooth(d/j.fold):1-smooth((d-j.trip)/j.fold);w.lift(f,fold);f.userData.fold=fold;f.visible=true;
   if(!out){f.foam.material.uniforms.wake.value=.5*fraction;f.foam.material.uniforms.lag.value=0}
  }
  for(const j of this.yieldJobs){if(t<j.start||t>=j.end)continue;const k=smooth((t-j.start)/(j.end-j.start));
   j.c.position.set(j.a.x+(j.b.x-j.a.x)*k,0,j.a.z+(j.b.z-j.a.z)*k);j.c.rotation.y=j.a.yaw+wrap(j.b.yaw-j.a.yaw)*k;
  }this.yieldJobs=this.yieldJobs.filter(j=>j.end>t);
  for(const j of this.jobs){
   if(t<j.start||t>=j.end)continue;const c=j.c,u=t-j.start,dur=j.end-j.start,o=j.drive.pose(u),f=j.f;
   const a=o.a??o.p,b=o.b??o.p,ya=f?w.height(a.z,f):0,yb=f?w.height(b.z,f):0;c.position.set(o.x??o.p.x,(ya+yb)/2,o.z??o.p.z);c.rotation.set(0,o.yaw,0);
   const acc=o.acc??(smooth(u/.18)*(1-smooth((u-.2)/.5))-smooth((u-dur+.5)/.3)*(1-smooth((u-dur+.15)/.15)));
   const turn=o.turn??(wrap(j.drive.pose(Math.min(dur,u+.08)).yaw-o.yaw)/.08);
   c.tilt.rotation.set(Math.asin(clamp((ya-yb)/.58,-.4,.4))+(this.reduced?0:acc*.045),0,this.reduced?0:clamp(turn*.028,-.07,.07));
  }
  this.jobs=this.jobs.filter(j=>j.end>t);this.boatJobs=this.boatJobs.filter(j=>j.end>t);for(const [k,j] of this.arrivals)if(j.end<=t)this.arrivals.delete(k);
  if(render){this.updateGuides(t);w.render(t)}else w.scene.updateMatrixWorld(true);
 }
 frame(ms){const dt=this.last===null?0:clamp((ms-this.last)*.001,0,.12);this.last=ms;this.advance(dt,true)}
 audit(){
  const w=this.world,T=w.THREE;if(import.meta.env.VITE_REVIEW_QA!=='1')return undefined;
  w.scene.updateMatrixWorld(true);const pose=(o,id)=>{let v=o;while(v){if(!v.visible)return null;v=v.parent}
   const p=o.getWorldPosition(new T.Vector3()),q=o.getWorldQuaternion(new T.Quaternion()),k=o.getWorldScale(new T.Vector3()),yaw=new T.Euler().setFromQuaternion(q,'YXZ').y;
   return {id,x:p.x,y:p.y,z:p.z,yaw,scale:[k.x,k.y,k.z],status:o.userData.status};};
  const cars=[...this.cars].map(([id,c])=>{const p=pose(c,id);return p&&{...p,boatKey:c.userData.boatKey}}).filter(Boolean);
  const ferries=[...this.ferries].map(([id,f])=>{const p=pose(f,id);return p&&{...p,dock:f.userData.dock,load:f.userData.load,fold:f.userData.fold,ramp:pose(f.ramp,id)}}).filter(Boolean);
  return {clock:this.clock,busy:this.busy,delivered:this.visualDelivered,bonuses:this.visualBonuses,cars,ferries};
 }
}
