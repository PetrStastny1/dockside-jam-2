import fs from 'node:fs/promises';import {resolve,join} from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {createServer} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright'),root=resolve(process.env.QA_ROOT||'.'),out=process.env.QA_OUT||'evidence/campaign045/qa-motion.json',baseline=!!process.env.QA_BASELINE,rapid=true,ids=(process.env.QA_IDS||Array.from({length:100},(_,i)=>i+1).join(',')).split(',').map(Number);
const games=Math.max(1,Number(process.env.QA_GAMES||4)), aid=!!process.env.QA_AIDS;
const report={method:rapid?'Every 1/60s inspect real Three.js car transforms, including convex ground projections of the actual banked GLB body. Seeded legal decisions and blocked taps, 0.4s, one-frame bursts and seeded variable intervals; terminal wins and losses. Backstroke integrates nose-opposed motion with mid-frame heading; report both 0.0001-unit precision and earlier 0.05-unit threshold. A crane lift is evaluated as separate 3D motion: projected crossings only clear when actual 3D mesh vertex height ranges are disjoint. Finite stress, not all tap histories or arbitrary subframe phases.':'All reachable settled unaided logical/physical-slot states and legal transitions sampled at 60Hz. Equivalence of decision states is NOT equivalence of in-flight traffic; concurrent play is checked separately.',baseline,rapid,aid,initialSeed:'level*101+91; LCG 1664525/1013904223; unbiased uniform legal choice in all unaided trials',rows:[],errors:[],hashes:{}};
for(const fn of ['rework-core.mjs','rework-levels.mjs','photo-scene.mjs','three-paths.mjs','three-world.mjs','waiting-slots.mjs','three-forward-atlas.json','three-atlas.json','three-tow-policy.mjs','three-tow-043.json','three-extra-043.json','photo-main.mjs','traffic044.mjs','motion044.mjs','voyage044.mjs'])try{report.hashes[fn]=createHash('sha256').update(await fs.readFile(join(root,fn))).digest('hex')}catch{}
for(const fn of await fs.readdir(root)){if((/045|forward|waiting/.test(fn)||['rework-core.mjs','rework-levels.mjs'].includes(fn))&&/\.(?:mjs|json)$/.test(fn))report.hashes[fn]=createHash('sha256').update(await fs.readFile(join(root,fn))).digest('hex')}
let srv,br;try{
 srv=await createServer({root,configFile:false,base:'/',cacheDir:'/tmp/dockside045-qa-vite'+(baseline?'old':'new')+ids[0]+String(aid),server:{fs:{allow:[root,process.cwd(),await fs.realpath(join(process.cwd(),'node_modules')),await fs.realpath(join(root,'node_modules'))]},host:'127.0.0.1',port:0,watch:null,hmr:false}});await srv.listen();
 const base='http://127.0.0.1:'+srv.httpServer.address().port;
 br=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});report.browser=br.version();
 const page=await br.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
 await page.route(base+'/qa-probe',r=>r.fulfill({contentType:'text/html',body:'<canvas style="width:390px;height:693px"></canvas>'}));await page.route(base+'/favicon.ico',r=>r.fulfill({status:204}));await page.goto(base+'/qa-probe');
 await page.evaluate(v=>window.isOld=v,baseline);await page.evaluate(async()=>{let {HarborScene}=await import('/photo-scene.mjs');window.s=new HarborScene(document.querySelector('canvas'));await s.ready;window.core=await import('/rework-core.mjs');window.ls=[...(await import('/rework-levels.mjs')).levels,...(await import('/daily-levels.mjs').catch(()=>({dailyLevels:[]}))).dailyLevels]; // 101–160: daily puzzles
window.pos=await import('/three-paths.mjs');window.helpers=await import('/three-tow-policy.mjs');window.slots043=await import('/waiting-slots.mjs');const w=s.world;w.render=()=>{}; // remove rasterisation only; traffic uses native transforms
 // No full-world traversal on every tick; each relevant ancestor chain updated when read.
 w.scene.updateMatrixWorld=()=>{};
 { // Keep actual 3D chassis hull vertices, incl. bank, ramp pitch, and ferry bobbing.
  s.setState(core.initial(ls[0]),ls[0]);const a=[...s.cars.values()][0].body.geometry.attributes.position;
  const {ConvexHull}=await import('/node_modules/three/examples/jsm/math/ConvexHull.js');
  const hull=new ConvexHull().setFromPoints(Array.from({length:a.count},(_,i)=>new w.THREE.Vector3().fromBufferAttribute(a,i)));
  const v=new Set;for(const f of hull.faces){let e=f.edge;do{v.add(e.head().point);e=e.next;}while(e!==f.edge)}
  window.carHull=[...v].flatMap(p=>[p.x,p.y,p.z]);}});
 for(const n of ids){
 const row=await page.evaluate(({n,baseline,rapid,stop,games,aid})=>{
 const sc=s,w=sc.world,T=w.THREE,L=ls[n-1],init=core.initial(L),fps=60,eps=1.e-6,halfW=.493599/2,halfL=1.060186/2;
 const row={n,carCenterHitTests:0,carCenterMisses:0,noMooredCauses:{terminalGone:0,terminalDeparting:0,other:0},noMooredWithWaiting:0,noHullNearRampWithWaiting:0,maxNoMooredWithWaitingSeconds:0,waitingObservedFrames:0,bothBerthsExchanging:0,overlappingSameBerthFrames:0,exampleBothAway:null,physicalProjectedCraneOverlaps:0,backstrokeOver01mm:0,backstrokeOver05:0,backstrokesAboardTransition:0,grantedBays:0,permittedCranes:0,undoCount:0,restartCount:0,airborneFrames:0,maxAirborneRearward:0,airborneUpperClearPairs:0,firstBack:null,firstReject:null,states:0,edges:0,terminalPaths:'0',allLegalPrefixes:'0',restoreAlternatives:0,games:0,failedGames:0,wins:0,refused:0,frames:0,roadPairs:0,allPairs:0,allJobs:0,waitDepartures:[0,0],maxSingleBackstep:0,maxBackstroke:0,maxStationaryWaitMotion:0,minGap:Infinity,minRamp:Infinity,maxActiveRoad:0,maxYaw:0,rampNotReady:0,freezeErrors:0,yields:0,blockedTaps:0,blockedFrames:0,maxBlockedStroke:0,meshCheckedPairs:0,meshContacts:0,meshRampOverhangs:0,contacts:0,rampOverhangs:0,issues:[]};
 const issue=(type,details)=>{if(row.issues.length<12)row.issues.push({type,...details})};
 const sep=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z,cc=Math.abs(p.c*q.c+p.s*q.s),ss=Math.abs(p.c*q.s-p.s*q.c);return Math.max(Math.abs(dx*p.c-dz*p.s)-halfW-halfW*cc-halfL*ss,Math.abs(dx*p.s+dz*p.c)-halfL-halfL*cc-halfW*ss,Math.abs(dx*q.c-dz*q.s)-halfW-halfW*cc-halfL*ss,Math.abs(dx*q.s+dz*q.c)-halfL-halfL*cc-halfW*ss)};
 const p3=new T.Vector3(),quat=new T.Quaternion(),ee=new T.Euler();const prev=new Map();let hist=[],ctx='',failed=false,gameIndex=0,emptyRun=0;
 function positions(){
  const o=[];for(const [id,c]of sc.cars){if(!c.visible)continue;const status=c.userData.status;if(status==='inactive'||(status==='aboard'&&!c.parent?.parent?.visible))continue;let x,z,yaw;
   if(c.parent===w.scene){x=c.position.x;z=c.position.z;yaw=c.rotation.y}else{c.updateWorldMatrix(true,false);p3.setFromMatrixPosition(c.matrixWorld);quat.setFromRotationMatrix(c.matrixWorld);yaw=ee.setFromQuaternion(quat,'YXZ').y;x=p3.x;z=p3.z}
   const craneJob=sc.jobs.find(j=>j.c===c&&j.start<=sc.clock+1e-8&&sc.clock<=j.end+1e-8&&j.drive.tow);const lift=craneJob?.drive.pose(sc.clock-craneJob.start)?.lift||0;
   o.push({id,x,z,yaw,lift,obj:c,c:Math.cos(yaw),s:Math.sin(yaw),status});
  }return o
 }
 const meshCache=new WeakMap(),hullCloud=window.carHull||[],convexHull=(pts)=>{pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
   const a=[],b=[];for(const p of pts){while(a.length>=2&&cross(a[a.length-2],a[a.length-1],p)<=0)a.pop();a.push(p)}for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(b.length>=2&&cross(b[b.length-2],b[b.length-1],p)<=0)b.pop();b.push(p)}return a.slice(0,-1).concat(b.slice(0,-1));};
 function meshPoly(p){if(p.poly)return p.poly;const o=p.obj.body;o.updateWorldMatrix(true,false);const e=o.matrixWorld.elements,prev=meshCache.get(o);if(prev&&e.every((value,i)=>value===prev.matrix[i]))return p.poly=prev.poly;const pts=[];
  for(let i=0;i<hullCloud.length;i+=3){let x=hullCloud[i],y=hullCloud[i+1],z=hullCloud[i+2];pts.push([e[0]*x+e[4]*y+e[8]*z+e[12],e[2]*x+e[6]*y+e[10]*z+e[14]])}
  p.poly=convexHull(pts);meshCache.set(o,{matrix:e.slice(),poly:p.poly});return p.poly;}
 function separatePoly(a,b){for(const [f,h] of [[a,b],[b,a]])for(let i=0;i<f.length;i++){const p=f[i],q=f[(i+1)%f.length],nx=q[1]-p[1],nz=p[0]-q[0];if(h.every(v=>nx*(v[0]-p[0])+nz*(v[1]-p[1])>1e-10))return true;}return false}
 const sets=(p)=>[[-halfW,-halfL],[halfW,-halfL],[halfW,halfL],[-halfW,halfL]].map(([x,z])=>[p.x+p.c*x+p.s*z,p.z-p.s*x+p.c*z]);
 function clip(a,z,sign){const b=[];for(let i=0;i<a.length;i++){let p=a[i],q=a[(i+1)%a.length],inP=(p[1]-z)*sign>=0,inQ=(q[1]-z)*sign>=0;if(inP)b.push(p);if(inP!==inQ)b.push([p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1]),z]);}return b}
 const checked=(kind,more)=>{failed=true;issue(kind,{id:ctx,history:[...hist],gameIndex,clock:sc.clock,...more})};
 function initPrev(){prev.clear();for(const p of positions())prev.set(p.id,{...p,neg:0})}
 function checkFrame(dt=1/fps){
  sc.advance(dt,false);let a=positions(),road=0;row.frames++;
  const waiters=a.filter(p=>p.status==='waiting'),visibleBoats=[...sc.ferries.values()].filter(f=>f.visible);
  if(visibleBoats.length>new Set(visibleBoats.map(f=>f.userData.dock)).size)row.overlappingSameBerthFrames++;
  if(new Set(visibleBoats.filter(f=>['arriving','departing'].includes(f.userData.status)).map(f=>f.userData.dock)).size===2)row.bothBerthsExchanging++;
  if(waiters.length){row.waitingObservedFrames++;if(!visibleBoats.some(f=>f.userData.status==='moored')){row.noMooredWithWaiting++;
    const finished=d=>!visibleBoats.some(f=>f.userData.dock===d)&&[...sc.ferries.values()].some(f=>f.userData.status==='offstage'&&f.userData.dock===d&&f.userData.spec.index===L.ferries[d].length-1&&f.userData.load===f.userData.capacity);
    const cat=[0,1].some(finished)?'terminalGone':visibleBoats.some(f=>f.userData.status==='departing'&&f.userData.spec.index===L.ferries[f.userData.dock].length-1)?'terminalDeparting':'other';row.noMooredCauses[cat]++;
    emptyRun+=dt;row.maxNoMooredWithWaitingSeconds=Math.max(row.maxNoMooredWithWaitingSeconds,emptyRun);if(!visibleBoats.some(f=>f.position.distanceTo(f.userData.dock?w.B:w.A)<.15)){row.noHullNearRampWithWaiting++;if(!row.exampleBothAway)row.exampleBothAway={gameIndex,t:sc.clock,cars:waiters.map(p=>p.id),boats:visibleBoats.map(f=>[f.userData.id,f.userData.status]),hist:[...hist]};}}else emptyRun=0;}else emptyRun=0;

  for(let i=0;i<a.length;i++){const p=a[i],old=prev.get(p.id),ground=p.status!=='aboard',drive=p.status==='driving'||p.status==='yielding';road+=Number(drive);
   let neg=old?.neg||0;
   if(old&&old.status!=='aboard'){const dx=p.x-old.x,dz=p.z-old.z,delta=Math.hypot(dx,dz);if(drive&&old.status==='driving'&&delta>1e-8&&!p.lift&&!old.lift){const omega=Math.abs(Math.atan2(Math.sin(p.yaw-old.yaw),Math.cos(p.yaw-old.yaw)))/dt*180/Math.PI;row.maxYaw=Math.max(row.maxYaw,omega);if(omega>320.01)checked('excessive rendered yaw rate',{car:p.id,omega})}const yaw=old.yaw+.5*Math.atan2(Math.sin(p.yaw-old.yaw),Math.cos(p.yaw-old.yaw));const dot=-dx*Math.sin(yaw)-dz*Math.cos(yaw);
    if(p.status==='waiting'&&old.status==='waiting'){row.maxStationaryWaitMotion=Math.max(row.maxStationaryWaitMotion,delta);if(delta>.0001)checked('waiting car moved without departure',{car:p.id,delta})}
    if(p.lift>.03||old.lift>.03){row.airborneFrames++;row.maxAirborneRearward=Math.max(row.maxAirborneRearward,-dot);if(dot<-.0001)checked('airborne transfer moved against nose',{car:p.id,dot});neg=0;}else if(dot < -1e-8){const was=neg;neg-=dot;if(was<.0001&&neg>=.0001){row.backstrokeOver01mm++;if(p.status==='aboard')row.backstrokesAboardTransition++;}if(was<.05&&neg>=.05)row.backstrokeOver05++;row.maxSingleBackstep=Math.max(row.maxSingleBackstep,-dot);row.maxBackstroke=Math.max(row.maxBackstroke,neg);if(neg>.0001){row.firstBack??={car:p.id,game:gameIndex,t:sc.clock,history:[...hist]};checked('backstroke',{car:p.id,dot,neg,status:p.status,before:old.status})}}
    else if(dot>1e-8)neg=0;
   }prev.set(p.id,{...p,neg});
   if(drive&&p.lift<.03&&p.z-.85<=w.EDGE){const j=sc.jobs.find(j=>j.id===p.id&&j.start<=sc.clock&&j.end>sc.clock),d=j?.f?.userData.dock;const c=sets(p);
    let margin=Infinity;
    if(d==null){margin=Math.min(...c.map(q=>q[1]-w.EDGE))}else{
     const berth=d?w.B:w.A,poly=clip(clip(c,w.EDGE,-1),berth.z+w.STERN,1);if(poly.length)margin=.69-Math.max(...poly.map(q=>Math.abs(q[0]-berth.x)));
    }
    if(hullCloud.length&&(margin<.5||p.z< w.EDGE-.45)){let poly=meshPoly(p),actual=Infinity;if(d==null)actual=Math.min(...poly.map(q=>q[1]-w.EDGE));else{const berth=d?w.B:w.A,section=clip(clip(poly,w.EDGE,-1),berth.z+w.STERN,1);if(section.length&&(!j?.f?.visible||j.f.userData.status!=='moored'||j.f.userData.fold>.001)){row.rampNotReady++;checked('entered ramp before moored and lowered',{car:p.id,d,status:j?.f?.userData.status,fold:j?.f?.userData.fold})}if(section.length)actual=.69-Math.max(...section.map(q=>Math.abs(q[0]-berth.x)));const deck=clip(poly,berth.z+w.STERN,-1);if(deck.length)actual=Math.min(actual,.71-Math.max(...deck.map(q=>Math.abs(q[0]-berth.x))),Math.min(...deck.map(q=>q[1]-(berth.z-.745))));}
     if(actual < -eps){row.meshRampOverhangs++;checked('tilted GLB footprint beyond ramp',{car:p.id,dock:d??null,from:j?.from??null,dest:j?.dest??null,actual,nominal:margin,x:p.x,z:p.z,yaw:p.yaw,tiltX:p.obj.tilt.rotation.x,tiltZ:p.obj.tilt.rotation.z});}}
    row.minRamp=Math.min(row.minRamp,margin);if(margin < -eps){row.rampOverhangs++;checked('ramp or non-ramp shore crossing',{car:p.id,margin})}
   }
   for(let j=0;j<i;j++){const q=a[j];if(Math.abs(p.x-q.x)>1.65||Math.abs(p.z-q.z)>1.65)continue;
    if(p.lift>.03||q.lift>.03){function yr(v){const o=v.obj.body;o.updateWorldMatrix(true,false);const e=o.matrixWorld.elements;let min=Infinity,max=-Infinity;for(let i=0;i<hullCloud.length;i+=3){const y=e[1]*hullCloud[i]+e[5]*hullCloud[i+1]+e[9]*hullCloud[i+2]+e[13];min=Math.min(min,y);max=Math.max(max,y)}return [min,max];}const y=yr(p),y2=yr(q);if(y[1]<y2[0]-1e-6||y2[1]<y[0]-1e-6){row.airborneUpperClearPairs++;if(!separatePoly(meshPoly(p),meshPoly(q)))row.physicalProjectedCraneOverlaps++;continue;}}
    // Far out a ferry is drawn smaller together with its parked cars; full-size footprints do not apply there (hulls: tests/campaign060/voyage.test.mjs).
    const far=v=>v.status==='aboard'&&v.obj.parent?.parent?.scale.x<1;if(far(p)&&far(q))continue;
    const gap=sep(p,q);row.allPairs++;if(drive||q.status==='driving')row.roadPairs++;
    if(hullCloud.length&&gap<.5&&(drive||q.status==='driving')){
     const bound=c=>{const rot=c.obj.tilt.rotation;return .50*(Math.abs(Math.sin(rot.x))+Math.abs(Math.sin(rot.z)))+.003+(c.status==='aboard'?.085:0)};
     if(gap<=bound(p)+bound(q)){row.meshCheckedPairs++;if(!separatePoly(meshPoly(p),meshPoly(q))){row.meshContacts++;checked('tilted GLB footprints overlap',{a:p.id,b:q.id,gap});}}
    }
    row.minGap=Math.min(row.minGap,gap);if(gap < -eps){row.contacts++;checked('contact',{a:p.id,b:q.id,gap,status:[p.status,q.status]})}}
  }row.maxActiveRoad=Math.max(row.maxActiveRoad,road);
 }
 function run(r){const ok=sc.animate(r);if(!ok){row.refused++;row.firstReject??={game:gameIndex,id:ctx,history:[...hist],error:sc.lastPlanningError};checked('legal tap unreservable',{error:sc.lastPlanningError});return false}
  row.allJobs+=r.events.filter(e=>e.type==='wait'||e.type==='board').length;
  for(const e of r.events)if(e.type==='board'&&e.source!=='convoy')row.waitDepartures[e.dock]++;
  if(sc.yieldJobs.length){row.yields++;if(!baseline)checked('waiting yield scheduled',{count:sc.yieldJobs.length})}
  return true;
 }
 function settle(){let i=0;while(sc.busy&&i++<24000)checkFrame();if(sc.busy)checked('stuck',{});}
 function loc(){return sc.state.waiting.map(c=>[c.id,sc.plan.get(c.id)?.slot])}
 if(baseline||rapid){
  let seed=n*101+91;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let g=0;g<games;g++){gameIndex=g;sc.clock=0;emptyRun=0;let st=init;hist=[];failed=false;sc.setState(st,L);initPrev();let cmds=[],snapshots=[],didUndo=false,didRestart=false,didTow=false;
   const redo=(state)=>{const replay=slots043.replayWaitingSlots(L,cmds);sc.setState(state,L,replay);initPrev();if(sc.jobs.length||sc.boatJobs.length||sc.yieldJobs.length||sc.visualDelivered!==state.delivered)checked('restore did not reset ongoing visuals',{});};
   while(st.status==='playing'){
    if(aid&&(g%3===0||g%3===2)&&!st.extraSlotUsed&&helpers.canBuyBay(st)){const newer=core.extraBay(st);if(newer!==st){row.grantedBays++;cmds.push({kind:'bay'});snapshots.push(st);st=newer;sc.setCapacity(st.waitingCapacity);}}
    const choices=core.legalMoves(st);let r=null,a=null,kind='drive';if(aid&&!didTow&&(g%3===1||g%3===2)){
      const permitted=st.cars.filter(c=>helpers.canLift(st,c.id)&&core.tow(st,c.id).ok);if(permitted.length){a=[permitted[Math.floor(rand()*permitted.length)].id];r=core.tow(st,a[0]);kind='tow';didTow=true;row.permittedCranes++;}}
    if(!a){a=choices[Math.floor(rand()*choices.length)];if(!a)throw Error('missing decision');r=core.dispatch(st,a);}
    const blocked=st.cars.filter(c=>!core.preview(st,c.id).ok);if(blocked.length&&g%2===0){const c=blocked[Math.floor(rand()*blocked.length)],bp=core.preview(st,c.id);sc.blocked(c.id,bp.blockerId);row.blockedTaps++;}
    ctx=a[0];hist.push(kind+':'+ctx);
    // Real ray pick on the displayed 3D model centre. The renderer is not
    // drawing every frame, so update the same world matrices before raycasting.
    for(const car of sc.state.cars)sc.cars.get(car.id)?.body?.updateWorldMatrix(true,false);
    const cp=sc.pointForCar(ctx),picked=cp?sc.pick(cp.x,cp.y):null;row.carCenterHitTests++;
    if(picked!==ctx){row.carCenterMisses++;checked('car center hit picked wrong car',{requested:ctx,picked,point:cp});}
    if(!run(r))break;row.edges++;snapshots.push(st);cmds.push({kind,id:ctx});st=r.after;
    const k=[24,1,24,Math.floor(1+rand()*48)][g%4];for(let i=0;i<k;i++)checkFrame();
    if(aid&&g%2===0&&!didUndo&&cmds.length>=3&&st.status==='playing'){didUndo=true;row.undoCount++;cmds.pop();st=snapshots.pop();redo(st);hist.push('UNDO');}
    if(aid&&g%2===1&&!didRestart&&cmds.length>=3&&st.status==='playing'){didRestart=true;row.restartCount++;cmds=[];snapshots=[];st=init;redo(st);hist.push('RESTART');}
   }
   settle();if(sc.visualDelivered!==st.delivered)checked('score desynchronization',{delivered:sc.visualDelivered,expected:st.delivered});row.games++;row.failedGames+=Number(failed);row.wins+=Number(st.status==='won');
   if(stop&&failed)throw Error('L'+n+' game='+g+' '+JSON.stringify(row.issues));
  }
 }
 if(!Number.isFinite(row.minRamp))row.minRamp=null;if(!Number.isFinite(row.minGap))row.minGap=null;return row;
 },{n,baseline,rapid,stop:!!process.env.QA_FAIL_FAST,games,aid});report.rows.push(row);await fs.writeFile(out,JSON.stringify(report,null,2));console.log('L',n,'games',row.games,'edges',row.edges,'frames',row.frames,'reverse',row.maxBackstroke,'refused',row.refused,'first',row.issues[0]?.type);}
 const sum=k=>report.rows.reduce((a,r)=>a+Number(r[k]||0),0),max=k=>Math.max(0,...report.rows.map(r=>Number(r[k]||0)));report.totals={levels:report.rows.length,randomGames:sum('games'),wins:sum('wins'),frameSamples:sum('frames'),failedGames:sum('failedGames'),refused:sum('refused'),permittedDecisions:sum('edges')+sum('refused'),carCenterHitTests:sum('carCenterHitTests'),carCenterMisses:sum('carCenterMisses'),contacts:sum('contacts'),meshedContacts:sum('meshContacts'),maxBackstroke:max('maxBackstroke'),backstrokesOver0001:sum('backstrokeOver01mm'),backstrokesOver005:sum('backstrokeOver05'),backstrokesAboardTransition:sum('backstrokesAboardTransition'),maxYaw:max('maxYaw'),hullOverhangs:sum('meshRampOverhangs'),rampNotReady:sum('rampNotReady'),peakConcurrentRoad:max('maxActiveRoad'),airborneUpperClearPairs:sum('airborneUpperClearPairs'),projectedButVerticallyClearCrane:sum('physicalProjectedCraneOverlaps'),maxAirborneRearward:max('maxAirborneRearward'),grantedBays:sum('grantedBays'),usedCranes:sum('permittedCranes'),undos:sum('undoCount'),restarts:sum('restartCount'),noMooredWithWaiting:sum('noMooredWithWaiting'),noHullNearRampWithWaiting:sum('noHullNearRampWithWaiting'),maxNoMooredWithWaitingSeconds:max('maxNoMooredWithWaitingSeconds'),overlappingSameBerthFrames:sum('overlappingSameBerthFrames'),noMooredCauses:Object.fromEntries(['terminalGone','terminalDeparting','other'].map(k=>[k,report.rows.reduce((a,r)=>a+r.noMooredCauses[k],0)]))};
 report.changedDuringTest=[];for(const [f,digest] of Object.entries(report.hashes)){const now=createHash('sha256').update(await fs.readFile(join(root,f))).digest('hex');if(now!==digest)report.changedDuringTest.push(f);}if(report.changedDuringTest.length)report.errors.push('Tested source files changed before completion: '+report.changedDuringTest.join(', '));
 if(baseline)report.negativeControlReproduced=report.rows.some(r=>r.maxBackstroke>.05);report.pass=!report.errors.length&&report.rows.length===ids.length&&report.rows.every(r=>!r.issues.length&&!r.refused&&!r.contacts&&!r.rampOverhangs&&!r.meshContacts&&!r.meshRampOverhangs&&(!r.yields&&r.maxBackstroke<=.0001));if(!report.pass&&!baseline)process.exitCode=2;
} catch(e){report.errors.push(String(e.message));process.exitCode=2;console.error(String(e));}finally{await br?.close();await srv?.close();await fs.writeFile(out,JSON.stringify(report,null,2));}
