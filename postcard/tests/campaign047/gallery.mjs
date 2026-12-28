/** Capture unmodified shipping bundles. Run from postcard/; see --env paths below. */
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {join,resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {levels} from '../../rework-levels.mjs';
import {fresh,boardStamp,SAVE_KEY} from '../../campaign-economy.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const version=process.argv[2];if(!['045','046','047'].includes(version))throw new Error('Usage: QA_BUILD=<docs/postcard> QA_CHROME=<chrome> node tests/campaign047/gallery.mjs 045|046|047');
const base=resolve(process.env.QA_BUILD||'../docs/postcard'),out=resolve('evidence/campaign047/gallery'),dir=join(out,process.env.GALLERY_MATCHED==='1'?'matched-'+version:version);
await mkdir(dir,{recursive:true});
const digest=b=>createHash('sha256').update(b).digest('hex');
const report={version:'0.4.'+Number(version.slice(2)),productionBundle:[],browser:'',watermark:'Unmodified production. Boards at the start of the named level except explicit P1-P5 bonus: restored from a legal extra-bay command history. CSS viewport at DPR 1; English HUD. Real Chromium WebGL using SwiftShader, time held by Playwright Clock across matched captures. No physical device.',rows:[],errors:[],external:[]};
for(const name of (await readdir(join(base,'assets'))).filter(x=>x.endsWith('.js')))report.productionBundle.push({name,sha256:digest(await readFile(join(base,'assets',name)))});
report.paintSha256=digest(await readFile(join(base,'scene3d/plate.webp')));
if(process.env.QA_PLATE_SHA)assert.equal(report.paintSha256,process.env.QA_PLATE_SHA,'Unexpected background');
const type={'.html':'text/html','.js':'application/javascript','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.ico':'image/x-icon'};
const prefix='/gallery/postcard/';
const server=createServer(async(q,s)=>{try{
 const u=new URL(q.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){s.writeHead(204);s.end();return}
 assert(u.pathname.startsWith(prefix));const f=resolve(base,u.pathname.slice(prefix.length)||'index.html');assert(f.startsWith(base+sep));const b=await readFile(f);s.writeHead(200,{'content-type':type[extname(f)]||'application/octet-stream'});s.end(b);
 }catch(e){s.writeHead(404);s.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+prefix;
const browser=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
report.browser=browser.version();
const witnesses=JSON.parse(await readFile('evidence/campaign046/visual/witnesses.json'));
const shots=process.env.GALLERY_MATCHED==='1'?[[80,540,960]]:[[80,540,960],...(version==='047'?[1,10,80].flatMap(n=>[[390,844],[375,667],[1280,720]].map(([w,h])=>[n,w,h])).concat([[80,390,844,'P1-P5']]):[])];
try{
 for(const [level,width,height,detail]of shots){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'en-US',hasTouch:width<600});
 const pg=await ctx.newPage();const errors=[];const stream=new Set();pg.on('pageerror',e=>errors.push(String(e)));pg.on('console',m=>{if(m.type()==='error')errors.push(m.text())});pg.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(origin+'/'))report.external.push(r.url())});pg.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());stream.add(r.url())});
 const profile=fresh();profile.lang='en';profile.lastLevel=level;profile.tutorialSeen=level!==1;profile.coins=0;profile.records=Object.fromEntries(Array.from({length:level-1},(_,i)=>[i+1,{stars:2,moves:12,score:340,paid:8}]));
 const commands=detail?witnesses['80'][1].best.path:[];
 if(detail){const L=levels[level-1];profile.attempts['c:'+level]={id:L.id,board:boardStamp(L),commands,undos:0,tows:0,assists:1};profile.coins=31;}
 await pg.addInitScript(({key,profile})=>localStorage.setItem(key,JSON.stringify(profile)),{key:SAVE_KEY,profile});
 const t0=new Date('2026-12-28T10:00:00Z');await pg.clock.install({time:t0});await pg.clock.pauseAt(new Date(t0.valueOf()+1000));
 await pg.goto(url,{waitUntil:'load',timeout:120000});
 let attempts=0;while(!await pg.evaluate(()=>document.querySelector('#boot')?.hidden)){if(++attempts>200)throw Error('boot incomplete: '+JSON.stringify(errors));await new Promise(r=>setTimeout(r,75));}
 // Leave the physical board at rest. Three animation ticks settle projection, texture upload and font/layout.
 await pg.clock.runFor(64);
 const actual=await pg.evaluate(({key,level})=>{const p=JSON.parse(localStorage.getItem(key)),box=document.querySelector('#harbor').getBoundingClientRect();return {storageLevel:p.lastLevel,coins:p.coins,moves:p.attempts['c:'+level]?.commands||[],hud:document.querySelector('#hud')?.innerText,dev:!!window.__harborScene||!!window.__dockReview,canvas:[box.x,box.y,box.width,box.height],width:innerWidth,height:innerHeight,DPR:devicePixelRatio};},{key:SAVE_KEY,level});
 assert.equal(actual.dev,false);assert.equal(actual.storageLevel,level);assert.equal(actual.coins,profile.coins);assert.deepEqual(actual.moves,commands);assert(actual.hud.includes('Level '+level),actual.hud);assert.deepEqual([actual.width,actual.height,actual.DPR],[width,height,1]);assert.deepEqual(errors,[]);
 const name='L'+String(level).padStart(2,'0')+'-'+width+'x'+height+(detail?'-'+detail:'')+'.png';
 const b=await pg.screenshot({path:join(dir,name),timeout:120000});assert(b.readUInt32BE(16)===width&&b.readUInt32BE(20)===height);const plate=[...stream].find(s=>s.includes('plate.webp'));assert(plate);report.rows.push({name,level,width,height,detail:detail||null,bootPolls:attempts,sha256:digest(b),bytes:b.length,plate:plate.slice(origin.length),...actual});
 console.log(version,name,attempts,b.length);await ctx.close();
 }
 assert.deepEqual(report.external,[]);report.pass=true;
}finally{await browser.close();server.close();await writeFile(join(dir,'capture.json'),JSON.stringify(report,null,2)+'\n');}
