/** Real WebGL state & pointer intent. Exact timestamps use a fixed simulated
 * transport clock; they do not measure throughput on an actual device. */
import {createServer} from 'vite';import fs from 'node:fs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
process.env.VITE_REVIEW_QA='1';const server=await createServer({server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});await server.listen();const {chromium}=createRequire(import.meta.url)('playwright'),host='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.QA_CHROME||'/tmp/dock-rework-browser/google/chrome-headless-shell-linux64/chrome-headless-shell',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--no-sandbox']});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
 await page.goto(host);await page.waitForFunction(()=>window.__dockReview?.getState()?.totalCars&&window.__harborScene?.world,{},{timeout:120000});
 const data=await page.evaluate(async()=>{
  const {levels}=await import('/rework-levels.mjs'),core=await import('/rework-core.mjs');
  const sc=window.__harborScene,w=sc.world,answer={checks:[],unlocks:[],previewCounts:[]};sc.frame=()=>{};
  function ok(x,what){answer.checks.push({what,pass:!!x});if(!x)throw Error(what)}
  const l=levels[2],init=core.initial(l);sc.setState(init,l);sc.advance(.06);
  const dock=init.boats.find(b=>b.releaseBy),id=dock.releaseBy,ship=sc.ferries.get(dock.key),car=sc.cars.get(id);ok(ship.userData.fold>.98,'locked ferry raised at rest');
  ok(car.badge.userData.markerKind==='key'&&ship.badge.userData.markerKind==='lock'&&car.badge.userData.markerColor===ship.badge.userData.markerColor,'different silhouette, same enamel');
  ok(w.hatches.filter(a=>a.visible).length===l.closedCells.length,'all empty closed parking bays hatched');
  for(const [d,b] of init.boats.entries()){
   const n=w.previews[d].filter(o=>o.visible).map(o=>o.userData.color);ok(JSON.stringify(n)===JSON.stringify(init.ferries[d].slice(b.index+1,b.index+2).map(f=>f.color)),'correct per-quay forecast '+d);answer.previewCounts.push(n)
  }
  const pos=ship.badge.getWorldPosition(new w.THREE.Vector3()).project(w.camera),r=sc.canvas.getBoundingClientRect(),
   hit=sc.inspectLockedShip(r.left+(pos.x+1)*r.width*.5,r.top+(1-pos.y)*r.height*.5);ok(hit?.id===id&&car.glow.visible&&sc.state.moves===0,'closed-ship hit highlights key without taking a turn');
  const sound=[];sc.onSound=n=>{sound.push([n,sc.clock,car.userData.status]);};let s=init;
  const sol=core.solve(s).path;for(const a of sol){const t=core.dispatch(s,a);ok(sc.animate(t),'rapid legal tap '+a);s=t.after}
  const job=sc.jobs.find(j=>j.id===id&&j.dest==='board'),chosen=job.end,queue=sc.jobs.filter(j=>j.f===ship);ok(queue.every(j=>j.start>=chosen+.72-1e-6),'all boarding reservations wait for full ramp lowering');
  const f0=sc.clock;let half=false,last=1;while(sc.clock<chosen+1){sc.advance(Math.min(1/90,chosen+1-sc.clock),false);const f=ship.userData.fold;
   if(ship.userData.status==='moored'&&sc.clock<chosen-.001&&f<.999)throw Error('premature unlock');
   if(sc.clock>=chosen&&sc.clock<=chosen+.72&&ship.userData.status==='moored'&&f>.12&&f<.88)half=true;
   last=f;}
  ok(sound.filter(e=>e[0]==='unlockBell'&&e[2]==='aboard').length===1,'one unlock bell at physical boarding');
  ok(half,'moored ramp visibly interpolates');answer.unlocks.push({pilot:id,timeFromStart:chosen-f0,sounds:sound.filter(e=>e[0]==='unlockBell')});
  sc.setState(core.initial(levels[4]),levels[4]);sc.advance(.05);ok([...sc.cars.values()].some(c=>c.visible&&c.badge?.visible&&c.badge.userData.markerKind==='ticket'),'separate reserved-ticket mark on car');
  ok([...sc.ferries.values()].some(c=>c.visible&&c.badge?.visible&&c.badge.userData.markerKind==='ticket'),'separate reserved-ticket mark at deck berth');
  return answer;
 });assert.equal(errors.length,0);await page.evaluate(()=>{window.__dockReview.openLevel(3);window.__harborScene.advance(.2,true)});await page.screenshot({path:'evidence/campaign041/quay-signs-L3.png'});const out={browser:browser.version(),viewport:'390x844',errors,...data};fs.writeFileSync('evidence/campaign041/physical-signs.json',JSON.stringify(out,null,2));console.log('PASS',data.checks.length,data.unlocks,data.previewCounts);
}finally{await browser.close();await server.close()}
