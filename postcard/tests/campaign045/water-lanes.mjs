/** Test the shipping HarborScene in Chromium. Real models, transforms, ramp,
 * sloping/bobbing hull + unmodified source chart. Python certifies intermediate
 * phases as well (not just screenshots). Run from postcard/. */
import fs from 'node:fs/promises';import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';import {execFileSync} from 'node:child_process';import {createRequire} from 'node:module';import {createServer} from 'vite';import {createHash} from 'node:crypto';
const {chromium}=createRequire(import.meta.url)('playwright'),dir=await fs.mkdtemp(join(tmpdir(),'water045-'));
const server=await createServer({configFile:false,root:process.cwd(),cacheDir:join(dir,'vite'),server:{port:0,host:'127.0.0.1',hmr:false,watch:null}});await server.listen();let br;
try{
 br=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
 const origin='http://127.0.0.1:'+server.httpServer.address().port,p=await br.newPage({viewport:{width:390,height:844},deviceScaleFactor:1}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.route(origin+'/sea-test',r=>r.fulfill({contentType:'text/html',body:'<canvas style="width:390px;height:693.3px"></canvas>'}));await p.goto(origin+'/sea-test');
 const data=await p.evaluate(async()=>{
  const {HarborScene}=await import('/photo-scene.mjs'),core=await import('/rework-core.mjs'),{levels}=await import('/rework-levels.mjs'),{FERRY_LEG_045:T,FERRY_HEADWAY_045:D,renderVoyage045}=await import('/voyage044.mjs');
  const sc=new HarborScene(document.querySelector('canvas'));await sc.ready;const w=sc.world,lv=levels.find(l=>l.ferries.every(d=>d.length>=2)),init=core.initial(lv);
  sc.setState(init,lv);const hz=1200,N=Math.ceil(T*hz),phase=[],cases=[],h=sc.ferries.get(init.boats[0].key),g=h.hull.geometry;g.computeBoundingBox();
  const geo={water:w.WATER,box:[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()],vp:new w.THREE.Matrix4().multiplyMatrices(w.camera.projectionMatrix,w.camera.matrixWorldInverse).elements,
    ramp:{stern:w.STERN,length:w.RAMP,width:h.ramp.children[0].geometry.parameters.width},docks:[w.A.toArray(),w.B.toArray()]};
  for(let d=0;d<2;d++)for(const out of [false,true]){
   const f=sc.ferries.get(init.boats[d].key),j={b:f,kind:out?'depart':'arrive',start:0,dock:d};const samples=[];
   for(let i=0;i<=N;i++){const t=i*T/N,fp=renderVoyage045(w,j,t);samples.push([f.position.x,f.position.z,f.rotation.y,fp.fold]);}
   phase.push({dock:d,out,samples});
  }
  for(const plan of [['depart','depart'],['arrive','arrive'],['depart','arrive'],['arrive','depart'],['swap','moored'],['moored','swap'],['swap','swap']]){
   const st=core.initial(lv);sc.setState(st,lv);const start=sc.clock+.025,did=[];
   for(let d=0;d<2;d++){const b=st.boats[d],f=sc.ferries.get(b.key);if(plan[d]==='moored')continue;
    if(plan[d]==='arrive')f.visible=false;
    sc.voyage(b.key,d,plan[d]!=='arrive',start,{hasReplacement:plan[d]==='swap'});
    if(plan[d]==='swap'){const next={...st.ferries[d][1],index:1,key:d+':1',dock:d};const f2=sc.ferry(next);f2.visible=false;f2.userData.status='offstage';sc.voyage(next.key,d,false,start);}
   }
   sc.events.sort((a,b)=>a.at-b.at);const end=Math.max(...sc.boatJobs.map(j=>j.end)),jobs=sc.boatJobs.map(({start,end,kind,dock,key})=>({start,end,kind,dock,key}));let frames=0,bothSail=0,same=0,noMoored=0,last=new Map(),biggestStep=0;
   while(sc.clock<end+.03){sc.advance(1/120,false);frames++;const visible=[...sc.ferries.values()].filter(f=>f.visible),sailing=visible.filter(f=>['arriving','departing'].includes(f.userData.status));
    if(sailing.length>=2)bothSail++;if(visible.length>new Set(visible.map(f=>f.userData.dock)).size)same++;if(!visible.some(f=>f.userData.status==='moored'))noMoored++;
    for(const f of visible){const q=last.get(f);if(q)biggestStep=Math.max(biggestStep,Math.hypot(f.position.x-q.x,f.position.z-q.z));last.set(f,f.position.clone());}
   }
   cases.push({plan,frames,sameBerthTwoHullsFrames:same,overlapSailingFrames:bothSail,noMooredFrames:noMoored,biggestHullStep:biggestStep,jobs});
  }
  return {geo,phase,cases,hz,duration:T,headway:D};
 });
 await fs.writeFile(join(dir,'geometry.json'),JSON.stringify(data));
 const audit=JSON.parse(execFileSync(process.env.QA_PYTHON||'python',['tests/campaign045/water-cert.py',join(dir,'geometry.json'),'public/scene3d/sea.png'],{encoding:'utf8'}));
 const hashes={};for(const f of ['voyage044.mjs','photo-scene.mjs','three-world.mjs','public/scene3d/ferry.glb','public/scene3d/sea.png'])hashes[f]=createHash('sha256').update(await fs.readFile(f)).digest('hex');
 const report={browser:br.version(),hashes,hz:data.hz,duration:data.duration,headway:data.headway,cases:data.cases,audit,errors,
  pass:audit.pass&&!errors.length&&data.cases.every(c=>c.biggestHullStep<.3)&&data.cases.filter(c=>c.plan.includes('swap')).every(c=>c.sameBerthTwoHullsFrames>0)&&data.cases.at(-1).noMooredFrames===0};
 await fs.mkdir('evidence/campaign045',{recursive:true});await fs.writeFile('evidence/campaign045/water-lanes.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,cases:data.cases.map(c=>[c.plan,c.overlapSailingFrames,c.noMooredFrames]),audit,errors},null,2));if(!report.pass)process.exitCode=2;
}finally{await br?.close();await server.close()}
