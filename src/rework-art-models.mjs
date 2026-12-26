import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const PI=Math.PI, TAU=2*PI;
export const shades={red:0xea3638,blue:0x177adf,yellow:0xffbe24,green:0x65b73c,purple:0x9d58ba,orange:0xf16e27,teal:0x23acab,coral:0xef6548,ivory:0xfff0cc};
export const tint=c=>shades[c]??c??0x879a9d;
const mats=new Map();
export function mat(color,kind='matte'){
 const key=color+'_'+kind;if(mats.has(key))return mats.get(key);
 const [roughness,metalness]=({matte:[.83,.01],gloss:[.23,.26],steel:[.30,.64],glass:[.16,.42],rubber:[.88,.0]})[kind]||[.8,.0];
 const m=new T.MeshStandardMaterial({color,roughness,metalness});m.userData.kind=kind;mats.set(key,m);return m
}
const geomCache=new Map();const cg=(k,fn)=>{if(!geomCache.has(k))geomCache.set(k,fn());return geomCache.get(k)};
export function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
export function box(p,x,y,z,w,h,d,m,rad=0){let g=cg([w,h,d,rad].join('/'),()=>rad?new RoundedBoxGeometry(w,h,d,1,Math.min(rad,w*.48,h*.48,d*.48)):new T.BoxGeometry(w,h,d));return mesh(p,g,m,x,y,z)}
export function cyl(p,x,y,z,r0,r1,h,m,n=12){return mesh(p,cg(['cy',r0,r1,h,n].join('/'),()=>new T.CylinderGeometry(r0,r1,h,n)),m,x,y,z)}
export function sphere(p,x,y,z,w,h,d,m){let o=mesh(p,cg('s',()=>new T.SphereGeometry(1,11,7)),m,x,y,z);o.scale.set(w,h,d);return o}
export function rod(p,a,b,r,m,n=8){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),C=A.clone().lerp(B,.5),o=cyl(p,C.x,C.y,C.z,r,r,v.length(),m,n);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
export function hoop(p,x,y,z,r,tube,m){return mesh(p,cg(['tor',r,tube].join('/'),()=>new T.TorusGeometry(r,tube,6,24)),m,x,y,z)}
export function batch(group){group.updateWorldMatrix(true,true);const inv=group.matrixWorld.clone().invert(),by=new Map();group.traverse(o=>{if(!o.isMesh||!o.material?.color)return;let k=o.material.userData.kind||'matte';if(!by.has(k))by.set(k,[]);let src=o.geometry,geo=src.index?src.toNonIndexed():src.clone();geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));for(let key of Object.keys(geo.attributes))if(!['position','normal'].includes(key))geo.deleteAttribute(key);if(!geo.attributes.normal)geo.computeVertexNormals();let col=o.material.color,arr=new Float32Array(geo.attributes.position.count*3);for(let i=0;i<arr.length;i+=3){arr[i]=col.r;arr[i+1]=col.g;arr[i+2]=col.b}geo.setAttribute('color',new T.BufferAttribute(arr,3));by.get(k).push(geo)});const out=new T.Group();for(let [k,gs] of by){let g=mergeGeometries(gs,false),m=mat(0xffffff,k).clone();m.vertexColors=true;out.add(new T.Mesh(g,m));gs.forEach(x=>x.dispose())}return out}
export function seed(v){return()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296)}
/* Continuous transverse sections; the paint shoulder, cabin crown and hood are
   shaped separately, not assembled from boxy placeholder car bodies. */
function loft(parent,sections,material){let pos=[],idx=[];for(let s of sections){let [z,w,b,t]=s;const r=t-b;for(let [u,h] of [[-.83,0],[-1,.22],[-1,.65],[-.89,.9],[-.55,.985],[0,1],[.55,.985],[.89,.9],[1,.65],[1,.22],[.83,0],[0,0]])pos.push(u*w,b+h*r,z)}
 const N=12;for(let j=0;j<sections.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;idx.push(a,b,a+N,b,b+N,a+N)}for(let i=1;i<N-1;i++){idx.push(0,i+1,i);let a=(sections.length-1)*N;idx.push(a,a+i,a+i+1)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals(); // ensure outward winding
 if(g.attributes.normal.getY(5)<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals()}
 return mesh(parent,g,material)}
const cacheCar=new Map(),cacheBoat=new Map(),cachedRamps=new Map();
export function car(color,variant=0){let key=color+':'+variant;if(cacheCar.has(key))return cacheCar.get(key).clone(true);const g=new T.Group(),paint=mat(tint(color),'gloss'),dark=mat(0x10232c,'glass'),frame=mat(0xc5c4ac,'steel'),tire=mat(0x263336,'rubber'),tail=mat(0xbe211f,'gloss'),cream=mat(0xffecc0,'gloss'),black=mat(0x293637),spec=mat(0x9bd5de,'glass'),rim=mat(0xe4dec6,'steel');
 loft(g,[[-.83,.31,.16,.29],[-.78,.41,.13,.36],[-.60,.45,.13,.405],[-.33,.458,.16,.43],[.37,.455,.14,.425],[.62,.443,.14,.39],[.78,.365,.15,.37],[.79,.30,.18,.31]],paint);
 loft(g,[[-.39,.355,.39,.419],[-.28,.372,.393,.539],[-.14,.36,.404,.601],[.23,.354,.402,.609],[.38,.359,.397,.553],[.48,.35,.393,.431]],dark);
 loft(g,[[-.19,.210,.560,.595],[-.143,.271,.566,.625],[-.060,.301,.574,.648],[.101,.306,.574,.654],[.198,.287,.569,.631],[.293,.21,.56,.589]],paint);
 // B-pillar and quarterlight frames.
 for(const s of [-1,1]){rod(g,[s*.366,.409,.059],[s*.322,.582,.058],.016,paint);rod(g,[s*.356,.408,-.31],[s*.31,.571,-.163],.015,frame);rod(g,[s*.36,.408,.416],[s*.309,.568,.257],.015,frame);rod(g,[s*.40,.40,-.4],[s*.401,.399,.53],.012,frame);box(g,s*.442,.36,.141,.02,.031,.084,rim,.008);box(g,s*.434,.433,-.23,.105,.05,.077,paint,.017);
 for(const z of [-.50,.50]){let t=cyl(g,s*.416,.164,z,.169,.169,.121,tire,24);t.rotation.z=PI/2;let d=cyl(g,s*.477,.165,z,.099,.100,.017,rim,20);d.rotation.z=PI/2;let d2=cyl(g,s*.489,.165,z,.054,.072,.020,mat(0x798580,'steel'),16);d2.rotation.z=PI/2}}
 box(g,0,.2,-.802,.73,.079,.084,frame,.024);box(g,0,.225,.788,.695,.062,.060,frame,.02);box(g,0,.289,-.801,.238,.076,.026,black,.012);
 for(let i=0;i<4;i++)box(g,0,.265+i*.014,-.819,.196,.006,.013,frame);
 for(let s of [-1,1]){sphere(g,s*.288,.328,-.754,.080,.067,.039,frame);sphere(g,s*.287,.335,-.779,.058,.051,.030,cream);sphere(g,s*.32,.316,.755,.046,.069,.033,tail);box(g,s*.447,.221,0,.014,.032,.682,frame,.007)}
 // Pale sky streak in the front screen, curved hood spine and license.
 rod(g,[-.243,.525,.388],[-.029,.549,.359],.011,spec);rod(g,[.043,.540,.372],[.177,.550,.357],.005,frame);rod(g,[-.246,.531,-.278],[.149,.551,-.247],.009,spec);box(g,0,.252,.808,.133,.049,.015,cream,.008);rod(g,[0,.384,-.684],[0,.422,-.411],.009,frame);
 if(variant%3===2){for(let s of [-1,1])rod(g,[s*.22,.625,-.12],[s*.22,.626,.25],.01,rim)}
 const o=batch(g);cacheCar.set(key,o);return o.clone(true)}
const navWhite=mat(0xfaf1d9),navIvory=mat(0xe5dfcf),chrome=mat(0x9fa7a1,'steel'),ink=mat(0x163546,'glass'),rub=mat(0x26373e,'rubber'),navy=mat(0x163d50),volvo=mat(0xec603e,'gloss');
export const shipDeck=.55;
export function ferry(color){let key=String(color||'ivory');if(cacheBoat.has(key))return cacheBoat.get(key).clone(true);let g=new T.Group(),P=mat(tint(color||'ivory'),'gloss');
 // z− bow, z+ vehicle gate. Hull tapers to a rounded spoon nose.
 loft(g,[[-3.20,.045,-.12,.42],[-3.04,.52,-.23,.51],[-2.71,.89,-.30,.55],[-2.32,1.19,-.30,.53],[-1.73,1.35,-.32,.52],[.88,1.34,-.32,.52],[1.64,1.31,-.29,.52],[2.10,1.20,-.20,.54]],P);
 box(g,0,.513,.20,2.39,.066,3.83,mat(0x536063),.08);
 // The bow's continuous rounded sheer and coloured boot stripe frame the bridge.
 for(let s of [-1,1]){const edge=[[-3.11,.22],[-2.96,.55],[-2.73,.80],[-2.44,1.06],[-2.15,1.21],[-1.72,1.28],[1.12,1.27],[1.72,1.23],[2.07,1.16]];for(let i=1;i<edge.length;i++){let [z0,w0]=edge[i-1],[z1,w1]=edge[i];rod(g,[s*w0,.62,z0],[s*w1,.62,z1],.063,navWhite,9);rod(g,[s*(w0+.022),.41,z0],[s*(w1+.022),.41,z1],.051,P,7);rod(g,[s*w0,.78,z0],[s*w1,.78,z1],.018,chrome,7)}for(let i=1;i<6;i++)rod(g,[s*edge[i][1],.62,edge[i][0]],[s*edge[i][1],.78,edge[i][0]],.016,chrome)}
 
 for(let s of [-1,1]){box(g,s*1.235,.71,0,.127,.372,4.07,navWhite,.043);box(g,s*1.245,.931,-.014,.14,.085,4.08,chrome,.03);
 for(let j=0;j<5;j++){let z=-1.52+j*.82;let ring=hoop(g,s*1.325,.43,z,.122,.039,rub);ring.rotation.y=PI/2;rod(g,[s*1.31,.88,z-.03],[s*1.33,.55,z],.014,chrome)}
 for(let j=0;j<8;j++){let z=-1.7+j*.49;rod(g,[s*1.272,.97,z],[s*1.272,1.096,z],.015,chrome)}rod(g,[s*1.272,1.094,-1.7],[s*1.272,1.094,1.73],.017,navWhite)}
 // The small flared wheelhouse sits back from the open vehicle well.
 loft(g,[[-2.62,.54,.51,.95],[-2.43,.95,.51,1.05],[-1.79,1.17,.52,1.07],[-1.26,1.12,.52,1.04],[-1.18,.99,.52,1.03]],navIvory);
 loft(g,[[-2.44,.55,1.04,1.47],[-2.30,.83,1.00,1.56],[-1.80,1.02,1.0,1.61],[-1.44,.91,1.03,1.56],[-1.35,.72,1.04,1.48]],navWhite);
 // Tilted dark sea-glass windscreen with ivory mullions; individually framed.
 // Raked windshield breaks the roof silhouette and catches the daylight.
 for(let j=0;j<5;j++){let cx=(j-2)*.32;let pane=box(g,cx,1.321,-1.18-Math.abs(j-2)*.017,.279,.466,.044,ink,.037);pane.rotation.x=-.58;let gleam=box(g,cx-.038,1.401,-1.19-Math.abs(j-2)*.017,.155,.037,.026,mat(0x86afb1,'glass'),.01);gleam.rotation.x=-.53;rod(g,[cx-.159,1.10,-1.046-Math.abs(j-2)*.014],[cx-.159,1.546,-1.34-Math.abs(j-2)*.011],.020,chrome);}
 rod(g,[-.82,1.098,-1.07],[.83,1.098,-1.07],.029,navWhite);
 for(let s of [-1,1]){for(let j=0;j<3;j++)box(g,s*(.933-Math.abs(j-1)*.067),1.363,-1.60-j*.226,.048,.207,.166,ink,.041);
 let life=hoop(g,s*.82,.891,-1.163,.126,.041,volvo);for(let i=0;i<4;i++){let a=i*PI/2;box(g,s*.825+Math.cos(a)*.126,.891+Math.sin(a)*.126,-1.149,.057,.062,.060,navWhite,.015)}}
 loft(g,[[-2.54,.56,1.548,1.62],[-2.36,.91,1.556,1.637],[-1.78,1.075,1.558,1.642],[-1.42,.97,1.55,1.637],[-1.30,.76,1.54,1.61]],navWhite);
 box(g,0,1.655,-1.89,.88,.036,.47,navWhite,.091);box(g,0,1.68,-1.93,.40,.044,.25,chrome,.03);for(let s of [-1,1]){box(g,s*.88,1.06,-1.52,.11,.08,.51,P,.03);sphere(g,s*1.03,1.55,-1.57,.049,.048,.049,s>0?mat(0x56b078):volvo);}
 cyl(g,0,2.14,-2.14,.024,.044,.85,navWhite);rod(g,[-.35,2.33,-2.14],[.35,2.33,-2.14],.022,navWhite);rod(g,[-.20,2.47,-2.14],[.20,2.47,-2.14],.014,chrome);sphere(g,0,2.571,-2.14,.037,.039,.037,volvo);
 const flag=new T.Shape();flag.moveTo(0,0);flag.lineTo(.32,-.05);flag.lineTo(.30,-.20);flag.lineTo(0,-.139);flag.closePath();let flagM=mat(0xdc5533);flagM.side=T.DoubleSide;mesh(g,new T.ShapeGeometry(flag),flagM,.021,2.445,-2.14);
 // The upper bow bridge is a naval wheelhouse, not a colored box.
 for(let side of [-1,1]){for(let i=0;i<3;i++){let x=side*(.35+i*.27);rod(g,[x,1.62,-2.36],[x,1.75,-2.32],.013,chrome)}rod(g,[side*.19,1.75,-2.32],[side*1.04,1.75,-2.32],.014,navWhite);
 box(g,side*1.13,.99,.43,.042,.024,2.4,P);for(let z of [-1.47,-.74,.35,1.34]){let tire=hoop(g,side*1.302,.48,z,.123,.039,rub);tire.rotation.y=PI/2;}}
 box(g,0,1.708,-1.97,.64,.045,.36,navWhite,.03);
 for(let i=0;i<7;i++)box(g,-.21+i*.07,1.745,-1.96,.03,.021,.194,navy);
 let o=batch(g);cacheBoat.set(key,o);return o.clone(true)}
export function shipRamp(color){if(cachedRamps.has(color))return cachedRamps.get(color).clone(true);let g=new T.Group(),P=mat(tint(color||'ivory'));box(g,0,0,.46,2.21,.064,.94,P,.039);
 for(let i=0;i<12;i++)box(g,0,.036,.059+i*.075,2.12,.014,.019,mat(0xb4b3a5,'steel'));
 for(let s of [-1,1]){let a=box(g,s*.157,.052,.48,.063,.013,.37,navWhite);a.rotation.y=s*.78;box(g,s*1.081,.065,.47,.045,.099,.91,navWhite)}
 let o=batch(g);cachedRamps.set(color,o);return o.clone(true)}
