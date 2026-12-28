// RECORD ONLY. Instrument an untouched 0.4.5 checkout in the dev server's memory; no production hooks.
import fs from 'node:fs/promises';import {resolve,join} from 'node:path';import {createRequire} from 'node:module';import {createServer} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.env.QA_ROOT||'.'),levels=(process.env.QA_IDS||'4,6,9,10,26,38,73,80,89,90,100').split(',').map(Number),out=process.env.QA_FIXTURE||'/tmp/dockside046-reservations.json';
const server=await createServer({root,configFile:false,plugins:[{name:'record-reservations',enforce:'pre',transform(src,id){if(!id.endsWith('/photo-scene.mjs'))return;return src.replace('const booking=reserveDrive044({','const recordOptions={').replace('?.end??Infinity:Infinity});','?.end??Infinity:Infinity};const booking=reserveDrive044(recordOptions);globalThis.recordBooking(w,recordOptions,booking,windows,aboard);')}}],cacheDir:'/tmp/dj046-capture-'+process.pid,server:{host:'127.0.0.1',port:0,watch:null,hmr:false,fs:{allow:[root,await fs.realpath(join(root,'node_modules'))]}}});
let browser;try{
 await server.listen();const url='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await page.route(url+'/record',r=>r.fulfill({contentType:'text/html',body:'<canvas style="width:390px;height:844px"></canvas>'}));await page.goto(url+'/record');
 await page.evaluate(async()=>{window.core=await import('/rework-core.mjs');window.levels=(await import('/rework-levels.mjs')).LEVELS;window.sc=new (await import('/photo-scene.mjs')).HarborScene(document.querySelector('canvas'));await sc.ready;sc.world.render=()=>{};sc.world.scene.updateMatrixWorld=()=>{};window.recordData={w:{},cases:[]};let old=new WeakMap;
 window.recordBooking=(w,o,r,windows,aboard)=>{if(!recordData.w.A)for(const k of ['A','B','EDGE','RAMP_FOOT','STERN'])recordData.w[k]=w[k];const idx=recordData.cases.length;
 const {now,id,earliest,minEnd,gateTime,gateOffset,extraUntil,drive,jobs}=o;
 const refs=jobs.map(j=>({idx:old.get(j.drive),id:j.id,start:j.start,end:j.end,release:o.releaseAt(j)}));if(refs.some(j=>j.idx==null))throw Error('Missing reference');
 recordData.cases.push({n:window.n,i:window.tapNo,cadence:window.cadence,now,id,earliest,minEnd,gateTime,gateOffset,extraUntil,windows,refs,points:drive.sampled,aboard,truth:r&&[r.start,r.end,r.drive.stageLocal??null,r.drive.stageWait??null,r.drive.approachDelay??null,r.drive.yieldDelay??null]});if(r)old.set(r.drive,idx);};
 });
 for(const n of levels)for(const cadence of [.8,.4])await page.evaluate(({n,cadence})=>{Object.assign(window,{n,cadence});sc.clock=0;let st=core.initial(levels[n-1]);sc.setState(st,levels[n-1]);const path=core.solve(st).path.map(x=>Array.isArray(x)?x[0]:x);
 for(let i=0;i<path.length;i++){window.tapNo=i;const r=core.dispatch(st,path[i]);if(!r.ok||!sc.animate(r))throw Error('Refused '+n+'/'+i+': '+sc.lastPlanningError);st=r.after;for(let j=0;j<Math.round(cadence*60);j++)sc.advance(1/60,false);}}, {n,cadence});
 const data=await page.evaluate(()=>recordData);await fs.writeFile(out,JSON.stringify(data));console.log('captured',data.cases.length,'real reservations across',levels.length*2,'playthroughs');
}finally{await browser?.close();await server.close()}
