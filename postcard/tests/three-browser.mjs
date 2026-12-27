/** Real touch input, read actual Three.js mesh matrices, sample every 1/30 game-second.
 * QA_BUILD=dist-review QA_CHROME=/path/to/chrome node tests/three-browser.mjs
 * Requires Node Playwright and Python (Pillow, NumPy, SciPy). Build with VITE_REVIEW_QA=1.
 * No game state is injected. Only rAF timing is held after boot; the scene's own
 * advance() runs exactly once per fixed step; optional QA_RENDER_EVERY=1 asks GPU
 * to draw every frame too, rather than sampled frames. NOT a device FPS benchmark.
 */
import fs from 'node:fs/promises';import {gzipSync} from 'node:zlib';import http from 'node:http';import {join,resolve,extname} from 'node:path';import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';import assert from 'node:assert/strict';import {box,gap,clipZ} from './three-math.mjs';
import {initial,optimum} from '../rework-core.mjs';import {levels} from '../rework-levels.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const chrome=process.env.QA_CHROME||'/tmp/dock-rework-browser/google/chrome-headless-shell-linux64/chrome-headless-shell',dir=resolve(process.env.QA_BUILD||'dist-review'),out=resolve(process.env.QA_OUT||'evidence/three-qa');await fs.mkdir(out,{recursive:true});
const key='dockside.jam.sunny.v1',errors=[],requests=new Set(),checks=[],trace=[],poses=[],samples=[],carTelemetry=[];let meshClosest=null,meshRamp=null,closest=null,rampMin=null,carPairs=0,rampSamples=0,scorePrev=null,highestYaw=null,priorCars=new Map(),creditsForCar=new Map(),credited=new Set(),firstBad={},server,browser,base;
const check=(label,pass,details)=>{checks.push({label,pass:Boolean(pass),details});console.log(label,pass,details??'')},note=(key,value)=>{if(!firstBad[key]){firstBad[key]=value;console.warn('FIRST FAIL',key,JSON.stringify(value))}},renderEvery=Number(process.env.QA_RENDER_EVERY||30);
assert(gap(box(0,0,0),box(.5,0,0))>.049);assert(gap(box(0,0,0),box(.4,0,0))<-.049);assert(clipZ(box(0,0,0),0,1).length===4);
const mime={html:'text/html',mjs:'application/javascript',js:'application/javascript',css:'text/css',json:'application/json',png:'image/png',svg:'image/svg+xml',webp:'image/webp',glb:'model/gltf-binary'};
function inspect(frame) {
 const {t,c,f,ships,score,count,delivered,bonuses,moves,edge,stern,foot,berths}=frame;let carIds=new Set(c.map(q=>q.id)); if(carIds.size!==c.length)note('duplicate',frame.t);
 carTelemetry.push([t,delivered,score,c.map(q=>[q.id,q.status,q.x,q.y,q.z,q.yaw])]);
 const bodies=c.map(o=>[o,box(o.x,o.z,o.yaw)]);
 for(let i=0;i<bodies.length;i++){const [a,A]=bodies[i];
  const previous=priorCars.get(a.id);if(previous&&t-previous.t<.034&&(a.status==='driving'||previous.status==='driving')){const change=Math.abs(Math.atan2(Math.sin(a.yaw-previous.yaw),Math.cos(a.yaw-previous.yaw)));if(!highestYaw||change>highestYaw.change)highestYaw={t,change,id:a.id,distance:Math.hypot(a.x-previous.x,a.z-previous.z),before:previous.yaw,after:a.yaw};if(change>.6)note('snappedHeading',highestYaw);}priorCars.set(a.id,{...a,t});
  if(a.status==='aboard')credited.add(a.id);if(a.scale.some(k=>Math.abs(k-1)>1.e-5))note('carScale',{t,id:a.id,scale:a.scale});
  for(let j=0;j<i;j++){const [b,B]=bodies[j],d=gap(A,B);carPairs++;const actual=gap(box(a.x,a.z,a.yaw,.493599,1.060186),box(b.x,b.z,b.yaw,.493599,1.060186));if(!meshClosest||actual<meshClosest.gap)meshClosest={t,gap:actual,ids:[a.id,b.id],status:[a.status,b.status]};if(actual< -1e-6)note('fullBodyEnvelope',meshClosest);if(!closest||d<closest.gap)closest={t,gap:d,ids:[a.id,b.id],status:[a.status,b.status],poses:[[a.x,a.z,a.yaw],[b.x,b.z,b.yaw]]};if(d< -1e-6)note('carContact',closest)}
  if(a.status==='driving'){
   // Evaluate the part of the footprint suspended between land and the actual
   // stern hinge. The berth closest to the intersecting polygon must be valid.
   const lo=berths[0][1]+stern;const realStrip=clipZ(clipZ(box(a.x,a.z,a.yaw,.493599,1.060186),lo,1),edge,-1);
   if(realStrip.length){let actual=.69-Math.min(...berths.map(([x])=>Math.max(...realStrip.map(v=>Math.abs(v[0]-x)))));if(!meshRamp||actual<meshRamp.gap)meshRamp={t,id:a.id,gap:actual};if(actual< -1e-6)note('fullBodyRamp',meshRamp)}
   const strip=clipZ(clipZ(A,lo,1),edge,-1);
   if(strip.length){const maxX=Math.min(...berths.map(([x])=>Math.max(...strip.map(v=>Math.abs(v[0]-x)))));const gap=.69-maxX;rampSamples++;if(!rampMin||gap<rampMin.gap)rampMin={t,id:a.id,gap};if(gap< -1e-6)note('ramp',rampMin)}
  }
 }
 if(count!==delivered||delivered!==credited.size)note('prematureOrLateCount',{t,count,delivered,actualDistinctAboard:credited.size,ids:[...credited]});
 const charged=process.env.QA_EARLY_MOVE_COST==='1'?moves:[...credited].filter(id=>creditsForCar.has(id)).length;
 if(score!==Math.max(0,100*delivered+250*bonuses-25*charged))note('score',{t,score,delivered,bonuses,moves});
 if(scorePrev!==null&&score>scorePrev.score&&delivered===scorePrev.delivered)note('scoreWithoutArrival',{t,score,scorePrev});scorePrev={score,delivered};
 for(let boat of ships)if(boat.load>4)note('capacity',{t,boat});
 if(!samples.length||samples.at(-1).delivered!==delivered)samples.push({t,delivered,score,ids:[...credited]});poses.push({t,f});
}
try{
 server=http.createServer(async(req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).replace(/^\/postcard\//,'')||'index.html';if(path.includes('..'))throw 0;let b=await fs.readFile(join(dir,path));res.writeHead(200,{'content-type':mime[extname(path).slice(1)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port+'/postcard/';browser=await chromium.launch({executablePath:chrome,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']});const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});page.setDefaultTimeout(45000);
 page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE',e)});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('request',r=>requests.add(r.url()));
 await page.addInitScript(()=>{let upAt=0;window.__qaUpTimes=[];window.addEventListener('pointerup',()=>{upAt=performance.now()},true);window.addEventListener('pointerup',()=>{window.__qaUpTimes.push(performance.now()-upAt)},false);const raf=window.requestAnimationFrame.bind(window),held=[];window.requestAnimationFrame=f=>raf(t=>window.__qaHold?held.push(f):f(t));window.__qaFreeze=()=>{window.__qaHold=true};window.__qaUnfreeze=()=>{window.__qaHold=false;for(let f of held.splice(0))raf(f)};});
 await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__harborScene?.world&&window.__dockReview?.getState(),{},{timeout:65000});await page.evaluate(()=>__qaFreeze());console.log('BOOTED');
 const geo=await page.evaluate(()=>{let s=__harborScene,w=s.world,hs=[...s.ferries.values()][0].hull.geometry;let enc=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let ss='';for(let i=0;i<b.length;i+=16000)ss+=String.fromCharCode(...b.subarray(i,i+16000));return btoa(ss)};
 return {water:w.WATER,vertices:enc(hs.attributes.position.array),indices:enc(new Uint32Array(hs.index.array)),vp:new w.THREE.Matrix4().multiplyMatrices(w.camera.projectionMatrix,w.camera.matrixWorldInverse).elements};});await fs.writeFile(join(out,'geometry.json'),JSON.stringify(geo));
 const solver=optimum(initial(levels[0]),{tapOnly:true});console.log('solver',JSON.stringify(solver));const play=process.env.QA_PLAY==='solver'?solver.path.map(ids=>ids[0]):process.env.QA_PLAY==='right'?['c3_0','c3_1','c3_2','c0_0','c2_1','c0_2','c2_0']:['c0_0','c3_0','c3_1','c2_1','c0_2','c3_2','c2_0'];
 check('7-move optimum and 4x3, deck capacity <=4',solver.moves===7&&levels[0].cars.length===12&&levels[0].ferries.flat().every(b=>b.capacity<=4),solver);
 const grab=async(n)=>{const arr=await page.evaluate(([n,every])=>{let rows=[];const s=__harborScene,w=s.world;for(let i=0;i<n;i++){window.__numSteps=(window.__numSteps||0)+1;s.advance(1/30,__numSteps%every===0);const a=s.audit(),state=__dockReview.getState(),d=document.querySelector('.dj2-count'),coin=document.querySelector('.dj2-purse strong');
  rows.push({t:a.clock,c:a.cars,ships:a.ferries,f:a.ferries.map(q=>{const f=s.ferries.get(q.id),bp=q.dock?w.B:w.A;return[q.id,[...f.hull.matrixWorld.elements],Math.hypot(f.position.x-bp.x,f.position.z-bp.z)<1e-5]}),delivered:a.delivered,bonuses:a.bonuses,moves:state.moves,count:parseInt(d?.textContent?.match(/\d+/)?.[0]??'-1'),score:Number((coin?.textContent??'-1').replace(/[^\d-]/g,'')),edge:w.EDGE,stern:w.STERN,foot:w.RAMP_FOOT,berths:[[w.A.x,w.A.z],[w.B.x,w.B.z]],busy:s.busy});
 }return rows},[n,renderEvery]);for(const f of arr)inspect(f);return arr.at(-1).busy};
 await grab(1);const tap=async(id,p)=>{let pt=await page.evaluate(id=>__dockReview.pointForCar(id),id);assert(pt,'Missing '+id);await page.touchscreen.tap(pt.x,pt.y);let state=await page.evaluate(()=>__dockReview.getState());assert.equal(state.moves,p,'native tap '+id+' / '+await page.evaluate(()=>__harborScene.lastPlanningError||'not dispatched'));let group=await page.evaluate(([key,i])=>JSON.parse(localStorage[key]).attempt.moves[i-1],[key,p]);creditsForCar.set(group[0],p);const inputHandlerMs=await page.evaluate(()=>__qaUpTimes.at(-1));trace.push({id,pt,moves:state.moves,group,inputHandlerMs});assert.equal(state.moves,p,'native tap '+id);};
 for(let i=0;i<play.length;i++){await tap(play[i],i+1);await grab(i===0?12:3)}
 console.log('Seven native taps',trace.map(x=>x.moves));let active=true;for(let j=0;j<600&&active;j++)active=await grab(30);assert(!active,'all voyages must end');await page.locator('.dj2-shade[data-screen=won]').waitFor({state:'visible',timeout:8500});
 check('Clean seven native touches win 3 stars',trace.length===7&&(await page.evaluate(key=>JSON.parse(localStorage[key]).records[1]?.stars,key))===3);check('Pose-based delivery and score gates; all 12 witnessed',credited.size===12&&!firstBad.prematureOrLateCount&&!firstBad.score&&!firstBad.scoreWithoutArrival,samples);check('Every tested pair separated',!firstBad.carContact&&carPairs>0,closest);check('No overhang from any driving car onto unsupported water',!firstBad.ramp&&rampSamples>0,rampMin);check('Unity car scale, all ferries <=4',!firstBad.carScale&&!firstBad.capacity);await fs.writeFile(join(out,'poses.json'),JSON.stringify(poses));await fs.writeFile(join(out,'actual-cars.json.gz'),gzipSync(JSON.stringify({columns:['time','delivered','score','cars[id,status,x,y,z,yaw]'],frames:carTelemetry})));
 let hullTxt=execFileSync('python',['tests/three-hull.py',out,join(dir,'scene3d/sea.png')],{encoding:'utf8',env:{...process.env,OPENBLAS_NUM_THREADS:'1'}});let h=JSON.parse(hullTxt);check('Unmoored hull never overlaps dark land',h.land.length===0&&h.sailingInFrameSamples>0,h);check('No ship/ship hull contact',h.shipContact.length===0,h.minimumShipGap);
 await page.evaluate(()=>__qaUnfreeze());check('No page/console errors',!errors.length,errors);check('No external network',![...requests].some(x=>/^http/.test(x)&&!x.startsWith(base)));
}catch(e){console.error(e);errors.push(String(e.stack||e))}finally{await fs.writeFile(join(out,'report.json'),JSON.stringify({browser:browser?.version(),method:'native touchscreen on 390×844, DPR1. Fixed-step browser scene at 30Hz, every '+renderEvery+'th transform step rendered. No physical device/FPS claim.',checks,trace,carPairs,rampSamples,frames:poses.length,closest,rampMin,meshClosest,meshRamp,highestYaw,firstBad,score:samples,errors},null,2));await browser?.close();server?.close();if(errors.length||Object.keys(firstBad).length||checks.some(c=>!c.pass))process.exitCode=1}
