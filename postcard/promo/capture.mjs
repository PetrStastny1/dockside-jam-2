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
  for(const name of ['index.html','photo-main.mjs','photo-scene.mjs','rework-core.mjs','rework-levels.mjs','rework-ui.mjs','rework-ui.css','public/photo/background.webp','public/photo/ferry.webp','public/photo/cars.webp','public/photo/landscape.webp']) evidence.sha256[name]=await fileHash(join(root,name));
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
  const result=C.solve(first); assert(result.solved&&result.path.length>0,'no solving witness');
  const tapWitness=['c0_0','c0_3','c2_3','c1_0','c3_0','c3_2','c3_1','c2_2'];
  let plannedState=first;
  const plan=tapWitness.map(id=>{
    const route=C.autoChain(plannedState,id),next=C.dispatch(plannedState,route);
    assert(next.ok,'authored promo route invalid at '+id);plannedState=next.after;return route;
  });
  assert.equal(plannedState.status,'won','authored promo route did not win');
  assert.equal(plan.length,result.path.length,'promo route not optimal');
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
  await session.send('Page.startScreencast',{format:'jpeg',quality:87,maxWidth:1080,maxHeight:1920,everyNthFrame:2});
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
    const record={kind,trail,wallMsFromStart:Math.round(down),commitMs:Math.round(stamp()-begin),remaining:after.cars.length,status:after.status,departures:predicted.departures?.length??0};
    evidence.actions.push(record);console.log('Native gesture',JSON.stringify(record));
    return after;
  }
  await wait(1200-(stamp()-begin));
  // 23–24s real-time clip, with each dispatch observed and an actual result.
  // Leave ~5s for the final departures before the unmodified game's win panel.
  const schedule=[1200,4200,7000,9250,11000,13000,15000,16800];
  let state=first;
  for(let j=0;j<plan.length;j++){
    await wait(schedule[j]-(stamp()-begin));
    const trail=plan[j];
    state=await gesture(state,trail,j===0&&trail.length>1);
  }
  assert.equal(state.status,'won','recording never won');
  await page.locator('[role="dialog"]:visible').waitFor({state:'visible',timeout:45000});
  evidence.winPanelAtMs=Math.round(stamp()-begin);
  evidence.endProfile=await page.evaluate(()=>window.__dockReview.getProfile());
  const title=await page.locator('[role="dialog"]:visible').getAttribute('aria-label');
  evidence.winPanelTitle=title;
  await wait(Math.max(2100,23500-(stamp()-begin)));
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
  evidence.sourceDuration=duration;evidence.frames=frames.length;evidence.sourceMeanCaptureFps=frames.length/duration;
  const names=[];
  for(let i=0;i<frames.length;i++){
    const name=String(i).padStart(6,'0')+'.jpg';names.push(name);await fs.writeFile(join(frameDir,name),frames[i].data);
  }
  // Sample the measured timeline to a 30fps stream, retaining the most
  // recently captured real compositor frame at each output time. A slow
  // compositor period remains a hold, never accelerated or interpolated.
  // This avoids the JPEG concat demuxer's 25fps timestamp rounding.
  let spans=[[0,duration]];
  if(duration>30){
    // Use real-time editorial cuts only: retain opening and first boat,
    // a middle montage of queue/automatic boarding, and actual win.
    // Time is not accelerated within any segment.
    const action=evidence.actions.map(a=>[a.wallMsFromStart/1000,a.commitMs/1000]);
    const win=evidence.winPanelAtMs/1000;
    spans=[[0,Math.min(duration,action[0][1]+4.2)],
      [Math.max(0,action[1][0]-.35),Math.min(duration,Math.max(action[2][1]+6,action[2][0]+7))],
      [Math.max(0,Math.min(action[7][0]-.45,win-6.1)),Math.min(duration,win+2.25)]]
      .sort((a,b)=>a[0]-b[0]).reduce((acc,r)=>{
        if(acc.length&&r[0]<acc.at(-1)[1])acc.at(-1)[1]=Math.max(r[1],acc.at(-1)[1]);else acc.push(r);
        return acc;
      },[]);
    // If even these actual scenes exceed the target, sacrifice idle sections
    // of the middle sequence, keeping the complete victory result.
    let length=spans.reduce((n,r)=>n+r[1]-r[0],0);
    if(length>33){
      const midpoint=action[2][0];
      spans=[[0,Math.min(duration,6.6)],[Math.max(0,midpoint-.4),Math.min(duration,midpoint+9.9)],[Math.max(0,win-8.5),Math.min(duration,win+2.2)]]
        .sort((a,b)=>a[0]-b[0]).reduce((acc,r)=>{if(acc.length&&r[0]<acc.at(-1)[1])acc.at(-1)[1]=Math.max(acc.at(-1)[1],r[1]);else acc.push(r);return acc},[]);
    }
  }
  evidence.editorialSpans=spans;evidence.hasCuts=spans.length>1;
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
  const video=join(output,'Dockside-Jam-gameplay.mp4'), hq=join(output,'Dockside-Jam-gameplay-HQ.mp4');
  render(video,24,'1350k','720:1280');
  // Master uses less lossy compression; source compositor size is recorded in evidence.
  render(hq,19,'3200k','720:1280');
  evidence.outputs={};
  for(const file of [video,hq]){
    const p=spawnSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const meta=JSON.parse(p.stdout),stream=meta.streams.find(s=>s.codec_type==='video');
    evidence.outputs[file.split('/').at(-1)]={duration:Number(meta.format.duration),size:Number(meta.format.size),codec:stream.codec_name,width:stream.width,height:stream.height,pix_fmt:stream.pix_fmt,frame_rate:stream.avg_frame_rate,sha256:await fileHash(file)};
  }
  for(const [name,time] of [['begin',.5],['middle',clipLength/2],['end',clipLength-.55]])
    runFfmpeg(['-ss',String(time),'-i',video,'-frames:v','1','-q:v','2',join(output,name+'.jpg')]);
  console.log(JSON.stringify({clipLength,sourceFrames:frames.length,sourceFps:evidence.sourceMeanCaptureFps,winPanelAtMs:evidence.winPanelAtMs,outputs:evidence.outputs},null,2));
}catch(e){
  evidence.failure=String(e.stack||e);console.error(evidence.failure);process.exitCode=1;
}finally{
  evidence.finishUTC=new Date().toISOString();
  await fs.writeFile(join(output,'capture-report.json'),JSON.stringify(evidence,null,2)+'\n');
  await browser?.close();await new Promise(r=>{if(server)server.close(r);else r()});
}
