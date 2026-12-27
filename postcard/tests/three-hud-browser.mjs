/** Native Chromium inputs, real WebGL, unchanged wall clock. Chromium path may be set with QA_CHROME. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';
import {createServer} from 'node:http';import {build} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright');
const qa=await mkdtemp(join(tmpdir(),'dock-3d-hud-')),dir=resolve(process.env.EVIDENCE||'evidence');
await mkdir(dir,{recursive:true});
await build({logLevel:'error',define:{'import.meta.env.VITE_REVIEW_QA':'"1"'},build:{outDir:qa}});
const mime={html:'text/html',js:'application/javascript',css:'text/css',png:'image/png',webp:'image/webp',glb:'model/gltf-binary',svg:'image/svg+xml'};
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname.replace(/^\/private\/demo\//,'')||'index.html';if(p.includes('..')||p.startsWith('/'))throw Error();const b=await readFile(join(qa,p));res.writeHead(200,{'content-type':mime[p.split('.').at(-1)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const report={method:'Headless Chromium, SwiftShader WebGL, native mouse/tap on an unchanged clock. Not physical iPhone.',viewports:[],errors:[],external:[],checks:[]};
try{
 const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.QA_CHROME||chromium.executablePath(),args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']});report.browser=browser.version();
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1}),p=await ctx.newPage();p.setDefaultTimeout(Number(process.env.QA_TIMEOUT||180000));
 p.on('pageerror',e=>report.errors.push(String(e)));p.on('request',r=>{if(/^http/.test(r.url())&&!r.url().startsWith(base+'/'))report.external.push(r.url())});p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
 await p.goto(base+'/private/demo/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__dockReview?.getState().cars.length===12);
 const checkpoint=async(label)=>{console.log(label);await writeFile(join(dir,'three-hud-browser.json'),JSON.stringify(report,null,2));};
 for(const [w,h] of [[390,844],[1280,720],[844,390],[360,640]]){
  await p.setViewportSize({width:w,height:h});
  const box=await p.evaluate(()=>{let rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};return {canvas:rect(document.querySelector('canvas')),buttons:[...document.querySelectorAll('.dj2-hud button')].map(e=>({cmd:e.dataset.cmd,...rect(e)})),car:__dockReview.pointForCar('c0_0')};});
  const b=box.canvas;assert(Math.abs(b.w/b.h-9/16)<.001);assert(Math.abs((w-b.w)/2-b.x)<1);
  assert(box.buttons.every(e=>e.w>=43.99&&e.h>=43.99&&e.x>=0&&e.y>=0&&e.x+e.w<=w+1&&e.y+e.h<=h+1));
  assert(box.car.x>b.x&&box.car.x<b.x+b.w&&box.car.y>b.y&&box.car.y<b.y+b.h);
  report.viewports.push({w,h,...box});await checkpoint('Layout '+w+' x '+h);
  if(process.env.QA_CAPTURE_HUD!=='0'&&(w===390||w===1280))await p.screenshot({path:join(dir,'three-hud-'+w+'x'+h+'.jpg'),quality:88,type:'jpeg'});
 }
 const btn=(cmd,value='')=>p.locator('button[data-cmd="'+cmd+'"]'+(value?'[data-value="'+value+'"]':'')+':visible').last();
 const score=()=>p.evaluate(()=>__dockReview.visual());
 const tap=async(id)=>{const a=await p.evaluate(id=>__dockReview.pointForCar(id),id);assert(a);await p.touchscreen.tap(a.x,a.y);};
 await tap('c0_0');await p.waitForFunction(()=>__dockReview.getState().moves===1);
 const earlier=await score();assert(earlier.delivered<2);assert(earlier.score<425);report.checks.push({nativeTouch:'ok',beforeLastCar:earlier});await checkpoint('Touched first blue car');
 await p.waitForFunction(()=>__dockReview.visual().delivered===2&&__dockReview.visual().bonuses===1);assert.equal((await score()).score,425);report.checks.push({scoreAfterBoarding:425});await checkpoint('Both cars physically aboard');
 await btn('pause').tap();await btn('settings').tap();await btn('setLanguage','cs').tap();await p.waitForFunction(()=>document.documentElement.lang==='cs');
 await btn('toggleSfx').tap();await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__dockReview?.getState().moves===1);
 const saved=await p.evaluate(()=>({lang:document.documentElement.lang,sfx:__dockReview.getProfile().settings.sfx,value:__dockReview.visual(),level:document.querySelector('.dj2-level').textContent}));assert.equal(saved.lang,'cs');assert.equal(saved.sfx,false);assert.equal(saved.value.delivered,2);assert.equal(saved.value.score,425);assert.equal(saved.level,'Úroveň 1');report.checks.push({reloaded:saved});await checkpoint('Saved language, sound and progress restored');
 await btn('undo').click();await p.waitForFunction(()=>__dockReview.getState().moves===0);assert.equal((await score()).delivered,0);
 await p.locator('canvas').focus();await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');await p.waitForFunction(()=>__dockReview.getState().moves===1);
 await btn('restart').click();await p.waitForFunction(()=>__dockReview.getState().moves===0);report.checks.push({mouseUndoKeyboardDispatchMouseRestart:'ok'});
 assert.equal(report.errors.length,0);assert.equal(report.external.length,0);report.ok=true;
}finally{await writeFile(join(dir,'three-hud-browser.json'),JSON.stringify(report,null,2));await browser?.close();server.close();console.log(JSON.stringify(report));}
