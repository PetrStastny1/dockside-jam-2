/** Four real shipping UI levels, no debugger/game API, no seeded saves or simulated victories.
 * Use QA_CHROME=/path/to/chrome QA_BUILD=/path/to/preview-build QA_OUT=/path/to/captures node ... .
 * To avoid a continuously overloaded software GPU we release individual native game render frames.
 * This captures a real frame of the game; it is not a frame-rate or physical-device test. */
import {createServer} from 'node:http';import {readFile,mkdir,writeFile} from 'node:fs/promises';import {resolve,join,extname,sep} from 'node:path';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {levels} from '../../rework-levels.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),src=resolve(process.env.QA_BUILD||'dist'),out=resolve(process.env.QA_OUT||'evidence/nova-pravidla/teaching'),prefix='/review/nova-pravidla/';
const mime={html:'text/html',js:'application/javascript',css:'text/css',glb:'model/gltf-binary',jpg:'image/jpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml'};
const srv=createServer(async(q,r)=>{try{const u=new URL(q.url,'http://127.0.0.1').pathname;if(u==='/favicon.ico'){r.writeHead(204);return r.end()}assert(u.startsWith(prefix));const p=resolve(src,u.slice(prefix.length)||'index.html');assert(p.startsWith(src+sep));const b=await readFile(p);r.writeHead(200,{'content-type':mime[extname(p).slice(1)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}});
await mkdir(out,{recursive:true});await new Promise(r=>srv.listen(0,'127.0.0.1',r));const br=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const rows=[],errors=[];try{const ctx=await br.newContext({viewport:{width:390,height:844},hasTouch:true,locale:'en-US',deviceScaleFactor:1});
 await ctx.addInitScript(()=>{const orig=window.requestAnimationFrame.bind(window),queue=new Map();let id=2e7;
 window.requestAnimationFrame=cb=>!document.querySelector('#boot')?.hidden?orig(cb):(queue.set(++id,cb),id);
 const cancel=window.cancelAnimationFrame.bind(window);window.cancelAnimationFrame=k=>{queue.delete(k);return cancel(k)};
 window.__captureFrame=()=>new Promise(res=>orig(ts=>{const batch=[...queue.values()];queue.clear();for(const cb of batch)cb(ts);orig(res)}));});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 const cdp=await ctx.newCDPSession(p);await p.goto('http://127.0.0.1:'+srv.address().port+prefix+'?level=21',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('#boot[hidden]',{state:'attached',timeout:240000});
 for(const n of [21,41,61,81]){
  await p.setViewportSize({width:390,height:844});
  if(n!==21)await p.evaluate(n=>{const click=s=>{const el=document.querySelector(s);if(!el||el.disabled)throw Error('Missing button '+s);el.click()};click('.dj2-hud [data-cmd=home]');click('[data-cmd=map]');click('[data-cmd=mapPage][data-value="'+Math.floor((n-1)/20)+'"]');click('[data-cmd=level][data-value="'+n+'"]');document.querySelector('.dj2-shade[data-screen=arrival] [data-cmd=resume]')?.click();},n);
  for(const [width,height] of [[390,844],[1366,768]]){
   await p.setViewportSize({width,height});await p.waitForFunction(n=>document.querySelector('#hud')?.dataset.screen==='play'&&document.querySelector('.dj2-level')?.innerText.match(new RegExp('(?:^|\\D)'+n+'(?:\\D|$)')),n,{polling:100,timeout:120000});
   await p.waitForLoadState('networkidle',{timeout:45000}).catch(()=>{});await p.evaluate(()=>window.__captureFrame());await p.waitForTimeout(330);await p.evaluate(()=>window.__captureFrame());
   const info=await p.evaluate(()=>({port:document.documentElement.dataset.harbour,level:document.querySelector('.dj2-level').innerText,size:[innerWidth,innerHeight],canvas:[document.querySelector('#harbor').width,document.querySelector('#harbor').height],liveKey:localStorage.getItem('dockside.jam.campaign.v4')!==null,reviewAPI:'__dockReview' in window}));assert(!info.liveKey&&!info.reviewAPI);
   const name='L'+n+'-'+width+'x'+height+'.jpg';const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:92,fromSurface:true,captureBeyondViewport:false});await writeFile(join(out,name),Buffer.from(shot.data,'base64'));
   rows.push({n,rule:levels[n-1].demoRule,cars:levels[n-1].cars.length,...info,name});console.log('captured',name,info.port);
   await writeFile(join(out,'captures.json'),JSON.stringify({browser:br.version(),method:'Production UI via public menu with a new preview save, real WebGL, native render frame stepping, CSS viewport sizes (not physical iPhone).',rows,errors},null,2));
  }
 }
 assert.equal(rows.length,8);assert.deepEqual(errors,[]);
}finally{await br.close();await new Promise(r=>srv.close(r))}
