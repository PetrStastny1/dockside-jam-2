import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const PAINT={red:0xe83229,blue:0x147de9,yellow:0xffcc18,green:0x48ae39,purple:0x9953cb,orange:0xf27a21,cobalt:0x2479df,teal:0x2da8a2};
export const TILE=1.28;
export const BOAT_LENGTH=5.0;
export const BOAT_WIDTH=2.8;
export const DECK=.68;
const cache=new Map(),paintCache=new Map(),geocache=new Map();
export const mat=(color,roughness=.7,metalness=0,extra={})=>{
 let key=[color,roughness,metalness,...Object.entries(extra).flat()].join('/');
 if(!cache.has(key))cache.set(key,new THREE.MeshPhysicalMaterial({color,roughness,metalness,...extra}));
 return cache.get(key);
};
export const metal=mat(0xb9c4c6,.23,.7),rubber=mat(0x171c21,.8),ivory=mat(0xffedcd,.59),glass=mat(0x20404e,.14,.3,{clearcoat:.9,clearcoatRoughness:.12}),sandstone=mat(0xc8a079,.96),sandSide=mat(0x967253,.92);
export function paint(c){if(!paintCache.has(c))paintCache.set(c,mat(PAINT[c]||c||0xe83229,.34,.10,{clearcoat:.65,clearcoatRoughness:.19}));return paintCache.get(c)}
function gBox(w,h,d){let k=['box',w,h,d].join('/');if(!geocache.has(k))geocache.set(k,new THREE.BoxGeometry(w,h,d));return geocache.get(k)}
export function mesh(parent,g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){let a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);a.castShadow=true;a.receiveShadow=true;parent.add(a);return a}
export function box(parent,w,h,d,m,x=0,y=0,z=0,ry=0){return mesh(parent,gBox(w,h,d),m,x,y,z,0,ry,0)}
export function cyl(parent,r1,r2,h,m,x=0,y=0,z=0,rx=0,rz=0,n=20){let k=['cy',r1,r2,h,n].join('/');if(!geocache.has(k))geocache.set(k,new THREE.CylinderGeometry(r1,r2,h,n));return mesh(parent,geocache.get(k),m,x,y,z,rx,0,rz)}
export function sphere(parent,r,m,x,y,z,sx=1,sy=1,sz=1){let k='sp/'+r;if(!geocache.has(k))geocache.set(k,new THREE.SphereGeometry(r,12,8));let m0=mesh(parent,geocache.get(k),m,x,y,z);m0.scale.set(sx,sy,sz);return m0}
export function roundBoxGeometry(w,h,d,r=.10){
 let key=['round',w,h,d,r].join('/');if(geocache.has(key))return geocache.get(key);
 const a=w/2-r,b=d/2-r,s=new THREE.Shape();s.moveTo(-a,-b-r);s.lineTo(a,-b-r);s.quadraticCurveTo(a+r,-b-r,a+r,-b);s.lineTo(a+r,b);s.quadraticCurveTo(a+r,b+r,a,b+r);s.lineTo(-a,b+r);s.quadraticCurveTo(-a-r,b+r,-a-r,b);s.lineTo(-a-r,-b);s.quadraticCurveTo(-a-r,-b-r,-a,-b-r);
 const bevel=Math.min(h*.18,r*.55),g=new THREE.ExtrudeGeometry(s,{depth:h-bevel*2,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:4});
 g.rotateX(-Math.PI/2);g.translate(0,-(h-bevel*2)/2,0);g.computeVertexNormals();geocache.set(key,g);return g;
}
export function roundBox(parent,w,h,d,r,m,x=0,y=0,z=0){return mesh(parent,roundBoxGeometry(w,h,d,r),m,x,y,z)}
export function line3(parent,points,r,m){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');return mesh(parent,new THREE.TubeGeometry(curve,Math.max(3,points.length*4),r,6,false),m)}
export function line(parent,a,b,r,m){let v1=new THREE.Vector3(...a),v2=new THREE.Vector3(...b),v=v2.clone().sub(v1),c=cyl(parent,r,r,v.length(),m);c.position.copy(v1).addScaledVector(v,.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return c}
function loft(rings,segments=12){const p=[],idx=[];for(const [z,y,w,h] of rings){for(let j=0;j<segments;j++){let t=Math.PI*2*j/segments;p.push(Math.sin(t)*w,y+Math.cos(t)*h,z)}}for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){let a=i*segments+j,b=i*segments+(j+1)%segments;idx.push(a,a+segments,b,b,a+segments,b+segments)}idx.push(...Array.from({length:segments-2},(_,i)=>[0,i+2,i+1]).flat());let b=(rings.length-1)*segments;idx.push(...Array.from({length:segments-2},(_,i)=>[b,b+i+1,b+i+2]).flat());let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g}
const carbody=loft([[-.59,.23,.22,.11],[-.50,.24,.37,.17],[-.28,.25,.405,.21],[.32,.25,.4,.21],[.52,.23,.34,.15],[.59,.23,.20,.10]],16);
const cab=loft([[-.29,.43,.30,.022],[-.18,.49,.30,.125],[.21,.49,.30,.125],[.36,.42,.29,.02]],12);
const roof=loft([[-.15,.59,.22,.014],[-.09,.61,.255,.035],[.15,.61,.255,.035],[.21,.59,.22,.014]],12);
function trianglePanel(parent,pts,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));g.setIndex(pts.length===4?[0,1,2,0,2,3]:[0,1,2]);g.computeVertexNormals();return mesh(parent,g,m);}
const glassSide=mat(0x23434d,.22,.32,{side:THREE.DoubleSide,clearcoat:.8});
const bodytrims=mat(0xf8f2d6,.43,.35);
const chromeDark=mat(0x536064,.32,.6);
export function carModel(color,length=1){
 const g=new THREE.Group(),m=paint(color);
 const body=mesh(g,carbody,m);body.material.side=THREE.DoubleSide;
 mesh(g,cab,glass);mesh(g,roof,m);
 // windshield rim, side pillars and bright trim
 for(const sign of [-1,1]){
  const sx=sign*.30;
  line(g,[sx,.434,-.29],[sign*.227,.592,-.15],.024,m);
  line(g,[sx,.435,.35],[sign*.227,.592,.213],.024,m);
  line(g,[sx,.438,.03],[sign*.264,.611,.03],.020,m);
  line(g,[sign*.355,.425,-.286],[sign*.354,.425,.354],.011,metal);
  line(g,[sign*.39,.27,-.28],[sign*.399,.255,.31],.011,bodytrims);
  roundBox(g,.038,.025,.11,.015,metal,sign*.402,.335,.064);
  roundBox(g,.102,.035,.075,.025,m,sign*.383,.433,-.205);
 }
 for(const zz of [-.365,.355])for(const x of [-.345,.345]){
  cyl(g,.153,.153,.099,rubber,x,.153,zz,0,Math.PI/2,24);
  let side=Math.sign(x);
  cyl(g,.108,.108,.012,chromeDark,x+side*.053,.153,zz,0,Math.PI/2,16);
  cyl(g,.087,.087,.012,metal,x+side*.061,.153,zz,0,Math.PI/2,16);
  cyl(g,.038,.038,.018,chromeDark,x+side*.071,.153,zz,0,Math.PI/2,12);
 }
 const lamp=mat(0xfff5d2,.22,.18,{emissive:0xffce68,emissiveIntensity:.13}),redLamp=mat(0xb91416,.20,.05,{emissive:0x9b1609,emissiveIntensity:.08});
 roundBox(g,.59,.073,.065,.016,metal,0,.155,-.575);roundBox(g,.58,.073,.065,.016,metal,0,.158,.575);
 box(g,.33,.057,.020,chromeDark,0,.245,-.593);for(let i=-3;i<=3;i++)box(g,.012,.046,.026,metal,i*.045,.245,-.605);
 for(let side of [-1,1]){
  let x=side*.218;cyl(g,.072,.072,.036,metal,x,.29,-.535,Math.PI/2);cyl(g,.057,.057,.040,lamp,x,.29,-.559,Math.PI/2);
  roundBox(g,.11,.072,.026,.016,redLamp,x,.26,.56);
 }
 box(g,.18,.075,.016,ivory,0,.244,.596);box(g,.125,.023,.019,chromeDark,0,.245,.604);
 // refined panel grooves follow the body
 line(g,[-.22,.408,-.34],[.22,.408,-.34],.007,chromeDark);
 line(g,[-.23,.408,.38],[.23,.408,.38],.007,chromeDark);
 if(length>1)g.scale.z=1+(length-1)*.92;
 return g;
}
const rubberPost=mat(0x34363a,.86),deck=mat(0x595b58,.83),stripe=mat(0xfff3d9,.74),rope=mat(0xb58a53,.93),red=mat(0xc64431,.45);
function boatHull(){
 const key='hull';if(geocache.has(key))return geocache.get(key);
 // hull rings, rectangular open transom and broad rounded Mediterranean bow
 const rings=[
 [-2.46,.16,.48,.23],[-2.2,.25,1.08,.38],[-1.53,.265,1.38,.54],
 [-.6,.24,1.43,.57],[1.54,.19,1.38,.51],[2.12,.17,1.23,.46],[2.34,.16,1.15,.42]
 ];const g=loft(rings,20);geocache.set(key,g);return g;
}
export function ferryModel(color,capacity=4){
 const root=new THREE.Group(),hull=new THREE.Group();root.add(hull);
 let body=paint(color),dark=mat(0x274450,.57);
 mesh(hull,boatHull(),body,0,-.045,0).scale.y=.69;
 // open, slightly raised loading deck
 roundBox(hull,2.52,.16,4.35,.17,ivory,0,DECK-.09,.02);
 roundBox(hull,2.26,.045,3.03,.035,deck,0,DECK,.71);
 roundBox(hull,2.54,.12,.43,.035,ivory,0,DECK-.035,2.24);
 for(let s of [-1,1]){
  roundBox(hull,.135,.38,3.55,.09,ivory,s*1.275,DECK+.16,.04);
  line(hull,[s*1.34,.98,-1.7],[s*1.34,.98,2.00],.023,metal);
  for(let z=-1.52;z<=1.94;z+=.52)cyl(hull,.025,.025,.23,metal,s*1.327,.86,z);
  line(hull,[s*1.394,.31,-1.42],[s*1.394,.31,1.7],.07,dark);
  for(const z of [-1.25,.25,1.63]){
   let f=mesh(hull,new THREE.TorusGeometry(.164,.052,6,16),rubberPost,s*1.418,.52,z,0,Math.PI/2);
   line(hull,[s*1.31,.92,z],[s*1.418,.68,z],.016,rope);
  }
  roundBox(hull,.14,.16,.52,.06,body,s*1.22,DECK+.03,1.99);
 }
 // bridge forward of deck; wrap-around wheelhouse glazing and handrails
 roundBox(hull,2.35,.50,1.03,.15,ivory,0,DECK+.25,-1.49);
 roundBox(hull,2.23,.50,.92,.16,ivory,0,DECK+.70,-1.57);
 roundBox(hull,2.23,.34,.867,.13,glass,0,DECK+.78,-1.55);
 roundBox(hull,2.36,.105,1.04,.10,body,0,DECK+.99,-1.55);
 for(let x of [-.80,-.40,0,.40,.80]){
  roundBox(hull,.332,.265,.045,.045,mat(0x375369,.20,.25,{clearcoat:.65}),x,DECK+.75,-1.069);
  box(hull,.055,.184,.014,mat(0x72959b,.30,.15),x-.083,DECK+.764,-1.037)
 }
 for(let sign of [-1,1]){for(let zz of [-1.77,-1.36])roundBox(hull,.042,.25,.28,.036,glass,sign*1.134,DECK+.75,zz);roundBox(hull,.055,.15,3.54,.035,body,sign*1.358,DECK+.044,.06)}
 
 for(let s of [-1,1]){
  for(let z of [-1.8,-1.49,-1.26])box(hull,.020,.31,.035,ivory,s*1.116,DECK+.77,z);
  // life buoy with white quadrant stripes
  let ring=mesh(hull,new THREE.TorusGeometry(.136,.05,8,24),red,s*.91,DECK+.35,-.955);
  for(let i=0;i<4;i++){let t=(i+.5)*Math.PI/2;let b=box(hull,.078,.073,.075,ivory,s*.91+Math.cos(t)*.136,DECK+.35+Math.sin(t)*.136,-.905);b.rotation.z=t}
  cyl(hull,.064,.08,.23,body,s*.76,DECK+1.12,-1.72);
 }
 cyl(hull,.025,.028,.85,metal,0,DECK+1.40,-1.58);
 line(hull,[-.36,DECK+1.42,-1.56],[.36,DECK+1.42,-1.56],.024,metal);
 box(hull,.34,.028,.10,ivory,0,DECK+1.49,-1.55);
 // colored fluttering pennant
 trianglePanel(hull,[[0,DECK+1.72,-1.56],[.31,DECK+1.68,-1.48],[0,DECK+1.54,-1.56]],body);
 let ramp=new THREE.Group();hull.add(ramp);ramp.position.set(0,DECK+.045,2.25);
 const rampLen=1.18;
 roundBox(ramp,1.90,.095,rampLen,.06,body,0,-.045,rampLen/2);
 roundBox(ramp,1.74,.026,rampLen-.13,.055,body,0,.015,rampLen/2);
 for(let i=0;i<10;i++)box(ramp,1.68,.012,.013,metal,0,.037,.13+i*.112);
 for(let sign of [-1,1]){
  box(ramp,.11,.085,1.17,ivory,sign*.927,.015,.59);
  for(let i=0;i<5;i++){let a=box(ramp,.10,.013,.08,red,sign*.927,.062,.1+i*.22);a.rotation.y=.23}
 }
 for(const z of [.34,.72]){line(ramp,[-.23,.068,z+.10],[0,.068,z-.08],.045,ivory);line(ramp,[0,.068,z-.08],[.23,.068,z+.10],.045,ivory)}
 // explicit parking bays on deck, white corner paint with cheek gaps
 const cols=2,rows=Math.ceil(capacity/cols),slotZ=rows<=2?[.07,1.33]:[-.12,.78,1.67],slotCenters=[];
 for(let i=0;i<capacity;i++){
  const x=i%2===0?-.56:.56,z=slotZ[Math.floor(i/cols)]??1.97;slotCenters.push(new THREE.Vector3(x,DECK+.03,z));
  // Boat parking adapted to capacity: 3 rows require compact cars.
  let d=rows<=2?1.06:.83;
  deckOutline(hull,x,z,.88,d,DECK+.026,.025,stripe);
 }
 hull.userData.ramp=ramp;root.userData.hull=hull;root.userData.ramp=ramp;root.userData.slots=slotCenters;root.userData.capacity=capacity;
 return root;
}
export function deckOutline(parent,x,z,w,d,y=.015,t=.03,m=stripe,full=true){
 const gap=full?0:.20;let g=new THREE.Group();parent.add(g);
 for(let s of [-1,1]){box(g,w-gap,.012,t,m,x,y,z+s*d/2).castShadow=false;box(g,t,.012,d-gap,m,x+s*w/2,y,z).castShadow=false}return g
}
export function arrow(parent,x,z,y,direction='N',scale=1,m=mat(0xf6e9d4,.80)){
 const shape=new THREE.Shape();shape.moveTo(-.06,.22);shape.lineTo(.06,.22);shape.lineTo(.06,-.01);shape.lineTo(.17,-.01);shape.lineTo(0,-.22);shape.lineTo(-.17,-.01);shape.lineTo(-.06,-.01);shape.closePath();
 const geom=new THREE.ShapeGeometry(shape);geom.rotateX(Math.PI/2);
 const a=mesh(parent,geom,m,x,y,z);a.material.side=THREE.DoubleSide;a.castShadow=false;a.receiveShadow=true;a.rotation.y={N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2}[direction]||0;a.scale.setScalar(scale);return a;
}
export function rock(parent,x,z,scale=1){
 let g=new THREE.Group();parent.add(g);g.position.set(x,.03,z);let m=mat(0x978d7f,.98);const geo=new THREE.IcosahedronGeometry(.47,0);
 mesh(g,geo,m,-.1,.20,0,.3,.2,.3).scale.set(1,1,.85);
 mesh(g,geo,mat(0xaca295,.98),.22,.13,.15,-.6,.3,.2).scale.set(.80,.7,.75);
 g.scale.setScalar(scale);return g
}
export function rng(seed=1){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
/** Merge nonmoving geometry by shared material so handcrafted trim remains cheap. */
export function compress(parent){parent.updateMatrixWorld(true);let buckets=new Map(),inv=parent.matrixWorld.clone().invert();parent.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||o.isInstancedMesh)return;let k=o.material.uuid+':'+o.castShadow+':'+o.receiveShadow,entry=buckets.get(k)||{material:o.material,cast:o.castShadow,receive:o.receiveShadow,objs:[]};let geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geom.applyMatrix4(inv.clone().multiply(o.matrixWorld));let pos=geom.getAttribute('position'),normal=geom.getAttribute('normal'),uv=geom.getAttribute('uv');const clean=new THREE.BufferGeometry();clean.setAttribute('position',pos.clone());if(normal)clean.setAttribute('normal',normal.clone());else clean.computeVertexNormals();if(uv)clean.setAttribute('uv',uv.clone());else clean.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.count*2),2));entry.objs.push(clean);buckets.set(k,entry);geom.dispose()});while(parent.children.length)parent.remove(parent.children[0]);for(const e of buckets.values()){let g=mergeGeometries(e.objs,false);if(g){let a=mesh(parent,g,e.material);a.castShadow=e.cast;a.receiveShadow=e.receive}for(let t of e.objs)t.dispose()}return parent;}

/** Painted toy bodies have just three physically distinct surface families.
 * Bake individual pigment colors into vertices instead of issuing a draw
 * call for each small lamp, bumper, pane, pillar or tyre. */
const surfaceFamilies=[
 new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.36,metalness:.12,clearcoat:.6,clearcoatRoughness:.20,side:THREE.DoubleSide}),
 new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.30,metalness:.66,side:THREE.DoubleSide}),
 new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.75,metalness:.025,side:THREE.DoubleSide})
];
export function compressPalette(parent){
 parent.updateMatrixWorld(true);const inv=parent.matrixWorld.clone().invert(),buckets=[[],[],[]];
 parent.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;let m=o.material,k=m.metalness>=.42?1:m.roughness>=.47?2:0,src=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),g=new THREE.BufferGeometry();src.applyMatrix4(inv.clone().multiply(o.matrixWorld));
 let pos=src.getAttribute('position'),norm=src.getAttribute('normal'),col=new Float32Array(pos.count*3),c=m.color||new THREE.Color(0xffffff);for(let i=0;i<col.length;i+=3){col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}g.setAttribute('position',pos.clone());if(norm)g.setAttribute('normal',norm.clone());else g.computeVertexNormals();g.setAttribute('color',new THREE.BufferAttribute(col,3));buckets[k].push(g);src.dispose()});
 parent.clear();buckets.forEach((items,i)=>{if(items.length){let g=mergeGeometries(items,false),a=mesh(parent,g,surfaceFamilies[i]);a.castShadow=false;for(let t of items)t.dispose()}});return parent
}
