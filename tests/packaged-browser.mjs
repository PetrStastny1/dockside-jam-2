/* Smoke each compiled edition in a genuinely nested local iframe, with real
 * browser input and SDK response doubles intercepted locally; no portal upload. */
import fs from 'node:fs/promises';import {resolve,join,extname} from 'node:path';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import http from 'node:http';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const D=resolve('.'),preview=resolve(process.env.DOCK_PREVIEW||'dist'),str={preview,poki:resolve('out/poki'),'crazygames-basic':resolve('out/crazygames-basic'),'crazygames-full':resolve('out/crazygames-full')};
const sdkUrls={poki:'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',cg:'https://sdk.crazygames.com/crazygames-sdk-v3.js'};
const pk='window.sdkCalls=[];window.PokiSDK={init:async()=>sdkCalls.push("init"),gameLoadingFinished:()=>sdkCalls.push("loaded"),gameplayStart:()=>sdkCalls.push("start"),gameplayStop:()=>sdkCalls.push("stop"),rewardedBreak:f=>{sdkCalls.push("reward");f();return Promise.resolve(false)},commercialBreak:f=>{sdkCalls.push("mid");f();return Promise.resolve()}}';
const cg='window.sdkCalls=[];window.CrazyGames={SDK:{environment:"local",init:async()=>sdkCalls.push("init"),game:{settings:{muteAudio:false},addSettingsChangeListener:f=>window.sdkSetMute=x=>f({muteAudio:x}),loadingStart:()=>sdkCalls.push("loading"),loadingStop:()=>sdkCalls.push("loaded"),gameplayStart:()=>sdkCalls.push("start"),gameplayStop:()=>sdkCalls.push("stop")},user:{systemInfo:{locale:"en-US"},addAuthListener:f=>window.sdkAuth=f},data:{getItem:k=>localStorage.getItem("mock-account."+k),setItem:(k,v)=>localStorage.setItem("mock-account."+k,v)},ad:{requestAd:(kind,cb)=>{sdkCalls.push(kind);cb.adStarted();cb.adFinished()}}}}';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.txt':'text/plain','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://local');
 if(u.pathname==='/frame'){const e=u.searchParams.get('ed');if(!str[e])throw Error('Unknown');res.writeHead(200,{'content-type':mime['.html']});return res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{height:100%;margin:0}iframe{width:100%;height:100%;border:0;display:block}</style><iframe src="/games/harbor/'+e+'/index.html"></iframe>')}
 const m=u.pathname.match(/^\/games\/harbor\/([\w-]+)\/(.+)$/);if(!m||!str[m[1]]||m[2].includes('..'))throw Error('Unknown path');
 const f=join(str[m[1]],m[2]),b=await fs.readFile(f);res.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream','content-length':b.length,'cache-control':'no-store'});res.end(b);
 }catch{res.writeHead(404);res.end()}
});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const opts={headless:true,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']};if(process.env.QA_CHROME)opts.executablePath=process.env.QA_CHROME;
let b;const results=[];
try{
 b=await chromium.launch(opts);
 const cases=[...Object.keys(str).map(e=>[e,'local-mock']),['poki','sdk-denied'],['crazygames-full','sdk-denied'],['preview','storage-denied']].filter(([e,m])=>(!process.env.DOCK_ONLY||process.env.DOCK_ONLY.split(',').includes(e))&&(!process.env.DOCK_QUICK||m==='local-mock'));
 for(const [ed,mode]of cases){
  let c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,locale:'en-US',reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(15000);
  const logs=[],errors=[],external=[],r={ed,mode};const expected=ed==='poki'?sdkUrls.poki:ed.startsWith('crazygames-')?sdkUrls.cg:null;
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')logs.push([m.location().url,m.text()])});
  try{
   if(mode==='storage-denied')await c.addInitScript(()=>{for(const n of ['getItem','setItem'])Object.defineProperty(Storage.prototype,n,{value(){throw new DOMException('Denied','SecurityError')}})});
   await c.route(/^https?:\/\//,route=>{const url=route.request().url();if(url.startsWith(base+'/'))return route.continue();external.push(url);if(!expected||url!==expected)return route.abort();if(mode==='sdk-denied')return route.abort('blockedbyclient');return route.fulfill({contentType:'text/javascript',body:ed==='poki'?pk:cg})});
   const start=Date.now();await p.goto(base+'/frame?ed='+ed);const f=p.frameLocator('iframe'),raw=p.frames().find(fr=>fr!==p.mainFrame());await f.locator('#loadscreen').waitFor({state:'hidden',timeout:20000});r.readyMs=Date.now()-start;
   const canvas=f.locator('#harbor');assert(await canvas.isVisible());const s=await canvas.evaluate(node=>({w:node.width,h:node.height,webgl:!!node.getContext('webgl2')}));assert(s.w>0&&s.h>0&&s.webgl);r.canvas=s;
   const point=await raw.evaluate(()=>{const api=window.__djQA||window.__DOCK_QA__;const car=api?.getState?.()?.cars?.[0];return car?api.screenPoint(car.id):null});
   if(point){const rect=await p.locator('iframe').boundingBox();await p.touchscreen.tap(rect.x+point.x,rect.y+point.y);r.realCanvasTap=true}else{await canvas.tap({position:{x:195,y:450}});r.realCanvasTap=true;await p.keyboard.press('Enter');r.realKeyboard=true}
   await p.waitForTimeout(500);r.sdkCalls=await raw.evaluate(()=>window.sdkCalls||[]);if(mode==='local-mock'&&expected){assert.equal(r.sdkCalls.filter(x=>x==='init').length,1);assert.equal(r.sdkCalls.filter(x=>x==='loaded').length,1);assert(!r.sdkCalls.some(x=>['reward','rewarded','mid','midgame'].includes(x)))}
   assert.deepEqual(external,expected?[expected]:[]);assert.deepEqual(errors,[]);assert.deepEqual(logs.filter(([u,m])=>!(mode==='sdk-denied'&&u===expected&&/ERR_BLOCKED_BY_CLIENT/.test(m))),[]);
   r.status='PASS';r.indexSha256=createHash('sha256').update(await fs.readFile(join(str[ed],'index.html'))).digest('hex');
  }catch(e){r.status='FAIL';r.reason=String(e).slice(0,600)}
  r.errors=errors;r.consoleErrors=logs;r.external=external;results.push(r);console.log(JSON.stringify(r));await c.close()
 }
 await fs.mkdir(resolve('docs/evidence'),{recursive:true});await fs.writeFile(resolve('docs/evidence/'+(process.env.DOCK_ONLY?'package-'+process.env.DOCK_ONLY.replaceAll(',','_'):'packaged-browser')+'.json'),JSON.stringify({browser:b.version(),methods:'Exact built local edition in nested iframe; locally mocked or denied SDK, real Chromium touch at actual canvas, not physical hardware or a portal-test environment.',results},null,2)+'\n');
 if(results.some(r=>r.status!=='PASS'))process.exitCode=1
}finally{await b?.close();await new Promise(r=>server.close(r))}
