/** Native touch, compiled WebGL app, isolated local storage, actual product
 * photos. No gameplay, wallet or purchases dispatched through QA methods. */
import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {mkdtemp,readFile,writeFile,mkdir} from 'node:fs/promises';import {join,extname} from 'node:path';import {tmpdir} from 'node:os';import {createServer} from 'node:http';import {build} from 'vite';
import {fresh,award,SAVE_KEY} from '../../campaign-economy.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const dist=await mkdtemp(join(tmpdir(),'dj041-ux-')),out='evidence/campaign041/ui';await mkdir(out,{recursive:true});
await build({logLevel:'error',define:{'import.meta.env.VITE_REVIEW_QA':'"1"'},build:{outDir:dist}});
const srv=createServer(async(req,res)=>{try{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';
 if(path.includes('..'))throw 0;const b=await readFile(join(dist,path));res.writeHead(200,{'content-type':({'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml'})[extname(path)]||'application/octet-stream'});res.end(b);
}catch{res.writeHead(404).end()}});await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/';
const report={method:'Clean production build with read-only QA observations; Chromium software-emulated WebGL, native DOM touch, Czech and English. Not physical iPhone.',viewports:[],assertions:[],errors:[]};
let b;try{
 b=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']});report.browser=b.version();
 for(const lang of ['cs','en']){
 const ctx=await b.newContext({locale:lang==='cs'?'cs-CZ':'en-US',hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1});
 const p=await ctx.newPage();p.setDefaultTimeout(18000);p.setDefaultNavigationTimeout(90000);p.on('pageerror',e=>report.errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url()+' HTTP '+r.status())});
 const wait=()=>p.waitForFunction(()=>window.__dockReview?.getState().cars.length>0,null,{timeout:90000}),profile=()=>p.evaluate(()=>__dockReview.getProfile());
 await p.goto(url);await wait();
 assert.equal((await profile()).lang,lang);assert.equal(await p.locator('html').getAttribute('lang'),lang);
 assert.equal(await p.locator('.dj2-hud [data-cmd=settings],.dj2-hud [data-cmd=toggleSfx],.dj4-forecast,.dj4-shortcuts').count(),0);
 if(lang==='cs')await p.screenshot({path:out+'/01-clean-hud-cs.png'});
 const button=(cmd,val)=>p.locator('button[data-cmd="'+cmd+'"]'+(val===undefined?'':'[data-value="'+val+'"]')+':visible').last(),act=async(c,v)=>{await button(c,v).tap();await p.waitForTimeout(20)},dia=()=>p.getByRole('dialog',{includeHidden:false});
 const checkDialog=async(w,h)=>{assert.equal(await dia().count(),1);const r=await dia().boundingBox();assert(r&&r.x>=-1&&r.y>=-1&&r.x+r.width<=w+1&&r.y+r.height<=h+1,`${w}×${h}: ${JSON.stringify(r)}`)};
 // First visit always respects the browser; explicit choices take precedence even after reload.
 await act('pause');await act('settings');await act('setLanguage',lang==='cs'?'en':'cs');await p.reload();await wait();assert.notEqual((await profile()).lang,lang);
 const saved=fresh();for(let i=1;i<=8;i++)award(saved,{number:i,day:'2026-01-01',stats:{stars:3,score:340,moves:3,cars:3,boats:1,perfect:1,streak:3,assists:0}});
 saved.lastLevel=9;saved.lang=lang;saved.settings.reducedMotion=true;
 await p.evaluate(([k,o])=>localStorage.setItem(k,JSON.stringify(o)),[SAVE_KEY,saved]); // navigation pagehide persists current state: inject only once, before module boot.
 await p.addInitScript(([k,obj])=>{if(sessionStorage.getItem('stage41-fixture')!=='yes'){localStorage.setItem(k,JSON.stringify(obj));sessionStorage.setItem('stage41-fixture','yes')}},[SAVE_KEY,saved]);
 await p.reload();await wait();assert.equal((await profile()).lastLevel,9);
 let ix=0;for(const [w,h] of [[360,640],[390,844],[844,390],[836,470],[1280,720],[1920,1080]]){
 await p.setViewportSize({width:w,height:h});await act('pause');await checkDialog(w,h);
 const val=await button('toggleSfx').getAttribute('aria-checked');await act('toggleSfx');assert.notEqual(await button('toggleSfx').getAttribute('aria-checked'),val);await act('toggleSfx');
 await act('settings');await checkDialog(w,h);assert(await button('setLanguage',lang).getAttribute('aria-pressed')==='true');await act('back');
 await act('shop');await checkDialog(w,h);await act('shopTab','upgrade');const upgradeLocked=await p.locator('.dj41-item[data-locked=true]').count();
 assert(await button('buy','quay-permit').isVisible());await act('shopTab','style');await checkDialog(w,h);const styleLocked=await p.locator('.dj41-item[data-locked=true]').count();assert.equal(styleLocked+upgradeLocked,3);
 await p.waitForFunction(()=>Array.from(document.querySelectorAll('.dj41-product')).every(i=>i.complete&&i.naturalWidth===252));
 if(ix===0){assert((await button('buy','car-stripe').textContent()).includes(lang==='cs'?'42 mincí':'42 coins'));
 const before=await profile();await act('previewHorn','harbor');const now=await profile();assert.equal(now.coins,before.coins);assert.deepEqual(now.owned,before.owned);assert.deepEqual(now.equipped,before.equipped);}
 if(ix===1&&lang==='cs')await p.screenshot({path:out+'/02-shop-cs.png'});
 await act('home');await act('missions');assert.equal(await p.locator('.dj4-orders .dj4-list').count(),3);await act('home');await act('resume');assert.equal(await dia().count(),0);
 console.log('PASS '+lang+' '+w+'×'+h);report.viewports.push({lang,w,h,topHud:'pause+wallet only',threeNearestLocked:styleLocked+upgradeLocked,photos:true,pauseSwitch:true});ix++;
 }
 await act('pause');await act('shop');await act('shopTab','upgrade');let old=await profile();await act('buy','quay-permit');let next=await profile();assert(next.owned.includes('quay-permit'));assert.equal(next.coins,old.coins-58);
 await act('home');await act('resume');await act('helpers');assert((await button('tow').textContent()).includes(lang==='cs'?'8 mincí':'8 coins'));assert((await button('bay').textContent()).includes(lang==='cs'?'4 mince':'4 coins'));
 await act('bay');const state=await p.evaluate(()=>__dockReview.getState());assert(state.extraSlotUsed);assert.equal((await profile()).coins,next.coins-4);await act('undo');assert(!(await p.evaluate(()=>__dockReview.getState())).extraSlotUsed);
 report.assertions.push(lang+': browser default + manual persistence, 3 nearest across tabs, production photos loaded, preview before purchase without wallet/equip mutation, prices, cost/purchase effect, undo and 3 daily missions.');
 await ctx.close();}
 assert.equal(report.errors.length,0);report.pass=true;console.log('PASS:',report.viewports.length,'viewport/language pairs,',report.errors.length,'browser errors');
}finally{await writeFile(out+'/browser-ui.json',JSON.stringify(report,null,2));await b?.close();srv.close();}
