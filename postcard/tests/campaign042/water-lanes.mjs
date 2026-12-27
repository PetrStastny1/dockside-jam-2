/** Independently exercise the real ferry controller/GLB rather than replicating
 * its movement rules. Start in postcard: QA_CHROME=/usr/bin/chromium node
 * tests/campaign042/water-lanes.mjs (npm ci; Playwright; scipy/numpy/Pillow).
 * With QA_ARCHIVE_PATCH set to alternate photo-scene source, runs a negative control.
 * Deliberately aligned stress scenarios, not times or inputs measured from players.
 */
import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';import {levels} from '../../rework-levels.mjs';import {createHash} from 'node:crypto';
const {chromium}=createRequire(import.meta.url)('playwright');const pw=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl','--no-sandbox']});
const cwd=process.cwd(),work=await fs.mkdtemp(path.join(os.tmpdir(),'dockside-water-042-')),out=process.env.QA_WATER_REPORT||'evidence/campaign042/water-lanes.json';const srv=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}});await srv.listen();
try{const base='http://127.0.0.1:'+srv.httpServer.address().port,p=await pw.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
if(process.env.QA_ARCHIVE_PATCH){const old=await fs.readFile(process.env.QA_ARCHIVE_PATCH,'utf8');await p.route('**/photo-scene.mjs*',async r=>{const original=await r.fetch(),text=await original.text();const a=old.match(/voyage\(key,dock,out,cursor[^]*?\n \}\n animate\(r\)/)?.[0];if(!a)throw Error('Missing archived scheduler');const body=text.replace(/voyage\(key,dock,out,cursor[^]*?\n \}\n animate\(r\)/,a);await r.fulfill({response:original,body});});}
await p.route(base+'/water-probe',r=>r.fulfill({contentType:'text/html',body:'<canvas style="width:390px;height:693.33px"></canvas>'}));await p.goto(base+'/water-probe');
const res=await p.evaluate(async level=>{
const {HarborScene}=await import('/photo-scene.mjs'),core=await import('/rework-core.mjs'),sc=new HarborScene(document.querySelector('canvas'));await sc.ready;const w=sc.world,T=w.THREE;const st=core.initial(level);sc.setState(st,level);const first=[...sc.ferries.values()][0].hull.geometry;
function b64(a){let b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<b.length;i+=16000)s+=String.fromCharCode(...b.subarray(i,i+16000));return btoa(s)}
const geo={lanes:w.OUT.map(([curve,_T,turn])=>({turn,control:['v0','v1','v2','v3'].map(k=>curve[k].toArray())})),water:w.WATER,vertices:b64(first.attributes.position.array),indices:b64(new Uint32Array(first.index.array)),vp:new T.Matrix4().multiplyMatrices(w.camera.projectionMatrix,w.camera.matrixWorldInverse).elements};
const cases=[],poses=[];let minX=[Infinity,Infinity],maxX=[-Infinity,-Infinity];first.computeBoundingBox();const bounds=first.boundingBox;
const geometry=()=>{let row=[];for(const [id,f] of sc.ferries){if(!f.visible)continue;const d=f.userData.dock,m=f.hull.matrixWorld,a=d?w.B:w.A;for(let x of [bounds.min.x,bounds.max.x])for(let y of [bounds.min.y,bounds.max.y])for(let z of [bounds.min.z,bounds.max.z]){const v=new T.Vector3(x,y,z).applyMatrix4(m);minX[d]=Math.min(minX[d],v.x);maxX[d]=Math.max(maxX[d],v.x);}
row.push([id,[...m.elements],Math.hypot(f.position.x-a.x,f.position.z-a.z)<1e-5,d,f.userData.status]);}return row};
for(const [i,left,right] of [[0,'out','out'],[1,'in','in'],[2,'out','in'],[3,'in','out'],[4,'out','stationary'],[5,'stationary','out'],[6,'swap','swap']]){
 sc.setState(st,level);const start=sc.clock+.025;const berths=st.boats;let did=[];
 for(const [d,kind] of [left,right].entries()){
  const b=berths[d];const f=sc.ferries.get(b.key);f.userData.depth=f.userData.load=i%5; 
  if(kind==='stationary'){f.userData.depth=f.userData.load=1;continue}
  if(kind==='in'){f.visible=false;f.userData.status='offstage';}
  sc.voyage(b.key,d,kind!=='in',start);
  if(kind==='swap'){const next={...b,index:b.index+1,key:d+':'+(b.index+1)};const f2=sc.ferry(next);f2.visible=false;f2.userData.status='offstage';sc.voyage(next.key,d,false,start);}
 }
 sc.events.sort((a,b)=>a.at-b.at);const jobs=sc.boatJobs.map(({key,dock,kind,start,end})=>({key,dock,kind,start,end})),end=Math.max(...jobs.map(v=>v.end));let count=0,same=0,both=0,stays=true;while(sc.clock<end+.03){sc.advance(1/60,false);let f=geometry();poses.push({t:sc.clock,c:i,f});count++;if(f.length!==new Set(f.map(x=>x[3])).size)same++;if(f.filter(x=>['arriving','departing'].includes(x[4])).length>1)both++;for(let k=0;k<2;k++)if([left,right][k]==='stationary'){const q=sc.ferries.get(berths[k].key),a=k?w.B:w.A;stays&&=q.userData.status==='moored'&&q.position.distanceTo(a)<1e-8;}}
 cases.push({i,left,right,frames:count,simultaneouslySailingFrames:both,sameLaneVisibleFrames:same,stationarySisterNeverMoved:stays,jobs});
}
return {geometry:geo,poses,cases,minX,maxX,fullHullAabbCrossLaneGap:minX[1]-maxX[0]};
},levels[0]);await fs.writeFile(path.join(work,'geometry.json'),JSON.stringify(res.geometry));await fs.writeFile(path.join(work,'poses.json'),JSON.stringify(res.poses));
console.log('captured',res.cases.map(c=>[c.left,c.right,c.frames,c.sameLaneVisibleFrames]),work);
let audit=JSON.parse(execFileSync(process.env.QA_PYTHON||'python',['tests/campaign042/water-hull.py',work,'public/scene3d/sea.png'],{encoding:'utf8',env:{...process.env,OPENBLAS_NUM_THREADS:'1'}}));
let hashes={};for(const name of ['photo-scene.mjs','three-world.mjs','public/scene3d/ferry.glb','public/scene3d/plate.webp','public/scene3d/sea.png'])hashes[name]=createHash('sha256').update(await fs.readFile(name)).digest('hex');
if(process.env.QA_ARCHIVE_PATCH)hashes.archivedSchedulerSource=createHash('sha256').update(await fs.readFile(process.env.QA_ARCHIVE_PATCH)).digest('hex');
const report={method:'Actual GLB and camera transforms in Chromium. Real per-quay scheduler driven through exhaustive direction combinations and tight same-quay replacements at 60 Hz. Added stationary-sister and full-load cases. Land means supplied sea mask values below 128; no synthetic terrain map. Timings are scene seconds, not real handset FPS.',browser:pw.version(),hashes,cases:res.cases,globalIntervalXZ:{minX:res.minX,maxX:res.maxX,worstXGapAcrossAnySampledPhases:res.fullHullAabbCrossLaneGap},audit,errors};report.pass=!errors.length&&res.fullHullAabbCrossLaneGap>0&&res.cases.every(c=>c.stationarySisterNeverMoved&&c.sameLaneVisibleFrames===0)&&res.cases.slice(0,4).every(c=>c.simultaneouslySailingFrames>0)&&!audit.land.length&&!audit.shipContact.length&&audit.continuous.every(c=>c.darkPixels===0)&&audit.continuousCrossLaneGap>0;
await fs.writeFile(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,global:report.globalIntervalXZ,audit,errors},null,2));if(!report.pass)process.exitCode=2;
}finally{await srv.close();await pw.close();}
