/**
 * Records the actual running showcase in headless Chromium at ordinary time.
 * Uses a build with the compile-time read-only QA observer. No frame clock,
 * graphics, animation speed, profile, or puzzle state is patched. All moves
 * go through the public native touchscreen input path.
 *
 * From project root:
 * NODE_PATH=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules \
 * QA_CHROME=/path/to/chrome-headless-shell node promo/capture.mjs
 */
import fs from 'node:fs/promises';
import {resolve,join} from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import http from 'node:http';
import {build} from 'vite';
import * as C from '../rework-core.mjs';
import {levels} from '../rework-levels.mjs';

const require=createRequire(import.meta.url), {chromium}=require('playwright');
const root=resolve(process.cwd()), output=resolve(root,'promo');
const scratch=await fs.mkdtemp(join(os.tmpdir(),'dock-promo-'));
const buildDir=process.env.QA_EXISTING_BUILD||join(scratch,'build');
const width=+process.env.PROMO_WIDTH||540, height=+process.env.PROMO_HEIGHT||960, dpr=+process.env.PROMO_DPR||1;
const chrome=process.env.QA_CHROME||'/tmp/dock-rework-browser/google/chrome-headless-shell-linux64/chrome-headless-shell';
const types={js:'application/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg'};
const wait=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms))), stamp=()=>performance.now();
const fileHash=async path=>createHash('sha256').update(await fs.readFile(path)).digest('hex');
const evidence={method:'Real unaccelerated Chromium headless recording, native CDP touch gestures, read-only QA observer and pure solver only. No human or physical phone test.',viewport:{width,height,dpr},startUTC:new Date().toISOString(),frames:0,actions:[],console:[],errors:[],external:[],sha256:{}};
let browser,server,session,recording=false,firstArrival=null,stopArrival=null;
const frames=[];
const frameDir=join(scratch,'frames');
await fs.mkdir(frameDir);
try {
  const files=(await fs.readdir(root)).filter(name=>name.endsWith('.mjs')||name.endsWith('.css')||name.endsWith('.html')).sort();
  const assets=(await fs.readdir(join(root,'public/photo'))).map(name=>'public/photo/'+name).sort();
  for(const name of [...files,...assets]) evidence.sha256[name]=await fileHash(join(root,name));
  if(!process.env.QA_EXISTING_BUILD) await build({mode:'preview',logLevel:'error',define:{'import.meta.env.VITE_REVIEW_QA':'"1"'},build:{outDir:buildDir,emptyOutDir:false}});
  server=http.createServer(async(req,res)=>{
    try{
      const path=decodeURIComponent(new URL(req.url,'http://local').pathname).replace(/^\/+/, '')||'index.html';
      if(path.includes('..'))throw 0;
      const b=await fs.readFile(join(buildDir,path));res.writeHead(200,{'content-type':types[path.split('.').at(-1)]||'application/octet-stream','cache-control':'no-store','content-length':b.length});res.end(b);
    }catch{res.writeHead(404).end()}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:chrome,headless:true,args:['--disable-dev-shm-usage','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  evidence.browser=browser.version();
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:true,hasTouch:true,locale:'en-US',reducedMotion:'no-preference'});
  const page=await context.newPage();session=await context.newCDPSession(page);
  page.on('pageerror',e=>evidence.errors.push(String(e)));
  page.on('console',m=>{if(['warning','error'].includes(m.type()))evidence.console.push(m.type()+': '+m.text())});
  page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(base+'/'))evidence.external.push(req.url())});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__dockReview?.getState?.()?.status==='playing',null,{timeout:60000});
  const read=()=>page.evaluate(()=>window.__dockReview.getState()), point=id=>page.evaluate(id=>window.__dockReview.pointForCar(id),id), stateKey=s=>[C.key(s),s.moves,s.status].join('#');
  const first=await read();
  // Prefer a scenic authored leader sequence when supplied. Check against the
  // standalone rules before playing; never write a move into the browser.
  const optimum=C.optimum(first);assert(optimum.solved&&optimum.path.length);
  const boardSignature=first.cars.map(c=>c.color[0]).join('');
  // The scale-regression witness deliberately settles at the owner's exact
  // 8/12 board: one green on the final ferry and four identical greens on land.
  // The final four-car convoy then finishes the actual seven-move puzzle.
  const scaleStory=boardSignature==='bggybgrgrgry'&&!process.env.PROMO_LEADERS;
  const postcardWitness=scaleStory?'c0_0,c3_0,c3_1,c2_1,c0_2,c3_2,c2_0':'';
  const witness=(process.env.PROMO_LEADERS||postcardWitness).split(',').filter(Boolean);
  let plannedState=first;
  const tutorialCar=levels.find(level=>level.id===first.levelId)?.tutorialCar;
  const opening=C.autoChain(first,tutorialCar||optimum.path[0][0]);
  const openingResult=C.dispatch(first,opening);
  const tail=openingResult.ok?C.optimum(openingResult.after,{tapOnly:true}):null;
  const plan=witness.length?witness.map(id=>{
    const route=C.autoChain(plannedState,id),next=C.dispatch(plannedState,route);
    assert(next.ok,'authored promo route invalid at '+id);plannedState=next.after;return route;
  }):tail?.solved?[opening,...tail.path]:optimum.path;
  plannedState=first;
  for(const trail of plan){const next=C.dispatch(plannedState,trail);assert(next.ok);plannedState=next.after;}
  assert.equal(plannedState.status,'won','recording witness does not win');
  evidence.optimalMoves=optimum.moves;evidence.openingIsFull=!!openingResult.bonus;
  evidence.plan=plan;evidence.beginCars=first.cars.length;evidence.levelId=first.levelId;
  console.log('Initial witness',JSON.stringify(plan));
  // Capture compositor output, ack each frame immediately; native CDP timestamps
  // are the sole source of movie time. No artificial clock/speed adjustments.
  session.on('Page.screencastFrame',evt=>{
    void session.send('Page.screencastFrameAck',{sessionId:evt.sessionId}).catch(()=>{});
    if(!recording)return;
    const arrived=stamp(); if(firstArrival===null)firstArrival=arrived;
    const seconds=Number(evt.metadata.timestamp);
    frames.push({data:Buffer.from(evt.data,'base64'),timestamp:Number.isFinite(seconds)?seconds:null,arrived});
  });
  await wait(600);recording=true;
  await session.send('Page.startScreencast',{format:'jpeg',quality:87,maxWidth:width*dpr,maxHeight:height*dpr,everyNthFrame:Math.max(1,Number(process.env.PROMO_EVERY_NTH)||1)});
  for(let i=0;i<60&&!frames.length;i++)await wait(100);
  assert(frames.length>0,'no screencast frames');
  const begin=firstArrival;
  const touch=pt=>({x:pt.x,y:pt.y,id:1,radiusX:2,radiusY:2,force:1});
  async function gesture(before,trail,forceDrag){
    const predicted=C.dispatch(before,trail);assert(predicted.ok,'pure solver witness invalid');
    const p=await point(trail[0]);assert(p&&p.x>=0&&p.x<width&&p.y>=0&&p.y<height,'no leader point');
    const defaultChain=C.autoChain(before,trail[0]),sameDefault=JSON.stringify(defaultChain)===JSON.stringify(trail);
    const kind=forceDrag||!sameDefault?'drag':'tap', down=stamp()-begin;
    if(kind==='tap'){
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch(p)]});
      await wait(140);
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch(p)]});
      await wait(180);let last=p;
      if(trail.length===1){const v={x:p.x+11,y:p.y};await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[touch(v)]});await wait(80)}
      else for(const id of trail.slice(1)){
        const v=await point(id);assert(v,'missing next point');
        for(const f of [.34,.68,1]){
          await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[touch({x:last.x+(v.x-last.x)*f,y:last.y+(v.y-last.y)*f})]});await wait(65);
        }
        last=v;
      }
      await wait(150); await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    await page.waitForFunction(n=>window.__dockReview.getState().moves!==n,before.moves,{timeout:12000});
    const after=await read();assert.equal(stateKey(after),stateKey(predicted.after),'native input differs from pure move');
    const record={kind,trail,wallMsFromStart:Math.round(down),commitMs:Math.round(stamp()-begin),remaining:after.cars.length,waiting:after.waiting.length,delivered:after.delivered,departed:[...after.departed],status:after.status,departures:predicted.departures?.length??0};
    evidence.actions.push(record);console.log('Native gesture',JSON.stringify(record));
    return after;
  }
  // Allow the full opening to read before the first touch. Distribute native
  // gestures over the actual clock and let final traffic finish on its own.
  const startMs=950,lastMs=+process.env.PROMO_FINAL_TOUCH_MS||11950;
  const schedule=scaleStory?[950,2850,4000,5150,6400,7800,Number(process.env.PROMO_FINAL_TOUCH_MS)||21300]:
    plan.map((_,i)=>startMs+(lastMs-startMs)*i/Math.max(1,plan.length-1));
  let state=first;
  for(let j=0;j<plan.length;j++){
    await wait(schedule[j]-(stamp()-begin));
    const trail=plan[j];
    if(scaleStory&&j===plan.length-1){
      assert.equal(state.delivered,8);assert.equal(state.boats[1]?.loaded,1);assert.equal(state.boats[1]?.capacity,5);
      assert.equal(state.waiting.length,0);assert.deepEqual(state.cars.map(c=>c.id),['c1_0','c2_0','c1_1','c1_2']);
      evidence.greenDeckComparison={delivered:8,capacity:5,loaded:1,parked:4,atMs:Math.round(stamp()-begin)};
    }
    state=await gesture(state,trail,j===0&&trail.length>1);
  }
  assert.equal(state.status,'won','recording never won');
  await page.locator('[role="dialog"]:visible').waitFor({state:'visible',timeout:45000});
  evidence.winPanelAtMs=Math.round(stamp()-begin);
  evidence.endProfile=await page.evaluate(()=>window.__dockReview.getProfile());
  const title=await page.locator('[role="dialog"]:visible').getAttribute('aria-label');
  evidence.winPanelTitle=title;
  assert.equal(state.delivered,first.totalCars,'win with missing cars');
  evidence.finalCarsDelivered=state.delivered;
  evidence.peakWaiting=Math.max(...evidence.actions.map(a=>a.waiting));
  evidence.ferriesDeparted=state.departed.reduce((a,b)=>a+b,0);
  if(scaleStory){assert.equal(evidence.peakWaiting,4,'missed red/green queue build-up');assert.equal(evidence.ferriesDeparted,4,'missed sailing');}
  await wait(Math.max(1500,21300-(stamp()-begin)));
  stopArrival=stamp();recording=false;
  await session.send('Page.stopScreencast');
  evidence.durationCapturedMs=Math.round(stopArrival-begin);
  assert(evidence.errors.length===0,'page errors in video');
  assert(evidence.external.length===0,'unexpected network requests');
  assert(frames.length>=80,'too few frames');
  // Save the real captured frames at their natural intervals. Use compositor
  // timestamps when monotonic and arrival times otherwise. Last frame's hold
  // is the actual time from latest frame arrival to capture stop.
  const timeSource=frames.every((f,i)=>f.timestamp!==null&&(!i||f.timestamp>frames[i-1].timestamp));
  evidence.timingSource=timeSource?'CDP frame timestamps':'monotonic frame arrival times';
  const t0=timeSource?frames[0].timestamp:frames[0].arrived/1000;
  const ts=frames.map(f=>(timeSource?f.timestamp:f.arrived/1000)-t0);
  const duration=ts.at(-1)+Math.max(1/30,(stopArrival-frames.at(-1).arrived)/1000);
  assert(Math.abs(duration-evidence.durationCapturedMs/1000)<0.25,'frame timeline diverges from real elapsed time');
  evidence.sourceDuration=duration;evidence.frames=frames.length;evidence.sourceMeanCaptureFps=frames.length/duration;
  const gaps=ts.slice(1).map((t,i)=>t-ts[i]).sort((a,b)=>a-b);
  evidence.sourceFrameGapMs={p95:Math.round(1000*gaps[Math.floor(gaps.length*.95)]),longest:Math.round(1000*gaps.at(-1))};
  const names=[];
  for(let i=0;i<frames.length;i++){
    const name=String(i).padStart(6,'0')+'.jpg';names.push(name);await fs.writeFile(join(frameDir,name),frames[i].data);
  }
  // Sample the measured timeline to a 30fps stream, retaining the most
  // recently captured real compositor frame at each output time. A slow
  // compositor period remains a hold, never accelerated or interpolated.
  // This avoids the JPEG concat demuxer's 25fps timestamp rounding.
  const spans=[[0,duration]];evidence.editorialSpans=spans;evidence.hasCuts=false;
  const sampled=join(scratch,'sampled');await fs.mkdir(sampled);
  let frame=0,frameCount=0;
  for(const [from,to] of spans){
    const count=Math.floor((to-from)*30);
    for(let i=0;i<count;i++){
      while(frame+1<ts.length&&ts[frame+1]<=from+i/30)frame++;
      await fs.link(join(frameDir,names[frame]),join(sampled,String(frameCount++).padStart(6,'0')+'.jpg'));
    }
  }
  const clipLength=frameCount/30;
  evidence.renderedDurationRequested=frameCount/30;
  evidence.renderedFrames=frameCount;
  const runFfmpeg=args=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||'ffmpeg failed')};
  function render(file,quality,maxrate,res){
    runFfmpeg(['-framerate','30','-i',join(sampled,'%06d.jpg'),'-filter_threads','1','-vf','scale='+res+':flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-an','-c:v','libx264','-threads','2','-preset','medium','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-crf',String(quality),'-maxrate',maxrate,'-bufsize',String(Math.round(parseInt(maxrate)*1.5))+'k','-movflags','+faststart',file]);
  }
  const video=join(output,'Dockside-Jam-gameplay.mp4');
  // Conservative whole-film rate ceiling. If longer navigation causes a
  // bigger result, re-encode lower bitrate, never cut or speed up footage.
  const rate=Math.min(965,Math.floor(21600/clipLength));
  render(video,24,rate+'k','720:1280');
  let size=(await fs.stat(video)).size;
  if(size>3000000)render(video,26,Math.min(850,Math.floor(19900/clipLength))+'k','720:1280');
  const p=spawnSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',video],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  const meta=JSON.parse(p.stdout),stream=meta.streams[0],bytes=await fs.readFile(video);
  assert.equal(meta.streams.length,1,'unexpected audio or extra video track');
  assert.equal(stream.codec_name,'h264');assert.equal(stream.pix_fmt,'yuv420p');assert.equal(stream.color_range,'tv');
  assert.equal(stream.width,720);assert.equal(stream.height,1280);
  assert.equal(stream.avg_frame_rate,'30/1');assert(bytes.length<=3000000,'file exceeds 3 MB');
  const moov=bytes.indexOf('moov'),mdat=bytes.indexOf('mdat');assert(moov>0&&moov<mdat,'missing fast start');
  evidence.outputs={[video.split('/').at(-1)]:{duration:Number(meta.format.duration),size:bytes.length,codec:stream.codec_name,width:stream.width,height:stream.height,pix_fmt:stream.pix_fmt,color_range:stream.color_range,frame_rate:stream.avg_frame_rate,fastStart:true,hasAudio:false,sha256:await fileHash(video)}};
  runFfmpeg(['-v','error','-xerror','-i',video,'-f','null','-']);evidence.fullDecodePassed=true;
  const filmFrames=[['begin',.5],['middle',clipLength/2],['end',clipLength-.55]];
  // Extra decoded motion evidence: three real-time frames around each
  // departure; do not mistake a still frame for geometric certification.
  for(const t of [3.7,4.6,5.6,9.1,10.4,11.8,13.2,14.4,15.8,17.2,18.6,19.8,20.8]){
    if(t<clipLength-.65)filmFrames.push(['motion-'+t.toFixed(1),t]);
  }
  if(evidence.greenDeckComparison)filmFrames.push(['scale-comparison',evidence.greenDeckComparison.atMs/1000-.4]);
  for(const [name,time] of filmFrames)runFfmpeg(['-ss',String(time),'-i',video,'-frames:v','1','-q:v','2',join(output,name+'.jpg')]);
  evidence.decodedEvidence=Object.fromEntries(filmFrames);
  console.log(JSON.stringify({clipLength,sourceFrames:frames.length,sourceFps:evidence.sourceMeanCaptureFps,winPanelAtMs:evidence.winPanelAtMs,outputs:evidence.outputs},null,2));
}catch(e){
  evidence.failure=String(e.stack||e);console.error(evidence.failure);process.exitCode=1;
}finally{
  evidence.finishUTC=new Date().toISOString();
  await fs.writeFile(join(output,'capture-report.json'),JSON.stringify(evidence,null,2)+'\n');
  await browser?.close();await new Promise(r=>{if(server)server.close(r);else r()});
}
