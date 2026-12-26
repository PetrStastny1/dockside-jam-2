import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {TILE,BOAT_LENGTH,BOAT_WIDTH,DECK,PAINT,mat,metal,ivory,sandstone,sandSide,mesh,box,cyl,sphere,roundBox,line,line3,carModel,ferryModel,deckOutline,arrow,rock,rng,compress,compressPalette} from './geometry.mjs';

const PI=Math.PI,TAU=PI*2,GROUND=.54,FLOAT=-.13;
const directions={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
const angles={N:0,E:-PI/2,S:PI,W:PI/2};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const smooth=x=>x*x*(3-2*x);
const ms=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const carsByType=new Map();
const carTemplate=(c,len=1)=>{let key=c+'/'+len;if(!carsByType.has(key))carsByType.set(key,compressPalette(carModel(c,len)));return carsByType.get(key).clone(true)};
const C={red:mat(0xc74936,.65),white:mat(0xffead1,.73),green:mat(0x637b39,.92),stone:mat(0xc9ae8e,.97),roof:mat(0xc56b42,.92),shade:mat(0x243b41,.85),window:mat(0x203e43,.30,.15),wood:mat(0x8e5734,.83)};
function canvasTex(seed,kind,repeat){
 const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d'),rr=rng(seed);
 c.fillStyle=kind==='asphalt'?'#8b7b67':'#ceb28c';c.fillRect(0,0,256,256);
 if(kind==='asphalt'){for(let i=0;i<12000;i++){let a=rr(),v=90+Math.floor(rr()*90);c.fillStyle=`rgba(${v+9},${v},${v-9},${a*.23})`;c.fillRect(rr()*256,rr()*256,rr()*1.8+.3,rr()*1.5+.2)}for(let i=0;i<90;i++){c.fillStyle='rgba(34,24,17,0.07)';c.beginPath();c.ellipse(rr()*256,rr()*256,rr()*9+.7,rr()*4+.5,rr()*6.3,0,TAU);c.fill()}}
 else{for(let j=0;j<4;j++)for(let i=-1;i<5;i++){let x=i*76+(j%2)*37,y=j*64;c.fillStyle=`hsl(${30+rr()*9} 30% ${60+rr()*14}%)`;c.fillRect(x+1.6,y+1.6,72,61);c.strokeStyle='#e7d2ab56';c.lineWidth=1.5;c.strokeRect(x+3,y+3,69,57)}for(let i=0;i<4200;i++){let a=rr();c.fillStyle=`rgba(86,59,26,${a*.1})`;c.fillRect(rr()*256,rr()*256,rr()*2+1,1)}}
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=4;return t
}
function plane(parent,w,d,m,x,y,z){const a=mesh(parent,new THREE.PlaneGeometry(w,d),m,x,y,z,-PI/2);a.castShadow=false;return a}
function seaMaterial(){return new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:`varying vec3 wp; void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec3 wp; uniform float time;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
 void main(){vec2 p=wp.xz;float a=sin(p.x*2.6+p.y*1.6+time*.65)*.5+sin(p.x*.9-p.y*2.8-time*.5)*.24+sin(p.y*6.8+p.x*3.1+time*.8)*.16;
 float b=n(p*vec2(1.7,2.1)+time*.14);float waves=sin(p.y*8.5+p.x*2.5+sin(p.x*3.)*1.4+time*1.1);float thin=pow(max(0.,waves),20.)*smoothstep(.30,.73,b);float micro=pow(max(0.,sin(p.x*19.0+p.y*28.0+time*1.25+sin(p.y*9.1)*2.1)),20.)*smoothstep(.55,.95,n(p*7.5+time*.12));
 vec3 deep=vec3(.014,.26,.38),shallow=vec3(.047,.55,.63);vec3 col=mix(deep,shallow,smoothstep(-.75,.65,a)*.72+.1);col+=vec3(.39,.65,.62)*thin*.54+vec3(.42,.65,.62)*micro*.34;
 col+=vec3(.05,.17,.13)*pow(abs(a),4.);gl_FragColor=vec4(col,1.);}`})}
function shadowTexture(){const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),g=q.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(22,31,34,.40)');g.addColorStop(.6,'rgba(22,31,34,.29)');g.addColorStop(1,'rgba(22,31,34,0)');q.fillStyle=g;q.fillRect(0,0,64,64);let t=new THREE.CanvasTexture(c);return t}
function shadow(parent,w,d,x,z,y=GROUND-.009,m){let a=plane(parent,w,d,m,x,y,z);a.receiveShadow=false;return a}
function posts(parent,x,z,y=GROUND){let m=C.red; cyl(parent,.18,.22,.11,sandstone,x,y+.05,z);cyl(parent,.11,.12,.52,m,x,y+.30,z);cyl(parent,.117,.117,.13,ivory,x,y+.37,z);cyl(parent,.145,.136,.045,m,x,y+.58,z)}
function bollard(parent,x,z){cyl(parent,.13,.19,.09,C.stone,x,.57,z);cyl(parent,.085,.12,.28,C.shade,x,.73,z);cyl(parent,.16,.12,.06,C.shade,x,.87,z);cyl(parent,.075,.075,.075,metal,x,.93,z)}
function plant(parent,x,z,size=1,flower=false){
 let g=new THREE.Group();parent.add(g);g.position.set(x,GROUND,z);g.scale.setScalar(size);
 cyl(g,.24,.17,.26,C.roof,0,.13,0);cyl(g,.25,.25,.05,sandstone,0,.274,0);line(g,[0,.24,0],[.03,.86,.02],.038,C.wood);
 for(let i=0;i<6;i++){let a=i*TAU/6,px=Math.cos(a)*.23,pz=Math.sin(a)*.23;sphere(g,.22,mat(i%2?0x5c7d39:0x7d9248,.98),px,.64+(i%3)*.10,pz,.9,1.2,.9);
 if(flower)for(let k=0;k<3;k++)sphere(g,.1,mat([0xda3769,0xc8488b,0xf5788e][k],.8),px+Math.cos(k*2)*.12,.84+k*.071,pz+Math.sin(k*2)*.12)}
 return g
}
function house(parent,x,z,w=1.55,h=2.3,d=1.43,palette=0xffdb9e,roofColor=0xd57645){
 let g=new THREE.Group();parent.add(g);g.position.set(x,.5,z);
 box(g,w,h,d,mat(palette,.93),0,h/2,0);
 // gabled terra-cotta roof, actual triangular end
 const s=new THREE.Shape();s.moveTo(-w/2-.16,0);s.lineTo(0,.61);s.lineTo(w/2+.16,0);s.closePath();let roof=new THREE.ExtrudeGeometry(s,{depth:d+.30,bevelEnabled:false});roof.translate(0,h,-d/2-.15);
 mesh(g,roof,mat(roofColor,.88));
 for(let j=0;j<7;j++)for(let sign of [-1,1]){const xx=sign*(j+.4)*(w/2+.16)/7,yy=h+.60-(Math.abs(xx)/(w/2+.16))*.60;
  cyl(g,.027,.027,d+.35,mat(j%2?0xab5437:0xd6814b,.93),xx,yy+.018,0,PI/2)}
 // actual windows, casings, shutters, wooden entry
 for(let zz of [-1,1])for(let row=0;row<Math.max(1,Math.floor(h/.83));row++)for(let xx of [-.25,.25]){let y=.50+row*.81;if(y>h-.27)continue;let x1=xx*w,front=zz*d/2;
  box(g,.33,.41,.035,ivory,x1,y,front+zz*.021);box(g,.24,.32,.045,C.window,x1,y,front+zz*.043);
  box(g,.027,.30,.050,ivory,x1,y,front+zz*.07);box(g,.26,.021,.05,ivory,x1,y,front+zz*.07);
  for(let sg of [-1,1])box(g,.084,.34,.06,mat(0x558369,.8),x1+sg*.183,y,front+zz*.034)
 }
 box(g,.34,.65,.07,C.wood,0,.34,d/2+.05);box(g,.40,.045,.15,C.stone,0,.035,d/2+.105);
 for(let sign of [-1,1])for(let row=0;row<2;row++){let y=.65+row*.8;if(y>h-.2)continue;box(g,.05,.33,.47,ivory,sign*(w/2+.045),y,0);box(g,.055,.25,.36,C.window,sign*(w/2+.075),y,0)}
 let awning=new THREE.Group();g.add(awning);awning.position.set(0,.90,d/2+.08);
 for(let i=0;i<6;i++){let stripe0=box(awning,w/6,.035,.58,i%2?ivory:mat(0x318cab,.83),-w*.42+i*w/6,-.02,.29);stripe0.rotation.x=-.26;}
 for(let sign of [-1,1])line(awning,[sign*w*.43,-.83,.56],[sign*w*.43,-.05,.56],.020,C.wood);
 return g
}
function lighthouse(parent,x,z){
 let island=new THREE.Group();island.position.set(x,-.03,z);parent.add(island);
 const stone=mat(0xa7a19a,.98),rock2=mat(0xd0bfa5,.97),green=mat(0x78914d,.98);
 let rr=rng(3323);
 for(let i=0;i<20;i++){let a=i*TAU/20,r=.7+rr()*.7;let o=mesh(island,new THREE.DodecahedronGeometry(.55,0),i%3===0?rock2:stone,Math.cos(a)*r,.14+rr()*.12,Math.sin(a)*r*.7,rr(),rr(),rr());o.scale.set(1,.6,1)}
 cyl(island,1.35,1.2,.25,green,0,.38,0,0,0,16);
 let light=new THREE.Group();island.add(light);light.position.set(-.18,.5,-.05);
 cyl(light,.45,.52,.16,ivory,0,.08,0);for(let i=0;i<5;i++)cyl(light,.31-i*.022,.33-i*.022,.34,i%2?mat(0xd95a44,.68):ivory,0,.30+i*.34,0);
 cyl(light,.40,.28,.13,C.red,0,1.98,0);cyl(light,.32,.32,.34,glassLike(),0,2.18,0);for(let i=0;i<8;i++){let a=i*TAU/8;cyl(light,.018,.018,.37,ivory,Math.cos(a)*.31,2.18,Math.sin(a)*.31)}
 cyl(light,.07,.45,.33,C.red,0,2.47,0);sphere(light,.09,mat(0xefbd46,.3,.2),0,2.69,0);
 for(let i=0;i<4;i++){let a=i*TAU/4;cyl(light,.015,.015,.22,C.shade,Math.cos(a)*.40,2.09,Math.sin(a)*.40)}
 const beacon=sphere(light,.13,mat(0xffdc73,.32,.05,{emissive:0xffbb33,emissiveIntensity:1.6}),0,2.16,0);beacon.visible=false;
 return beacon
}
function glassLike(){return mat(0xe4dd9e,.22,.22,{clearcoat:.6})}
function makeFoamMat(){const canvas=document.createElement('canvas');canvas.width=canvas.height=96;let c=canvas.getContext('2d'),rr=rng(37);for(let i=0;i<30;i++){let x=12+rr()*72,y=10+rr()*75,r=2+rr()*6;c.strokeStyle='rgba(224,255,255,'+(.16+rr()*.34)+')';c.lineWidth=1+rr()*2;c.beginPath();c.ellipse(x,y,r,1+rr()*4,rr()*TAU,0,TAU);c.stroke()}let tex=new THREE.CanvasTexture(canvas);return new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:.75,depthWrite:false})}
export class Scene{
 constructor(canvas,opts={}){
  this.canvas=canvas;this.opts=opts;this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x42b1b8);this.scene.fog=new THREE.Fog(0x74c9cb,44,100);
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.0;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;
  const hemi=new THREE.HemisphereLight(0xffedc9,0x7197a0,1.08);this.scene.add(hemi);let sun=new THREE.DirectionalLight(0xffedd0,2.35);sun.position.set(-7,15,7);sun.castShadow=true;sun.shadow.mapSize.set(768,768);sun.shadow.camera.left=-10;sun.shadow.camera.right=10;sun.shadow.camera.top=13;sun.shadow.camera.bottom=-13;sun.shadow.camera.near=.1;sun.shadow.camera.far=50;sun.shadow.bias=-.0002;sun.shadow.normalBias=.021;this.scene.add(sun);sun.target.position.set(0,0,-1);this.scene.add(sun.target);
  try{const pm=new THREE.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.envTarget=pm.fromScene(room,.06,.1,100,{size:64});this.scene.environment=this.envTarget.texture;this.scene.environmentIntensity=.34;room.dispose();pm.dispose()}catch(e){}
  this.camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,110);this.camera.up.set(0,1,0);
  this.world=new THREE.Group();this.visual=new THREE.Group();this.scene.add(this.world,this.visual);
  this.waterMat=seaMaterial();this.water=plane(this.scene,150,150,this.waterMat,0,-.015,-10);this.water.receiveShadow=false;
  this.shadowMat=new THREE.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false});
  this.foamMat=makeFoamMat();this.asphalt=mat(0x88745d,.98);this.asphalt.map=canvasTex(50,'asphalt',5);this.cobble=mat(0xf1dfbc,.98);this.cobble.map=canvasTex(77,'stone',4);
  this.carVis=new Map();this.boatVis=new Map();this.slotBusy=[0,0];this.actions=[];this.stars=0;this.highlighted=new Set();this.time=0;this.lastFrame=-1;this.planEnd=0;this.reduce=false;this.cosmetics={ferry:"classic",car:"classic"};this.ray=new THREE.Raycaster();this.pointer=new THREE.Vector2();
  if(opts.onSelect)canvas.addEventListener('pointerup',this._click=e=>{let id=this.pick(e.clientX,e.clientY);if(id!=null)opts.onSelect(id)});
 }
 setup(level,state){this.level=level;this.waitCapacity=state?.waitingCapacity??level.waitingCapacity??5;this.w=level.width||4;this.h=level.height||4;this.boardWidth=this.w*TILE;this.boardDepth=this.h*TILE;this.queueZ=-this.boardDepth/2-1.08;this.dockEdge=this.queueZ-1.02;this.boatZ=this.dockEdge-3.37;this.boatXs=[-1.68,1.68];this.roadL=-Math.max(this.boardWidth/2+.78,3.6);this.roadR=-this.roadL;this.dockWidth=Math.abs(this.roadR)*2+.75;this.dockFront=this.boardDepth/2+1.02;
  this.world.traverse(o=>{if(o.isMesh)o.geometry.dispose()});this.world.clear();for(const id of this.carVis.keys())this.removeCar(id);for(const b of this.boatVis.values())this.disposeBoat(b);this.visual.clear();this.planEnd=this.time;this.lastSyncedState=null;this.lastSyncedBusy=false;this.carVis.clear();this.boatVis.clear();this.slotBusy=[this.time,this.time];this.actions.length=0;this.highlighted.clear();
  const g=this.world;this.houseGroups=[];const depth=this.dockFront-this.dockEdge,mid=(this.dockFront+this.dockEdge)/2;
  box(g,this.dockWidth+.65,.74,depth+8.0,sandSide,0,.12,mid+4);box(g,this.dockWidth+.65,.07,depth+8,this.cobble,0,.495,mid+4);box(g,this.dockWidth,.74,depth,sandSide,0,.12,mid);box(g,this.dockWidth+.04,.07,depth+.045,this.cobble,0,.495,mid);
  // aged sandstone quoins: actual raised blocks around the working area
  let rr=rng(931+this.w*3+this.h);for(let sign of [-1,1])for(let i=0;i<Math.ceil(depth/.48);i++){let z=this.dockEdge+.25+i*.48;if(z>this.dockFront)break;box(g,.36,.065,.445,mat([0xd4b68f,0xe3c8a4,0xc3a37e,0xbca189][Math.floor(rr()*4)],.95),sign*(this.dockWidth/2-.20),.547,z)}
  for(const z of [this.dockEdge+.10,this.dockFront-.16])for(let i=0;i<Math.floor(this.dockWidth/.45);i++){let x=-this.dockWidth/2+.23+i*.45;box(g,.42,.071,.32,mat([0xd5b28a,0xe2c098,0xc9a986][Math.floor(rr()*3)],.97),x,.546,z)}
  // central puzzle slab. Outer queue has a genuinely separate apron.
  box(g,this.boardWidth+.56,.026,this.boardDepth+.48,this.asphalt,0,.527,0);
  box(g,Math.max((this.waitCapacity*1.17+.28),this.boardWidth+.05),.024,1.80,this.asphalt,0,.528,this.queueZ);
  let edge=mat(0xe8dbc4,.83);deckOutline(g,0,0,this.boardWidth+.15,this.boardDepth+.15,.547,.047,edge);
  for(let x=0;x<this.w;x++)for(let y=0;y<this.h;y++){let q=this.grid(x,y);
   // four crisp parking corners preserve grid legibility without flattening the scene.
   for(let sx of [-1,1])for(let sz of [-1,1]){
    let cx=q.x+sx*(TILE*.42),cz=q.z+sz*(TILE*.42);box(g,.19,.012,.023,edge,cx-sx*.075,.548,cz).castShadow=false;box(g,.023,.012,.19,edge,cx,.548,cz-sz*.075).castShadow=false;
   }}
  for(let i=0;i<this.waitCapacity;i++){let q=this.waitPoint(i);deckOutline(g,q.x,q.z,1.06,1.49,.55,.038,ivory)}
  for(let side of [-1,1]){let x=side*(Math.min(this.dockWidth/2-.28,Math.max(this.boardWidth/2+.24,3.18))),z=this.queueZ+.72;
   const ropeMat=mat(0xb78b4b,.92);for(let r=.075;r<.25;r+=.048){const t=mesh(g,new THREE.TorusGeometry(r,.018,6,22),ropeMat,x,.57,z,-PI/2);t.castShadow=false}
   line(g,[x+.22,.57,z],[x+.30,.57,z+.14],.018,ropeMat)}
  for(let i=0;i<2;i++){let x=this.boatXs[i];deckOutline(g,x,this.dockEdge+.16,2.12,.37,.552,.028,ivory);for(let s of [-1,1])bollard(g,x+s*1.25,this.dockEdge+.19)}
  for(let s of [-1,1]){posts(g,s*(this.dockWidth/2-.21),this.dockFront-.3);posts(g,s*(this.dockWidth/2-.24),this.queueZ+.88);}
  // Side promenades, cobbled and raised above the harbor water.
  for(let s of [-1,1]){
   let x=s*(Math.max(3.0,this.boardWidth/2)+1.04);const z=this.dockEdge-3.15;
   box(g,3.40,.63,6.45,sandSide,x,.13,z);box(g,3.41,.08,6.46,this.cobble,x,.49,z);
   for(let k=0;k<8;k++)box(g,.33,.06,.65,k%2?C.stone:sandstone,s*(this.dockWidth/2+.09),.55,z-2.9+k*.81);
   const facades=new THREE.Group();g.add(facades);this.houseGroups.push({sign:s,group:facades});
   house(facades,x-s*.18,z-.25,1.55,2.15,1.62,s<0?0xf9d6a5:0xf2bc7d,s<0?0xcf7547:0xcf7a55);
   house(facades,x+s*.02,z-2.38,1.50,1.75,1.30,s<0?0xffdcac:0xe9c5a5,0xc96a40);
   plant(g,x-s*.85,z+1.88,.75,true);plant(g,x+s*.9,z+1.88,.86,false);
   // café table and chairs; warm pavers and tow rings.
   for(let k=0;k<2;k++){const tx=x-s*.20+k*.72,tz=z+1.10;cyl(g,.31,.31,.055,C.wood,tx,.98,tz);cyl(g,.035,.043,.43,C.wood,tx,.74,tz);for(let side of [-1,1]){box(g,.27,.11,.25,C.wood,tx+side*.44,.65,tz);box(g,.045,.31,.25,C.wood,tx+side*.53,.85,tz)}}
  }
  // landmark island above harbor. Small remote fishing quay and promenade lamp.
  const scenery=new THREE.Group();g.add(scenery);this.beacon=lighthouse(scenery,3.45,this.boatZ-4.34);
  house(scenery,4.55,this.boatZ-4.05,1.03,1.0,.95,0xffddb5,0xcd6b40).position.y=.40;
  for(let i=0;i<3;i++){let b=cyl(scenery,.045,.12,1.01,mat(0x356145,.92),2.02+i*.44,.96,this.boatZ-4.65+i*.23);b.scale.x=.8}
  // left distant low jetty and mooring boat silhouettes
  let far=-5.85;let z=this.boatZ-4.26;
  box(scenery,3.2,.40,1.7,sandSide,far,.12,z);box(scenery,3.24,.05,1.72,C.stone,far,.35,z);house(scenery,far,z-.20,1.12,1.3,1.10,0xefd1aa,0xc07750).position.y=.38;
  plant(scenery,-4.95,this.boatZ-3.97,.65,false);
  for(let s of [-1,1])for(let i=0;i<2;i++){let a=s*(this.dockWidth/2-.57);plant(g,a,this.dockFront+.01-i*.18,.59,i%2===0)}
  // Functional rocks use the declared logical coordinates.
  for(let r of level.rocks||[]){const p=this.grid(r.x,r.y);let guard=new THREE.Group();g.add(guard);guard.position.set(0,GROUND,0);rock(guard,p.x,p.z,.88)}
  // One merged light-independent static stage; beacon and reward props stay reactive.
  let animated=this.beacon;let lightParent=animated?.parent;if(lightParent)lightParent.remove(animated);for(const h of this.houseGroups){g.remove(h.group);compress(h.group)}compress(g);for(const h of this.houseGroups)g.add(h.group);if(animated){this.scene.add(animated);animated.position.set(3.27,.53+2.16,this.boatZ-4.39);this.rewardBeacon=animated;animated.visible=this.stars>=12;}
  this.setProgress(this.stars);this.resize();this.renderer.shadowMap.needsUpdate=true;
 }
 setLevel(level,state){if(this.rewardBeacon)this.scene.remove(this.rewardBeacon);if(this.rewardExtras)this.scene.remove(this.rewardExtras);this.rewardExtras=null;this.setup(level,state);let s=state||level;this.sync(s,true);this.lastState=s;this.render(s,0)}
 setProgress(stars=0){this.stars=Number(stars)||0;if(this.rewardBeacon)this.rewardBeacon.visible=this.stars>=12;if(this.rewardExtras)this.scene.remove(this.rewardExtras);if(!this.level)return;const q=new THREE.Group();this.scene.add(q);this.rewardExtras=q;
  if(this.stars>=3){for(let i=0;i<3;i++)plant(q,-this.dockWidth/2-.65,this.dockEdge+1.04+i*.58,.56,true)}
  if(this.stars>=6){let tx=this.dockWidth/2+.72,tz=this.dockEdge+1.15;cyl(q,.04,.055,1.2,C.wood,tx,1.13,tz);cyl(q,0,.5,.21,mat(0x1686a8,.65),tx,1.75,tz,0,0,12);cyl(q,.27,.27,.06,C.wood,tx,.95,tz)}
  if(this.stars>=18){for(let s of [-1,1]){const x=s*(this.dockWidth/2+.35);cyl(q,.07,.07,1.53,C.shade,x,1.29,this.dockEdge+.15);sphere(q,.13,mat(0xffde90,.36,.1,{emissive:0xffcb63,emissiveIntensity:.3}),x,2.11,this.dockEdge+.15)}}
  if(this.stars>=24){let x=-this.dockWidth/2-1.05,z=this.dockEdge-1.45;cyl(q,.045,.045,2.18,metal,x,1.62,z);let a=roundBox(q,.48,.21,.03,.015,mat(0x1b87aa,.6),x+.25,2.58,z);a.rotation.y=.20}
 }
 grid(x,y){return new THREE.Vector3((x-(this.w-1)/2)*TILE,GROUND,(y-(this.h-1)/2)*TILE)}
 waitPoint(i){return new THREE.Vector3((i-((this.waitCapacity||5)-1)/2)*1.17,GROUND,this.queueZ)}
 createBoat(boat,opts={}){
  if(!boat)return null;let id=boat.id||opts.id||boat.slot+':0';if(this.boatVis.has(id))return this.boatVis.get(id);
  const model=ferryModel(boat.color,boat.capacity),slot=boat.slot??opts.slot??0;model.position.set(this.boatXs[slot],FLOAT,this.boatZ);this.visual.add(model);
  // merge hull shell but leave a freely folding ramp
  let h=model.userData.hull,r=model.userData.ramp;h.remove(r);compressPalette(h);h.add(r);compressPalette(r);
  let foam=new THREE.Group();this.visual.add(foam);for(let i=0;i<4;i++){let a=plane(foam,1.8+i*.24,1.2,this.foamMat,0,.018,i*.9);a.rotation.z=(i%2?.1:-.1)}foam.visible=false;
  const shade=shadow(this.visual,3.55,5.75,this.boatXs[slot],this.boatZ,.004,this.shadowMat);const rec={id,boat,slot,model,foam,shade,start:opts.start??this.time,arrival:opts.arrival??null,depart:null,load:0,plannedLoaded:boat.loaded?.length||0,settled:false};
  this.boatVis.set(id,rec);this.decorateBoat(rec);return rec
 }
 boatSlotPoint(rec,i){const v=(rec.model.userData.slots[i]||new THREE.Vector3(i%2?.55:-.55,DECK+.04,1.9)).clone();return new THREE.Vector3(this.boatXs[rec.slot]+v.x,FLOAT+v.y,this.boatZ+v.z)}
 createCar(car,point,heading,board=false){let rec=this.carVis.get(car.id);
  if(!rec){const group=new THREE.Group(),model=carTemplate(car.color,car.length||1);group.add(model);group.userData.carId=car.id;this.visual.add(group);
   let glow=new THREE.Group();this.visual.add(glow);const ringmat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false});const ring=mesh(glow,new THREE.RingGeometry(.53,.585,36),ringmat,0,.012,0,-PI/2);ring.castShadow=false;const ring2=mesh(glow,new THREE.RingGeometry(.61,.627,36),new THREE.MeshBasicMaterial({color:PAINT[car.color]||0xffffff,transparent:true,opacity:.80,depthWrite:false}),0,.01,0,-PI/2);ring2.castShadow=false;glow.visible=false;
   const shade=shadow(this.visual,1.02,1.48,0,0,GROUND-.003,this.shadowMat);rec={id:car.id,car,model,group,glow,shade,arrow:null,timeline:[],board:false,attached:null,heading,doneAt:0};this.carVis.set(car.id,rec);this.decorateCar(rec)}
  if(!rec.timeline.length||!rec.board){rec.group.position.copy(point);rec.group.rotation.y=heading??angles[car.dir]??0;}rec.board=board;
  if(board){if(!rec.arrow){let d=directions[car.dir]||directions.N;const p=this.grid(car.x,car.y);rec.arrow=arrow(this.visual,p.x+d[0]*.84,p.z+d[1]*.84,.559,car.dir,.83)}rec.arrow.visible=true}
  else if(rec.arrow)rec.arrow.visible=false;
  return rec
 }
 sync(state,reset=false){
  if(!state)return;const ids=new Set();
  for(let car of state.cars||[]){ids.add(car.id);let rec=this.carVis.get(car.id);if(!rec||(!rec.timeline.length&&rec.board)){let p=this.grid(car.x,car.y);this.createCar(car,p,angles[car.dir],true)}}
  if(reset||!this.busy()){
   for(let i=0;i<(state.waiting||[]).length;i++){const car=state.waiting[i];ids.add(car.id);const r=this.createCar(car,this.waitPoint(i),0,false);r.attached=null;r.location={type:'waiting',index:i}}
   for(let i=0;i<(state.boats||[]).length;i++){let boat=state.boats[i];if(!boat)continue;const r=this.createBoat(boat,{slot:i});r.plannedLoaded=boat.loaded?.length||0;r.load=r.plannedLoaded;for(let j=0;j<r.plannedLoaded;j++){let car=boat.loaded[j];ids.add(car.id);let c=this.createCar(car,this.boatSlotPoint(r,j),0,false);c.attached={rec:r,index:j};c.location={type:'boat',rec:r,index:j}}}
   for(let [id,r] of this.carVis)if(!ids.has(id)&&!r.timeline.length&&!r.attached)this.removeCar(id)
  }
 }
 removeCar(id){const r=this.carVis.get(id);if(!r)return;this.visual.remove(r.group,r.glow,r.shade);if(r.arrow){this.visual.remove(r.arrow);r.arrow.geometry.dispose()}r.shade.geometry.dispose();r.glow.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});this.carVis.delete(id)}
 highlight(ids,valid=true){this.highlighted=new Set(ids||[]);this.selectionValid=valid;this.lastFrame=-1}
 select(ids){this.highlight(Array.isArray(ids)?ids:[ids])}
 busy(){return this.time<(this.planEnd||0)||[...this.carVis.values()].some(r=>r.timeline.length)}
 isAnimating(){return this.busy()}
 screenForCar(id){const p=this.carVis.get(id)?.group.position;if(!p)return null;return this.projectVector(p.clone().add(new THREE.Vector3(0,.74,0)))}
 project(x,y){return this.projectVector(this.grid(x,y))}
 projectVector(v){v.project(this.camera);const r=this.canvas.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}}
 pick(clientX,clientY){const b=this.canvas.getBoundingClientRect();if(!b.width||!b.height)return null;this.pointer.set((clientX-b.left)/b.width*2-1,1-(clientY-b.top)/b.height*2);this.ray.setFromCamera(this.pointer,this.camera);
  let candidates=[...this.carVis.values()].filter(r=>r.board&&!r.timeline.length);let hits=this.ray.intersectObjects(candidates.map(r=>r.group),true);if(hits.length){for(let o=hits[0].object;o;o=o.parent)if(o.userData.carId!=null)return o.userData.carId}
  // forgiving ground footprint instead of requiring a tap on a shiny roof
  let pt=new THREE.Vector3();if(!this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND),pt))return null;
  let best=null,dd=.64;for(let r of candidates){const d=ms(r.group.position,pt);if(d<dd){best=r.id;dd=d}}return best
 }
 resize(){const w=this.canvas.clientWidth||this.canvas.width||innerWidth,h=this.canvas.clientHeight||this.canvas.height||innerHeight;
  const ar=w/h;this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,ar<.85?1.30:1.40));this.renderer.setSize(w,h,false);
  if(!this.level)return;const elevation=51*PI/180,dist=26;let cameraYaw=0,viewH,centerX=0,centerZ;
  // Same real scene, same orthographic camera. Turn the harbor along the
  // long screen axis in landscape rather than shrinking the vertical board.
  // Compute framing from actual gameplay positions, not decorative sea bounds.
  if(ar>=1.13){
   cameraYaw=-(ar>=1.38?78:60)*PI/180;
   const ex=Math.cos(cameraYaw),ez=-Math.sin(cameraYaw),fx=Math.sin(cameraYaw),fz=Math.cos(cameraYaw),sn=Math.sin(elevation),cs=Math.cos(elevation);
   const pts=[],rect=(x0,x1,z0,z1,y)=>{for(let x of [x0,x1])for(let z of [z0,z1])pts.push([x,y,z])};
   rect(-this.boardWidth/2-.62,this.boardWidth/2+.62,-this.boardDepth/2-.29,this.boardDepth/2+.55,GROUND);
   rect(-this.waitCapacity*1.17/2-.13,this.waitCapacity*1.17/2+.13,this.queueZ-.87,this.queueZ+.91,GROUND+.18);
   rect(-3.17,3.17,this.boatZ-2.52,this.boatZ+3.45,DECK+FLOAT);
   rect(-2.87,2.87,this.boatZ-2.13,this.boatZ-1.11,1.95);
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
   for(let [x,y,z] of pts){let u=ex*x+ez*z,v=cs*y-sn*(fx*x+fz*z);minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,v);maxY=Math.max(maxY,v)}
   let mx=(minX+maxX)/2,my=(minY+maxY)/2,f=-my/sn;
   centerX=ex*mx+fx*f;centerZ=ez*mx+fz*f;
   viewH=Math.max((maxX-minX+1.12)/ar,maxY-minY+1.78);
  }else{
   centerZ=(this.dockFront+this.boatZ-3.0)/2;const contentZ=this.dockFront-(this.boatZ-4.6),projected=contentZ*Math.sin(elevation)+2.35;
   viewH=Math.max(projected*.92,Math.max(this.boardWidth+.82,this.waitCapacity*1.17+.54,6.62)/ar);
  }
  for(const a of this.houseGroups||[])a.group.visible=ar<1.13||a.sign>0;
  this.camera.position.set(centerX+dist*Math.cos(elevation)*Math.sin(cameraYaw),dist*Math.sin(elevation),centerZ+dist*Math.cos(elevation)*Math.cos(cameraYaw));this.camera.lookAt(centerX,0,centerZ);
  this.camera.left=-viewH*ar/2;this.camera.right=viewH*ar/2;this.camera.top=viewH/2;this.camera.bottom=-viewH/2;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);this.lastFrame=-1;this.renderer.shadowMap.needsUpdate=true
 }
 routeTo(p,dir,dest,rec){
  let q=p.clone(),side=dir==='W'?this.roadL:dir==='E'?this.roadR:q.x;
  const pts=[];
  if(dir==='N'){q.z=Math.min(q.z,-this.boardDepth/2-.34);pts.push(q.clone())}
  else if(dir==='S'){q.z=Math.max(q.z,this.boardDepth/2+.36);pts.push(q.clone());q.x=p.x<0?this.roadL:this.roadR;pts.push(q.clone())}
  else{q.x=side;pts.push(q.clone())}
  if(dir!=='N'){q.z=this.queueZ;pts.push(q.clone())}
  if(dest.type==='boat'){let bp=dest.rec;const x=this.boatXs[bp.slot];pts.push(new THREE.Vector3(x,GROUND,this.dockEdge+.25),new THREE.Vector3(x,GROUND,this.dockEdge-.16),new THREE.Vector3(x,FLOAT+DECK+.05,this.boatZ+2.0));let s=this.boatSlotPoint(bp,dest.index);pts.push(s)}
  else{const w=this.waitPoint(dest.index);if(dir==='N'){pts.push(new THREE.Vector3(q.x,GROUND,this.queueZ+.69))}pts.push(new THREE.Vector3(w.x,GROUND,this.queueZ+.75),w)}
  return pts
 }
 task(rec,points,start,finish,target,opts={}){
  const pp=[];for(let p of points)if(!pp.length||ms(pp.at(-1),p)>.025||Math.abs(pp.at(-1).y-p.y)>.025)pp.push(p.clone());
  if(pp.length===1)pp.push(pp[0].clone().add(new THREE.Vector3(.001,0,0)));
  const curve=new THREE.CatmullRomCurve3(pp,false,'centripetal',.5);const len=curve.getLength(),duration=opts.duration??clamp(.24+len*.145,.44,1.65);let at=Math.max(start,rec.doneAt||0);
  const task={curve,start:at,end:at+(this.reduce?duration*.55:duration),target,finish,fromAngle:opts.fromAngle??rec.group.rotation.y};rec.plannedPoint=pp.at(-1).clone();rec.timeline.push(task);rec.doneAt=task.end;rec.board=false;if(rec.arrow)rec.arrow.visible=false;this.planEnd=Math.max(this.planEnd||0,task.end);return task.end
 }
 enqueue(result){
  if(!result?.ok)return;const now=this.time,paths=new Map((result.paths||[]).map((p,i)=>[p.id,{...p,order:i}]));const states=new Map((result.events||[]).filter(e=>e.car).map(e=>[e.id,e.car]));
  this.highlight([]);
  let boatEnds=new Map(),eventTime=now;let pathUsed=new Set(),pendingWait=new Map();
  for(const e of result.events||[]){
   if(e.type==='arrive'){
    if(e.boat){const b=this.createBoat(e.boat,{slot:e.slot,id:e.boatId,arrival:{start:this.slotBusy[e.slot],end:this.slotBusy[e.slot]+.86}});b.model.position.z=this.boatZ-5.0;b.model.visible=false;eventTime=Math.max(eventTime,b.arrival?.end||now);this.slotBusy[e.slot]=eventTime;this.planEnd=Math.max(this.planEnd||0,eventTime)}continue
   }
   if(e.type==='depart'){
    const b=this.boatVis.get(e.boatId)||this.createBoat(e.boat,{id:e.boatId,slot:e.slot});if(b){const at=Math.max(now,boatEnds.get(b.id)||0,this.slotBusy[e.slot]||0)+.10;b.depart={start:at,move:at+.36,end:at+1.46};this.slotBusy[e.slot]=b.depart.end;this.planEnd=Math.max(this.planEnd||0,b.depart.end);eventTime=b.depart.end}continue
   }
   if(e.type!=='board'&&e.type!=='wait')continue;
   let path=paths.get(e.id),car=e.car||states.get(e.id)||this.carVis.get(e.id)?.car;if(!car)continue;
   let rec=this.carVis.get(e.id);if(!rec&&path){let a=path.cells[0];rec=this.createCar(car,this.grid(a.x,a.y),angles[path.dir],true)}if(!rec)rec=this.createCar(car,this.waitPoint(e.waitingIndex??e.index??0),0,false);
   let initial=path&&!pathUsed.has(e.id),pp=[],dir=path?.dir||car.dir||'N';
   if(initial){for(let cell of path.cells||[])pp.push(this.grid(cell.x,cell.y));pathUsed.add(e.id)}else{let prev=pendingWait.get(e.id);pp.push(prev!=null?this.waitPoint(prev):(rec.plannedPoint||rec.group.position).clone());dir='N'}
   let dest;
   if(e.type==='wait'){dest={type:'waiting',index:e.index};pendingWait.set(e.id,e.index)}
   else{let b=this.boatVis.get(e.boatId);if(!b)continue;dest={type:'boat',rec:b,index:e.index};b.plannedLoaded=Math.max(b.plannedLoaded,e.index+1)}
   pp.push(...this.routeTo(pp.at(-1),dir,dest,rec));
   let start=Math.max(now+(path?.order||0)*.32,rec.doneAt||0,dest.type==='boat'?((dest.rec.arrival?.end)||now):now);
   if(dest.type==='boat')start=Math.max(start,(boatEnds.get(dest.rec.id)||now)-.34);
   let end=this.task(rec,pp,start,()=>{rec.location=dest;if(dest.type==='boat'){rec.attached={rec:dest.rec,index:dest.index};dest.rec.load=Math.max(dest.rec.load,dest.index+1);this.opts.onSound?.('dock')}else rec.attached=null;},dest,{fromAngle:angles[dir]});
   if(dest.type==='boat')boatEnds.set(dest.rec.id,end);
  }
  // If a core variant omits events, still animate each provided path.
  for(let [id,path] of paths)if(!pathUsed.has(id)){
   let rec=this.carVis.get(id);if(!rec)continue;let p=path.destination,dest=p.type==='waiting'?{type:'waiting',index:p.index}:{type:'boat',rec:this.boatVis.get(p.boatId),index:p.index};if(dest.type==='boat'&&!dest.rec)continue;let pp=path.cells.map(c=>this.grid(c.x,c.y));pp.push(...this.routeTo(pp.at(-1),path.dir,dest,rec));this.task(rec,pp,now+path.order*.32,()=>{rec.location=dest;if(dest.rec){rec.attached={rec:dest.rec,index:dest.index};dest.rec.load++;this.opts.onSound?.('dock')}},dest)
  }
  // Queue cars shift gently to maintain the actual five-slot order.
  for(let [i,c] of (result.after?.waiting||[]).entries()){let r=this.carVis.get(c.id);if(r&&!r.timeline.length&&!r.attached&&ms(r.group.position,this.waitPoint(i))>.05)this.task(r,[r.group.position.clone(),this.waitPoint(i)],now,()=>{r.location={type:'waiting',index:i}}, {type:'waiting',index:i},{duration:.26})}
 }
 render(state,dt=.016){
  this.time+=clamp(dt||0,0,.5);this.waterMat.uniforms.time.value=this.reduce?0:this.time;this.lastState=state||this.lastState;let active=this.busy();if(this.lastState&&(this.lastSyncedState!==this.lastState||this.lastSyncedBusy!==active)){this.sync(this.lastState,false);this.lastSyncedState=this.lastState;this.lastSyncedBusy=active;}
  for(let r of this.carVis.values())while(r.timeline.length&&this.time>=r.timeline[0].end){let a=r.timeline.shift();r.group.position.copy(a.curve.getPoint(1));r.group.rotation.y=0;a.finish?.();}
  for(let [id,b] of this.boatVis){
   let pos=this.boatZ,tilt=-.04,localY=FLOAT-b.load*.018,visible=true;
   if(b.arrival){if(!b.arrival.sound&&this.time>=b.arrival.start){b.arrival.sound=true;this.opts.onSound?.('water')}let t=clamp((this.time-b.arrival.start)/(b.arrival.end-b.arrival.start),0,1);pos-=5*(1-smooth(t));tilt=-PI*.45*(1-t);visible=this.time>=b.arrival.start;localY+=.016*Math.sin(this.time*2.1);if(t>=1)b.arrival=null}
   if(b.depart){if(!b.depart.horn&&this.time>=b.depart.start){b.depart.horn=true;this.opts.onSound?.('boat')}if(!b.depart.wake&&this.time>=b.depart.move){b.depart.wake=true;this.opts.onSound?.('water')}let t=clamp((this.time-b.depart.start)/(b.depart.move-b.depart.start),0,1);tilt=-PI*.48*smooth(t);let k=clamp((this.time-b.depart.move)/(b.depart.end-b.depart.move),0,1);pos-=9*smooth(k);b.foam.visible=k>0&&k<1;b.foam.position.set(this.boatXs[b.slot],0,pos+2.45);if(k>=1){this.disposeBoat(b);this.boatVis.delete(id);for(let [ci,r] of this.carVis)if(r.attached?.rec===b)this.removeCar(ci);continue}}
   b.model.visible=visible;b.shade.visible=visible;b.shade.position.z=pos;b.model.position.z=pos;b.model.position.y=localY+(this.reduce?0:Math.sin(this.time*1.7+b.slot*1.8)*.012);b.model.userData.ramp.rotation.x=tilt;
  }
  for(let [id,r] of this.carVis){
   const q=r.group;
   if(r.timeline.length){let a=r.timeline[0];if(this.time>=a.start){if(this.time>=a.end){const p=a.curve.getPoint(1);q.position.copy(p);q.rotation.y=0;r.timeline.shift();a.finish?.();}else{
     let k=clamp((this.time-a.start)/(a.end-a.start),0,1),t=smooth(k);let p=a.curve.getPointAt(t),v=a.curve.getTangentAt(clamp(t,.001,.999)),angle=Math.atan2(-v.x,-v.z);
     let d=((angle-q.rotation.y+PI*3)%TAU)-PI;q.rotation.y+=d*Math.min(1,dt*18||1);q.position.copy(p);q.position.y+=a.target?.type==='boat'&&p.z<this.dockEdge&&p.z>this.boatZ+1.9?Math.sin(k*19)*.035*Math.sin(k*PI):0;
     r.attached=null;
   }}}
   if(r.attached&&!r.timeline.length){let b=r.attached.rec;const p=b.model.userData.slots[r.attached.index];if(p){q.position.set(b.model.position.x+p.x,b.model.position.y+p.y,b.model.position.z+p.z);q.rotation.y=0;if(b.boat.capacity>4)r.model.scale.set(.77,.77,.77);q.visible=b.model.visible}}
   else q.visible=true;
   r.glow.position.set(q.position.x,GROUND-.005,q.position.z);r.glow.visible=r.board&&this.highlighted.has(id);if(r.glow.visible){r.glow.children[0].material.color.set(this.selectionValid===false?0xff5845:0xffffff);r.glow.scale.setScalar(this.reduce?1:1+.025*Math.sin(this.time*5))}
   r.shade.position.x=q.position.x;r.shade.position.z=q.position.z;r.shade.position.y=q.position.y-.012;r.shade.rotation.z=-q.rotation.y;
  }
  if(this.lastFrame<0||this.time-this.lastFrame>=(active?1/60:1/24) ){this.lastFrame=this.time;this.renderer.render(this.scene,this.camera)}
 }
 disposeBoat(b){this.visual.remove(b.model,b.foam,b.shade);b.shade?.geometry.dispose();for(let o of b.model.userData.hull.children)if(o.isMesh)o.geometry.dispose();for(let o of b.model.userData.ramp.children)if(o.isMesh)o.geometry.dispose();b.foam.traverse(o=>{if(o.isMesh)o.geometry.dispose()})}
 setReducedMotion(on){this.reduce=!!on}
 decorateCar(r){if(r.decor)r.group.remove(r.decor);const g=new THREE.Group();r.decor=g;r.group.add(g);let id=this.cosmetics.car;if(id==='classic')return;if(id==='brass'){let m=mat(0xe9b44a,.26,.7);for(let s of [-1,1])box(g,.032,.035,.68,m,s*.385,.333,.04)}else if(id==='stripe'){let m=ivory;box(g,.09,.015,.33,m,0,.657,.03);box(g,.09,.012,.16,m,0,.44,-.40)}else if(id==='pearl'){let m=mat(0xe6eadf,.23,.55,{clearcoat:.8});box(g,.19,.015,.34,m,0,.654,.03)}}
 decorateBoat(r){if(r.decor)r.model.userData.hull.remove(r.decor);const g=new THREE.Group();r.decor=g;r.model.userData.hull.add(g);let id=this.cosmetics.ferry;if(id==='classic')return;if(id==='brass')for(let s of [-1,1])line(g,[s*1.38,.95,-1.7],[s*1.38,.95,1.92],.035,mat(0xe5b443,.25,.7));else if(id==='stripe')for(let s of [-1,1])box(g,.025,.10,2.7,ivory,s*1.352,.82,.22);else if(id==='pearl')roundBox(g,2.04,.025,.82,.07,mat(0xe8ecdd,.23,.40),0,DECK+1.062,-1.55)}
 setCosmetics(ferry='classic',car='classic'){if(ferry===this.cosmetics.ferry&&car===this.cosmetics.car)return;this.cosmetics={ferry,car};for(let b of this.boatVis.values())this.decorateBoat(b);for(let r of this.carVis.values())this.decorateCar(r);this.lastFrame=-1;this.renderer.shadowMap.needsUpdate=true}
 metrics(){const i=this.renderer.info;return {calls:i.render.calls,triangles:i.render.triangles,geometries:i.memory.geometries,textures:i.memory.textures,pixelRatio:this.renderer.getPixelRatio()}}
 dispose(){if(this._click)this.canvas.removeEventListener('pointerup',this._click);this.envTarget?.dispose();this.renderer.dispose()}
}
export const HarborScene=Scene;
