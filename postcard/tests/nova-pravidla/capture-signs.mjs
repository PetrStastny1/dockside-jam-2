/** Four real shipping UI levels, no debugger/game API, no seeded saves or simulated victories.
 * Use QA_CHROME=/path/to/chrome QA_BUILD=/path/to/preview-build QA_OUT=/path/to/captures node ... .
 * To avoid a continuously overloaded software GPU we release individual native game render frames.
 * This captures a real frame of the game; it is not a frame-rate or physical-device test. */
import {createServer} from 'node:http';import {readFile,mkdir,writeFile} from 'node:fs/promises';import {resolve,join,extname,sep} from 'node:path';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {levels} from '../../rework-levels.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),src=resolve(process.env.QA_BUILD||'dist'),out=resolve(process.env.QA_OUT||'evidence/nova-pravidla/teaching'),prefix='/review/nova-pravidla/';
const mime={html:'text/html',js:'application/javascript',css:'text/css',glb:'model/gltf-binary',jpg:'image/jpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml'};
const srv=createServer(async(q,r)=>{try{const u=new URL(q.url,'http://127.0.0.1').pathname;if(u==='/favicon.ico'){r.writeHead(204);return r.end()}assert(u.startsWith(prefix));const p=resolve(src,u.slice(prefix.length)||'index.html');assert(p.startsWith(src+sep));const b=await readFile(p);r.writeHead(200,{'content-type':mime[extname(p).slice(1)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}});
await mkdir(out,{recursive:true});await new Promise(r=>srv.listen(0,'127.0.0.1',r));const br=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const ids=(process.env.QA_IDS?.split(',').map(Number))||[21,41,61,81];
const rows=[],errors=[];try{const ctx=await br.newContext({viewport:{width:390,height:844},hasTouch:true,locale:'en-US',deviceScaleFactor:1});
 // The replay shell only draws when a capture is requested. Precisely one native
 // Three frame is read back, with every original draw (including shadows and HUD).
 await ctx.addInitScript(()=>{const raf=requestAnimationFrame.bind(window),oldCtx=HTMLCanvasElement.prototype.getContext;let capture=null,draw=false,count=0;
 HTMLCanvasElement.prototype.getContext=function(t,o){return oldCtx.call(this,t,(t==='webgl'||t==='webgl2')?{...o,preserveDrawingBuffer:true}:o)};
 for(const P of [window.WebGL2RenderingContext?.prototype,window.WebGLRenderingContext?.prototype].filter(Boolean))for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const fn=P[method];if(fn)P[method]=function(...args){if(draw){count++;return fn.apply(this,args)}}}
 window.requestAnimationFrame=f=>raf(t=>{count=0;draw=!!capture;f(t);if(capture&&count>5){const canvas=document.querySelector('#harbor'),data=canvas.toDataURL('image/png');if(data.length>20000){const finish=capture;capture=null;draw=false;finish(data)}}});
 window.__captureFrame=()=>new Promise(r=>capture=r);
 });
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 const spectator=await ctx.newPage();const cdp=await ctx.newCDPSession(spectator);await p.bringToFront();await p.goto('http://127.0.0.1:'+srv.address().port+prefix+'?level='+ids[0],{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.querySelector('#boot')?.hidden,null,{polling:100,timeout:240000});console.log('booted',await p.locator('.dj2-level').innerText());
 for(const n of ids){
  await p.setViewportSize({width:390,height:844});
  if(n!==ids[0])await p.evaluate(n=>{const click=s=>{const el=document.querySelector(s);if(!el||el.disabled)throw Error('Missing button '+s);el.click()};click('.dj2-hud [data-cmd=home]');click('[data-cmd=map]');click('[data-cmd=mapPage][data-value="'+Math.floor((n-1)/20)+'"]');click('[data-cmd=level][data-value="'+n+'"]');document.querySelector('.dj2-shade[data-screen=arrival] [data-cmd=resume]')?.click();},n);
  for(const [width,height] of [[390,844],[1366,768]]){
   await p.setViewportSize({width,height});await p.waitForFunction(n=>document.querySelector('.dj2-shell')?.dataset.screen==='play'&&document.querySelector('.dj2-level')?.innerText.match(new RegExp('(?:^|\\D)'+n+'(?:\\D|$)')),n,{polling:100,timeout:120000});
   await p.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
   const painted=await p.evaluate(()=>window.__captureFrame());
   // Snapshot the live DOM at the same moment as the actual WebGL pixels. A
   // second native Chromium compositor can capture this without queuing a
   // second expensive software WebGL render. No game elements are redrawn or mocked.
   const copy=await p.evaluate(({painted,base})=>{const doc=document.documentElement.cloneNode(true),c=doc.querySelector('#harbor'),im=document.createElement('img');for(const a of c.attributes)im.setAttribute(a.name,a.value);im.src=painted;c.replaceWith(im);for(const sc of doc.querySelectorAll('script,link[rel=modulepreload]'))sc.remove();const b=document.createElement('base');b.href=base;doc.querySelector('head').prepend(b);const guide=document.querySelector('.dj2-guide>i'),gi=doc.querySelector('.dj2-guide>i');if(guide&&gi){gi.style.animation='none';gi.style.transform=getComputedStyle(guide).transform;gi.style.opacity=getComputedStyle(guide).opacity}return '<!doctype html>'+doc.outerHTML},{painted,base:'http://127.0.0.1:'+srv.address().port+prefix});
   await spectator.setViewportSize({width,height});await spectator.bringToFront();await spectator.setContent(copy,{waitUntil:'networkidle',timeout:120000});
   await spectator.evaluate(()=>Promise.all([...document.images].map(im=>im.decode().catch(()=>{}))));
   const info=await p.evaluate(()=>({port:document.documentElement.dataset.harbour,level:document.querySelector('.dj2-level').innerText,size:[innerWidth,innerHeight],canvas:[document.querySelector('#harbor').width,document.querySelector('#harbor').height],liveKey:localStorage.getItem('dockside.jam.campaign.v4')!==null,reviewAPI:'__dockReview' in window}));assert(!info.liveKey&&!info.reviewAPI);
   console.log('raster-ready',n,width);const name='L'+n+'-'+width+'x'+height+'.jpg';const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:92,fromSurface:true,captureBeyondViewport:false});await writeFile(join(out,name),Buffer.from(shot.data,'base64'));
   await p.bringToFront();rows.push({n,rule:levels[n-1].demoRule,cars:levels[n-1].cars.length,...info,name});console.log('captured',name,info.port);
   await writeFile(join(out,'captures.json'),JSON.stringify({browser:br.version(),method:'Production UI via public menu with a new preview save, real, full native WebGL frame readback; actual same-moment DOM and WebGL pixels rasterized together by Chromium in a second page; CSS viewport sizes (not physical iPhone).',rows,errors},null,2));
  }
 }
 assert.equal(rows.length,ids.length*2);assert.deepEqual(errors,[]);
}finally{await br.close();await new Promise(r=>srv.close(r))}
