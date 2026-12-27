/**
 * Records the *unmodified production folder*. Run from postcard after npm ci:
 *   QA_CHROME=/path/to/chrome PROMO_BUILD=/path/to/frozen/pages PROMO_OUTPUT=/path/to/takes node promo/campaign041-capture.mjs
 * Chromium + Playwright, ffmpeg & ffprobe required. Optional PROMO_LEVELS=3,6,10, PROMO_LANGUAGE=cs.
 * A local saved profile unlocks the selected map before loading, then only native touch events.
 * No diagnostic build or mutable scene handles, sped-up clock, rendering flags that change quality,
 * substituted images, audio gain, generated in-between frames or added music are used.
 */
import http from 'node:http';
import fs from 'node:fs/promises';
import {writeFileSync} from 'node:fs';
import {join,resolve,dirname,extname,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {fresh,SAVE_KEY} from '../campaign-economy.mjs';
import {levels} from '../rework-levels.mjs';
import {initial,optimum} from '../rework-core.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const dir=resolve(process.env.PROMO_BUILD||'dist'),out=resolve(process.env.PROMO_OUTPUT||'evidence/campaign041/media');
const ns=(process.env.PROMO_LEVELS||'3,6,10').split(',').map(Number),language=process.env.PROMO_LANGUAGE||'cs';
const W=360,H=640,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const binary=(name,args)=>{const a=spawnSync(name,args,{encoding:'utf8',maxBuffer:24e6});if(a.status!==0)throw Error(name+': '+a.stderr);return a;};
const ff=a=>binary('ffmpeg',['-hide_banner','-loglevel','error','-y',...a]);
const measure=f=>JSON.parse(binary('ffmpeg',['-hide_banner','-nostats','-i',f,'-vn','-af','loudnorm=print_format=json','-f','null','-']).stderr.match(/\{\s*"input_i"[\s\S]*?\}/)[0]);
const meta=f=>JSON.parse(binary('ffprobe',['-v','error','-show_format','-show_streams','-of','json',f]).stdout);
const hash=b=>createHash('sha256').update(b).digest('hex');
const hashPath=async p=>hash(await fs.readFile(p));
async function treeHash(path){
 const records=[]; async function scan(d){for(const e of (await fs.readdir(d,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
  const p=join(d,e.name);if(e.isDirectory())await scan(p);else if(e.isFile())records.push([relative(path,p),await hashPath(p)]);
 }}await scan(path);return {digest:hash(JSON.stringify(records)),entries:records};
}
const cam=new THREE.PerspectiveCamera(28.0725,9/16,1,60);cam.position.set(0,15.97,12.38885);cam.rotation.x=-52.1972*Math.PI/180;cam.updateMatrixWorld();
function cellPoint(car,b){const p=new THREE.Vector3(-1.8+1.2*car.x,.15,1+1.24*car.y).project(cam);return {x:b.x+(p.x+1)*b.width/2,y:b.y+(1-p.y)*b.height/2};}
function installRecorder({key,seed}){
 if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));
 const connect=AudioNode.prototype.connect,set=AudioParam.prototype.setValueAtTime;let armed=false;window.__filmBell=[];
 AudioParam.prototype.setValueAtTime=function(v,t){if(v===739||v===987)window.__filmBell.push({v,t,clock:Date.now()});return Reflect.apply(set,this,[v,t]);};
 AudioNode.prototype.connect=function(...args){
  const result=Reflect.apply(connect,this,args);if(armed||args[0]!==this.context.destination)return result;armed=true;
  const ac=this.context,mirror=ac.createMediaStreamDestination();Reflect.apply(connect,this,[mirror]);
  const r=new MediaRecorder(mirror.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000}),packets=[];
  let start=0;r.ondataavailable=e=>{if(e.data.size)packets.push(e.data);};
  const begin=()=>{if(!start&&ac.state==='running'){start=performance.timeOrigin+performance.now();r.start(250);}};
  ac.addEventListener('statechange',begin);begin();
  window.__finishFilmAudio=()=>new Promise((yes,no)=>{if(r.state!=='recording')return no(Error('Game did not produce live audio'));const end=performance.timeOrigin+performance.now();
   r.onstop=()=>{const f=new FileReader();f.onload=()=>yes({start,end,data:f.result.split(',')[1]});f.readAsDataURL(new Blob(packets,{type:r.mimeType}));};r.stop();
  });return result;
 };
}
const pkg=JSON.parse(await fs.readFile(join(root,'package.json'))),tmp=await fs.mkdtemp(join(tmpdir(),'dock-041-takes-'));
await fs.mkdir(out,{recursive:true});
const tree=await treeHash(dir),report={version:pkg.version,date:new Date().toISOString(),method:'Shipped production files at their recorded SHA-256, native touch, normal wall clock and actual CDP presented frames; repeated frame holds are not rendered FPS. Independent Node solver only selects a winning sequence. Previously unlocked levels pre-seeded before opening each level. The actual final WebAudio signal is mirrored, then encoded as AAC with no level processing. Not a physical phone.',source:Object.fromEntries(await Promise.all(['audio.mjs','rework-core.mjs','rework-levels.mjs','photo-main.mjs','photo-scene.mjs','three-world.mjs','three-paths.mjs','three-atlas.json','three-path-cache.json','three-tow-policy.json','campaign-economy.mjs','rework-ui.mjs','rework-ui.css','package-lock.json','promo/campaign041-capture.mjs','promo/campaign041-highlights.py'].map(async f=>[f,await hashPath(join(root,f))]))),build:tree,viewport:[W,H],dpr:1,locale:language,clips:[]};
let server,browser;
try{
 const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.woff2':'font/woff2'};
 server=http.createServer(async(req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);assert(!p.split('/').includes('..'));const f=join(dir,p==='/'?'index.html':p),b=await fs.readFile(f);res.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream','content-length':b.length,'cache-control':'no-store'}).end(b);}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,headless:true,
  env:{...process.env,EGL_PLATFORM:'surfaceless',LIBGL_ALWAYS_SOFTWARE:'1',LP_NUM_THREADS:process.env.LP_NUM_THREADS||'4'},args:['--enable-webgl','--ignore-gpu-blocklist','--ozone-platform=headless','--use-gl=angle','--use-angle=gl-egl','--disable-dev-shm-usage','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 report.browser=browser.version();
 for(const n of ns){
  const level=levels[n-1],s=optimum(initial(level),{nodeLimit:200000});assert.equal(s.solved,true);
  const info={n,id:level.id,actions:[],consoleErrors:[],pageErrors:[]};report.clips.push(info);
  const temp=join(tmp,'take-'+n),raw=join(temp,'raw'),sampled=join(temp,'sampled');await fs.mkdir(raw,{recursive:true});await fs.mkdir(sampled);
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:true,isMobile:true,locale:language==='cs'?'cs-CZ':'en-US'});
  const seed=fresh();seed.lang=language;seed.tutorialSeen=true;seed.lastLevel=n;
  for(let i=1;i<n;i++)seed.records[i]={stars:2,score:1000,moves:levels[i-1].cars.length,paid:20};
  await ctx.addInitScript(installRecorder,{key:SAVE_KEY,seed});const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
  page.on('pageerror',e=>info.pageErrors.push(String(e)));page.on('console',m=>{if(m.type()==='error')info.consoleErrors.push(m.text());});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#boot')?.hidden===true,null,{timeout:160000,polling:150});
  assert.equal(await page.evaluate(()=>!!window.__dockReview||!!window.__harborScene),false,'not an unmodified production build');
  info.title=(await page.locator('.dj2-level').textContent()).trim();assert(new RegExp('(?:^|\\D)'+n+'$').test(info.title),info.title);
  info.renderer=await page.locator('#harbor').evaluate(canvas=>{const gl=canvas.getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL);});
  let frames=[],collect=true;
  cdp.on('Page.screencastFrame',f=>{void cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});if(!collect)return;const file=String(frames.length).padStart(6,'0')+'.jpg';writeFileSync(join(raw,file),Buffer.from(f.data,'base64'));frames.push({at:f.metadata.timestamp*1000,file});});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:W,maxHeight:H,everyNthFrame:1});
  for(let i=0;i<240&&!frames.length;i++)await sleep(50);assert(frames.length);const origin=frames[0].at;await sleep(550);
  for(const [i,lane] of s.path.entries()){
   const id=Array.isArray(lane)?lane[0]:lane,car=level.cars.find(c=>c.id===id);assert(car);const b=await page.locator('#harbor').boundingBox(),pt=cellPoint(car,b);
   const started=Date.now();await page.touchscreen.tap(pt.x,pt.y);
   console.log('native input',n,i+1,'/',s.path.length,id,Math.round((started-origin)/1000)+'s');
   await page.waitForFunction(({key,n,i})=>{const p=JSON.parse(localStorage.getItem(key)||'{}');return !!p.records[n]||p.attempts?.['c:'+n]?.commands?.length>i;},{key:SAVE_KEY,n,i},{timeout:20000,polling:100});
   info.actions.push({id,cell:[car.x,car.y],x:pt.x,y:pt.y,t:started-origin});await sleep(i===0?1250:410);
  }
  console.log('all native inputs accepted; waiting for physical arrivals',n,frames.length);
  await page.waitForFunction(()=>document.querySelector('.dj2-shell')?.dataset.screen==='won',null,{timeout:480000,polling:300});
  await page.locator('button[data-cmd=next]:visible').first().waitFor({timeout:20000});await sleep(1400);
  info.record=await page.evaluate(({key,n})=>JSON.parse(localStorage.getItem(key)).records[n],{key:SAVE_KEY,n});assert.equal(info.record.moves,s.path.length);
  info.bell=await page.evaluate(origin=>window.__filmBell.map(({v,t,clock})=>({v,contextTime:t,wallMs:clock-origin})),origin);
  // At low software rates, the CDP compositor may deliver its last in-flight frame
  // before the new DOM overlay is painted. Explicitly sample the real result and
  // hold it in real time; never create a substitute result frame from game data.
  collect=false;await cdp.send('Page.stopScreencast');
  const actualResult=await page.screenshot({type:'jpeg',quality:90});
  const presented=await page.evaluate(()=>performance.timeOrigin+performance.now());
  const finalFile=String(frames.length).padStart(6,'0')+'.jpg';
  await fs.writeFile(join(raw,finalFile),actualResult);frames.push({at:presented,file:finalFile});
  info.finalScreenshotMs=presented-origin;info.finalScreenshotSha256=hash(actualResult);
  await sleep(1450);const take=await page.evaluate(()=>window.__finishFilmAudio());await ctx.close();
  assert.equal(info.pageErrors.length,0);assert.equal(info.consoleErrors.length,0);await fs.writeFile(join(temp,'mix.webm'),Buffer.from(take.data,'base64'));
  const duration=(take.end-origin)/1000,offset=Math.round(take.start-origin),count=Math.floor(duration*30);
  assert(duration>1&&offset>=-1000&&offset<20000,'audio origin: '+offset);
  let frame=0;for(let i=0;i<count;i++){while(frame+1<frames.length&&frames[frame+1].at<=origin+i*1000/30)frame++;await fs.link(join(raw,frames[frame].file),join(sampled,String(i).padStart(6,'0')+'.jpg'));}
  const path=join(out,'take-'+n+'.mp4');
  ff(['-framerate','30','-i',join(sampled,'%06d.jpg'),'-i',join(temp,'mix.webm'),'-map','0:v:0','-map','1:a:0','-filter_threads','1','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-af',(offset>=0?'adelay='+offset+':all=1':'atrim=start='+(-offset/1000)+',asetpts=PTS-STARTPTS')+',apad','-t',String(count/30),'-c:v','libx264','-threads','2','-preset','veryfast','-crf','20','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-b:a','112k','-movflags','+faststart',path]);
  info.destination=path.split('/').pop();info.seconds=count/30;info.nativeFrames=frames.length;info.presentedFramesPerSecond=frames.length/duration;info.loudness=measure(path);info.audioOffsetMs=offset;info.sha256=await hashPath(path);
  // Actual distinct received frame gap, not the CFR container rate.
  const gaps=frames.slice(1).map((f,i)=>f.at-frames[i].at).sort((a,b)=>a-b);
  info.p95GapMs=gaps[Math.floor(gaps.length*.95)];info.longestGapMs=gaps.at(-1);
  await fs.writeFile(join(out,'take-'+n+'.json'),JSON.stringify(info,null,2));await fs.writeFile(join(out,'capture-progress.json'),JSON.stringify(report,null,2));console.log('captured',n,info.seconds,info.nativeFrames,info.loudness.input_i);
 }
 const list=join(tmp,'list.txt');await fs.writeFile(list,ns.map(n=>"file '"+join(out,'take-'+n+'.mp4')+"'").join('\n'));
 const mp4=join(out,'Dockside-Jam-041-full.mp4');ff(['-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',mp4]);ff(['-xerror','-i',mp4,'-f','null','-']);
 const m=meta(mp4),v=m.streams.find(x=>x.codec_type==='video'),a=m.streams.find(x=>x.codec_type==='audio');assert(v.codec_name==='h264'&&a.codec_name==='aac');assert(Math.abs(+v.duration-+a.duration)<.18);
 report.final={file:'Dockside-Jam-041-full.mp4',seconds:+m.format.duration,size:+m.format.size,width:v.width,height:v.height,audio:a.codec_name,hz:a.sample_rate,channels:a.channels,sha256:await hashPath(mp4),loudness:measure(mp4)};
} catch(e){report.failure=String(e.stack||e);console.error(report.failure);process.exitCode=1;}
finally{await fs.writeFile(join(out,'capture-report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();server?.closeAllConnections();server?.close();}
