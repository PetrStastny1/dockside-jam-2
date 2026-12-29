// Genuine shipping build in a same-origin pair of directories. Seeds one old ledger
// only; menu/keyboard events go through the ordinary application. No debug hooks.
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {readdir} from 'node:fs/promises';
import {profileNamespace} from '../../preview-profile.mjs';
import {fresh,boardStamp} from '../../campaign-economy.mjs';
import {levels as oldLevels} from '../fixtures/v0.8.1/rework-levels.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const source=resolve(process.env.QA_BUILD||'dist'),dir=resolve(process.env.QA_OUT||'evidence/nova-pravidla');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml'};
const serv=createServer(async(q,s)=>{try{
 const path=new URL(q.url,'http://127.0.0.1').pathname;if(path==='/favicon.ico'){s.writeHead(204);return s.end()}
 const m=path.match(/^\/(postcard|nova-pravidla)\/(.*)$/);if(!m)throw Error('wrong path');const full=resolve(source,m[2]||'index.html');if(!full.startsWith(source+sep))throw Error('bad path');
 const body=await readFile(full);s.writeHead(200,{'content-type':types[extname(full)]||'application/octet-stream'});s.end(body);
 }catch{s.writeHead(404);s.end()}});
await new Promise(r=>serv.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+serv.address().port,report={pass:false,checks:[],errors:[]};
const entry=(await readdir(join(source,'assets'))).find(f=>/^index-.*\.js$/.test(f));if(entry)report.bundle={entry,sha256:createHash('sha256').update(await readFile(join(source,'assets',entry))).digest('hex')};
const browser=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
try {
 const ctx=await browser.newContext({locale:'en-US',viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1});
 const skipRaster=process.env.QA_STORAGE_ONLY==='1';report.raster=skipRaster?'WebGL draw calls omitted for this save/UI test only':'Full software WebGL';report.viewport='390×844; Chromium touch emulation, not an actual phone';
 if(skipRaster)await ctx.addInitScript(()=>{for(const t of [window.WebGL2RenderingContext,window.WebGLRenderingContext].filter(Boolean))for(const m of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])if(t.prototype[m])t.prototype[m]=function(){}});
 let page=null;
 const lkey=profileNamespace('/postcard/').current,pkey=profileNamespace('/nova-pravidla/').current,seed=fresh();
 for(let i=1;i<=20;i++)seed.records[i]={moves:9,paid:23,score:334,stars:3};
 seed.lastLevel=21;seed.coins=111;seed.lang='en';seed.settings.reducedMotion=true;
 seed.attempts['c:21']={id:oldLevels[20].id,commands:[{kind:'drive',id:oldLevels[20].cars[0].id}],board:boardStamp(oldLevels[20])};
 await ctx.addInitScript(({key,seed})=>{if(location.protocol==='http:'&&localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(seed))},{key:lkey,seed});
 const ready=async(path)=>{console.log('Open '+path);if(page)await page.close({runBeforeUnload:false});page=await ctx.newPage();page.on('pageerror',e=>{report.errors.push(String(e));console.error(e)});page.setDefaultTimeout(120000);page.setDefaultNavigationTimeout(180000);await page.goto(url+path,{waitUntil:'commit'});console.log('Committed '+path);await page.locator('#boot[hidden]').waitFor({state:'attached',timeout:180000})};
 const snap=key=>page.evaluate(k=>JSON.parse(localStorage[k]),key);
 const button=async(cmd,val='')=>{console.log('Tap',cmd,val);let s='[data-cmd="'+cmd+'"]';if(val)s+='[data-value="'+val+'"]';await page.locator(s+':not([inert] *):visible').first().tap()};
 const check=(b,name)=>{assert(b,name);report.checks.push(name);console.log('PASS '+name)};
 await ready('/nova-pravidla/');
 check((await page.locator('.dj2-level').innerText()).includes('21'),'New preview opens level 21 immediately');
 check((await snap(pkey)).coins===0,'Preview does not read or clone the live wallet');
 if(process.env.QA_LEDGER_ONLY!=='1'){
 await button('pause');await button('rules');check((await page.locator('[role="dialog"]').innerText()).includes('Express crossing'),'EN rule help on phone');
 await button('back');await button('settings');await button('setLanguage','cs');await button('back');await button('rules');
 check((await page.locator('[role="dialog"]').innerText()).includes('Expresní přeprava'),'CS rule help on phone');
 await button('back');await button('home');await button('map');await button('mapPage','4');await button('level','81');
 check((await snap(pkey)).lastLevel===81&&!Object.keys((await snap(pkey)).records).length,'Preview map unlocks chapter 5 without awarding any fake victories');
 }
 await ready('/nova-pravidla/?level=41');check((await snap(pkey)).lastLevel===41,'Preview deep link opens requested lesson');
 await ready('/nova-pravidla/');check((await snap(pkey)).lastLevel===41,'Preview closed/reopened on the same origin resumes last selected board');
 const before=await snap(lkey);check(JSON.stringify(before)===JSON.stringify(seed),'Every preview action left entire production ledger byte-identical');
 await ready('/postcard/?level=81');
 const migrated=await snap(lkey);report.restored={coins:migrated.coins,lastLevel:migrated.lastLevel,cleared:Object.keys(migrated.records).length,stars:Object.values(migrated.records).reduce((a,v)=>a+v.stars,0),attemptLength:migrated.attempts['c:21']?.commands.length};console.log('Restored',report.restored);check(migrated.lastLevel===21&&migrated.coins===111&&isDeepStrictEqual(migrated.records,seed.records),'Production ignores preview skip; 20 sets of stars, scores, wallet preserved');
 check(migrated.attempts['c:21'].commands.length===0,'Only incompatible old in-progress board restarted');
 check((await snap(pkey)).lastLevel===41,'Production save does not alter preview');
 check(!report.errors.length,'No uncaught page errors');
 report.browser=await browser.version();report.pass=true;console.log(report);
}catch(e){report.failure=String(e);throw e}finally{await browser.close();await new Promise(r=>serv.close(r));await mkdir(dir,{recursive:true});await writeFile(join(dir,'profile-browser.json'),JSON.stringify(report,null,2));}
