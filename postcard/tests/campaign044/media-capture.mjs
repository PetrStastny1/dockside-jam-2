// Record actual native touchscreen gameplay of L5 and L10; from postcard run:
// QA_CHROME=/path/to/chrome NODE_PATH=/path/to/playwright PROMO_BUILD=dist-v044 node tests/campaign044/media-capture.mjs
import {createRequire} from 'node:module';import http from 'node:http';import fs from 'node:fs/promises';import {join,resolve,extname} from 'node:path';import {tmpdir} from 'node:os';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import * as THREE from 'three';
import {initial, solve} from '../../rework-core.mjs';import {levels} from '../../rework-levels.mjs';import {fresh,SAVE_KEY,boardStamp} from '../../campaign-economy.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),W=360,H=640,FPS=Number(process.env.PROMO_FPS||12),SR=48000;
const dir=resolve(process.env.PROMO_BUILD||'dist-v044'),out=resolve(process.env.PROMO_OUT||'evidence/campaign044/media');await fs.mkdir(out,{recursive:true});
const tmp=await fs.mkdtemp(join(tmpdir(),'dock-044-film-')),hash=buf=>createHash('sha256').update(buf).digest('hex');
const ff=(args)=>{const r=spawnSync('ffmpeg',['-hide_banner','-v','error','-y',...args],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);};
const html=await fs.readFile(join(dir,'index.html'),'utf8'),asset=html.match(/src="[^"]*(assets\/[^"]+\.js)"/)[1];
const report={method:'Unmodified production game in Chrome for Testing. Two full levels from empty attempts. Native Playwright touch taps follow solver witnesses; deterministic requestAnimationFrame clock, frame-by-frame WebGL at the listed rate with 1 second of game time per 1 second of video. Original game-scheduled audio rendered via OfflineAudioContext; not a microphone or device FPS test.',fps:FPS,production:{asset,sha256:hash(await fs.readFile(join(dir,asset)))},width:W,height:H,takes:[]};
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
   const a=new O(2,rate*60,rate);ctx=a;
   Object.defineProperty(a,'currentTime',{configurable:true,get:()=>time});Object.defineProperty(a,'state',{configurable:true,get:()=>'running'});return a;
 }};
 window.__filmMarks=[];
 const set=AudioParam.prototype.setValueAtTime;
 AudioParam.prototype.setValueAtTime=function(v,t){if([104,394,739].includes(v))window.__filmMarks.push({v,t});return Reflect.apply(set,this,[v,t]);};
 window.__filmStep=t=>{time=t;for(const z of intervals.values())if(time+1e-8>=z.next){z.next+=z.ms;z.fn()}const pending=[...rafs];rafs.clear();for(const [,cb]of pending)cb(time*1000);return {callbacks:pending.length,markers:window.__filmMarks.slice()};};
 window.__finishFilm=async(sec)=>{if(!ctx)throw Error('Missing game-originated AudioContext');const buf=await ctx.startRendering(),num=Math.min(Math.ceil(sec*rate),buf.length),b=new Uint8Array(num*4),d=new DataView(b.buffer);for(let c=0;c<2;c++){let a=buf.getChannelData(c);for(let i=0;i<num;i++)d.setInt16(4*i+2*c,Math.round(32767*Math.min(1,Math.max(-1,a[i]))),true);}let s='';for(let i=0;i<b.length;i+=16000)s+=String.fromCharCode(...b.subarray(i,i+16000));return btoa(s);};
}
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,headless:true,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
 report.browser=browser.version();
 async function take(n){
  const l=levels[n-1],s=fresh(),w=solve(initial(l));assert(w.solved);s.lang='cs';s.lastLevel=n;s.tutorialSeen=true;
  for(let i=1;i<n;i++)s.records[i]={stars:2,score:1000,moves:levels[i-1].cars.length,paid:20};
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:true,locale:'cs-CZ'});await ctx.addInitScript(clockAndMix,{key:SAVE_KEY,seed:s,rate:SR});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('#boot')?.hidden===true,null,{timeout:120000,polling:150});
  assert.equal(await p.evaluate(()=>!!window.__dockReview||!!window.__harborScene),false);assert(new RegExp('(?:^|\\D)'+n+'$').test(await p.locator('.dj2-level').textContent()));
  const folder=join(tmp,'level'+n);await fs.mkdir(folder,{recursive:true});const client=await ctx.newCDPSession(p);
  const tapEvery=Math.ceil(.8*FPS),tapStart=Math.ceil(.5*FPS);let taps=0,frames=0,won=false,stop=null;
  for(let i=0;i<55*FPS;i++){
   const tick=await p.evaluate(({t,key,n})=>{const b=window.__filmStep(t),s=JSON.parse(localStorage.getItem(key));return {callbacks:b.callbacks,saved:s.attempts['c:'+n]?.commands?.length||0,won:!!s.records[n]};},{t:i/FPS,key:SAVE_KEY,n});
   assert(tick.callbacks>=1);
   if(taps<w.path.length && i===tapStart+taps*tapEvery){
    const id=w.path[taps][0],b=cell(l.cars.find(c=>c.id===id));await p.touchscreen.tap(b.x,b.y);
    const k=await p.evaluate(({key,n})=>{let s=JSON.parse(localStorage.getItem(key));return [s.attempts['c:'+n]?.commands?.length,!!s.records[n]]},{key:SAVE_KEY,n});taps++;assert(k[0]===taps||k[1],JSON.stringify({n,id,taps,k}));}
   if(tick.won&&!won){won=true;stop=i+Math.ceil(.9*FPS);}
   const img=await client.send('Page.captureScreenshot',{format:'jpeg',quality:86,fromSurface:true,optimizeForSpeed:true});
   await fs.writeFile(join(folder,String(frames++).padStart(6,'0')+'.jpg'),Buffer.from(img.data,'base64'));
   if(i%36===0)console.log('Level',n,'game time',i/FPS,'native taps',taps);
   if(stop!==null&&i>=stop)break;
  }
  assert(won&&taps===w.path.length,'did not see a won saved result');assert.deepEqual(errors,[]);
  const sec=frames/FPS,raw=Buffer.from(await p.evaluate(t=>window.__finishFilm(t),sec),'base64');assert(raw.some(x=>x!==0));await fs.writeFile(join(folder,'mix.s16le'),raw);
  const dst=join(tmp,'level'+n+'.mp4');ff(['-framerate',String(FPS),'-i',join(folder,'%06d.jpg'),'-f','s16le','-ar',String(SR),'-ac','2','-i',join(folder,'mix.s16le'),'-filter_threads','1','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','2','-crf','20','-preset','veryfast','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-b:a','112k','-movflags','+faststart',dst]);
  console.log('Finished',n,frames,sec,'s');await ctx.close();return {level:n,nativeTapIds:w.path.map(a=>a[0]),capturedFrames:frames,duration:sec,savedVictory:won,errors};
 }
 report.takes=await Promise.all([5,10].map(take));
 const mp4=join(out,'Dockside-Jam-044-levels-05-10.mp4'),list=join(tmp,'list.txt');await fs.writeFile(list,[5,10].map(n=>"file '"+join(tmp,'level'+n+'.mp4')+"'").join('\n')+'\n');
 ff(['-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',mp4]);ff(['-xerror','-i',mp4,'-f','null','-']);
 const meta=JSON.parse(spawnSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',mp4],{encoding:'utf8'}).stdout);let by=await fs.readFile(mp4);assert(by.length<5*1024*1024);
 report.video={file:mp4.split('/').pop(),seconds:+meta.format.duration,size:by.length,sha256:hash(by),streams:meta.streams.map(s=>({codec:s.codec_name,rate:s.sample_rate,frames:s.nb_frames,w:s.width,h:s.height})),decoded:true};console.log(report.video);
 const picks=[];let offset=0;for(const t of report.takes){picks.push(offset+1,offset+Math.floor(t.capturedFrames/2),offset+t.capturedFrames-2);offset+=t.capturedFrames;}
 const strip=join(out,'level-05-10-frames.jpg');ff(['-i',mp4,'-vf',[`select='${picks.map(i=>`eq(n,${i})`).join('+')}'`,'scale=180:320','tile=3x2'].join(','),'-frames:v','1','-q:v','5',strip]);
 const loud=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',mp4,'-filter_complex','ebur128=peak=true','-f','null','-'],{encoding:'utf8'});assert.equal(loud.status,0);const tail=loud.stderr.split('Summary:').at(-1);
 report.audio={integratedLUFS:Number(tail.match(/I:\s*(-?[\d.]+) LUFS/)[1]),truePeakDb:Number(tail.match(/Peak:\s*(-?[\d.]+) dBFS/)[1]),method:'FFmpeg ebur128 on the decoded AAC stream; not phone speaker testing.'};
 report.contactSheet={file:'level-05-10-frames.jpg',frames:picks};await fs.writeFile(join(out,'media-report.json'),JSON.stringify(report,null,2)+'\n');
}finally{await browser?.close();server.closeAllConnections();server.close();}
