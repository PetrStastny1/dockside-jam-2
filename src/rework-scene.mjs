import * as T from 'three';
import {PI,TAU,mat,mesh,box,cyl,rod,hoop,batch,car,ferry,shipRamp,shipDeck,tint} from './rework-art-models.mjs';
import {roadSkin,stoneTex,decal,shadowMat,waterMat,envTex,harborProps,nearHull,rollingDeck} from './rework-art-harbor.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z),ang={N:0,S:PI,W:PI/2,E:-PI/2},clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=t=>t*t*(3-2*t);
const FLOOR=.42;
function layout(s,aspect){
 const land=aspect>=1.15,n=s?.width||4,m=s?.height||4;let roadW=6.68,roadD=clamp(m*1.57,5,7.25),roadX=land?-3.8:0,roadZ=land?.80:3.58+roadD*.5,shore=land?1.57:.84,space=land?3.13:3.22,center=land?3.90:0;
 const docks=[0,1].map(i=>({x:center+(i-.5)*space,z:shore-2.85}));return {land,n,m,roadX,roadZ,roadW,roadD,shore,docks,center,stepX:roadW/n,stepZ:roadD/m,
 cell(x,y,h=FLOOR){return V(roadX-roadW/2+(x+.5)*roadW/n,h,roadZ-roadD/2+(y+.5)*roadD/m)},
 wait(i,num=5){let v=Math.min(6,Math.max(5,num));return V(center+(i-(v-1)/2)*(6.32/v),FLOOR,land?2.89:2.10)},
 berth(d,k=0,cap=4){let a=docks[d]||docks[0],odd=cap%2&&k===cap-1;let z=cap>4?-.80+Math.floor(k/2)*.80:-.57+Math.floor(k/2)*1.20;return V(a.x+(odd?0:(k%2?+.55:-.55)),shipDeck-.042,a.z+z)},
 }}
let aoPlane=new T.PlaneGeometry(1.38,1.95),haloGeom=new T.TorusGeometry(.505,.031,6,36),slotCache=new Map(),pennants=new Map(),markGeo=new T.PlaneGeometry(2.38,3.2),foamGeo=new T.PlaneGeometry(3.98,6.41);
const attachPlane=(parent,geo,m,x,y,z)=>{let o=new T.Mesh(geo,m);o.rotation.x=-PI/2;o.position.set(x,y,z);parent.add(o);return o};

function casting(o,allow){o.traverse(x=>{if(x.isMesh&&!x.material?.transparent)x.castShadow=allow})}
function arcRoad(points){const cleaned=points.filter((p,i)=>!i||p.distanceTo(points[i-1])>.015);if(cleaned.length<2)return new T.LineCurve3(cleaned[0]||V(0,0,0),cleaned[0]?.clone().addScalar(.001)||V(.01,0,0));
 const curve=new T.CurvePath();let last=cleaned[0];for(let i=1;i<cleaned.length-1;i++){let p=cleaned[i],n=cleaned[i+1],prev=cleaned[i-1],r=Math.min(.46,p.distanceTo(prev)*.35,p.distanceTo(n)*.35),a=p.clone().add(prev.clone().sub(p).normalize().multiplyScalar(r)),b=p.clone().add(n.clone().sub(p).normalize().multiplyScalar(r));curve.add(new T.LineCurve3(last,a));curve.add(new T.QuadraticBezierCurve3(a,p,b));last=b}curve.add(new T.LineCurve3(last,cleaned.at(-1)));return curve}
let AsphaltMaps=new Map();
export class HarborScene{
 constructor(canvas){this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.toneMappingExposure=.98;this.renderer.setClearColor(0x3495aa);this.scene=new T.Scene();this.scene.background=new T.Color(0x4aa9b3);this.scene.environment=envTex();this.scene.environmentIntensity=.48;
 this.camera=new T.OrthographicCamera(-4,4,8,-8,.1,120);const hemi=new T.HemisphereLight(0xfffaf0,0x829497,1.04),sun=new T.DirectionalLight(0xffe5bf,2.75);sun.position.set(-9,13,-8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:14,bottom:-14,near:.2,far:45});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.018;sun.shadow.bias=-.00022;sun.shadow.radius=1.8;this.scene.add(hemi,sun);const fill=new T.DirectionalLight(0xa6def5,.54);fill.position.set(6,5,10);this.scene.add(fill);
 this.static=new T.Group();this.pieces=new T.Group();this.fx=new T.Group();this.scene.add(this.static,this.pieces,this.fx);this.ocean=waterMat();decal(this.scene,0,-.106,0,160,160,this.ocean);this.ao=shadowMat();this.roadSkins=new Map();
 this.fence=new Map();this.carMap=new Map();this.jobs=[];this.boatJobs=[];this.waitJobs=[];this.halo=new T.Group();this.cues=new T.Group();this.scene.add(this.halo,this.cues);this.reachIds=[];this.haloMat=new T.MeshBasicMaterial({color:0xffe49b,depthWrite:false,transparent:true,opacity:.94});this.haloLight=new T.MeshBasicMaterial({color:0x62f5fb,depthWrite:false,transparent:true,opacity:.71});
 this.clock=0;this.last=null;this.hold=0;this.mutedMotion=false;this.selection=[];this.state=null;this.width=0;this.height=0;this.lost=false;
 this.onLost=e=>{e.preventDefault();this.lost=true};this.onRestored=()=>{this.lost=false;this.last=null;if(this.state)this.setState(this.state)};canvas.addEventListener('webglcontextlost',this.onLost);canvas.addEventListener('webglcontextrestored',this.onRestored);this.resize(true)
 }
 resize(force=false){let r=this.canvas.getBoundingClientRect(),w=Math.max(2,Math.round(r.width)),h=Math.max(2,Math.round(r.height));if(!force&&w===this.width&&h===this.height)return;this.width=w;this.height=h;
 this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,this.adaptiveDpr||1.42,Math.sqrt(1230000/(w*h))));this.renderer.setSize(w,h,false);this.aspect=w/h;
 const prev=this.L;this.L=layout(this.state,this.aspect);this.setCamera();
 if(this.state&&(force||prev?.land!==this.L.land)){this.makeScenery();this.clearAnimations();this.refresh(true)}}
 setCamera(){const l=this.L,a=this.aspect;let viewH,targetX,targetZ;const elev=l.land?.81:.91;
 if(l.land){viewH=Math.max(8.7,15.75/a);targetX=-.08;targetZ=.34}else{viewH=Math.max(l.roadD*.86+8.45,7.27/a);targetX=0;targetZ=(l.roadZ+l.roadD/2-6.4)*.5}
 const w=viewH*a;this.camera.left=-w/2;this.camera.right=w/2;this.camera.top=viewH/2;this.camera.bottom=-viewH/2;this.camera.position.set(targetX,24*Math.sin(elev)+.36,targetZ+24*Math.cos(elev));this.camera.lookAt(targetX,.36,targetZ);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld()}
 makeScenery(){const l=this.L;const old=this.static.children.slice();this.static.clear();for(const obj of old){obj.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(o.material?.userData?.owned){if(o.material.map?.userData?.transient)o.material.map.dispose();o.material.dispose()}else if(o.material?.vertexColors)o.material.dispose()}})}let solids=new T.Group(),sides=mat(0xb49876),stone=this.stoneBase??(this.stoneBase=stoneTex());let surfaces=[];
 const slab=(x,z,w,d,y=FLOOR-.035)=>{box(solids,x,.05,z,w,.64,d,sides,.05);const tex=stone.clone();tex.needsUpdate=true;tex.userData.transient=true;tex.repeat.set(w/5.6,d/5.6);let m=new T.MeshStandardMaterial({map:tex,roughness:.92});m.userData.owned=true;surfaces.push([x,y,z,w,d,m])};
 // Never cross the water with invisible ground; peninsula/quays are contiguous.
 if(l.land){slab(-4.77,1.65,9.40,14.7);slab(4.05,l.shore+4.4,12.9,8.8);slab(-10.2,-4.2,3.8,12);slab(10.49,-3,3.05,10.3)}
 else{slab(0,l.shore+6.6,15,13.2);slab(-5.36,-2.14,4.48,8.05);slab(6.7,-2.25,4.62,5.64)}
 const akey=l.n+':'+l.m,at=AsphaltMaps.get(akey)||roadSkin(l.n,l.m);AsphaltMaps.set(akey,at);let am=new T.MeshStandardMaterial({map:at,roughness:.99});am.userData.owned=true;surfaces.push([l.roadX,FLOOR,l.roadZ,l.roadW,l.roadD,am]);
 // Waiting bays: individually engraved on the small stone quay in front of the ramps.
 const wCount=this.state.waitingCapacity||5;
 for(let i=0;i<wCount;i++){let p=l.wait(i,wCount),sw=(6.3/wCount)-.10;box(solids,p.x,.366,p.z,sw,.06,1.27,mat(0x9b9285),.09);
 for(let s of [-1,1]){box(solids,p.x+s*(sw*.5-.035),.405,p.z,.029,.008,1.13,mat(0xe9dbc2));box(solids,p.x,.405,p.z+s*.565,sw-.08,.008,.03,mat(0xe9dbc2))}}
 let built=batch(solids);this.static.add(built,harborProps(l));this.static.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true}});for(let [x,y,z,w,d,m] of surfaces)decal(this.static,x,y,z,w,d,m).receiveShadow=true;
 }
 clearAnimations(){this.jobs=[];this.boatJobs=[];this.fx.clear();this.waitJobs=[]}
 setState(s){if(!s)return;let old=this.state,redo=!old||s.width!==old.width||s.height!==old.height||s.waitingCapacity!==old.waitingCapacity;this.state=s;this.reachIds=[];this.L=layout(s,this.aspect);this.setCamera();if(redo)this.makeScenery();this.clearAnimations();this.selection=[];this.refresh(true);}
 setBoard(s){this.setState(s)}
 carNode(c,scale=1){let g=new T.Group(),body=car(c.color,0);body.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true}});g.add(body);g.scale.setScalar(scale);const sh=attachPlane(g,aoPlane,this.ao,.14,.006,.09);return g}
 refresh(){let s=this.state;if(!s)return;this.pieces.clear();this.carMap.clear();this.boatObjs=[];this.parkObjs=[];this.waitObjs=new Map();
 const l=this.L;for(let c of s.cars){let scale=Math.min(1.0,(l.stepX-.10)/1.63,(l.stepZ-.09)/1.63);const o=this.carNode(c,scale);o.position.copy(l.cell(c.x,c.y));o.rotation.y=ang[c.dir]||0;this.pieces.add(o);this.carMap.set(c.id,o);this.parkObjs.push(o)}
 for(let d=0;d<2;d++)if(s.boats[d]){let b=s.boats[d],o=this.makeShip(b,d);this.pieces.add(o);this.boatObjs[d]=o}
 for(let i=0;i<s.waiting.length;i++){let c=s.waiting[i],o=this.carNode(typeof c==='string'?{color:c}:c,.70);o.position.copy(l.wait(i,s.waitingCapacity));this.pieces.add(o);this.waitObjs.set(c.id,o)}
 this.rebindJobs();this.drawSelect();this.drawReachable();this.renderer.shadowMap.needsUpdate=true;
 }
 capacityMark(b,next){this.badges??=new Map();let key=b.color+':'+b.loaded+'/'+b.capacity+':'+next;if(!this.badges.has(key)){let cv=document.createElement('canvas');cv.width=192;cv.height=62;let c=cv.getContext('2d');c.fillStyle='#15394b';c.strokeStyle='#e7d4a9';c.lineWidth=3;c.beginPath();c.roundRect(2,2,188,58,18);c.fill();c.stroke();c.fillStyle='#fff7e2';c.textAlign='center';c.textBaseline='middle';c.font='bold 39px system-ui';c.fillText(b.loaded+'/'+b.capacity,next?69:96,31);if(next){c.fillStyle='#dacda9';c.beginPath();c.moveTo(119,23);c.lineTo(132,31);c.lineTo(119,39);c.closePath();c.fill();c.fillStyle='#'+new T.Color(tint(next)).getHexString();c.beginPath();c.arc(152,31,13,0,TAU);c.fill();c.strokeStyle='#ffefc9';c.lineWidth=2;c.stroke()}let texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;this.badges.set(key,new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}))}let sp=new T.Sprite(this.badges.get(key));sp.scale.set(1.11,.36,1);sp.renderOrder=2;return sp}
 rebindJobs(){for(let job of this.jobs){if(job.ship)continue;let b=this.boatObjs[job.dock],target=job.dest.type==='wait'?this.waitObjs.get(job.id):b?.userData.key===job.dest.boatKey?b.userData.parked[job.dest.slot]:null;job.revealObj=target;if(target)target.visible=false}for(let dep of this.boatJobs){let b=this.boatObjs[dep.d];dep.next=b?.userData.key===dep.nextKey?b:null;if(dep.next)dep.next.visible=false}}
 setReachable(ids){this.reachIds=[...ids];this.drawReachable()}
 drawReachable(){this.cues.clear();if(!this.state)return;this.cueShape??=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-.085,0,.063,.085,0,.063,0,0,-.076],3));this.cueMaterial??=new T.MeshBasicMaterial({color:0xffe4a6,side:T.DoubleSide});for(let id of this.reachIds){let c=this.carMap.get(id);if(!c)continue;let m=new T.Mesh(this.cueShape,this.cueMaterial);m.position.copy(c.position);m.position.y+=.019;m.position.x+=.37;m.position.z-=this.L.stepZ*.38;this.cues.add(m)}}
 makeShip(b,d){const l=this.L,g=new T.Group(),a=l.docks[d];g.position.set(a.x,-.054-b.loaded*.019,a.z);g.add(ferry(b.color));let ramp=shipRamp(b.color);ramp.position.set(0,shipDeck,2.068);ramp.rotation.x=.066;g.add(ramp);g.userData.ramp=ramp;g.userData.key=b.key;g.userData.parked=[];
 let reflectiveWater=attachPlane(g,foamGeo,nearHull(),0,-.021,-.20);reflectiveWater.renderOrder=1;let metalDeck=attachPlane(g,markGeo,rollingDeck(),0,shipDeck+.006,.43);metalDeck.receiveShadow=true;
 if(!slotCache.has(b.capacity)){let lines=new T.Group();for(let i=0;i<b.capacity;i++){let slot=l.berth(d,i,b.capacity),x=slot.x-a.x,z=slot.z-a.z,dep=b.capacity>4?.80:1.16,wide=.88;for(let side of [-1,1]){box(lines,x+side*wide*.5,shipDeck+.011,z,.022,.008,dep,mat(0xe4dbba));box(lines,x,shipDeck+.011,z+side*dep*.5,wide,.008,.022,mat(0xe4dbba))}}
 slotCache.set(b.capacity,batch(lines))}g.add(slotCache.get(b.capacity).clone(true));let next=this.state?.ferries?.[d]?.[b.index+1]?.color??null;
 if(next){if(!pennants.has(next)){let penn=new T.Group();rod(penn,[.72,1.71,-1.96],[.72,2.13,-1.96],.016,mat(0xe9e3cb));box(penn,.84,2.01,-1.96,.24,.14,.025,mat(tint(next)),.009);pennants.set(next,batch(penn))}g.add(pennants.get(next).clone(true))}
 g.traverse(o=>{if(o.isMesh&&o!==reflectiveWater){o.castShadow=true;o.receiveShadow=true}});
 let badge=this.capacityMark(b,next);badge.position.set(0,.965,-.90);g.add(badge);
 for(let i=0;i<b.loaded;i++){let n=this.carNode({color:b.color},b.capacity>4?.55:.75),p=l.berth(d,i,b.capacity);n.position.set(p.x-a.x,shipDeck+.011,p.z-a.z);g.add(n);g.userData.parked.push(n)}return g}
 animate(r){if(!r?.after)return;this.selection=[];this.halo.clear();const before=r.before??this.state,l=this.L,now=this.clock, ids=r.carIds||[],red=this.mutedMotion,starts=red?.065:.125;
 // Preserve outgoing vessel with its ramp and on-deck cargo until last arriving car
 // settles. A later input may be accepted while these actors are still moving.
 const outgoing=new Map(),eventDeps=(r.events||[]).filter(e=>e.type==='depart');let finalAt=now,reveal=[];
 for(let ev of eventDeps){let d=ev.dock,old=before.boats[d],b=old?.key===ev.boatKey?old:{...ev.boat,loaded:0};let ship=this.boatObjs[d]?.userData.key===ev.boatKey?this.boatObjs[d]:this.makeShip(b,d);this.fx.add(ship);casting(ship,false);outgoing.set(ev.boatKey,{ship,b,d,at:now});reveal.push(d)}
 const movers=[];
 ids.forEach((id,index)=>{let c=before.cars.find(c=>c.id===id),dest=r.destinations?.[index];if(!c||!dest)return;let p=l.cell(c.x,c.y),route=[p],gp=r.paths?.[id]||[];
 for(let q of gp.slice(1))route.push(l.cell(q.x,q.y));let dock=dest.dock||0,b=before.boats[dock]?.key===dest.boatKey?before.boats[dock]:(r.arrivals||[]).find(k=>k.key===dest.boatKey)||before.boats[dock];
 const landing=dest.type==='wait'?l.wait(dest.slot,before.waitingCapacity):l.berth(dock,dest.slot,b?.capacity||4);
 if(l.land){let last=route.at(-1);route.push(V(last.x,FLOOR,l.roadZ-l.roadD/2-.65),V(l.roadX+l.roadW/2+.24,FLOOR,l.roadZ-l.roadD/2-.65),V(l.roadX+l.roadW/2+.32,FLOOR,l.shore+.35));}
 if(dest.type==='boat'){if(!l.land&&before.waiting.length){let used=Math.max(before.waiting.length,r.after.waiting.length),num=before.waitingCapacity,open=[-3.54,3.54];for(let q=used;q<num;q++)open.push(l.wait(q,num).x);let last=route.at(-1),x=open.sort((a,b)=>Math.abs(a-last.x)+Math.abs(a-l.docks[dock].x)-Math.abs(b-last.x)-Math.abs(b-l.docks[dock].x))[0];route.push(V(x,FLOOR,l.wait(0,num).z+.77),V(x,FLOOR,l.wait(0,num).z-.77))}
 route.push(V(l.docks[dock].x,FLOOR,l.shore+.45),V(l.docks[dock].x,FLOOR+.10,l.shore-.48));}else if(!l.land)route.push(V(landing.x,FLOOR,l.roadZ-l.roadD/2-.43));route.push(landing);
 let curve=arcRoad(route),start=now+index*starts,dur=red?.38:clamp(.54+curve.getLength()*.085,.70,1.55),end=start+dur;let o=this.carMap.get(id)||this.carNode(c,.88);this.fx.add(o);casting(o,false);let targetScale=dest.type==='boat'?(b?.capacity>4?.55:.75):.70;
 movers.push({o,c,id,dest,curve,start,dur,end,scale:o.scale.x,toScale:targetScale,ship:outgoing.get(dest.boatKey)?.ship,dock});finalAt=Math.max(finalAt,end);let og=outgoing.get(dest.boatKey);if(og)og.at=Math.max(og.at,end)
 });
 for(const auto of r.autoBoards||[]){const c=before.waiting.find(c=>c.id===auto.id)||before.cars.find(c=>c.id===auto.id)||{id:auto.id,color:auto.color};let start=finalAt+.20,end=start+.61,p=l.wait(auto.from,before.waitingCapacity),b=before.boats[auto.dock]?.key===auto.boatKey?before.boats[auto.dock]:(r.arrivals||[]).find(x=>x.key===auto.boatKey);let landing=l.berth(auto.dock,auto.slot,b?.capacity||4),curve=arcRoad([p,V(l.docks[auto.dock].x,FLOOR,l.shore+.65),V(l.docks[auto.dock].x,FLOOR+.08,l.shore-.4),landing]),o=this.carNode(c,.70);o.visible=false;this.fx.add(o);casting(o,false);movers.push({o,c,id:c.id,dest:auto,curve,start,dur:.61,end,scale:.7,toScale:b?.capacity>4?.55:.75,ship:outgoing.get(auto.boatKey)?.ship,dock:auto.dock});finalAt=Math.max(finalAt,end);let og=outgoing.get(auto.boatKey);if(og)og.at=Math.max(og.at,end)}
 for(let j of this.jobs){let departing=outgoing.get(j.dest.boatKey);if(departing&&!j.ship){j.ship=departing.ship;j.revealObj=null;departing.at=Math.max(departing.at,j.end)}}
 this.state=r.after;this.refresh();
 for(let m of movers){if(!m.ship&&m.dest.type==='boat'){let park=this.boatObjs[m.dock]?.userData.parked[m.dest.slot];if(park){park.visible=false;m.revealObj=park}}else if(m.dest.type==='wait'){let q=this.waitObjs.get(m.id);if(q){q.visible=false;m.revealObj=q}}this.jobs.push(m)}
 for(let [key,og] of outgoing){let next=this.boatObjs[og.d],start=og.at+.08;this.boatJobs.push({...og,start,dur:red?.68:1.45,homeZ:l.docks[og.d].z,homeX:l.docks[og.d].x,next,nextKey:next?.userData.key});if(next){next.visible=false}}
 }
 drawSelect(){this.halo.clear();let l=this.L;if(!l)return;let points=[];for(let id of this.selection){let o=this.carMap.get(id);if(!o)continue;let p=o.position;points.push(p);let ring=mesh(this.halo,haloGeom,this.haloMat,p.x,FLOOR+.031,p.z);ring.rotation.x=PI/2;ring.scale.set(1,1.41,1);ring.rotation.z=o.rotation.y}
 for(let i=1;i<points.length;i++){let a=points[i-1],b=points[i];rod(this.halo,[a.x,FLOOR+.025,a.z],[b.x,FLOOR+.025,b.z],.055,this.haloLight)}}
 highlight(ids){this.selection=Array.isArray(ids)?ids:ids==null?[]:[ids];this.drawSelect()}
 select(ids){this.highlight(ids)}
 pointForCar(id){let o=this.carMap.get(id);if(!o)return null;let p=o.position.clone();p.y+=.31;p.project(this.camera);let r=this.canvas.getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2}}
 pick(x,y){let r=this.canvas.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top||y>r.bottom)return null;let l=this.L;let best=null,min=Infinity;const scale=r.width/(this.camera.right-this.camera.left),rx=Math.max(21,scale*l.stepX*.51),ry=Math.max(21,scale*l.stepZ*.46);
 for(let [id,o] of this.carMap){let p=this.pointForCar(id),dx=(x-p.x)/rx,dy=(y-p.y)/ry,ds=dx*dx+dy*dy;if(ds<1.17&&ds<min){min=ds;best=id}}return best}
 setReducedMotion(on){this.mutedMotion=!!on}
 frame(ms){if(this.lost)return;let dt=this.last==null?0:clamp((ms-this.last)*.001,0,1.15);this.last=ms;this.clock+=dt;
 if(dt>.09)this.slowFrames=(this.slowFrames||0)+1;else this.slowFrames=Math.max(0,(this.slowFrames||0)-1);
 if(this.slowFrames>14&&!this.adaptiveDpr&&this.renderer.getPixelRatio()>1.08){this.adaptiveDpr=1.06;this.renderer.setPixelRatio(this.adaptiveDpr);this.renderer.setSize(this.width,this.height,false)}
 if(!this.jobs.length&&!this.boatJobs.length&&!this.renderer.shadowMap.needsUpdate&&(ms-(this.lastDraw??0))<35)return;this.lastDraw=ms;let t=this.clock,l=this.L;this.ocean.uniforms.clock.value=this.mutedMotion?0:t;for(let j of this.jobs){let u=clamp((t-j.start)/j.dur,0,1);if(t<j.start)continue;j.o.visible=true;let k=smooth(u),p=j.curve.getPointAt(k),v=j.curve.getTangentAt(Math.min(k,.999999));j.o.position.copy(p);j.o.position.y+=this.mutedMotion?0:Math.sin(k*PI)*.024;j.o.rotation.y=Math.atan2(-v.x,-v.z);j.o.scale.setScalar(j.scale+(j.toScale-j.scale)*smooth(clamp((k-.6)/.4,0,1)));if(u>=1){if(j.ship&&j.ship.parent){j.ship.attach(j.o);j.o.rotation.y=0;}else this.fx.remove(j.o);if(j.revealObj)j.revealObj.visible=true;j.done=true;this.renderer.shadowMap.needsUpdate=true}}
 this.jobs=this.jobs.filter(j=>!j.done);
 for(let j of this.boatJobs){let u=clamp((t-j.start)/j.dur,0,1);if(t<j.start)continue;j.ship.userData.ramp.rotation.x=-1.38*smooth(clamp(u*3,0,1));let a=smooth(clamp((u-.15)/.85,0,1));j.ship.position.z=j.homeZ-a*6.9;j.ship.position.x=j.homeX+(j.d?1:-1)*a*1.15;j.ship.rotation.y=(j.d?-.12:.12)*a;j.ship.scale.setScalar(1-.17*a);if(j.next&&this.boatObjs[j.d]?.userData.key===j.nextKey&&u>.55){let b=smooth((u-.55)/.45);j.next.visible=true;j.next.position.z=j.homeZ-5.0*(1-b)}
 if(u>=1){this.fx.remove(j.ship);if(j.next&&this.boatObjs[j.d]?.userData.key===j.nextKey){j.next.visible=true;j.next.position.z=j.homeZ}j.done=true}}
 this.boatJobs=this.boatJobs.filter(j=>!j.done);
 if(this.boatObjs)for(let d=0;d<2;d++){let b=this.boatObjs[d];if(b&&this.state.boats[d]){const n=this.state.boats[d].loaded;b.position.y=-.054-n*.014+(this.mutedMotion?0:.012*Math.sin(1.6*t+d));b.rotation.z=this.mutedMotion?0:.004*Math.sin(1.18*t+d)}}
 this.renderer.render(this.scene,this.camera)}
 dispose(){this.canvas.removeEventListener('webglcontextlost',this.onLost);this.canvas.removeEventListener('webglcontextrestored',this.onRestored);this.renderer.dispose()}
}
