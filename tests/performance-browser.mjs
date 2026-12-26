/* Local Chromium software-WebGL frame timings, not measurements on a phone.
 * Actual production preview, read-only hooks; no modified production script. */
import fs from 'node:fs/promises';import http from 'node:http';import {resolve,join,extname} from 'node:path';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import {move,initial} from '../src/core.mjs';import {LEVELS} from '../src/levels.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),dir=resolve(process.argv[2]||'dist');const indexHash=createHash('sha256').update(await fs.readFile(join(dir,'index.html'))).digest('hex');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain'};
const srv=http.createServer(async(req,res)=>{try{
 const s=new URL(req.url,'http://local').pathname.replace(/^\/harbor\//,'')||'index.html';if(s.includes('..'))throw 0;const b=await fs.readFile(join(dir,s));res.writeHead(200,{'content-type':mime[extname(s)]||'application/octet-stream','content-length':b.length,'cache-control':'no-store'});res.end(b);
 }catch{res.writeHead(404);res.end()}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/harbor/index.html';
const opts={headless:true,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']};if(process.env.QA_CHROME)opts.executablePath=process.env.QA_CHROME;
let b;const round=x=>Math.round(x*100)/100,q=(a,p)=>[...a].sort((a,b)=>a-b)[Math.min(a.length-1,Math.floor(a.length*p))]??null;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function getTiming(p,action,ms=2000){
 await p.evaluate(()=>{window.__perfGaps=[];window.__perfInput=[];window.__lastDraw=0;window.__perfStart=performance.now();window.__perfCount=0;window.__perfRendered=0;window.__perfDrawn=false;window.__perfMark=true});
 if(action)await action();await p.waitForTimeout(ms);
 const m=await p.evaluate(()=>{window.__perfMark=false;return {gaps:window.__perfGaps,input:window.__perfInput,wall:performance.now()-window.__perfStart,count:window.__perfCount,rendered:window.__perfRendered}});
 return {frames:m.count,wallMs:round(m.wall),wallRafHz:round(m.count*1000/m.wall),webGLDrawFrames:m.rendered,webGLDrawFrameHz:round(m.rendered*1000/m.wall),gapSamples:m.gaps.length,avgRafHz:round(m.gaps.length?1000*m.gaps.length/m.gaps.reduce((s,n)=>s+n,0):0),p95GapMs:q(m.gaps,.95),maxGapMs:Math.max(0,...m.gaps),inputToNextRafMs:m.input}
}
try{
 b=await chromium.launch(opts);let results=[];
 const cases=[[390,844,2,1,1],[836,470,1,1,1],[390,844,2,4,1],[390,844,2,1,10]];for(const [w,h,dpr,cpu,startLevel]of process.env.DOCK_PERF_QUICK==='1'?cases.slice(0,2):process.env.DOCK_PERF_QUICK==='2'?cases.filter(x=>x[3]===1):cases){
  const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<h,hasTouch:w<h,deviceScaleFactor:dpr}),p=await c.newPage(),cdp=await c.newCDPSession(p);
  let errs=[],requests=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',req=>{if(/^https?:\/\//.test(req.url())&&!req.url().startsWith(url.split('/harbor/')[0]))requests.push(req.url())});
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:500000,uploadThroughput:250000,connectionType:'cellular4g'});
  if(startLevel===10)await p.addInitScript(()=>{if(!localStorage.getItem('dockside.jam.2.harbour.v1'))localStorage.setItem('dockside.jam.2.harbour.v1',JSON.stringify({next:9,records:Object.fromEntries(Array.from({length:9},(_,i)=>['H01-'+String(i+1).padStart(2,'0'),{stars:1,moves:12}]))}))});
  await p.addInitScript(()=>{window.__perfMark=false;window.__lastDraw=0;let inputAt=null;const gl=window.WebGL2RenderingContext?.prototype;if(gl){for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const native=gl[k];if(typeof native==='function')gl[k]=function(...args){if(window.__perfMark)window.__perfDrawn=true;return native.apply(this,args)}}}const raf=requestAnimationFrame.bind(window);for(const name of ['pointerdown','keydown'])window.addEventListener(name,()=>{if(window.__perfMark)inputAt=performance.now()},true);
   function sampling(t){if(window.__perfMark){window.__perfCount++;if(window.__perfDrawn){window.__perfRendered++;window.__perfDrawn=false}if(window.__lastDraw>0)window.__perfGaps.push(t-window.__lastDraw);window.__lastDraw=t;if(inputAt!=null){window.__perfInput.push(performance.now()-inputAt);inputAt=null}}raf(sampling)}raf(sampling)
  });
  const start=Date.now();await p.goto(url);await p.locator('#loadscreen').waitFor({state:'hidden',timeout:30000});const coldMs=Date.now()-start;
  const s=await p.evaluate(()=>{const n=document.querySelector('#harbor'),r=n.getBoundingClientRect();const transfer=performance.getEntriesByType('navigation')[0].transferSize+performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0);return {actualCanvasDPR:n.width/r.width,canvasPixels:[n.width,n.height],transfer}});
  await p.waitForTimeout(600);
  const idle=await getTiming(p,null);
  let input=null,id=null;
  try {
   const state=await p.evaluate(()=>window.__djQA?.getState?.()||window.__DOCK_QA__?.getState?.());id=state?.cars?.find(car=>move(state,car.id).ok)?.id;
   if(id){const point=await p.evaluate(id=>(window.__djQA||window.__DOCK_QA__).screenPoint(id),id);if(point){input=await getTiming(p,()=>w<h?p.touchscreen.tap(point.x,point.y):p.mouse.click(point.x,point.y),2300)}} else {const st=initial(LEVELS[startLevel-1]),ix=st.cars.findIndex(c=>move(st,c.id).ok);if(ix>=0){id=st.cars[ix].id+' via keyboard';for(let i=0;i<=ix;i++)await p.keyboard.press('ArrowRight');input=await getTiming(p,()=>p.keyboard.press('Enter'),2300)}}
  }catch(e){errs.push('Perf input probe: '+String(e))}
  const out={w,h,startLevel,requestedDPR:dpr,cpuThrottle:cpu,coldMs,...s,id,input,idle,errs,externalRequests:requests};
  console.log(JSON.stringify(out));results.push(out);await c.close()
 }
 const out={browser:b.version(),methods:'Exact preview under nested /harbor/ local HTTP. Cache disabled, emulated 4 Mbps/80ms. Chromium Linux SwiftShader software-WebGL; 2s nominal steady window and first legal convoy input; recorded actual wall duration via supported keyboard when no QA observer; level 10 with test-only pre-seeded valid localStorage progression, no runtime/game-script changes; requested DPR and actual canvas DPR separate. WebGL draw-frame counter uses instrumented local draw submission methods (not actual GPU presentation); idle deliberately throttles ambient animation; Input-to-next rAF is not physical display latency nor completion of animation; no physical phone. Host scheduling and software GPU limit throughput.',indexSha256:indexHash,results};
 if(createHash('sha256').update(await fs.readFile(join(dir,'index.html'))).digest('hex')!==indexHash)throw Error('Distribution changed during benchmark');await fs.mkdir(resolve('docs/evidence'),{recursive:true});await fs.writeFile(resolve('docs/evidence/performance.json'),JSON.stringify(out,null,2)+'\n');if(results.some(r=>r.errs.length||r.externalRequests.length))process.exitCode=1
}finally{await b?.close();await new Promise(r=>srv.close(r))}
