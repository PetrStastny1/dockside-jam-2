/** QA only: inspect actual Canvas draw calls, without changing game state,
 * simulation clocks or renderer geometry. Production flow separately tested
 * with no observer/trace.  Run from project: node tests/navigation-browser.mjs
 */
import fs from 'node:fs/promises';import http from 'node:http';import os from 'node:os';import {join,resolve} from 'node:path';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {build} from 'vite';
import * as C from '../rework-core.mjs';import {levels} from '../rework-levels.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const ev=resolve('evidence'),dir=await fs.mkdtemp(join(os.tmpdir(),'dock-navigation-qa-')),record={method:'Actual native Chromium inputs, real Canvas2D drawImage tracing; atlas quadrants linked to source image crop, actual car body and ferry hull destination transforms recorded. No virtual clock, no game-state modifications. Test-only scene attachment compiled separately, never shipped.',browser:null,checks:[],viewports:[],sourceHashes:{},errors:[],external:[]};
await fs.mkdir(ev,{recursive:true});let server,browser,base;
const sha=data=>createHash('sha256').update(data).digest('hex'),save=()=>fs.writeFile(join(ev,'navigation-browser.json'),JSON.stringify(record,null,2)+'\n'),mark=(label,ok,details)=>{record.checks.push({label,ok:!!ok,details});console.log('check',label,!!ok);if(!ok)record.failures=(record.failures||0)+1};
const delay=t=>new Promise(r=>setTimeout(r,t));const witness=['c0_0','c2_0','c3_0','c3_1','c3_2','c2_1','c0_2'];
const expectedDir=(s,car)=>{const a=C.preview(s,[car.id]);if(!a.ok)return null;const p=a.paths[car.id],dx=p[1].x-p[0].x,dy=p[1].y-p[0].y;return dx>0?'E':dx<0?'W':dy>0?'S':'N'};
const inPoly=(x,y,p)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit}return hit};
// Reference pixels independently inspected from the real background, not generated from the navigation helper.
const islandP=[[.59,.099],[.67,.077],[.705,.070],[.708,.011],[.727,0],[.751,.010],[.751,.046],[.815,.051],[.838,.071],[1,.043],[1,.145],[.88,.137],[.70,.123],[.60,.113]];
const islandL=[[.844,.128],[.87,.098],[.901,.086],[.902,.014],[.913,0],[.924,.012],[.923,.06],[.96,.075],[1,.054],[1,.175],[.922,.164],[.871,.148]];
const quayP=[[0,0],[.062,0],[.12,.08],[.17,.155],[.136,.273],[.074,.391],[1,.391],[1,1],[0,1]];
const quayL=[[0,0],[.10,0],[.137,.115],[.54,.12],[.557,.548],[1,.548],[1,1],[0,1]];
function checkHull(shot,w,h,masks){
 const p=w/h>1.18?islandL:islandP,q=w/h>1.18?quayL:quayP;let island=0,land=0,onscreen=0;let points=masks[shot.type]||[];for(const [x,y] of points){let X=(shot.transform[0]*(shot.x+shot.w*x)+shot.transform[2]*(shot.y+shot.h*y)+shot.transform[4])/w, Y=(shot.transform[1]*(shot.x+shot.w*x)+shot.transform[3]*(shot.y+shot.h*y)+shot.transform[5])/h;if(X<0||Y<0||X>1||Y>1)continue;onscreen++;if(inPoly(X,Y,p))island++;if(inPoly(X,Y,q)&&y<.82)land++;}return {island,land,onscreen};
}
async function boot(w,h){let ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:w<900,hasTouch:true,locale:'en-US',reducedMotion:'no-preference'});const page=await ctx.newPage();page.on('pageerror',e=>record.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')record.errors.push(m.text())});page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(base+'/'))record.external.push(req.url())});
 // Track the actual bitmap ancestry for every sprite drawn from the supplied atlas.
 await page.addInitScript(()=>{const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,anc=new WeakMap();window.__navBitmap=anc;let active=null;window.__navDrawScope=v=>active=v;
  proto.drawImage=function(src,...args){
   const url=src instanceof HTMLImageElement?src.src:'',parent=anc.get(src);let tag=parent;if(url.includes('/photo/cars.webp')&&args.length===8){const [x,y]=args;tag={asset:'car',dir:y<src.height*.5?(x<src.width*.4?'N':'W'):(x<src.width*.4?'S':'E')};}
   else if(url.includes('/photo/ferry.webp'))tag={asset:'ferry'};
   if(this.canvas.id!=='harbor'&&tag)anc.set(this.canvas,tag);
   if(active&&this.canvas.id==='harbor'&&tag&&args.length===4){const m=this.getTransform(),data={...tag,x:args[0],y:args[1],w:args[2],h:args[3],source:src,transform:[m.a,m.b,m.c,m.d,m.e,m.f]};active.render.push(data);}
   return draw.call(this,src,...args);
  };
 });
 await page.goto(base+'/private/navigation/index.html',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__dockReview?.getState?.()&&window.__navAuditScene,null,{timeout:45000,polling:150});
 await page.evaluate(()=>{
  const scene=__navAuditScene,ctrl=window.__navTrace={frames:[],latest:null,masks:{},atlas:{}};
  const maskKeys=new WeakMap();const cropMask=src=>{if(maskKeys.has(src))return maskKeys.get(src);let cn=document.createElement('canvas');cn.width=38;cn.height=58;let c=cn.getContext('2d',{willReadFrequently:true});c.drawImage(src,0,0,cn.width,cn.height);const data=c.getImageData(0,0,cn.width,cn.height).data;let out=[];for(let y=0;y<cn.height;y++)for(let x=0;x<cn.width;x++)if(data[(y*cn.width+x)*4+3]>125)out.push([(x+.5)/cn.width,(y+.5)/cn.height]);const key=src.height+'x'+src.width+'-'+Object.keys(ctrl.masks).length;ctrl.masks[key]=out;maskKeys.set(src,key);return key};
  // Separate exact cropped atlas sheet, as actually loaded by the renderer.
  const sheet=document.createElement('canvas');sheet.width=600;sheet.height=640;let sc=sheet.getContext('2d');sc.fillStyle='#cee1d6';sc.fillRect(0,0,600,640);
  for(const [i,d] of ['N','E','S','W'].entries()){let x=i%2*300,y=Math.floor(i/2)*320,im=scene.imgs.cars[d],s=Math.min(260/im.width,275/im.height);sc.drawImage(im,x+(300-im.width*s)/2,y+20+(275-im.height*s)/2,im.width*s,im.height*s);sc.fillStyle='#102736';sc.font='bold 20px system-ui';sc.fillText(d+' · '+(__navBitmap.get(im)?.dir||'missing'),x+10,y+23);ctrl.atlas[d]={source:__navBitmap.get(im)?.dir,width:im.width,height:im.height};}
  ctrl.sheet=sheet.toDataURL('image/png').split(',')[1];
  let frame=null,activeCar=null;
  const origCar=scene.drawCar;scene.drawCar=function(...args){const calls={render:[]};let old=activeCar;activeCar=calls;window.__navDrawScope(calls);try{return origCar.apply(this,args)}finally{window.__navDrawScope(old);activeCar=old;if(frame){let [color,dir,p,dims,scale,theta]=args;const match=this.state.cars.find(c=>{let q=this.layout.xy(c.x,c.y);return Math.abs(q.x-p.x)<.001&&Math.abs(q.y-p.y)<.001&&c.color===color});if(match){let body=calls.render.filter(t=>t.asset==='car').at(-1);frame.cars.push({id:match.id,requestedDir:dir,sourceDir:body?.dir??null,theta:theta||0,center:p,rendered:!!body})}}}};
  const origArrow=scene.asphaltArrow;scene.asphaltArrow=function(car){let c=this.ctx,rot=c.rotate,fil=c.fill,angles=[],fills=0;c.rotate=function(a){angles.push(a);return rot.call(this,a)};c.fill=function(...a){fills++;return fil.apply(this,a)};try{return origArrow.call(this,car)}finally{c.rotate=rot;c.fill=fil;if(frame)frame.arrows.push({id:car.id,angles,fills})}};
  const origShip=scene.drawShip;scene.drawShip=function(boat,d){const calls={render:[]};const motion=this.boatMotion(boat,d);window.__navDrawScope(calls);try{return origShip.call(this,boat,d)}finally{window.__navDrawScope(null);if(frame&&motion){let body=calls.render.filter(r=>r.asset==='ferry').find(r=>r.h>motion.h*.50);if(body){let type=cropMask(body.source);const {source,...data}=body;delete data.asset;frame.ships.push({key:boat.key,dock:d,color:boat.color,type,...data,motion:{x:motion.x,y:motion.y,w:motion.w,h:motion.h,fold:motion.fold??0,angle:motion.angle??0,ripple:motion.ripple??0},departing:this.boatJobs.some(j=>j.b.key===boat.key&&this.clock>=j.start&&this.clock<j.end),arriving:!!this.arrivals.get(boat.key)&&this.clock>=this.arrivals.get(boat.key).start&&this.clock<this.arrivals.get(boat.key).end})}}}};
  const origRender=scene.render;scene.render=function(...a){if(frame)return origRender.apply(this,a);frame={clock:this.clock,w:this.width,h:this.height,moves:this.state?.moves,cars:[],arrows:[],ships:[]};try{return origRender.apply(this,a)}finally{ctrl.latest=frame;ctrl.frames.push(frame);frame=null}};
 });
 return {page,ctx};
}
async function actualTap(page,id){const old=await page.evaluate(()=>__dockReview.getState().moves),point=await page.evaluate(id=>__dockReview.pointForCar(id),id);assert(point,id);await page.touchscreen.tap(point.x,point.y);await page.waitForFunction(n=>__dockReview.getState().moves>n,old,{timeout:15000,polling:100});return point;}
async function auditFacing(page,label,row){let state=await page.evaluate(()=>__dockReview.getState());await page.waitForFunction(n=>__navTrace.latest?.moves===n,state.moves,{timeout:8000});let frame=await page.evaluate(()=>__navTrace.latest);let expected=state.cars.map(c=>({id:c.id,key:expectedDir(state,c)})).filter(c=>c.key);const angleDir=a=>['N','E','S','W'][((Math.round(a/(Math.PI/2))%4)+4)%4];const issues=[];for(let {id,key} of expected){let sprite=frame.cars.find(c=>c.id===id);if(!sprite||sprite.sourceDir!==key||!sprite.rendered||Math.abs(sprite.theta)>.001)issues.push({id,expected:key,sprite});let arrow=frame.arrows.find(c=>c.id===id);if(arrow?.fills&&angleDir(arrow.angles.at(-1))!==key)issues.push({id,expected:key,arrow});}
 for(let a of frame.arrows)if(a.fills&&!expected.some(c=>c.id===a.id))issues.push({unexpectedArrow:a});
 row.facing.push({label,expected,arrows:frame.arrows.filter(a=>a.fills),actual:frame.cars,issues});mark('facing '+row.w+'×'+row.h+' '+label,issues.length===0,issues);
}
async function observeShips(page,row,idx,deadlineMs=3600){let t=Date.now(),captured=false;while(Date.now()-t<deadlineMs){const a=await page.evaluate(()=>__navTrace.latest);const moving=a?.ships?.find(q=>(q.arriving||q.departing)&&q.motion.fold>.90&&Math.abs(q.motion.ripple)>.10&&q.y>-q.h*.8);
 if(moving&&!captured){const key=moving.key.replace(':','-')+'-'+(moving.departing?'departure':'arrival');row.shots??=[];if(!row.shots.includes(key)){row.shots.push(key);captured=true;await page.screenshot({path:join(ev,'navigation-'+row.w+'x'+row.h+'-'+key+'.jpg'),quality:88,type:'jpeg'});}}await delay(100)}
}
try{
 for(const f of ['navigation-geometry.mjs','photo-scene.mjs','photo-main.mjs','rework-core.mjs','rework-levels.mjs','public/photo/cars.webp','public/photo/ferry.webp','public/photo/background.webp','public/photo/landscape.webp'])record.sourceHashes[f]=sha(await fs.readFile(f));
 await build({mode:'preview',logLevel:'error',define:{'import.meta.env.VITE_REVIEW_QA':'"1"'},plugins:[{name:'navigation-qa-only-scene-pointer',enforce:'pre',transform(code,id){return id.endsWith('/photo-main.mjs')?code.replace('scene=new HarborScene(canvas);','scene=new HarborScene(canvas);window.__navAuditScene=scene;'):null}}],build:{outDir:dir,emptyOutDir:false}});
 const mime={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',webp:'image/webp',svg:'image/svg+xml'};server=http.createServer(async(req,res)=>{try{let path=new URL(req.url,'http://localhost').pathname.replace(/^\/private\/navigation\//,'')||'index.html';if(path.includes('..'))throw 0;let buf=await fs.readFile(join(dir,path));res.writeHead(200,{'content-type':mime[path.split('.').at(-1)]||'application/octet-stream','content-length':buf.length});res.end(buf)}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.QA_CHROME||'/tmp/dock-rework-browser/google/chrome-headless-shell-linux64/chrome-headless-shell',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']});record.browser=browser.version();
 for(const [w,h] of (process.env.QA_NAV_ONLY?[[390,844],[844,390],[1280,720]].filter(([w])=>w===Number(process.env.QA_NAV_ONLY)):[[390,844],[844,390],[1280,720]])){
   const row={w,h,facing:[],trajectory:[],nativeClicks:[]};record.viewports.push(row);const {page,ctx}=await boot(w,h);await page.waitForFunction(()=>!!__navTrace.latest,null,{timeout:10000});
   await auditFacing(page,'initial',row);await page.screenshot({path:join(ev,'navigation-'+w+'x'+h+'-initial.jpg'),quality:92,type:'jpeg'});
   const atl=await page.evaluate(()=>({map:__navTrace.atlas,sheet:__navTrace.sheet}));if(!record.atlas){record.atlas=atl.map;await fs.writeFile(join(ev,'navigation-car-atlas.png'),Buffer.from(atl.sheet,'base64'));mark('actual atlas crop provenance matches all declared headings',Object.entries(atl.map).every(([d,c])=>c.source===d));}
   if(w===390){await actualTap(page,'c1_0');await auditFacing(page,'alternate opening reveals east facing',row);await page.screenshot({path:join(ev,'navigation-east-facing.jpg'),quality:93,type:'jpeg'});await page.keyboard.press('r');await page.waitForFunction(()=>__dockReview.getState().moves===0);}
   await page.evaluate(()=>{__navTrace.frames.length=0});
   for(let i=0;i<witness.length;i++){row.nativeClicks.push({id:witness[i],point:await actualTap(page,witness[i])});await auditFacing(page,'after turn '+(i+1),row);if(i===0||i===4)await observeShips(page,row,i+1,3150);else await delay(350);}
   const t=Date.now();while(!await page.locator('.dj2-shade[data-screen=won]:visible').count()&&Date.now()-t<45000){await observeShips(page,row,7,700)}
   mark('seven native taps board all 12 cars '+w+'×'+h,await page.evaluate(()=>__dockReview.getState().status==='won'&&__dockReview.getState().delivered===12));
   mark('finished result dialog '+w+'×'+h,await page.locator('.dj2-shade[data-screen=won]:visible').count()===1);
   const trace=await page.evaluate(()=>({frames:__navTrace.frames,masks:__navTrace.masks}));let moving=trace.frames.flatMap(f=>f.ships.filter(s=>s.departing||s.arriving).map(s=>({clock:f.clock,...s})));let qs=new Set(),crossings=[];
   for(let shot of moving){let q=checkHull(shot,w,h,trace.masks),kind=shot.departing?'departure':'arrival';qs.add(shot.key+':'+kind);if(q.island>0||q.land>5)crossings.push({clock:shot.clock,key:shot.key,kind,motion:shot.motion,q});row.trajectory.push({clock:shot.clock,key:shot.key,kind,motion:shot.motion,q,transform:shot.transform})}
   row.motionStats={frames:trace.frames.length,samples:moving.length,keys:[...qs],crossings,maskedSamples:moving.reduce((a,s)=>a+(trace.masks[s.type]?.length??0),0)};
   mark('actual render traces all six sailing events '+w+'×'+h,qs.size===6,{keys:[...qs]});mark('actual opaque hull avoids island and quay '+w+'×'+h,crossings.length===0,{crossings:crossings.length,samples:row.motionStats.samples,first:crossings[0]});
   await page.screenshot({path:join(ev,'navigation-'+w+'x'+h+'-win.jpg'),quality:88,type:'jpeg'});await ctx.close();await save();
 }
 mark('no runtime errors/external requests',record.errors.length===0&&record.external.length===0);record.complete=true;await save();if(record.failures)process.exitCode=1;
}catch(e){record.error=String(e.stack||e);console.error(record.error);process.exitCode=1;await save()}finally{await browser?.close();server?.close()}
