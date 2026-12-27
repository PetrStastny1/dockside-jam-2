/** Bake product photography with the shipped meshes, environment map, donor
 * materials and the EXACT production cosmetics code. No second WebGL context
 * or GLB download is needed when browsing the shop on a phone. */
import fs from 'node:fs/promises';import {createRequire} from 'node:module';import {createServer} from 'vite';
import {catalogue} from '../../campaign-economy.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const vite=await createServer({server:{host:'127.0.0.1',port:0},plugins:[{name:'photo-studio-route',configureServer(s){s.middlewares.use('/shop-studio.html',(req,res)=>{res.setHeader('content-type','text/html');res.end('<!doctype html><meta charset=utf-8><title>Asset studio</title><canvas width=252 height=180></canvas>')})}}]});
await vite.listen();const port=vite.httpServer.address().port;let b;
try{
 b=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']});
 const p=await b.newPage({viewport:{width:320,height:230},deviceScaleFactor:1});
 p.on('pageerror',console.error);await p.goto('http://127.0.0.1:'+port+'/shop-studio.html');
 await p.evaluate(async()=>{
 const {createWorld}=await import('/three-world.mjs'),canvas=document.querySelector('canvas'),w=await createWorld(canvas);
 const {THREE:T}=w;w.resize(252,180,1);
 const studio=new T.Scene();studio.environment=w.scene.environment;studio.environmentIntensity=w.scene.environmentIntensity;
 for(const o of w.scene.children.filter(c=>c.isLight))studio.add(o.clone());
 const cam=new T.OrthographicCamera(-1,1,1,-1,.01,64),aspect=252/180;
 const c=w.car('red'),f=w.ferry('blue');c.remove(c.arrow);f.remove(f.foam);w.lift(f,.12);studio.add(c,f);
 const sand=new T.Mesh(new T.PlaneGeometry(80,80).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xe9d7a8,roughness:.96}));
 studio.add(sand);sand.receiveShadow=true;w.renderer.shadowMap.enabled=false;
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
 const g=shadowCanvas.getContext('2d'),wash=g.createRadialGradient(64,64,5,64,64,64);wash.addColorStop(0,'rgba(39,44,37,.63)');wash.addColorStop(.55,'rgba(39,44,37,.32)');wash.addColorStop(1,'rgba(39,44,37,0)');g.fillStyle=wash;g.fillRect(0,0,128,128);
 const shadow=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));studio.add(shadow);
 window.captureItem=({type,style})=>{
 const car=type==='car',o=car?c:f,view=car?[2.1,2.1,-2.8]:[3.0,3.8,4.2];
 c.visible=car;f.visible=!car;
 w.markCar(c,null,{car:car?style:null});w.markBoat(f,null,{[type]:style});
 sand.material.color.setHex(car?0xe5cc9c:0x9acaC3);studio.background=new T.Color(car?0xf5dfab:0xc2ded4);
 sand.position.y=car?-.012:-.23;shadow.position.y=sand.position.y+.003;shadow.scale.set(car?.80:1.75,1,car?1.38:4.15);
 const box=new T.Box3().setFromObject(car?c.body:f.hull);if(!car)box.union(new T.Box3().setFromObject(f.ramp));const ctr=box.getCenter(new T.Vector3());
 cam.position.copy(ctr).add(new T.Vector3(...view).multiplyScalar(2));cam.lookAt(ctr);cam.updateMatrixWorld(true);
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y])for (const z of [box.min.z,box.max.z]){
  const pt=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse);minX=Math.min(minX,pt.x);maxX=Math.max(maxX,pt.x);minY=Math.min(minY,pt.y);maxY=Math.max(maxY,pt.y);
 }
 const half=Math.max((maxX-minX)/aspect,maxY-minY)*.50;cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();w.renderer.render(studio,cam);
 // A loupe reveals the tiny real trim/flag, not a separately drawn swatch.
 const photo=document.createElement('canvas');photo.width=252;photo.height=180;
 const context=photo.getContext('2d');context.drawImage(canvas,0,0);
 const detail=style&&(type==='flag'?f.mastflag:type==='ferry'?f.cabinBand:type==='car'?c.livery:null);
 if(detail?.visible){
  const target=detail.getWorldPosition(new T.Vector3()),eye=type==='flag'?[1.0,1.05,2.1]:type==='ferry'?[.75,2.6,.45]:[.4,1.8,-1.0];
  const r=type==='car'?.22:type==='flag'?.32:.42;
  cam.position.copy(target).add(new T.Vector3(...eye).multiplyScalar(2));cam.lookAt(target);
  cam.left=-r*aspect;cam.right=r*aspect;cam.top=r;cam.bottom=-r;cam.updateProjectionMatrix();w.renderer.render(studio,cam);
  context.save();context.beginPath();context.arc(40,40,34,0,2*Math.PI);context.fillStyle='#eee2bd';context.fill();context.clip();context.drawImage(canvas,36,0,180,180,6,6,68,68);context.restore();
  context.lineWidth=3;context.strokeStyle='#fcf1d8';context.beginPath();context.arc(40,40,34,0,2*Math.PI);context.stroke();context.strokeStyle='#927e5d';context.lineWidth=1;context.stroke();
 }
 return photo.toDataURL('image/webp',.89).split(',')[1];
 };
 });
 const dir='public/shop041';await fs.mkdir(dir,{recursive:true});
 const imgs=[{id:'stock-ferry',type:'ferry',style:null},...catalogue.filter(i=>['car','ferry','flag'].includes(i.type)),...Array.from({length:5},(_,i)=>({id:'chapter-'+(i+1),type:'ferry',style:'chapter-'+(i+1)}))];
 for(const item of imgs){const data=Buffer.from(await p.evaluate(v=>window.captureItem(v),item),'base64');if(data.byteLength<300)throw new Error('Empty frame: '+item.id);await fs.writeFile(dir+'/'+item.id+'.webp',data);}
 console.log('Baked',imgs.length,'shop photos from original meshes and production cosmetic markings.');
}finally{await b?.close();await vite.close();}
