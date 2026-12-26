/* Exact production review, no game-state observer and no accelerated time.
 * Derive first red target from the visible tutorial's public DOM anchor and
 * the second blue target from the same visible symmetric grid row. */
import fs from 'node:fs/promises';import http from 'node:http';import {resolve,join,extname} from 'node:path';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright'),dir=resolve(process.argv[2]||'dist'),ev=resolve('docs/evidence');const indexHash=createHash('sha256').update(await fs.readFile(join(dir,'index.html'))).digest('hex');await fs.mkdir(ev,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.txt':'text/plain','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const srv=http.createServer(async(req,res)=>{try{
 const s=new URL(req.url,'http://local').pathname.replace(/^\/private\/harbor\//,'')||'index.html';if(s.includes('..'))throw 0;const b=await fs.readFile(join(dir,s));res.writeHead(200,{'content-type':mime[extname(s)]||'application/octet-stream','content-length':b.length,'cache-control':'no-store'});res.end(b);
 }catch{res.writeHead(404);res.end()}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port,url=base+'/private/harbor/index.html';
const opts={headless:true,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']};if(process.env.QA_CHROME)opts.executablePath=process.env.QA_CHROME;
let b;try{
 b=await chromium.launch(opts);const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'en-US',reducedMotion:'no-preference'});p.setDefaultTimeout(45000);
 let errors=[],external=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('request',req=>{if(/^https?:\/\//.test(req.url())&&!req.url().startsWith(base+'/'))external.push(req.url())});
 const loadAt=Date.now();await p.goto(url);await p.locator('#loadscreen').waitFor({state:'hidden',timeout:45000});await p.locator('#tutorial').waitFor({state:'visible',timeout:45000});assert.equal(await p.evaluate(()=>!!window.__djQA||!!window.__DOCK_QA__),false);
 await p.screenshot({path:join(ev,'production-first.png')});const t=await p.locator('#tutorial').evaluate(n=>({x:Number.parseFloat(n.style.left),y:Number.parseFloat(n.style.top)}));assert(t.x>30&&t.x<195&&t.y>100&&t.y<760,JSON.stringify(t));
 const blue={x:195+3*(195-t.x),y:t.y};assert(blue.x<374&&blue.x>195&&blue.y<760);
 const hud=()=>p.locator('#dock-status .ferry-badge').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
 const before=await hud(),start=Date.now();await p.touchscreen.tap(t.x,t.y);await p.waitForFunction(()=>document.querySelectorAll('#dock-status [aria-label="Dock empty"]').length===1,{},{timeout:20000});const firstMs=Date.now()-start,afterFirst=await hud();
 await p.touchscreen.tap(blue.x,blue.y);await p.waitForFunction(()=>document.querySelectorAll('#dock-status [aria-label="Dock empty"]').length===2,{},{timeout:20000});const afterSecond=await hud();
 await p.locator('[data-action=next]').waitFor({state:'visible',timeout:90000});const resultAt=Date.now(),result=await p.locator('#overlay').innerText();assert(result.includes('Bon voyage!'));assert(result.includes('Coins earned'));
 await p.screenshot({path:join(ev,'production-first-won.png')});await p.locator('[data-action=next]').tap();await p.locator('[data-level-id=H01-02]').waitFor({timeout:45000});
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.equal(createHash('sha256').update(await fs.readFile(join(dir,'index.html'))).digest('hex'),indexHash,'Distribution changed during test');
 const out={pass:true,browser:b.version(),indexSha256:indexHash,method:'Unmodified production preview beneath /private/harbor/. Real headless Chromium touchscreen, no debug observer, no clock manipulation; public tutorial anchor and visible symmetric tile row used. Mobile emulation, not physical iPhone.',red:t,blue,before,afterFirst,afterSecond,firstInputToLogicalDepartureMs:firstMs,wallToResultMs:resultAt-start,wallSinceLoadMs:Date.now()-loadAt,result,nextId:await p.locator('.level-chip').getAttribute('data-level-id'),errors,external};await fs.writeFile(join(ev,'production-native-smoke.json'),JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out));await p.close();
}finally{await b?.close();await new Promise(r=>srv.close(r))}
