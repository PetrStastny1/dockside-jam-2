/** Capture the released WebGL scene at native game speed, not a reconstruction.
 * Seed an ordinary legal saved prefix, then dispatch the one release tap using
 * native touch. No QA hooks or edited scene. Offline 24Hz frame capture and
 * the game's own WebAudio graph; this is not an FPS or speaker measurement.
 * Run from postcard: QA_CHROME=/path/to/chrome NODE_PATH=/path/to/playwright
 *   PROMO_BUILD=dist PROMO_OUT=/tmp/043-film node tests/campaign043/media-capture.mjs
 */
import {createRequire} from 'node:module';import http from 'node:http';import fs from 'node:fs/promises';import {join,resolve,extname} from 'node:path';import {tmpdir} from 'node:os';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import * as THREE from 'three';
import {witnesses} from './media-witness.mjs';import {levels} from '../../rework-levels.mjs';import {fresh,SAVE_KEY,boardStamp} from '../../campaign-economy.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),W=360,H=640,FPS=24,SR=48000;
const dir=resolve(process.env.PROMO_BUILD||'dist'),out=resolve(process.env.PROMO_OUT||'evidence/campaign043/media');await fs.mkdir(out,{recursive:true});
const tmp=await fs.mkdtemp(join(tmpdir(),'dock-043-film-')),hash=buf=>createHash('sha256').update(buf).digest('hex');
const ff=(args)=>{const r=spawnSync('ffmpeg',['-hide_banner','-v','error','-y',...args],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);};
const html=await fs.readFile(join(dir,'index.html'),'utf8'),asset=html.match(/src="[^"]*(assets\/[^"]+\.js)"/)[1];
const report={method:'Actual immutable production JS/GLB assets. Normal saved command prefixes and real touchscreen release input; 24 successive physical game-clock samples per second, independently rendered. Offline WebAudio graph as scheduled by the same game at each frame time (no extra music/effects), not mic audio. Two straight cuts into the actual waiting-car movements. No animation retiming, interpolation, or diagnostic gameplay hooks; not physical-device FPS.',fps:FPS,production:{asset,sha256:hash(await fs.readFile(join(dir,asset)))},width:W,height:H,takes:[]};
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);assert(!p.includes('..'));const f=join(dir,p==='/'?'index.html':p),b=await fs.readFile(f);res.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream','content-length':b.length,'cache-control':'no-store'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const cam=new THREE.PerspectiveCamera(28.0725,9/16,1,60);cam.position.set(0,15.97,12.38885);cam.rotation.x=-52.1972*Math.PI/180;cam.updateMatrixWorld();
function cell(c){const v=new THREE.Vector3(-1.8+c.x*1.2,.15,1+c.y*1.24).project(cam);return {x:(1+v.x)*W/2,y:(1-v.y)*H/2};}
function clockAndMix({key,seed,rate}){
 if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));
 const O=window.OfflineAudioContext; let time=0,ctx=null,rafId=0,timerId=0,rafs=new Map,intervals=new Map;
 window.requestAnimationFrame=fn=>{rafs.set(++rafId,fn);return rafId;};window.cancelAnimationFrame=id=>rafs.delete(id);
 const nativeSet=window.setInterval,nativeClear=window.clearInterval;
 window.setInterval=(cb,ms,...a)=>{if(ms!==45)return nativeSet(cb,ms,...a);const id=1000000+(++timerId);intervals.set(id,{fn:()=>cb(...a),ms:ms/1000,next:time+ms/1000});return id};
 window.clearInterval=id=>intervals.delete(id)||nativeClear(id);
 window.AudioContext=class{constructor(){
   const a=new O(2,rate*40,rate);ctx=a;
   Object.defineProperty(a,'currentTime',{configurable:true,get:()=>time});Object.defineProperty(a,'state',{configurable:true,get:()=>'running'});return a;
 }};
 window.__filmMarks=[];
 const set=AudioParam.prototype.setValueAtTime;
 AudioParam.prototype.setValueAtTime=function(v,t){if([104,394,739].includes(v))window.__filmMarks.push({v,t});return Reflect.apply(set,this,[v,t]);};
 window.__filmStep=t=>{time=t;for(const z of intervals.values())if(time+1e-8>=z.next){z.next+=z.ms;z.fn()}const pending=[...rafs];rafs.clear();for(const [,cb]of pending)cb(time*1000);return {callbacks:pending.length,markers:window.__filmMarks.slice()};};
 window.__finishFilm=async(sec)=>{if(!ctx)throw Error('Missing game-originated AudioContext');const buf=await ctx.startRendering(),num=Math.min(Math.ceil(sec*rate),buf.length),b=new Uint8Array(num*4),d=new DataView(b.buffer);for(let c=0;c<2;c++){let a=buf.getChannelData(c);for(let i=0;i<num;i++)d.setInt16(4*i+2*c,Math.round(32767*Math.min(1,Math.max(-1,a[i]))),true);}let s='';for(let i=0;i<b.length;i+=16000)s+=String.fromCharCode(...b.subarray(i,i+16000));return btoa(s);};
}
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,headless:true,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});report.browser=browser.version();
 for(const w of witnesses()){
  const take={...w,errors:[]};report.takes.push(take);const l=levels[w.n-1],s=fresh();s.lang='cs';s.lastLevel=w.n;s.tutorialSeen=true;
  for(let i=1;i<w.n;i++)s.records[i]={stars:2,score:1000,moves:levels[i-1].cars.length,paid:20};
  s.attempts['c:'+w.n]={id:l.id,board:boardStamp(l),commands:w.init.map(id=>({kind:'drive',id})),undos:0,assists:0,tows:0};
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:true,locale:'cs-CZ'});await ctx.addInitScript(clockAndMix,{key:SAVE_KEY,seed:s,rate:SR});
  const p=await ctx.newPage();p.on('pageerror',e=>take.errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')take.errors.push(m.text())});
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('#boot')?.hidden===true,null,{timeout:120000,polling:150});
  assert.equal(await p.evaluate(()=>!!window.__dockReview||!!window.__harborScene),false);const t=await p.locator('.dj2-level').textContent();assert(new RegExp('(?:^|\\D)'+w.n+'$').test(t),t);
  const step=i=>p.evaluate(t=>window.__filmStep(t),i/FPS);await step(0);
  const b=cell(l.cars.find(c=>c.id===w.id));await p.touchscreen.tap(b.x,b.y);const count=await p.evaluate(({key,n})=>JSON.parse(localStorage.getItem(key)).attempts['c:'+n].commands.length,{key:SAVE_KEY,n:w.n});assert.equal(count,w.init.length+1,'native tap accepted');
  const folder=join(tmp,'dock'+w.dock);await fs.mkdir(folder,{recursive:true});
  // Record all visible frames into a short rolling buffer until the game's
  // second motor cue fires, then retain only the departure through its latch.
  const pre=Math.ceil(.85*FPS),buffer=[];let start=null,stop=null,st=0,frames=0;
  for(let i=1;i<=FPS*32;i++){
   const snap=await step(i),time=i/FPS;assert(snap.callbacks>=1,'real render callback');
   const motors=snap.markers.filter(e=>e.v===104),latches=snap.markers.filter(e=>e.v===394);
   if(motors.length>=2&&start==null){start=i-pre;take.motionStart=motors[1].t;console.log('waiting→quay',w.dock,w.waiting,'at',time);}
   const img=await p.screenshot({type:'jpeg',quality:92,timeout:60000});
   if(start==null){buffer.push({i,img});if(buffer.length>pre)buffer.shift();}
   else {
    if(buffer.length)for(const e of buffer.splice(0)){assert(e.i>=start&&e.i<i);await fs.writeFile(join(folder,String(frames++).padStart(6,'0')+'.jpg'),e.img);}
    await fs.writeFile(join(folder,String(frames++).padStart(6,'0')+'.jpg'),img);
    if(stop==null&&latches.some(m=>m.t>motors[1].t+.10)){take.motionEnd=latches.find(m=>m.t>motors[1].t+.10).t;stop=i+Math.ceil(.8*FPS);}
    if(stop!=null&&i>=stop){st=time;break;}
   }
   if(i%48===0)console.log('quay',w.dock,'scene',time.toFixed(1),motors.length,latches.length);
  }
  assert(start!=null&&stop!=null&&st>0&&frames>=FPS*2,'successful physical queued car boarding did not occur');
  const audio=Buffer.from(await p.evaluate(sec=>window.__finishFilm(sec),st+.20),'base64');assert(audio.some(x=>x!==0));await fs.writeFile(join(folder,'mix.s16le'),audio);
  take.capturedFrames=frames;take.cutStartSceneSeconds=start/FPS;take.cutSeconds=frames/FPS;take.finalMarkers=await p.evaluate(()=>window.__filmMarks);assert.deepEqual(take.errors,[]);
  const dst=join(tmp,'quay'+w.dock+'.mp4');ff(['-framerate',String(FPS),'-i',join(folder,'%06d.jpg'),'-f','s16le','-ar',String(SR),'-ac','2','-i',join(folder,'mix.s16le'),'-filter_threads','1','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-af','atrim=start='+(start/FPS)+':duration='+(frames/FPS)+',asetpts=PTS-STARTPTS','-c:v','libx264','-threads','2','-crf','20','-preset','veryfast','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-b:a','112k','-movflags','+faststart',dst]);
  console.log('take',w.dock,take.cutSeconds,'s',frames,'REAL frames');await ctx.close();
 }
 const mp4=join(out,'Dockside-Jam-043-obe-mola.mp4'); const list=join(tmp,'concat.txt');await fs.writeFile(list,"file '"+join(tmp,'quay0.mp4')+"'\nfile '"+join(tmp,'quay1.mp4')+"'\n");
 ff(['-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',mp4]);ff(['-xerror','-i',mp4,'-f','null','-']);
 const meta=JSON.parse(spawnSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',mp4],{encoding:'utf8'}).stdout);let by=await fs.readFile(mp4);assert(by.length<5*1024*1024);
 report.video={file:mp4.split('/').pop(),seconds:+meta.format.duration,size:by.length,sha256:hash(by),streams:meta.streams.map(s=>({codec:s.codec_name,rate:s.sample_rate,frames:s.nb_frames,w:s.width,h:s.height})),decoded:true};console.log(report.video);
 const picks=[];let offset=0;for(const t of report.takes){picks.push(offset+1,offset+Math.floor(t.capturedFrames/2),offset+t.capturedFrames-2);offset+=t.capturedFrames;}
 const strip=join(out,'cekani-na-trajekty.jpg');ff(['-i',mp4,'-vf',[`select='${picks.map(i=>`eq(n,${i})`).join('+')}'`,'scale=180:320','tile=3x2'].join(','),'-frames:v','1','-q:v','5',strip]);
 const loud=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',mp4,'-filter_complex','ebur128=peak=true','-f','null','-'],{encoding:'utf8'});assert.equal(loud.status,0);const tail=loud.stderr.split('Summary:').at(-1);
 report.audio={integratedLUFS:Number(tail.match(/I:\s*(-?[\d.]+) LUFS/)[1]),truePeakDb:Number(tail.match(/Peak:\s*(-?[\d.]+) dBFS/)[1]),method:'FFmpeg ebur128 on the decoded AAC stream; not phone speaker testing.'};
 report.contactSheet={file:'cekani-na-trajekty.jpg',sourceFrames:picks,layout:'Two departures, one per row: before release, half-way through, and landed.'};
 await fs.writeFile(join(out,'media-report.json'),JSON.stringify(report,null,2)+'\n');
}finally{await browser?.close();server.closeAllConnections();server.close();}
