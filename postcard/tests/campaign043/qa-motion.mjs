/** Independent visibility/geometry acceptance gate; run in postcard after npm ci.
 * QA_CHROME=/path/to/chrome-headless-shell NODE_PATH=/path/to/playwright node tests/campaign043/qa-motion.mjs
 * QA_ROOT=... to exercise baseline; QA_BASELINE=1 exercises 120 seeded games rather than the DAG.
 * The exhaustive DAG folds only equal future decision + persistent physical-bay states.
 * Per-edge player input timing is immaterial for car/car & asphalt tests ONLY when
 * ordinary car motion is serialized (asserted separately). Time is simulation time.
 */
import fs from 'node:fs/promises';import {resolve,join} from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {createServer} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright'),root=resolve(process.env.QA_ROOT||'.'),out=process.env.QA_OUT||'evidence/campaign043/qa-motion.json',baseline=!!process.env.QA_BASELINE,rapid=!!process.env.QA_RAPID,ids=(process.env.QA_IDS||Array.from({length:20},(_,i)=>i+1).join(',')).split(',').map(Number);
const report={method:baseline?'One solved route + five seeded random legal routes per level, rapid taps, actual scheduler and actual Three groups. Fixed 60Hz physics observations. Not human times or phone performance.':rapid?'120 heterogeneous rapid-input games: solver plus 5 seeded random legal routes per level, varying tap phase from one frame through three seconds and occasional full settlement. Same real 60 Hz position/contact/road-serialization checks as exhaustive audit.':'All reachable unaided decision/physical-bay states and all legal edges, including winning and losing paths AND the deterministic load/undo rehydration mapping, with actual production renderer reservations. Sample independently measured actual visible chassis transforms at 60Hz for each edge through final settling; check serial road jobs separately. Hull OBB .493599×1.060186, drawn-model ground footprint, conservative separating-axis test; .69 ramp half-width clipped at the quay and stern, no enter-water outside designated ramp. Direction measured from chassis nose, not gear flags. Opposite drift accumulated over each consecutive backwards stroke (not per-frame threshold). No pixel rendering per frame, real GLB/Three transforms; not a physical device or FPS test.',baseline,rapid,rows:[],errors:[],hashes:{}};
for(const fn of ['rework-core.mjs','rework-levels.mjs','photo-scene.mjs','three-paths.mjs','three-world.mjs','waiting-slots.mjs','three-forward-atlas.json','three-atlas.json'])try{report.hashes[fn]=createHash('sha256').update(await fs.readFile(join(root,fn))).digest('hex')}catch{}
let srv,br;try{
 srv=await createServer({root,cacheDir:'/tmp/dockside043-qa-vite'+(baseline?'old':'new')+ids[0],server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});await srv.listen();
 const base='http://127.0.0.1:'+srv.httpServer.address().port;
 br=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});report.browser=br.version();
 const page=await br.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});page.on('pageerror',e=>report.errors.push(e.message));
 await page.route(base+'/qa-probe',r=>r.fulfill({contentType:'text/html',body:'<canvas style="width:390px;height:693px"></canvas>'}));await page.goto(base+'/qa-probe');
 await page.evaluate(v=>window.isOld=v,baseline);await page.evaluate(async()=>{let {HarborScene}=await import('/photo-scene.mjs');window.s=new HarborScene(document.querySelector('canvas'));await s.ready;window.core=await import('/rework-core.mjs');window.ls=(await import('/rework-levels.mjs')).levels;window.pos=await import('/three-paths.mjs');if(!window.isOld)window.slots043=await import('/waiting-slots.mjs');const w=s.world;w.render=()=>{}; // remove rasterisation only; traffic uses native transforms
 // No full-world traversal on every tick; each relevant ancestor chain updated when read.
 w.scene.updateMatrixWorld=()=>{};
 if(!window.isOld){ // Keep actual 3D chassis hull vertices, incl. bank, ramp pitch, and ferry bobbing.
  s.setState(core.initial(ls[0]),ls[0]);const a=[...s.cars.values()][0].body.geometry.attributes.position;
  const {ConvexHull}=await import('/node_modules/three/examples/jsm/math/ConvexHull.js');
  const hull=new ConvexHull().setFromPoints(Array.from({length:a.count},(_,i)=>new w.THREE.Vector3().fromBufferAttribute(a,i)));
  const v=new Set;for(const f of hull.faces){let e=f.edge;do{v.add(e.head().point);e=e.next;}while(e!==f.edge)}
  window.carHull=[...v].flatMap(p=>[p.x,p.y,p.z]);}});
 for(const n of ids){
 const row=await page.evaluate(({n,baseline,rapid,stop})=>{
 const sc=s,w=sc.world,T=w.THREE,L=ls[n-1],init=core.initial(L),fps=60,eps=1.e-6,halfW=.493599/2,halfL=1.060186/2;
 const row={n,states:0,edges:0,terminalPaths:'0',allLegalPrefixes:'0',restoreAlternatives:0,games:0,failedGames:0,wins:0,refused:0,frames:0,roadPairs:0,allPairs:0,allJobs:0,waitDepartures:[0,0],maxSingleBackstep:0,maxBackstroke:0,maxStationaryWaitMotion:0,minGap:Infinity,minRamp:Infinity,maxActiveRoad:0,yields:0,blockedTaps:0,blockedFrames:0,maxBlockedStroke:0,meshCheckedPairs:0,meshContacts:0,meshRampOverhangs:0,contacts:0,rampOverhangs:0,issues:[]};
 const issue=(type,details)=>{if(row.issues.length<12)row.issues.push({type,...details})};
 const sep=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z,cc=Math.abs(p.c*q.c+p.s*q.s),ss=Math.abs(p.c*q.s-p.s*q.c);return Math.max(Math.abs(dx*p.c-dz*p.s)-halfW-halfW*cc-halfL*ss,Math.abs(dx*p.s+dz*p.c)-halfL-halfL*cc-halfW*ss,Math.abs(dx*q.c-dz*q.s)-halfW-halfW*cc-halfL*ss,Math.abs(dx*q.s+dz*q.c)-halfL-halfL*cc-halfW*ss)};
 const p3=new T.Vector3(),quat=new T.Quaternion(),ee=new T.Euler();const prev=new Map();let hist=[],ctx='',failed=false;
 function positions(){
  const o=[];for(const [id,c]of sc.cars){if(!c.visible)continue;const status=c.userData.status;if(status==='inactive'||(status==='aboard'&&!c.parent?.parent?.visible))continue;let x,z,yaw;
   if(c.parent===w.scene){x=c.position.x;z=c.position.z;yaw=c.rotation.y}else{c.updateWorldMatrix(true,false);p3.setFromMatrixPosition(c.matrixWorld);quat.setFromRotationMatrix(c.matrixWorld);yaw=ee.setFromQuaternion(quat,'YXZ').y;x=p3.x;z=p3.z}
   o.push({id,x,z,yaw,obj:c,c:Math.cos(yaw),s:Math.sin(yaw),status});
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
 const checked=(kind,more)=>{failed=true;issue(kind,{id:ctx,history:hist,...more})};
 function initPrev(){prev.clear();for(const p of positions())prev.set(p.id,{...p,neg:0})}
 function checkFrame(dt=1/fps){
  sc.advance(dt,false);let a=positions(),road=0;row.frames++;
  for(let i=0;i<a.length;i++){const p=a[i],old=prev.get(p.id),ground=p.status!=='aboard',drive=p.status==='driving'||p.status==='yielding';road+=Number(drive);
   let neg=old?.neg||0;
   if(old&&old.status!=='aboard'){const dx=p.x-old.x,dz=p.z-old.z,delta=Math.hypot(dx,dz);const yaw=old.yaw+.5*Math.atan2(Math.sin(p.yaw-old.yaw),Math.cos(p.yaw-old.yaw));const dot=-dx*Math.sin(yaw)-dz*Math.cos(yaw);
    if(p.status==='waiting'&&old.status==='waiting'){row.maxStationaryWaitMotion=Math.max(row.maxStationaryWaitMotion,delta);if(delta>.0001)checked('waiting car moved without departure',{car:p.id,delta})}
    if(dot < -1e-8){neg-=dot;row.maxSingleBackstep=Math.max(row.maxSingleBackstep,-dot);row.maxBackstroke=Math.max(row.maxBackstroke,neg);if(neg>.050001){if(baseline)failed=true;else checked('backstroke',{car:p.id,dot,neg,status:p.status,before:old.status})}}
    else if(dot>1e-8)neg=0;
   }prev.set(p.id,{...p,neg});
   if(drive&&p.z-.85<=w.EDGE){const j=sc.jobs.find(j=>j.id===p.id&&j.start<=sc.clock&&j.end>sc.clock),d=j?.f?.userData.dock;const c=sets(p);
    let margin=Infinity;
    if(d==null){margin=Math.min(...c.map(q=>q[1]-w.EDGE))}else{
     const berth=d?w.B:w.A,poly=clip(clip(c,w.EDGE,-1),berth.z+w.STERN,1);if(poly.length)margin=.69-Math.max(...poly.map(q=>Math.abs(q[0]-berth.x)));
    }
    if(hullCloud.length&&(margin<.5||p.z< w.EDGE-.45)){let poly=meshPoly(p),actual=Infinity;if(d==null)actual=Math.min(...poly.map(q=>q[1]-w.EDGE));else{const berth=d?w.B:w.A,section=clip(clip(poly,w.EDGE,-1),berth.z+w.STERN,1);if(section.length)actual=.69-Math.max(...section.map(q=>Math.abs(q[0]-berth.x)));const deck=clip(poly,berth.z+w.STERN,-1);if(deck.length)actual=Math.min(actual,.71-Math.max(...deck.map(q=>Math.abs(q[0]-berth.x))),Math.min(...deck.map(q=>q[1]-(berth.z-.745))));}
     if(actual < -eps){row.meshRampOverhangs++;checked('tilted GLB footprint beyond ramp',{car:p.id,dock:d??null,from:j?.from??null,dest:j?.dest??null,actual,nominal:margin,x:p.x,z:p.z,yaw:p.yaw,tiltX:p.obj.tilt.rotation.x,tiltZ:p.obj.tilt.rotation.z});}}
    row.minRamp=Math.min(row.minRamp,margin);if(margin < -eps){row.rampOverhangs++;checked('ramp or non-ramp shore crossing',{car:p.id,margin})}
   }
   for(let j=0;j<i;j++){const q=a[j];if(Math.abs(p.x-q.x)>1.65||Math.abs(p.z-q.z)>1.65)continue;const gap=sep(p,q);row.allPairs++;if(drive||q.status==='driving')row.roadPairs++;
    if(hullCloud.length&&gap<.5&&(drive||q.status==='driving')){
     const bound=c=>{const rot=c.obj.tilt.rotation;return .50*(Math.abs(Math.sin(rot.x))+Math.abs(Math.sin(rot.z)))+.003+(c.status==='aboard'?.085:0)};
     if(gap<=bound(p)+bound(q)){row.meshCheckedPairs++;if(!separatePoly(meshPoly(p),meshPoly(q))){row.meshContacts++;checked('tilted GLB footprints overlap',{a:p.id,b:q.id,gap});}}
    }
    row.minGap=Math.min(row.minGap,gap);if(gap < -eps){row.contacts++;checked('contact',{a:p.id,b:q.id,gap,status:[p.status,q.status]})}}
  }row.maxActiveRoad=Math.max(row.maxActiveRoad,road);if(!baseline&&road>1)checked('ordinary road reservations overlapped',{road});
 }
 function run(r){const ok=sc.animate(r);if(!ok){row.refused++;checked('legal tap unreservable',{error:sc.lastPlanningError});return false}
  row.allJobs+=r.events.filter(e=>e.type==='wait'||e.type==='board').length;
  for(const e of r.events)if(e.type==='board'&&e.source!=='convoy')row.waitDepartures[e.dock]++;
  if(sc.yieldJobs.length){row.yields++;if(!baseline)checked('waiting yield scheduled',{count:sc.yieldJobs.length})}
  return true;
 }
 function settle(){let i=0;while(sc.busy&&i++<24000)checkFrame();if(sc.busy)checked('stuck',{});}
 function loc(){return sc.state.waiting.map(c=>[c.id,sc.plan.get(c.id)?.slot])}
 if(baseline||rapid){
  let seed=n*101+91;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let g=0;g<6;g++){let st=init;hist=[];failed=false;sc.setState(st,L);initPrev();const sol=core.solve(st).path||[];
   while(st.status==='playing'){const choices=core.legalMoves(st);let a=g===0?sol[hist.length]:choices[Math.floor(rand()*choices.length)];if(!a)throw Error('missing decision');let r=core.dispatch(st,a);ctx=a[0];hist.push(ctx);if(!run(r))break;row.edges++;st=r.after;if(!rapid||g<=1)checkFrame();else if(g===5&&hist.length%3===0)settle();else for(let i=0,k=[2,18,70,181][(hist.length+g)%4];i<k;i++)checkFrame();}
   settle();row.games++;row.failedGames+=Number(failed);row.wins+=Number(st.status==='won');}
 }else{
  const k=(st,slots)=>JSON.stringify([st.cars.map(c=>c.id),st.waiting.map(c=>c.id),slots,st.boats.map(b=>b?[b.index,b.loaded,b.clean]:null),st.relays.slice().sort(),st.status]);
  const nodes=[{st:init,slots:[],p:[],out:[]}],byKey=new Map([[k(init,[]),0]]);
  function enqueue(st,slots,p){const kk=k(st,slots),j=byKey.get(kk);if(j!=null)return j;const i=nodes.length;byKey.set(kk,i);nodes.push({st,slots,p,out:[]});return i}
  function restore(node){const {st,slots}=node;sc.clock=0;
   // Actual shipping sync replays commands on load/undo rather than guessing slots.
   const replay=slots043.replayWaitingSlots(L,node.p.map(id=>({kind:'drive',id})));
   if(JSON.stringify(st.waiting.map(c=>[c.id,replay.get(c.id)]))!==JSON.stringify(slots))checked('rehydrated bays differ from live reservations',{slots,replay:[...replay]});
   sc.setState(st,L,replay);initPrev();}
  // Rejected taps do not change the decision state. At least once per level, exercise each
  // distinct reason on a real blocked car, including a direct interruption of another nudge.
  const tried=new Set();function verifyBlocked(node){for(const c of node.st.cars){const r=core.preview(node.st,c.id);if(r.ok||r.reason==='finished'||tried.has(r.reason))continue;tried.add(r.reason);restore(node);
   const other=node.st.cars.find(o=>o.id!==c.id&&!core.preview(node.st,o.id).ok);
   if(other){sc.blocked(other.id,core.preview(node.st,other.id).blockerId);sc.advance(.06,false);}
   sc.blocked(c.id,r.blockerId);row.blockedTaps++;if(other&&Math.abs(sc.cars.get(other.id).tilt.position.z)>.000001)checked('interrupted bump stuck',{id:other.id});
   const g=sc.cars.get(c.id);let previous=0,neg=0;for(let i=0;i<42;i++){sc.advance(1/fps,false);row.blockedFrames++;const z=g.tilt.position.z,dz=z-previous;neg=dz>0?neg+dz:dz<0?0:neg;row.maxBlockedStroke=Math.max(row.maxBlockedStroke,neg);previous=z;}
   if(row.maxBlockedStroke>.050001||Math.abs(previous)>eps)checked('blocked nudge reverses or fails to reset',{id:c.id,neg:row.maxBlockedStroke,previous});}}
  for(let i=0;i<nodes.length;i++){
   const node=nodes[i],st=node.st;hist=node.p;row.states++;const choices=core.legalMoves(st);
   if(!choices.length)continue;verifyBlocked(node);
   for(const a of choices){failed=false;restore(node);ctx=a[0];const r=core.dispatch(st,a);row.edges++;if(!run(r)){if(stop)throw Error('unreservable L'+n+' '+JSON.stringify(row.issues));continue}
    const places=loc();settle();if(sc.visualDelivered!==r.after.delivered)checked('score desynchronization',{delivered:sc.visualDelivered,expected:r.after.delivered});
    if(stop&&failed)throw Error('L'+n+' '+JSON.stringify(row.issues));node.out.push(enqueue(r.after,places,[...node.p,a[0]]));
   }
  }
  let terminals=0n,prefixes=0n;const ways=Array(nodes.length).fill(0n);ways[0]=1n;for(const i of nodes.map((_,i)=>i).sort((a,b)=>nodes[a].st.moves-nodes[b].st.moves)){prefixes+=ways[i];if(!nodes[i].out.length)terminals+=ways[i];else for(const j of nodes[i].out)ways[j]+=ways[i];}
  row.terminalPaths=String(terminals);row.allLegalPrefixes=String(prefixes);
 }
 if(!Number.isFinite(row.minRamp))row.minRamp=null;if(!Number.isFinite(row.minGap))row.minGap=null;return row;
 },{n,baseline,rapid,stop:!!process.env.QA_FAIL_FAST});report.rows.push(row);await fs.writeFile(out,JSON.stringify(report,null,2));console.log('L',n,'states',row.states,'edges',row.edges,'frames',row.frames,'reverse',row.maxBackstroke,'failures',row.issues.slice(0,1));}
 if(baseline)report.negativeControlReproduced=report.rows.some(r=>r.maxBackstroke>.05);report.pass=!report.errors.length&&report.rows.length===ids.length&&report.rows.every(r=>!r.issues.length&&!r.refused&&!r.contacts&&!r.rampOverhangs&&!r.meshContacts&&!r.meshRampOverhangs&&(!r.yields&&r.maxBackstroke<=.05));if(!report.pass&&!baseline)process.exitCode=2;
} catch(e){report.errors.push(String(e.message));process.exitCode=2;console.error(String(e));}finally{await br?.close();await srv?.close();await fs.writeFile(out,JSON.stringify(report,null,2));}
