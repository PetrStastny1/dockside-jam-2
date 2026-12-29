/** Dockside Jam: the authored reference world is never replaced with a sprite.
 * Rules commit atomically; this independent harbour clock consumes the rule
 * events in order. The plan map describes the END of the reservation queue,
 * never an object's current/displayed position. */
import {canLift} from './three-tow-policy.mjs';
import {ruleBlock} from './rework-core.mjs';
import {createWorld} from './three-world.mjs';
import {gridPoint,waitPoint,planDrive} from './forward-paths046.mjs';
import {usesForwardBays,openWaitingSlots,chooseWaitingSlot,restoreWaitingSlots} from './waiting-slots.mjs';
import {scheduleVoyage045,renderVoyage045,apronIntervals044} from './voyage044.mjs';
import {reserveDrive044} from './traffic044.mjs';
import {ruleRoofMarks} from './quay-rule-art.mjs';
import {wayTo} from './way-out.mjs';
import {drawChain,drawWay,drawDispatchLesson,updateDispatchSigns,ruleLessonAt,firstLessonCar} from './quay-rule-guides.mjs';


const clamp=(a,b=0,c=1)=>Math.max(b,Math.min(c,a));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const RAMP_OPEN=.72;
const DIR={N:0,W:Math.PI/2,S:Math.PI,E:-Math.PI/2};
const AHEAD={N:[0,-1],W:[-1,0],S:[0,1],E:[1,0]};
/** Is the very next square taken? Then the arrow has to lie on top, or that car would cover it. */
const carAhead=(s,a)=>s.cars.some(b=>b.x===a.x+AHEAD[a.dir][0]&&b.y===a.y+AHEAD[a.dir][1]);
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
 constructor(canvas,{harbour='home'}={}){
  this.canvas=canvas;this.clock=0;this.last=null;this.yieldJobs=[];this.jobs=[];this.boatJobs=[];this.arrivals=new Map();
  this.cars=new Map();this.ferries=new Map();this.plan=new Map();this.boatPlan=[null,null];
  this.events=[];this.roadBarrier=0;this.tail=this.roadTail=this.seaTail=0;this.berthReady=new Map();this.lastUse=new Map();this.visualDelivered=0;this.visualBonuses=0;this.reduced=false;this.reach=[];this.select=[];
  this.ready=createWorld(canvas,{harbour}).then(world=>{
   this.world=world;const T=world.THREE;this.ray=new T.Raycaster();this.pointer=new T.Vector2();
   this.createGuides();this.resize();if(import.meta.env.VITE_REVIEW_QA==='1')window.__harborScene=this;
   return this;
  });
 }
 /** Another harbour behind the same quay. Resolves when its painting is on screen. */
 async setHarbour(id){if(!this.world)return false;if(this.world.shows(id))return true;const shown=await this.world.setHarbour(id).catch(()=>false);if(shown)this.setCapacity(this.state?.waitingCapacity);return shown}
 preloadHarbour(id){return this.world?.preloadHarbour(id)}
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
  this.demoToken=new T.Sprite();this.demoToken.name='quay-teaching-token';this.demoToken.renderOrder=12;this.demoToken.visible=false;this.demoDots=Array.from({length:11},()=>{const d=new T.Sprite();d.renderOrder=11;d.visible=false;w.scene.add(d);return d});this.demoA=new T.Vector3();this.demoB=new T.Vector3();w.scene.add(this.demoToken);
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
 setCapacity(n){
  if(!this.world||!Number.isInteger(n))return;
  const w=this.world,T=w.THREE;if(!this.closedBays){this.closedBays=[];const m=new T.MeshBasicMaterial({color:0xfbdeaa,transparent:true,opacity:.82,depthWrite:false,toneMapped:false}),g=new T.PlaneGeometry(.062,.50).rotateX(-Math.PI/2);
   for(let i=0;i<5;i++){const o=new T.Group();for(const a of [-.7,.7]){const u=new T.Mesh(this.closedRimG??=new T.PlaneGeometry(.104,.542).rotateX(-Math.PI/2),this.closedRimM??=new T.MeshBasicMaterial({color:0x1d2630,transparent:true,opacity:.5,depthWrite:false,toneMapped:false}));u.rotation.y=a;u.position.y=-.002;u.renderOrder=4;u.name='rim';o.add(u);const r=new T.Mesh(g,m);r.rotation.y=a;r.renderOrder=5;o.add(r)}const p=waitPoint(w,i);o.position.set(p.x,.014,p.z);w.scene.add(o);this.closedBays.push(o);}
  }
  const open=new Set(usesForwardBays(this.state)?openWaitingSlots({...this.state,waitingCapacity:n},new Map([...this.plan].filter(([,q])=>q.type==='wait').map(([id,q])=>[id,q.slot]))):Array.from({length:n},(_,i)=>i));
  for(const [i,o] of this.closedBays.entries()){o.visible=!open.has(i);for(const r of o.children)if(r.name==='rim')r.visible=w.harbour!=='home'}
 }
 canTow(s,id){return canLift(s,id)&&(!s.rules?.length||!ruleBlock(s,id))}
 setReducedMotion(on){this.reduced=!!on}
 setReachable(ids){
  this.reach=ids||[];
  // Paint belongs to the parked car, not to the result of a path search.
  for(const [id,c] of this.cars){const a=c.userData.status==='parked'&&this.state?.cars.find(v=>v.id===id);this.world.setHeadingArrow?.(c,!!a,a&&carAhead(this.state,a))}
 }
 blocked(id,blockerId){
  const c=this.cars.get(id);if(!c||c.userData.status!=='parked')return;
  if(this.bump?.c)this.bump.c.tilt.position.z=0;
  this.bump={c,blocker:this.cars.get(blockerId),until:this.clock+.62};this.emit('blocked');
  // Red dots along the way it would drive, up to the car that stands there.
  const way=blockerId?wayTo(this.state,id,blockerId):[];this.wall=way.length>1?{id,blockerId,way:way.map(p=>gridPoint(this.world,p.x,p.y)),until:this.clock+2.2}:null;
 }
 /** A car that has to wait although its ferry stands there: dots tie the sign on the ferry to the car it belongs to. */
 hold(note){this.held=note?{...note,until:this.clock+3.2}:null}
 setCosmetics(value={}){this.cosmetics={...value};if(this.world)this.refreshMarks()}
 refreshForecast(){const s=this.state;if(!s)return;for(let d=0;d<2;d++){
  const index=this.visualIndex?.[d]??s.boats[d]?.index;this.world.forecast?.(d,index==null?[]:(s.ferries[d]||[]).slice(index+1,index+4).map(b=>({color:b.color,seats:b.capacity,lock:b.releaseBy&&!s.relays?.includes(b.releaseBy)?this.signs.get(b.releaseBy)?.color:null,tickets:(b.manifest||[]).filter(id=>id&&this.signs.has(id)).map(id=>this.signs.get(id).color)})));
 }}
 rampFloor(f,t){const id=f.userData.spec?.releaseBy;if(!id)return 0;
  if(!this.visualRelays.has(id))return 1;const a=this.unlockAt?.get(id);return a==null?0:1-smooth((t-a)/RAMP_OPEN);
 }
 refreshMarks(){
  const s=this.state;if(!s)return;for(const [id,c] of this.cars){
   const active=c.visible&&['parked','waiting','driving','yielding'].includes(c.userData.status);
   this.world.markCar?.(c,active?this.carMarks(id):null,this.cosmetics);
  }
  for(const f of this.ferries.values())this.markBoat(f);
 }
 /** A pilot carries a key, a passenger with a reserved seat a ticket; one car can be both. */
 carMarks(id){
  const sign=this.signs?.get(id),marks=[];
  if(this.alert?.id===id)return [{kind:'alert',color:'alarm',id}];
  if(sign?.key)marks.push({kind:'key',color:sign.color,id});if(sign?.ticket)marks.push({kind:'ticket',color:sign.color,id});
  if(this.state?.rules?.length)marks.push(...ruleRoofMarks(this.state.rules,id,this.state));return marks;
 }
 /** All reserved seats of this ferry are visible from the moment it moors, not one after another. */
 markBoat(f){
  const b=f.userData.spec;if(!b)return;const marks=[];
  if(b.releaseBy&&!this.visualRelays.has(b.releaseBy)&&this.signs?.has(b.releaseBy))marks.push({kind:'lock',color:this.signs.get(b.releaseBy).color,id:b.releaseBy});
  (b.manifest||[]).forEach((id,slot)=>{if(id&&slot>=f.userData.load&&this.signs?.has(id))marks.push({kind:'ticket',color:this.signs.get(id).color,slot,id})});
  this.world.markBoat?.(f,marks,this.cosmetics);
 }
 /** After a loss: a red sign on the car in the way, and the car it holds back glows. */
 markLoss(loss){
  const before=this.alert?.id;this.alert=loss?.blockerId?{id:loss.blockerId}:null;this.lossGlow=loss?.carId??null;
  if(loss?.ruleIssue&&this.world.symbolMaterial){
   const w=this.world,d=loss.dock,base=d===0?w.A:d===1?w.B:null;
   if(!this.quayAlert){this.quayAlert=new w.THREE.Sprite(w.symbolMaterial('alert','alarm'));this.quayAlert.name='dispatch-loss-quay';this.quayAlert.renderOrder=13;w.scene.add(this.quayAlert)}
   this.quayAlert.visible=true;this.quayAlert.scale.setScalar(.52);
   this.quayAlert.position.set(base?base.x:(w.A.x+w.B.x)*.5-.61,.5,w.RAMP_FOOT+.04);
  }else if(this.quayAlert)this.quayAlert.visible=false;
  for(const id of [before,this.alert?.id])if(id&&this.cars.get(id))this.world.markCar?.(this.cars.get(id),this.carMarks(id),this.cosmetics);
 }
 // Badge/hull tap is inspection, independent of logical reservations from rapid
 // inputs. A driving or waiting pilot is highlighted at its physical position.
 inspectLockedShip(x,y){
  if(!this.world||!this.state)return null;const rect=this.canvas.getBoundingClientRect();
  const rx=(x-rect.left)/rect.width,ry=(y-rect.top)/rect.height;if(rx<0||ry<0||rx>1||ry>1)return null;
  this.ray.setFromCamera(this.pointer.set(rx*2-1,1-ry*2),this.world.camera);
  for(const f of this.ferries.values()){
   const id=f.userData.spec?.releaseBy;if(!id||!f.visible||!['moored','arriving'].includes(f.userData.status)||this.visualRelays.has(id))continue;
   f.updateWorldMatrix(true,true);const targets=[f.hull,f.ramp,f.deck,...(f.signs||[]).filter(b=>b.visible)];
   if(this.ray.intersectObjects(targets,true).length){this.focusPilot={id,until:this.clock+2.25};const car=this.cars.get(id);if(car)car.glow.visible=true;return {pier:f.userData.dock,id}}
  }return null;
 }
 highlight(ids){this.select=Array.isArray(ids)?ids:ids==null?[]:[ids];for(const [id,c] of this.cars)c.glow.visible=this.select.includes(id)&&c.userData.status==='parked';}
 car(id,color){
  let c=this.cars.get(id);if(!c||c.color!==color){if(c)this.world.scene.remove(c);c=this.world.car(color);c.userData.id=id;this.cars.set(id,c)}
  this.world.scene.add(c);c.userData.status='parked';c.userData.boatKey=null;c.userData.queuedAt=null;c.position.set(0,0,0);c.rotation.set(0,0,0);c.tilt.rotation.set(0,0,0);c.glow.visible=false;c.tilt.position.set(0,0,0);c.visible=true;this.world.setHeadingArrow?.(c,false);return c;
 }
 ferry(b){
  if(b.capacity>4)throw Error('The physical deck has only four berths.');
  let f=this.ferries.get(b.key);if(!f||f.color!==b.color){if(f)this.world.scene.remove(f);f=this.world.ferry(b.color);this.ferries.set(b.key,f)}
  f.position.copy(b.dock?this.world.B:this.world.A);f.rotation.set(0,0,0);f.scale.setScalar(1);
  f.userData.spec=b;this.world.setCapacity?.(f,b.capacity);Object.assign(f.userData,{id:b.key,dock:b.dock,capacity:b.capacity,fold:0,status:'moored',load:0,depth:0});f.visible=true;
  f.swim.position.y=0;f.swim.rotation.set(0,0,0);f.foam.material.uniforms.wake.value=0;f.foam.material.uniforms.lag.value=0;f.userData.fold=this.rampFloor(f,this.clock);this.world.lift(f,f.userData.fold);this.markBoat(f);return f;
 }
 board(c,f,slot){f.swim.add(c);c.position.copy(this.world.SLOTS[slot]);c.rotation.set(0,0,0);c.tilt.rotation.set(0,0,0);c.glow.visible=false;c.userData.status='aboard';c.userData.boatKey=f.userData.id}
 seat(dock,slot){const a=dock?this.world.B:this.world.A,s=this.world.SLOTS[slot];return {x:a.x+s.x,z:a.z+s.z,yaw:0}}
 setState(s,level=null,physicalSlots=null){
  const w=this.world;this.yieldJobs=[];this.jobs=[];this.boatJobs=[];this.events=[];this.arrivals=new Map();this.roadBarrier=this.clock;this.tail=this.roadTail=this.seaTail=this.clock;this.lanes=[this.clock,this.clock];this.apronUse=[this.clock,this.clock];this.berthReady.clear();this.lastUse.clear();this.plan.clear();this.select=[];this.reach=[];this.state=s;this.bump=null;this.markIds=[...new Set([...(s.pilots||[]),...(s.tickets||[])])];this.visualRelays=new Set(s.relays||[]);this.introAt=this.clock;this.headId=s.waitingPolicy==='fifo'?s.waiting[0]?.id:null;
  w.chapter041=true;w.forward043=true;this.unlockAt=new Map();this.pilotBoardAt=new Map();this.focusPilot=null;this.alert=null;this.lossGlow=null;this.wall=this.held=null;if(this.quayAlert)this.quayAlert.visible=false;
  this.visualIndex=s.boats.map(b=>b?.index??null);this.signs=new Map();const same=new Map();
  for(const id of this.markIds){let color=(level?.cars||s.cars).find(c=>c.id===id)?.color||s.waiting.find(c=>c.id===id)?.color;
   // A sign has the colour of the car that carries it. Two of a kind and colour differ by the dots under the picture (color:1, color:2).
   const kind=(s.pilots?.includes(id)?'key':'ticket')+(color||='blue'),n=same.get(kind)||0;same.set(kind,n+1);if(n)color+=':'+n;
   this.signs.set(id,{key:!!s.pilots?.includes(id),ticket:!!s.tickets?.includes(id),color});
  }
  this.demo=s.moves===0?(level?.demo??s.demo):null;this.demoCar=level?.demoCar??s.demoCar??(this.demo==='lock'?s.pilots[0]:this.demo==='ticket'?s.tickets[0]:null);
  this.nextTandem=null;this.catchupCars=[];this.ruleLesson=ruleLessonAt(s,level);if(this.ruleLesson){this.demo=this.ruleLesson.type;this.demoCar=firstLessonCar(this.ruleLesson,level)}
  if(s.rules?.length||this.quaySignals?.length)updateDispatchSigns(this);
  w.setClosedCells?.(level?.closedCells??s.closedCells??[]);this.refreshForecast();
  for(const c of this.cars.values()){w.scene.add(c);c.visible=false;c.glow.visible=false;c.userData.status='inactive'}
  for(const f of this.ferries.values()){f.visible=false;f.userData.status='inactive'}
  this.boatPlan=s.boats.map(b=>b?.key??null);
  for(const b of s.boats){if(!b)continue;const f=this.ferry(b);f.userData.load=b.loaded;f.userData.depth=b.loaded;
   for(let slot=0;slot<b.loaded;slot++){const id=mono('restored-'+b.key,slot),c=this.car(id,b.color);this.board(c,f,slot);
    this.plan.set(id,{...this.seat(b.dock,slot),type:'boat',boatKey:b.key,slot,dock:b.dock})}}
  for(const a of s.cars){
   const c=this.car(a.id,a.color),p=gridPoint(w,a.x,a.y),yaw=DIR[a.dir]??0;
   c.position.copy(p);c.rotation.y=yaw;this.world.setHeadingArrow?.(c,true,carAhead(s,a));this.plan.set(a.id,{type:'grid',x:p.x,z:p.z,yaw});
  }
  const restored=physicalSlots??restoreWaitingSlots(s);
  for(const a of s.waiting){const slot=restored.get(a.id);if(!Number.isInteger(slot)||slot<0)throw Error('Missing restored waiting bay for '+a.id);const c=this.car(a.id,a.color),p=waitPoint(w,slot);c.position.copy(p);c.userData.status='waiting';this.plan.set(a.id,{type:'wait',slot,x:p.x,z:p.z,yaw:0})}
  this.visualDelivered=s.delivered;this.visualBonuses=s.bonuses;this.refreshMarks();this.setCapacity(s.waitingCapacity);this.progress();this.advance(0,true);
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
 voyage(key,dock,out,cursor,options={}){
  return scheduleVoyage045(this,key,dock,out,cursor,options);
 }
 animate(r){
  if(!r?.ok)return false;
  // No logical click is consumed if a physical trajectory could not be
  // reserved. Leave every already moving car, vessel, and pending award alone.
  const snapshot={pilotBoardAt:new Map(this.pilotBoardAt),plan:new Map(this.plan),boatPlan:[...this.boatPlan],arrivals:new Map(this.arrivals),
   berthReady:new Map(this.berthReady),lastUse:new Map(this.lastUse),roadBarrier:this.roadBarrier,roadTail:this.roadTail,seaTail:this.seaTail,lanes:[...this.lanes],apronUse:[...(this.apronUse??[0,0])],tail:this.tail};
  const lengths=[this.events,this.jobs,this.boatJobs,this.yieldJobs].map(a=>a.length);
  try{this.scheduleMove(r);if(usesForwardBays(r.before)){const c=this.cars.get(r.carIds?.[0]);if(c?.userData.status==='parked'){c.userData.queuedAt=this.clock;c.glow.visible=true;}}return true}catch(error){
   Object.assign(this,snapshot);[this.events,this.jobs,this.boatJobs,this.yieldJobs].forEach((a,i)=>a.length=lengths[i]);
   this.lastPlanningError=String(error?.message||error);
   return false;
  }
 }
 scheduleMove(r){
  const w=this.world;const forwardOnly=true;w.forward043=true;let t=Math.max(this.clock+.025,this.roadTail),lastBoardAt=t,convoy=[];
  for(const e of r.events){
   if(e.type==='bonus'){this.schedule(lastBoardAt,()=>{this.visualBonuses++;this.progress()});continue}
   if(e.type==='depart'){
    convoy=[];
    this.voyage(e.boatKey,e.dock,true,this.clock+.025,{hasReplacement:r.events.some(next=>next.type==='arrive'&&next.dock===e.dock&&next.boat.index===e.boat.index+1),waiting:r.after.waiting.length>0});this.boatPlan[e.dock]=null;
    for(const [id,q] of this.plan)if(q.boatKey===e.boatKey)this.plan.delete(id);
    continue;
   }
   if(e.type==='arrive'){
    convoy=[];
    const f=this.ferry(e.boat);f.visible=false;f.userData.status='offstage';this.boatPlan[e.dock]=e.boat.key;
    this.voyage(e.boat.key,e.dock,false,this.clock+.025);continue;
   }
   if(e.type!=='board'&&e.type!=='wait')continue;
   const c=this.cars.get(e.id),from=this.plan.get(e.id);if(!c||!from)throw Error('Missing physical ticket for '+e.id);
   const aboard=e.type==='board';let slot=e.slot;
   if(!aboard){const occupied=new Map([...this.plan].filter(([,q])=>q.type==='wait').map(([id,q])=>[id,q.slot]));if(usesForwardBays(r.before)){slot=chooseWaitingSlot(r.before,{id:e.id,color:e.color},occupied);if(slot<0)throw Error('No safe waiting bay for '+e.id);}else if([...occupied.values()].includes(slot))slot=Array.from({length:r.after.waitingCapacity},(_,i)=>i).find(i=>![...occupied.values()].includes(i));}
   let dest=aboard?{type:'boat',slot,dock:e.dock}:{type:'wait',slot};
   const obstacles=[...this.plan].filter(([id,q])=>id!==e.id&&(q.type!=='boat'||(aboard&&q.boatKey===e.boatKey))).map(([id,q])=>({...q,id}));
   const path=from.type==='grid'?r.paths[e.id]:[];
   let drive,error;const crane=!!r.towed&&e.id===r.carIds[0]&&from.type==='grid';
   if(crane){
    // The crane lifts vertically before turning and translating. It never
    // drags tyres backwards; rotation occurs while suspended and stationary.
    const target=aboard?this.seat(e.dock,slot):waitPoint(w,slot),dx=target.x-from.x,dz=target.z-from.z,heading=Math.atan2(-dx,-dz),a=.48,b=.91,c=Math.max(.45,Math.hypot(dx,dz)*1.5/3.5),d=.91,T=a+b+c+d+a;
    drive={duration:T,tow:true,verified:true,maxLinear:3.5,maxAngular:Math.PI*1.5/b,groundSegments:[[0,a],[T-a,T]],pose(u){
     const h=smooth(u/a)*(1-smooth((u-T+a)/a)),p=smooth((u-a-b)/c),x=from.x+dx*p,z=from.z+dz*p,point=new w.THREE.Vector3(x,0,z);
     const yaw=u<a+b?from.yaw+wrap(heading-from.yaw)*smooth((u-a)/b):heading+wrap(-heading)*smooth((u-a-b-c)/d);
     return {x,z,p:point,a:point,b:point,yaw,lift:h*.95,turn:0,acc:0};}};
   }else try{drive=planDrive(w,{from,path,dest,obstacles,forwardOnly})}catch(e){error=e}
   if(!drive||drive.verified===false)throw error||Error('No certified quay lane for '+e.id);
   let duration=drive.duration??drive.T;
   if(!Number.isFinite(duration)||duration<=0)throw Error('No physical route for '+e.id);
   if(from.type!=='grid')convoy=[];
   const boat=aboard?this.ferries.get(e.boatKey):null,pilot=boat?.userData.spec?.releaseBy;
   const opens=pilot?this.pilotBoardAt.get(pilot):null;
   const ready=aboard?Math.max(this.berthReady.get(e.boatKey)||0,opens!=null?opens+RAMP_OPEN:0):0;
   const yields=drive.yields||[],yieldTime=.63;if(forwardOnly&&yields.length)throw Error('Waiting cars must stay stationary');
   const f=aboard?this.ferries.get(e.boatKey):null,fast=usesForwardBays(r.before),canPipe=!fast&&from.type==='grid'&&!crane&&!yields.length;
   let start,end;
   const lockedDocks=aboard?this.boatPlan.flatMap((k,d)=>this.ferries.get(k)?.userData.spec?.releaseBy===e.id?[d]:[]):[];
   const minEnd=Math.max(fast&&lockedDocks.length?Math.max(...lockedDocks.map(d=>this.apronUse[d])):-Infinity,fast&&aboard?(this.lastUse.get(e.boatKey)||0):-Infinity);
   // An unrelated car may cross the dry apron of a closed berth, but never
   // while the hull or its lock ramp is moving.
   const apronReady=d=>{const f=this.ferries.get(this.boatPlan[d]),key=f?.userData.spec?.releaseBy,opens=key?this.pilotBoardAt.get(key):null;return Math.max(this.lanes[d],opens==null?0:opens+RAMP_OPEN);};
   if(fast&&drive.traffic044&&!crane&&!yields.length){
    // Existing logical occupancy still gives a static continuous route proof.
    // The traffic gate adds a temporal proof against committed active/queued
    // tracks and their stationary tails; a later drive never edits an earlier.
    const apron=apronIntervals044(w,drive),gateTime=aboard?ready:0;
    const earliest=Math.max(this.clock+.025,this.roadBarrier);
    // Reserve actual moving-hull / changing-ramp time windows, not the whole
    // interval through the last future sailing. A car can pass an unrelated
    // apron before the next ship moves or in a genuinely clear interval.
    const windows=[];
    for(let d=0;d<2;d++)if(apron[d]&&(!aboard||d!==e.dock)){
     for(const j of this.boatJobs)if(j.dock===d)windows.push({d,start:j.start-.02,end:j.end+.02});
     for(const [key,f] of this.ferries)if(f.userData.dock===d){const p=f.userData.spec?.releaseBy,opens=p?this.pilotBoardAt.get(p):null;if(opens!=null&&opens+RAMP_OPEN>this.clock)windows.push({d,start:opens-.02,end:opens+RAMP_OPEN+.02});}
    }
    function blocked(profile,start){
     if(!windows.length)return null;
     // A ramp interval is contained in the drive's entire lifetime. When no
     // ship window intersects that lifetime the exact old answer is null;
     // don't construct the retimed swept certificate unnecessarily.
     const end=start+(profile.duration??profile.T);
     if(!windows.some(v=>start<v.end&&end>v.start))return null;
     const swept=apronIntervals044(w,profile);
     for(const v of windows){const a=swept[v.d];if(!a)continue;const lo=start+a.first,hi=start+a.last;if(lo<v.end&&hi>v.start)return {time:Math.max(lo,v.start),lo:Math.max(lo,v.start),hi:Math.min(hi,v.end),active:true,until:v.end-a.first};}return null;
    }
    const booking=reserveDrive044({jobs:this.jobs,id:e.id,drive,now:this.clock,earliest,minEnd,gateTime:aboard?gateTime:-Infinity,gateOffset:aboard?Math.min(drive.rampEntryTime??0,apron[e.dock]?.first??Infinity):duration,
      blocked,extraUntil:Math.max(this.clock,...windows.map(v=>v.end)),releaseAt:j=>j.f?this.boatJobs.find(b=>b.key===j.boatKey&&b.kind==='depart')?.end??Infinity:Infinity});
    if(!booking)throw Error('No safe temporal road reservation for '+e.id);
    ({start,end,drive}=booking);duration=drive.duration??drive.T;
   }else{
    // A suspended crane lift has exclusive use of the road until it lands.
    // No unsupported moving car can enter this branch.
    t=Math.max(t,ready,minEnd-duration);
    if(fast){const apron=apronIntervals044(w,drive);for(let d=0;d<2;d++)if(apron[d])t=Math.max(t,apronReady(d));}
    if(yields.length){convoy=[];for(const y of yields)this.reserveYield(y,t,yieldTime,false);t+=yieldTime+.06;}
    start=canPipe?convoyStart(this.jobs,drive,t,Math.max(ready,this.roadBarrier,this.clock+.025)):t;end=start+duration;
    if(!canPipe)this.roadBarrier=end+.09;
   }
   if(fast){const apron=apronIntervals044(w,drive);for(let d=0;d<2;d++)if(apron[d])this.apronUse[d]=Math.max(this.apronUse[d],start+apron[d].last+.02);}
   const j={start,end,drive,c,f,slot,id:e.id,dest:e.type,from:from.type,boatKey:aboard?e.boatKey:null};
   this.jobs.push(j);if(from.type==='grid')convoy.push(j);this.schedule(start,()=>{c.userData.status='driving';c.userData.queuedAt=null;this.world.setHeadingArrow?.(c,false);c.tilt.position.set(0,0,0);c.tilt.rotation.set(0,0,0);c.glow.visible=false;if(from.type==='wait')this.emit('car')});
   const awaitingPilot=aboard&&this.boatPlan.some(key=>this.ferries.get(key)?.userData.spec?.releaseBy===e.id);
   if(aboard&&this.state.pilots.includes(e.id))this.pilotBoardAt.set(e.id,end);
   this.schedule(end,()=>{
    if(aboard){this.board(c,f,slot);f.userData.load++;
     if(this.state.pilots.includes(e.id)&&!this.visualRelays.has(e.id)){
      const closed=awaitingPilot||[...this.ferries.values()].some(other=>other.visible&&other.userData.spec?.releaseBy===e.id&&['arriving','moored','departing'].includes(other.userData.status));
      this.visualRelays.add(e.id);this.unlockAt.set(e.id,end);if(closed)this.emit('unlockBell');
     }
     this.world.markCar?.(c,null,this.cosmetics);for(const other of this.ferries.values())this.markBoat(other);this.visualDelivered++;this.emit('latch');this.progress(e.id)}
    else {const p=drive.pose(duration);c.position.set(p.x??p.p.x,0,p.z??p.p.z);c.rotation.y=p.yaw;c.tilt.rotation.set(0,0,0);c.userData.status='waiting';this.emit('dock')}
   });
   if(aboard){lastBoardAt=end;this.lastUse.set(e.boatKey,Math.max(this.lastUse.get(e.boatKey)||0,end+.12));this.plan.set(e.id,{...this.seat(e.dock,slot),type:'boat',boatKey:e.boatKey,dock:e.dock,slot})}
   else{const p=drive.pose(duration);this.plan.set(e.id,{type:'wait',slot,x:p.x??p.p.x,z:p.z??p.p.z,yaw:p.yaw})}
   t=Math.max(t,end+.08);
   if(yields.length){for(const y of yields)this.reserveYield(y,t,yieldTime,true);t+=yieldTime+.06;this.roadBarrier=t;convoy=[];}
  }
  this.roadTail=t;this.tail=Math.max(t,this.seaTail);this.state=r.after;this.headId=this.state.waitingPolicy==='fifo'?this.state.waiting[0]?.id:null;
  if(this.state.rules?.length){
   updateDispatchSigns(this);
   // Only the just-dispatched car has changed its roof pennants. Ferry keys and
   // tickets keep following actual boarding as before. No all-fleet redraw here.
   // The tide flag shows how many cars may still leave, so it changes with every car sent.
   for(const id of new Set([r.carIds?.[0],...this.state.rules.filter(q=>q.type==='deadline').map(q=>q.car)])){const car=this.cars.get(id);if(car)this.world.markCar?.(car,this.carMarks(id),this.cosmetics)}
  }
  this.events.sort((a,b)=>a.at-b.at);this.select=[];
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
   f.foam.material.uniforms.t.value=t+i*5;if(d.status==='moored'){d.fold=this.rampFloor(f,t);w.lift(f,d.fold)}
  }
  for(const j of this.boatJobs){
   if(t<j.start||t>=j.end)continue;const f=j.b,d=t-j.start,out=j.kind==='depart';
   const travel=renderVoyage045(w,j,t);const fold=Math.max(this.rampFloor(f,t),travel.fold);w.lift(f,fold);f.userData.fold=fold;f.visible=true;
  }
  for(const j of this.yieldJobs){if(t<j.start||t>=j.end)continue;const k=smooth((t-j.start)/(j.end-j.start));
   j.c.position.set(j.a.x+(j.b.x-j.a.x)*k,0,j.a.z+(j.b.z-j.a.z)*k);j.c.rotation.y=j.a.yaw+wrap(j.b.yaw-j.a.yaw)*k;
  }this.yieldJobs=this.yieldJobs.filter(j=>j.end>t);
  if(this.towCable?.visible){this.towCable.visible=false;for(const row of this.world.previews||[])for(const o of row)if(o.material)o.material.opacity=1}
  for(const c of this.lifted||[])c.body.castShadow=true;this.lifted=[];
  const banking=[];
  for(const j of this.jobs){
   if(t<j.start||t>=j.end)continue;const c=j.c,u=t-j.start,dur=j.end-j.start,o=j.drive.pose(u),f=j.f;
   const a=o.a??o.p,b=o.b??o.p,ya=f?w.height(a.z,f):0,yb=f?w.height(b.z,f):0;c.position.set(o.x??o.p.x,(ya+yb)/2+(o.lift||0),o.z??o.p.z);c.rotation.set(0,o.yaw,0);
   if(j.drive.tow){
     if(!this.towCable){const T=w.THREE;this.towCable=new T.Mesh(new T.CylinderGeometry(.016,.016,14,6),new T.MeshStandardMaterial({color:0x544e41}));w.scene.add(this.towCable)}
     this.towCable.visible=true;this.towCable.position.set(c.position.x,c.position.y+7.36,c.position.z);
     // High above the quay its hard shadow would land outside the picture, and the queue of ferries would cover the car.
     if(o.lift>.05){c.body.castShadow=false;this.lifted.push(c);for(const row of w.previews||[])for(const p of row)if(p.visible&&p.material)p.material.opacity=1-.85*Math.min(1,o.lift*2)}
   }
   const acc=o.acc??(smooth(u/.18)*(1-smooth((u-.2)/.5))-smooth((u-dur+.5)/.3)*(1-smooth((u-dur+.15)/.15)));
   const turn=o.turn??(wrap(j.drive.pose(Math.min(dur,u+.08)).yaw-o.yaw)/.08);
   // Keep the real rendered body inside the certified ground footprint at the
   // quay throat. A near-edge diagonal approach has no cosmetic banking; the
   // physical height profile and straight-on ramp pitch are retained.
   const edgeFactor=usesForwardBays(this.state)?1-smooth((w.EDGE+.95-(o.z??o.p.z))/.45):1;
   const oblique=smooth((Math.abs(Math.sin(o.yaw))-.15)/.35),pitchFactor=1-(1-edgeFactor)*oblique;
   const pitch=Math.asin(clamp((ya-yb)/.58,-.4,.4))*pitchFactor+(this.reduced?0:acc*.045*edgeFactor),roll=this.reduced?0:clamp(turn*.028,-.07,.07)*edgeFactor;
   if(usesForwardBays(this.state))banking.push({c,pitch,roll});else c.tilt.rotation.set(pitch,0,roll);
  }
  // The forward bank and temporal OBB guard are based on the actual main
  // chassis dimensions. In close traffic suppress cosmetic/physical tilt
  // (not center motion or height) so the displayed GLB fits that footprint.
  // Away from other cars the real acceleration/steering/ramp slope drives it.
  const bodyCenters=new Map();
  if(banking.length||usesForwardBays(this.state))for(const c of this.cars.values()){
   if(!c.visible||c.userData.status==='inactive'||(c.userData.status==='aboard'&&!c.parent?.parent?.visible))continue;
   if(c.parent===w.scene)bodyCenters.set(c,{x:c.position.x,z:c.position.z});
   else{const p=c.getWorldPosition(new w.THREE.Vector3());bodyCenters.set(c,{x:p.x,z:p.z});}
  }
  function bodyRoom(c){const p=bodyCenters.get(c);if(!p)return 1;let nearest=Infinity;for(const [other,q] of bodyCenters)if(other!==c)nearest=Math.min(nearest,Math.hypot(p.x-q.x,p.z-q.z));return smooth((nearest-1.45)/.45);}
  for(const b of banking){const k=bodyRoom(b.c);b.c.tilt.rotation.set(b.pitch*k,0,b.roll*k);}
  this.jobs=this.jobs.filter(j=>j.end>t);this.boatJobs=this.boatJobs.filter(j=>j.end>t);for(const [k,j] of this.arrivals)if(j.end<=t)this.arrivals.delete(k);
  if(this.bump){const b=this.bump,u=clamp((b.until-t)/.62),park=b.c.userData.status==='parked';
   // One clear nudge forward and back. The gap to the next bumper is .18, so the nose never touches it;
   // while another car is driving past, the car only trembles.
   if(park){const p=bodyCenters.get(b.c),passing=[...this.jobs].some(j=>{const q=j.start<=t&&j.end>t&&bodyCenters.get(j.c);return p&&q&&Math.hypot(p.x-q.x,p.z-q.z)<1.55});
    b.c.tilt.position.z=this.reduced?0:-(passing?.014:.095)*Math.sin(Math.PI*clamp((1-u)*1.55));}
   if(b.blocker&&b.blocker.userData.status==='parked')b.blocker.glow.visible=(u>0&&Math.sin(u*11)>.05)||this.select.includes(b.blocker.userData.id);
   if(u===0){b.c.tilt.position.z=0;this.bump=null;}
  }
  // Accepted taps have immediate visual/engine feedback, even if a
  // previously certified path still occupies the next segment. Do not shift
  // the car's center or yaw while waiting for its road reservation.
  if(usesForwardBays(this.state))for(const c of this.cars.values())if(c.visible&&c.userData.status==='parked'&&c.userData.queuedAt!=null){
    const u=t-c.userData.queuedAt,shake=this.reduced?0:.012*Math.sin(u*27)*Math.max(0,1-u/.28);
    const k=bodyRoom(c);c.tilt.rotation.set(shake*k,0,shake*.45*k);c.tilt.position.y=this.reduced?0:.008*Math.abs(Math.sin(u*27))*Math.max(0,1-u/.28);c.glow.visible=true;
  }
  if(render){
   const demo=this.demo&&this.state.moves===0,stage=(t-this.introAt)%2.4;
   if(this.focusPilot&&this.focusPilot.until<t)this.focusPilot=null;
   for(const [id,c] of this.cars){if(!c.visible)continue;
    const teach=demo&&id===this.demoCar,focus=id===this.focusPilot?.id,teachingCar=teach&&(stage<1||stage>1.82);
    const catchup=this.catchupCars?.includes(id),alarm=this.alert?.id===id;for(const b of c.signs||[])if(b.visible)b.scale.setScalar(b.userData.size*(alarm?(this.reduced?1.35:1.35+.14*Math.sin(5*t)):catchup&&['panL','panR'].includes(b.userData.markerKind)?(this.reduced?1.13:1.16+.10*Math.sin(5*t)):(teachingCar||focus)&&!this.reduced?1.18+.12*Math.sin(6*t):1));
    if(['parked','waiting','driving','yielding'].includes(c.userData.status)){
     const bump=this.bump?.blocker===c;
     if(!bump)c.glow.visible=(c.userData.status==='parked'&&c.userData.queuedAt!=null)||focus||teachingCar||catchup||id===this.lossGlow||(c.userData.status==='parked'&&this.select.includes(id))||(c.userData.status==='waiting'&&id===this.headId);
    }
   }
   for(const f of this.ferries.values()){if(!f.visible)continue;const teach=demo&&stage>=1&&stage<=1.82;
    for(const b of f.signs||[])if(b.visible)b.scale.setScalar(b.userData.size*(teach&&b.userData.id===this.demoCar&&!this.reduced?1.2+.1*Math.sin(t*7):1))}
   // Ghost enamel token demonstrates the relation, not the action: it never
   // commits a turn, plays the reward sound, opens the real ramp or earns coins.
   const token=this.demoToken;token.visible=false;for(const d of this.demoDots)d.visible=false;
   if(this.held&&this.held.until<t)this.held=null;const held=this.held,relation=held?held.kind==='lock'?'lock':'ticket':demo&&!this.reduced?this.demo:null,relationCar=held?held.id:this.demoCar;
   if(relation==='lock'||relation==='ticket'){
    const kind=relation==='lock'?['key','lock']:['ticket','ticket'],c=this.cars.get(relationCar),from=c?.signs?.find(b=>b.visible&&b.userData.markerKind===kind[0]);
    const to=[...this.ferries.values()].filter(f=>f.visible).flatMap(f=>f.signs||[]).find(b=>b.visible&&b.userData.id===relationCar&&b.userData.markerKind===kind[1]);
    if(held&&!this.reduced)for(const b of [from,to])b?.scale.setScalar(b.userData.size*(1.3+.16*Math.sin(t*8)));
    // Dots in the colour of the sign stay between the car and its ferry until the first car leaves.
    if(from&&to){from.getWorldPosition(this.demoA);to.getWorldPosition(this.demoB);const arc=(o,k)=>{o.position.lerpVectors(this.demoA,this.demoB,k);o.position.y+=.16+.58*Math.sin(Math.PI*k)};
     const head=(stage-.48)/1.12;this.demoDots.forEach((d,i)=>{const k=(i+1)/(this.demoDots.length+1);arc(d,k);d.visible=true;d.material=w.dotMaterial(from.userData.markerColor);d.scale.setScalar(.17+.1*Math.max(0,1-Math.abs(head-k)*6))});}
    if(from&&to&&!held&&stage>.48&&stage<2.10){
     const k=smooth((stage-.48)/1.12);token.visible=true;token.position.lerpVectors(this.demoA,this.demoB,k);token.position.y+=.16+.58*Math.sin(Math.PI*k);
     if(relation==='lock'&&k>.999){token.position.copy(this.demoB);token.position.y+=.05;token.scale.setScalar(.86);token.material=w.symbolMaterial('open',from.userData.markerColor)}
     else{token.scale.setScalar(.5+.12*Math.sin(Math.PI*k));token.material=from.material}
    }
   }
   if(this.wall&&(this.wall.until<t||this.cars.get(this.wall.id)?.userData.status!=='parked'||this.cars.get(this.wall.blockerId)?.userData.status!=='parked'))this.wall=null;
   if(this.wall)drawWay(this,t);
   else if((this.ruleLesson||this.nextTandem)&&!held)drawDispatchLesson(this,t);
   if(this.state.rules?.length||this.chainLinks?.length)drawChain(this);
   this.updateGuides(t);w.render(t)}else w.scene.updateMatrixWorld(true);
 }
 frame(ms){let dt=this.last===null?0:clamp((ms-this.last)*.001,0,.5);this.last=ms;
  // A slow GPU must not stretch a three-second manoeuvre to twelve seconds.
  while(dt>.12){this.advance(.1,false);dt-=.1}this.advance(dt,true)}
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
