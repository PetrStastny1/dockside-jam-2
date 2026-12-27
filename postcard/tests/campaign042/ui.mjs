/** Build actual shipping UI without game debug hooks. Native browser taps; a
 * seeded 8-clear save only makes the shop permit visible. Geometry in CSS px.
 * Run from postcard: NODE_PATH=... QA_CHROME=/path/to/chrome node tests/campaign042/ui.mjs */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build, preview} from 'vite';
import {fresh,award,SAVE_KEY} from '../../campaign-economy.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const out='evidence/campaign042', dist=await mkdtemp(join(tmpdir(),'dockside-042-ui-'));
await mkdir(out,{recursive:true});
await build({logLevel:'warn',build:{outDir:dist,emptyOutDir:true}});
const server=await preview({logLevel:'warn',build:{outDir:dist},preview:{host:'127.0.0.1',port:0}});
const url='http://127.0.0.1:'+server.httpServer.address().port+'/';
const report={method:'Production build (no QA hooks), Chromium software WebGL, native touch, Czech save fixture with 8 cleared levels. No physical device or FPS measurement.',rows:[],errors:[]};
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']});
 report.browser=browser.version();
 const ctx=await browser.newContext({locale:'cs-CZ',hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1});
 const save=fresh();for(let i=1;i<=8;i++)award(save,{number:i,day:'2026-01-01',stats:{stars:3,score:340,moves:3,cars:3,boats:1,perfect:1,streak:3,assists:0}});
 save.lastLevel=9; save.lang='cs';save.settings.reducedMotion=true;
 await ctx.addInitScript(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,save]);
 const p=await ctx.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>report.errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')console.warn('browser:',m.text())});p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url()+' '+r.status())});
 console.log('Opening game');await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('#boot').waitFor({state:'hidden',timeout:60_000});
 for(const [w,h] of [[320,568],[360,640],[390,844],[430,932],[844,390],[836,470],[1280,720],[1920,1080]]){
   console.log('Checking',w,h);await p.setViewportSize({width:w,height:h});
   const placement=await p.evaluate(()=>{
     const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.left,y:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}};
     const pause=r('.dj2-hud [data-cmd=pause]'),purse=r('.dj2-purse'),coin=r('.dj2-coin-art'),title=r('.dj2-wordmark'),game=r('#game');
     const centreDrift=Math.abs((pause.y+pause.bottom-purse.y-purse.bottom)/2),gap=Math.min(purse.x,coin.x)-pause.right;
     // Uploaded plate is 1080x1920. Conservative region covering whole
     // lighthouse and its rocks is x>=.89w, y=.05h–.155h.
     const lightLeft=game.x+.89*game.width;
     return {pause,purse,gap,centreDrift,clearTitle:pause.x>title.right,clearLighthouse:pause.right<lightLeft};
   });
   assert(placement.pause.width>=44&&placement.pause.height>=44&&placement.gap>=1&&placement.gap<=7&&placement.centreDrift<=15&&placement.clearTitle&&placement.clearLighthouse,JSON.stringify({w,h,placement}));
   const btn=id=>p.locator('[data-cmd="'+id+'"]:visible').last();
   await btn('pause').tap();await p.locator('.dj2-shade[data-screen=pause]').waitFor();await btn('resume').tap();await p.locator('.dj2-shade').waitFor({state:'hidden'});
   report.rows.push({w,h,gapPx:placement.gap,centreDriftPx:placement.centreDrift,pause:placement.pause,clearTitle:true,clearLighthouse:true,tapResume:true});
 }
 await p.setViewportSize({width:390,height:844});
 const click=async cmd=>p.locator('[data-cmd="'+cmd+'"]:visible').last().tap();
 await click('pause');await click('shop');
 const name=await p.locator('[data-item="quay-permit"] .dj4-stock b').innerText();assert.equal(name,'čekací místo levněji: 4 mince místo 6');report.shopLabel=name;
 assert.deepEqual(report.errors,[]);report.pass=true;console.log('PASS',report.rows.length,'viewport HUD checks and actual shop label');
} finally {await writeFile(join(out,'ui.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.httpServer.close(r))}
