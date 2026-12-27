/**
 * Records the actual running Three.js build at normal speed. The only test
 * instrumentation is a read-only game observer and a parallel audio tap:
 * no rewriting clocks, poses, assets, audio samples, or game state.
 * From postcard/: QA_CHROME=/path/to/chrome NODE_PATH=... node promo/three-capture.mjs
 * Requires ffmpeg, ffprobe, Playwright, npm ci. Default output is a temp dir.
 */
import fs from 'node:fs/promises';
import {writeFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path'; import {fileURLToPath} from 'node:url';
import os from 'node:os'; import {createRequire} from 'node:module'; import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process'; import http from 'node:http'; import assert from 'node:assert/strict';
import {build} from 'vite'; import * as rules from '../rework-core.mjs';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),tmp=await fs.mkdtemp(join(os.tmpdir(),'dock-3d-live-'));
const out=process.env.PROMO_OUTPUT?resolve(process.env.PROMO_OUTPUT):tmp;
await fs.mkdir(out,{recursive:true}); console.log('Recording output:',out);
const raw=join(tmp,'raw'),sampled=join(tmp,'sampled');await fs.mkdir(raw);await fs.mkdir(sampled);
const bit=process.env.PROMO_BUILD?resolve(process.env.PROMO_BUILD):join(tmp,'build');
const [width,height]=[Number(process.env.PROMO_WIDTH)||450,Number(process.env.PROMO_HEIGHT)||800];
const dpr=Number(process.env.PROMO_DPR)||1;
const report={method:'Real unaltered elapsed time, real compositor frame timestamps. Native Chromium touchscreen gestures. Audio captured live from game output only; no external media or score.',viewport:{width,height,dpr},actions:[],errors:[],externalRequests:[],console:[],frameSamples:[],phases:{},recordedUTC:new Date().toISOString()};
const w=ms=>new Promise(r=>setTimeout(r,ms)),bin=(cmd,args)=>{let r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:24e6});if(r.status!==0)throw Error(cmd+' '+args.slice(-3).join(' ')+': '+r.stderr);return r;};
const ff=a=>bin('ffmpeg',['-hide_banner','-y','-loglevel','error',...a]);const hash=async p=>createHash('sha256').update(await fs.readFile(p)).digest('hex');
let browser,server,session,active=false,snapshotting=false;const frames=[];
try{
 if(!process.env.PROMO_BUILD)await build({root,mode:'preview',logLevel:'error',define:{'import.meta.env.VITE_REVIEW_QA':'"1"'},build:{outDir:bit,emptyOutDir:false}});
 // Fingerprint the actual compared build, not only file names or commit claims.
 const manifest=async(dir,rel='')=>{let result={};for(const item of await fs.readdir(dir,{withFileTypes:true})){const n=join(dir,item.name),r=rel+item.name;if(item.isDirectory())Object.assign(result,await manifest(n,r+'/'));else result[r]=await hash(n)}return result;};report.buildFilesSHA256=await manifest(bit);
 const mime={html:'text/html',mjs:'application/javascript',js:'application/javascript',css:'text/css',json:'application/json',png:'image/png',webp:'image/webp',glb:'model/gltf-binary',svg:'image/svg+xml',woff2:'font/woff2'};
 server=http.createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);assert(!pathname.split('/').includes('..'));const p=join(bit,pathname==='/'?'index.html':pathname);const b=await fs.readFile(p);res.writeHead(200,{'content-type':mime[p.split('.').at(-1)]||'application/octet-stream','content-length':b.length,'cache-control':'no-store'});res.end(b)}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const useMesa=process.env.QA_GL==='llvmpipe';browser=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,headless:true,env:useMesa?{...process.env,EGL_PLATFORM:'surfaceless',LIBGL_ALWAYS_SOFTWARE:'1',LP_NUM_THREADS:process.env.LP_NUM_THREADS||'4'}:process.env,args:['--enable-webgl','--enable-unsafe-swiftshader',...(useMesa?['--ignore-gpu-blocklist','--ozone-platform=headless','--use-gl=angle','--use-angle=gl-egl']:['--use-angle=swiftshader']),'--disable-dev-shm-usage','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});report.browser=browser.version();
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:true,isMobile:true,reducedMotion:'no-preference',locale:'en-US'});
 // Keep the speaker connection untouched; mirror its source to a recorder.
 await ctx.addInitScript(()=>{const original=AudioNode.prototype.connect;let recording=null;
   AudioNode.prototype.connect=function(...args){const result=Reflect.apply(original,this,args);if(!recording&&args[0]===this.context.destination){const context=this.context,mirror=context.createMediaStreamDestination();Reflect.apply(original,this,[mirror]);const type='audio/webm;codecs=opus';if(!MediaRecorder.isTypeSupported(type))throw Error('Missing local Opus encoder');
    const recorder=new MediaRecorder(mirror.stream,{mimeType:type,audioBitsPerSecond:128000}),packets=[];
    recording={recorder,context,packets,mirrored:this.constructor.name,model:'real game mix'};window.__dockAudioTake=recording;
    recorder.ondataavailable=e=>{if(e.data.size)packets.push(e.data)};
    const start=()=>{if(context.state==='running'&&recorder.state==='inactive'&&!recording.started){recording.started=performance.timeOrigin+performance.now();recorder.start(500)}};
    context.addEventListener('statechange',start);start();
    recording.stop=()=>new Promise((yes,no)=>{if(recorder.state!=='recording')return no(Error('Game did not start its audio'));recorder.onstop=async()=>{const blob=new Blob(packets,{type});const r=new FileReader();r.onload=()=>yes({data:r.result.split(',')[1],startMs:recording.started,stopMs:recording.stopTime,bytes:blob.size,source:recording.mirrored});r.onerror=no;r.readAsDataURL(blob)};recording.stopTime=performance.timeOrigin+performance.now();recorder.stop()});
   }return result;};
 });
 const page=await ctx.newPage();session=await ctx.newCDPSession(page);page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(['warning','error'].includes(m.type()))report.console.push(m.type()+': '+m.text())});
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base+'/'))report.externalRequests.push(r.url())});
 await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__dockReview?.getState?.()?.status==='playing'&&document.querySelector('#boot')?.hidden,null,{timeout:150000});
 report.renderer=await page.evaluate(()=>{const gl=document.querySelector('#harbor').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unreported'});console.log('Renderer',report.renderer);
 const snap=()=>page.evaluate(()=>{let qa=window.__dockReview;const os=qa.getState();let t=null;try{const s=qa.audit?.();if(s)t={clock:s.clock,busy:s.busy,cars:(s.cars||[]).filter(c=>c.status==='driving').map(({id,x,y,z,status})=>({id,x,y,z,status})),boats:(s.ferries||[]).map(({id,z,yaw,status,fold,dock,load})=>({id,z,yaw,status,fold,dock,load})),delivered:s.delivered};}catch{}return {now:performance.timeOrigin+performance.now(),moves:os.moves,delivered:os.delivered,status:os.status,scene:t}});
 const state=()=>page.evaluate(()=>window.__dockReview.getState()),point=id=>page.evaluate(id=>window.__dockReview.pointForCar(id),id);
 const first=await state(),search=rules.optimum(first,{tapOnly:true});assert(search.solved);let drafted=first;const plan=(process.env.PROMO_LEADERS||'c0_0,c2_0,c3_0,c3_1,c3_2,c2_1,c0_2').split(',').map(id=>{const trail=rules.autoChain(drafted,id),r=rules.dispatch(drafted,id);assert(r.ok,'authored witness is not legal');drafted=r.after;return trail;});assert.equal(drafted.status,'won');assert.equal(plan.length,search.moves);report.plan=plan;console.log('Tap-only solution',JSON.stringify(plan));
 session.on('Page.screencastFrame',f=>{void session.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});if(!active)return;const at=Number(f.metadata.timestamp)*1000;assert(Number.isFinite(at));const n=frames.length,filename=String(n).padStart(6,'0')+'.jpg';writeFileSync(join(raw,filename),Buffer.from(f.data,'base64'));frames.push({at,file:filename})});
 active=true;await session.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:width*dpr,maxHeight:height*dpr,everyNthFrame:1});
 for(let i=0;i<200&&!frames.length;i++)await w(50);assert(frames.length,'no real frames');const origin=frames[0].at;
 let snapErr=null;const snapshot=async()=>{if(!active||snapshotting)return;snapshotting=true;try{let s=await snap();s.tMs=Math.round(s.now-origin);delete s.now;report.frameSamples.push(s);if(report.frameSamples.length%8===0)writeFileSync(join(tmp,'live-sample.json'),JSON.stringify({frames:frames.length,t:s.tMs,clock:s.scene?.clock,moves:s.moves,delivered:s.scene?.delivered}));}catch(e){snapErr=String(e)}finally{snapshotting=false}};
 const timer=setInterval(snapshot,450);timer.unref();await w(750);let s=first;
 for(const [i,ids] of plan.entries()){const id=ids[0],natural=rules.autoChain(s,id);assert.deepEqual(natural,ids,'not a one-tap witness');const expected=rules.dispatch(s,id);assert(expected.ok);const pt=await point(id);assert(pt&&pt.x>=0&&pt.y>=0&&pt.x<width&&pt.y<height,'tap outside playfield: '+id);
   let tap=Date.now()-origin;await page.touchscreen.tap(pt.x,pt.y);
   await page.waitForFunction(m=>window.__dockReview.getState().moves>m,s.moves,{timeout:20000});s=await state();assert.equal(rules.key(s),rules.key(expected.after));report.actions.push({n:i+1,id,x:pt.x,y:pt.y,tMs:Math.round(tap),delivered:s.delivered,status:s.status});console.log('Tap',i+1,Math.round(tap),'ms',id,s.status);
   if(i<plan.length-1)await w(i===0?2300:650);
 }
 assert.equal(s.status,'won');assert.equal(s.delivered,first.totalCars);report.finalCars=s.delivered;report.status=s.status;
 if(process.env.PROMO_CLIP_MODE==='first-arrival'){
   console.log('Recording real-time gameplay through next ship arrival');const limit=Date.now()+(Number(process.env.PROMO_WIN_TIMEOUT)||720000);
   while(Date.now()<limit&&!report.frameSamples.some(s=>s.scene?.boats?.some(b=>b.status==='arriving'&&b.z> -5.05&&b.z< -4.25)))await w(120);
   assert(report.frameSamples.some(s=>s.scene?.boats?.some(b=>b.status==='arriving')),'arrival not captured');report.clipMode='real-time slice through first subsequent ferry arrival, no result panel claim';await w(800)
 }else{await page.locator('[role="dialog"]:visible').waitFor({state:'visible',timeout:Number(process.env.PROMO_WIN_TIMEOUT)||720000});report.resultAtMs=Math.round(Date.now()-origin);report.clipMode='entire real-time run including result';await w(900);}clearInterval(timer);
 const audio=await page.evaluate(()=>window.__dockAudioTake?.stop());assert(audio&&audio.bytes>1000,'no original game audio captured');const stop=audio.stopMs;active=false;await session.send('Page.stopScreencast');const delay=Math.round(audio.startMs-origin);assert(delay>=0&&delay<15000,'invalid game sound timing');report.audioTap={method:'WebAudio speaker output mirrored in parallel into MediaRecorder after the actual game unlocks',sourceNode:audio.source,offsetMs:delay,inputBytes:audio.bytes,encoding:'Opus'};await fs.writeFile(join(tmp,'game-mix.webm'),Buffer.from(audio.data,'base64'));
 assert(!snapErr,'observer failed: '+snapErr);assert.equal(report.errors.length,0);assert.equal(report.externalRequests.length,0);
 const duration=(stop-origin)/1000;assert(duration>3&&duration<850,'invalid capture duration');report.realSourceFrames=frames.length;report.seconds=duration;
 const outCount=Math.floor(duration*30),times=frames.map(f=>(f.at-origin)/1000);assert(times.every((t,i)=>!i||t>=times[i-1]),'non-monotonic compositor clock');const gaps=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);report.meanSourceFPS=frames.length/duration;report.frameGapsMs={p95:1000*gaps[Math.floor(.95*gaps.length)],max:1000*gaps.at(-1)};let j=0;
 for(let i=0;i<outCount;i++){while(j+1<frames.length&&times[j+1]<=i/30)j++;await fs.link(join(raw,frames[j].file),join(sampled,String(i).padStart(6,'0')+'.jpg'));}
 const video=join(out,'Dockside-Jam-3D-gameplay.mp4');
 ff(['-framerate','30','-i',join(sampled,'%06d.jpg'),'-i',join(tmp,'game-mix.webm'),'-map','0:v:0','-map','1:a:0','-filter_threads','1','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-af','adelay='+delay+':all=1,apad','-t',String(outCount/30),'-c:v','libx264','-threads','2','-preset','veryfast','-crf','19','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-b:a','112k','-movflags','+faststart',video]);
 const meta=JSON.parse(bin('ffprobe',['-v','error','-show_format','-show_streams','-of','json',video]).stdout);const v=meta.streams.find(s=>s.codec_type==='video'),a=meta.streams.find(s=>s.codec_type==='audio');assert(v.codec_name==='h264'&&a.codec_name==='aac'&&v.height>v.width);assert(Math.abs(+v.duration-+a.duration)<.15);ff(['-xerror','-i',video,'-f','null','-']);const dbs=bin('ffmpeg',['-hide_banner','-i',video,'-vn','-af','volumedetect','-f','null','-']).stderr;const peak=Number(dbs.match(/max_volume:\s*(-?[\d.]+)/)?.[1]),mean=Number(dbs.match(/mean_volume:\s*(-?[\d.]+)/)?.[1]);assert(Number.isFinite(peak)&&peak>-60&&Number.isFinite(mean),'silent or invalid audio');// Choose four equivalent physical phases from actual world-transform snapshots,
 // then decode from the finished movie (never substitute renderer screenshots).
 const physical=(report.frameSamples||[]).filter(s=>s.scene&&s.tMs>=0&&s.tMs<1000*(duration-.1));
 const target=(eligible,err)=>eligible.length?eligible.reduce((best,p)=>err(p)<err(best)?p:best):null;
 const cars=physical.flatMap(s=>s.scene.cars.map(c=>({t:s.tMs/1000,...c}))),ferries=physical.flatMap(s=>s.scene.boats.map(b=>({t:s.tMs/1000,...b})));
 const ramp=target(cars.filter(c=>c.z< -1.5&&c.z> -2.35),c=>Math.abs(c.z+1.85));
 const departure=target(ferries.filter(b=>b.status==='departing'&&b.fold>.9&&b.z< -4.55&&b.z> -6.5),b=>Math.abs(b.z+4.8));
 const arrival=target(ferries.filter(b=>b.status==='arriving'&&b.fold>.9&&b.z< -4.7&&b.z> -7),b=>Math.abs(b.z+5.34));
 report.phases={moored:{t:.2},ramp,departure,arrival};
 for(const [name,obj] of Object.entries(report.phases))if(obj)ff(['-ss',String(obj.t),'-i',video,'-map','0:v:0','-an','-frames:v','1','-q:v','2',join(out,name+'-game.jpg')]);
 report.file={name:video.split('/').at(-1),bytes:(await fs.stat(video)).size,sha256:await hash(video),duration:+v.duration,width:v.width,height:v.height,video:v.codec_name,audio:a.codec_name,hz:a.sample_rate,channels:a.channels,peakDbfs:peak,meanDbfs:mean,fullDecode:'PASS'};
 console.log(JSON.stringify({final:report.file,sourceFPS:report.meanSourceFPS,output:out},null,2));
}catch(e){report.failure=String(e.stack||e);console.error(report.failure);process.exitCode=1}
finally{active=false;await fs.writeFile(join(out,'three-capture-report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();if(server){server.closeAllConnections();await new Promise(r=>server.close(r))}}
