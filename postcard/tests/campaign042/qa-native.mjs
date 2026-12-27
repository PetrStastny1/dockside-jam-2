/** Native Chromium touch, real 3D scheduler; fixed 30 Hz scene clock, not device FPS.
 * QA_CHROME=/usr/bin/chromium node tests/campaign042/qa-native.mjs
 * QA_ROOT may point to a pristine db266fb postcard/ to rerun the identical timing
 * protocol. QA_BASELINE=1 skips the new independent-lane-only test on the old build.
 * Set QA_OUT to redirect the JSON report. Requires Vite, three and Playwright. */
import fs from 'node:fs/promises';import {resolve,join} from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createServer} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright'),root=resolve(process.env.QA_ROOT||'.'),out=process.env.QA_OUT||'evidence/campaign042/qa-native.json',baseline=!!process.env.QA_BASELINE;
const report={method:'Native touch events, initial empty campaign, 390x844 Chromium. Solver route, immediate taps without waiting, fixed 30Hz scene progression to last physical boarding and then all ferries settled. Not human duration or physical mobile FPS.',baseline,levels:[],interruptions:[],errors:[],external:[],hashes:{}};
for(const fn of ['rework-core.mjs','rework-levels.mjs','photo-scene.mjs','three-world.mjs','public/scene3d/sea.png','public/scene3d/plate.webp'])report.hashes[fn]=createHash('sha256').update(await fs.readFile(join(root,fn))).digest('hex');
process.env.VITE_REVIEW_QA='1';
let server,browser;try{server=await createServer({root,cacheDir:process.env.QA_CACHE||('/tmp/dockside042-vite-'+(baseline?'old':'new')),server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
browser=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
report.browser=browser.version();let page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,locale:'cs-CZ'});page.setDefaultTimeout(90000);
page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});page.on('request',req=>{if(req.url().startsWith('http')&&!req.url().startsWith(origin+'/'))report.external.push(req.url())});
await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__dockReview?.getState()&&window.__harborScene?.world,null,{timeout:120000});
await page.evaluate(()=>{__harborScene.frame=()=>{};window.__sounds=[];const s=__harborScene.onSound;__harborScene.onSound=n=>{window.__sounds.push([n,__harborScene.clock]);s?.(n)}});
const native=async(id)=>{const p=await page.evaluate(id=>__dockReview.pointForCar(id),id);assert(p,'missing touch point '+id);await page.touchscreen.tap(p.x,p.y)};
let testcase=null;
for(let n=1;n<=20;n++){
 const start=await page.evaluate(()=>({n:__dockReview.level(),c:__harborScene.clock,count:__dockReview.getState().totalCars,path:__dockReview.solve().path.map(a=>a[0])}));assert.equal(start.n,n);let snap=null;
 for(let i=0;i<start.path.length;i++){await native(start.path[i]);
  if(!baseline&&!testcase&&i<start.path.length-1){snap=await page.evaluate(()=>{const s=__harborScene,a=s.boatJobs.filter(j=>!j.shunt);for(const l of a.filter(x=>x.dock===0))for(const r of a.filter(x=>x.dock===1)){const t=Math.max(l.start+.7,r.start+.7),end=Math.min(l.end-.7,r.end-.7);if(end>t+.1)return {time:t+.05-s.clock,l:l.kind,r:r.kind}}return null});
    if(snap)testcase={level:n,prefix:start.path.slice(0,i+1),...snap};}}
 const v=await page.evaluate(()=>{const s=__harborScene,st=__dockReview.getState();let frame=0,last=null,overlap=0,halfMoored=0,halfDrift=0,shunts=s.boatJobs.filter(j=>j.shunt).length;const orig=s.clock,sol=st.status==='won'&&st.moves===st.totalCars;
 while(s.busy&&frame++<12000){s.advance(1/30,false);if(s.visualDelivered===st.totalCars&&last==null)last=s.clock-orig;let d=new Set([...s.ferries.values()].filter(f=>f.visible&&['departing','arriving'].includes(f.userData.status)).map(f=>f.userData.dock));if(d.size===2)overlap++;if(d.has(1)){let f=[...s.ferries.values()].find(x=>x.visible&&x.userData.dock===0&&x.userData.status==='moored'&&x.userData.load>0&&x.userData.load<x.userData.spec.capacity);if(f){halfMoored++;halfDrift=Math.max(halfDrift,Math.hypot(f.position.x-s.world.A.x,f.position.z-s.world.A.z),Math.abs(f.rotation.y))}}}
 return {sol,moves:st.moves,delivered:s.visualDelivered,errors:__dockReview.visual().rendererFailures,shunts,lastDeliverySeconds:last,allSettledSeconds:s.clock-orig,bothSailingFrames:overlap,partialWestMooredSamples:halfMoored,maxMooredDrift:halfDrift,frames:frame}});
 assert(v.sol&&v.moves===v.delivered&&!v.errors&&v.frames<12000&&v.lastDeliverySeconds!==null,'L'+n+' native path or animation failed '+JSON.stringify(v));if(!baseline){assert.equal(v.shunts,0);assert(v.maxMooredDrift<1e-8)}await page.waitForFunction(()=>__dockReview.visual().screen==='won',null,{timeout:8000,polling:50});
 report.levels.push({n,...v});if(n===1||n%5===0)console.log('PASS L'+n); if(n<20){const p=await page.locator('[data-cmd=next]').last().boundingBox();assert(p,'next');await page.touchscreen.tap(p.x+p.width/2,p.y+p.height/2)}
}
const mean=k=>report.levels.reduce((x,r)=>x+r[k],0)/report.levels.length;
report.summary={levels:20,nativeCarTaps:report.levels.reduce((x,r)=>x+r.moves,0),meanLastDeliverySeconds:mean('lastDeliverySeconds'),meanAllSettledSeconds:mean('allSettledSeconds'),bothSailingFrames:report.levels.reduce((x,r)=>x+r.bothSailingFrames,0),shunts:report.levels.reduce((x,r)=>x+r.shunts,0),partialWestMooredSamples:report.levels.reduce((x,r)=>x+r.partialWestMooredSamples,0),maxMooredDrift:Math.max(...report.levels.map(r=>r.maxMooredDrift))};
if(!baseline){
 assert(testcase,'missing natural east/west concurrent example');
 for(const action of ['undo','restart']){
  await page.evaluate(n=>__dockReview.openLevel(n),testcase.level);let expected;
  for(let i=0;i<testcase.prefix.length;i++){if((action==='restart'&&i===0)||(action==='undo'&&i===testcase.prefix.length-1))expected=await page.evaluate(()=>__dockReview.getState());await native(testcase.prefix[i]);}
  const before=await page.evaluate(t=>{const s=__harborScene;for(let i=0;i<Math.ceil(t*60);i++)s.advance(1/60,false);return [...s.ferries.values()].filter(f=>f.visible&&['arriving','departing'].includes(f.userData.status)).map(f=>({dock:f.userData.dock,status:f.userData.status}))},testcase.time);
  assert(new Set(before.map(f=>f.dock)).size===2,'both ships actually underway '+JSON.stringify(before));
  const b=await page.locator('[data-cmd='+action+']').first().boundingBox();assert(b,action+' button');await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
  const post=await page.evaluate(()=>{const s=__harborScene,initialSounds=__sounds.length;for(let i=0;i<600;i++)s.advance(1/30,false);return {state:__dockReview.getState(),delivered:s.visualDelivered,clock:s.clock,busy:s.busy,queues:[s.boatJobs.length,s.jobs.length,s.events.length],extraSounds:__sounds.length-initialSounds,boats:[...s.ferries.values()].filter(f=>f.visible).map(f=>({key:f.userData.id,dock:f.userData.dock,status:f.userData.status,x:f.position.x,z:f.position.z}))}});
  assert.deepEqual(post.state,expected);assert.equal(post.delivered,expected.delivered);assert.deepEqual(post.queues,[0,0,0]);assert.equal(post.extraSounds,0);assert(!post.busy);assert(post.boats.every(f=>f.status==='moored'));
  const tryid=await page.evaluate(()=>__dockReview.solve().path[0][0]);await native(tryid);assert.equal(await page.evaluate(()=>__dockReview.getState().moves),expected.moves+1);
  report.interruptions.push({action,level:testcase.level,movesBefore:testcase.prefix.length,before,restoredMoves:expected.moves,staleCallbacks:post.extraSounds,queues:post.queues,resumed:true});
 }
}
assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);report.pass=true;console.log(JSON.stringify({summary:report.summary,interruptions:report.interruptions}));
}catch(e){console.error(e);report.errors.push(String(e.stack||e));report.pass=false;process.exitCode=1}finally{await fs.writeFile(out,JSON.stringify(report,null,2));await browser?.close();await server?.close()}
