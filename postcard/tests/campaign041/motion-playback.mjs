/** Physically sample actual loaded 3D mesh groups at 30Hz in Chromium WebGL.
 * Serve postcard/ with Vite beforehand. This exercises the renderer directly;
 * browser UI click replay is a separate test. */
import fs from 'node:fs';import {createRequire} from 'node:module';import {levels} from '../../rework-levels.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const {createServer}=await import('vite');const srv=await createServer({server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});await srv.listen();
const host='http://127.0.0.1:'+srv.httpServer.address().port,browser=await chromium.launch({executablePath:process.env.QA_CHROME||'/tmp/dock-rework-browser/google/chrome-headless-shell-linux64/chrome-headless-shell',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--no-sandbox']});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
 if(process.env.MOTION_ATLAS){const raw=fs.readFileSync(process.env.MOTION_ATLAS,'utf8');await page.route('**/three-atlas.json*',r=>r.fulfill({contentType:'text/javascript',body:'export default '+raw}))}
 await page.route(host+'/motion-replay.html',r=>r.fulfill({contentType:'text/html',body:'<style>*{margin:0}canvas{width:390px;height:693px}</style><canvas></canvas>'}));
 await page.goto(host+'/motion-replay.html');
 const results=await page.evaluate(async({data,randoms,prefix})=>{
  const {HarborScene}=await import('/photo-scene.mjs'),core=await import('/rework-core.mjs'),{gap,box,clipZ}=await import('/tests/three-math.mjs');
  const sc=new HarborScene(document.querySelector('canvas'));await sc.ready;const w=sc.world,T=w.THREE;
  let rng=917;const rand=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296),out=[];
  for(const l of data)for(let test=0;test<=randoms;test++){
   const issues=[],commands=[],poses=[],credited=new Set();let s=core.initial(l);sc.setState(s,l);
   let best=core.solve(s).path||[];if(prefix?.length&&prefix[0]==='bay'){s=core.extraBay(s);sc.setCapacity(s.waitingCapacity);best=prefix.slice(1).map(id=>[id]);let follow=s;for(const [id]of best)follow=core.dispatch(follow,id).after;if(follow.status==='playing')best.push(...(core.solve(follow).path||[]));}let lastDeliveryAt=null,start=sc.clock;let minGap=10,minRamp=10,frames=0,comparisons=0,early=false,maxInput=0,two=false,hits=0,didYield=false;
   const check=()=>{sc.advance(1/30,false);frames++;if(frames%360===0)w.render(sc.clock);
    const live=[...sc.cars].filter(([,c])=>{for(let o=c;o;o=o.parent)if(!o.visible)return false;return true}),items=[];
    for(const [id,c] of live){let p=c.getWorldPosition(new T.Vector3()),rot=c.getWorldQuaternion(new T.Quaternion());
     const yaw=new T.Euler().setFromQuaternion(rot,'YXZ').y;
     items.push([id,box(p.x,p.z,yaw,.493599,1.060186),c.userData.status,p]);
     if(c.userData.status==='aboard')credited.add(id);
     const scale=c.getWorldScale(new T.Vector3());if(Math.abs(scale.x-1)>1.e-5&&issues.length<5)issues.push('scale');
    }
    didYield||=items.some(a=>a[2]==='yielding');two||=items.filter(a=>a[2]==='driving').length>1;
    for(let i=0;i<items.length;i++){
     const [a,A,kind,p]=items[i];for(let j=0;j<i;j++){const [b,B,k,q]=items[j];const g=gap(A,B);minGap=Math.min(minGap,g);comparisons++;
      if(g<-.00001&&issues.length<4)issues.push({kind:'contact',a,b,k,kindB:kind,t:sc.clock,g,p:[p.x,p.z],q:[q.x,q.z]});}
     if(kind==='driving'){const strip=clipZ(clipZ(A,w.EDGE,-1),w.A.z+w.STERN,1);if(strip.length){hits++;const g=.69-Math.min(...[w.A,w.B].map(d=>Math.max(...strip.map(v=>Math.abs(v[0]-d.x)))));minRamp=Math.min(minRamp,g);
      if(g<-.00001&&issues.length<4)issues.push({kind:'ramp',a,t:sc.clock,g});}}
    }
    if(credited.size<sc.visualDelivered)early=true;if(sc.visualDelivered===s.totalCars&&lastDeliveryAt==null)lastDeliveryAt=sc.clock-start;
   };
   while(s.status==='playing'){
    const a=test?core.legalMoves(s)[Math.floor(rand()*core.legalMoves(s).length)]?.[0]:best[commands.length];if(!a){issues.push('no winning move');break}
    const r=core.dispatch(s,a);const ts=performance.now();const ok=sc.animate(r);maxInput=Math.max(performance.now()-ts,maxInput);
    if(!ok){issues.push('unreservable:'+sc.lastPlanningError);break}s=r.after;commands.push(a);
    for(let j=0;j<2;j++)check(); // four tight taps per second or faster
   }
   for(let j=0;j<30000&&sc.busy;j++)check();
   if(sc.busy)issues.push('timeout');if(early)issues.push('credit before landing');
   if(sc.visualDelivered!==s.delivered)issues.push('lost physical credit');
   out.push({level:l.number,test:test?'random':'solver',status:s.status,commands,frames,comparisons,rampSamples:hits,minGap,minRamp,maxInput,two,didYield,issues,lastDeliveryAt});
  }return out;
 },{data:(process.env.MOTION_LEVELS?JSON.parse(fs.readFileSync(process.env.MOTION_LEVELS)):levels.slice(0,20)).filter(l=>(!process.env.MOTION_IDS||process.env.MOTION_IDS.split(',').includes(String(l.number)))&&(!process.env.MOTION_RANGE||((l.number>=Number(process.env.MOTION_RANGE.split('-')[0]))&&(l.number<=Number(process.env.MOTION_RANGE.split('-')[1]))))),randoms:Number(process.env.MOTION_RANDOMS||0),prefix:process.env.MOTION_PREFIX?.split(',')});
 const target=process.env.MOTION_OUT||'evidence/campaign041/physical-playback.json';fs.writeFileSync(target,JSON.stringify({browser:browser.version(),description:'Real Chromium WebGL scene mesh transforms, fixed 30 Hz clock. Renderer transactions, not DOM input. No physical phone tested.',errors,results},null,2));
 for(const r of results)console.log(r.level,r.test,r.status,r.frames,r.minGap,r.issues.length,r.issues[0]||'');if(errors.length||results.some(r=>r.issues.length))process.exitCode=2;
}finally{await browser.close();await srv.close()}
