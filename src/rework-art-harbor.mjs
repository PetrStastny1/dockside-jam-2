import * as T from 'three';
import {PI,TAU,seed,mat,mesh,box,cyl,sphere,rod,hoop,batch} from './rework-art-models.mjs';
function newTex(canvas){const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function cv(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function gravel(ctx,w,h,ss,base,stone=false){let img=ctx.createImageData(w,h),a=img.data;let rand=seed(ss),noise=new Float32Array(33*33);for(let i=0;i<noise.length;i++)noise[i]=rand()*24-12;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let gx=x*32/w,gy=y*32/h,ix=Math.floor(gx),iy=Math.floor(gy),u=gx-ix,v=gy-iy;let n=(noise[iy*33+ix]*(1-u)+noise[iy*33+ix+1]*u)*(1-v)+(noise[(iy+1)*33+ix]*(1-u)+noise[(iy+1)*33+ix+1]*u)*v;let s=2*Math.sin(x*.021+y*.009)+Math.cos(y*.010-x*.024)+n*.44+(rand()-.5)*(stone?20:27)+(rand()>.976?23:0);let i=(y*w+x)*4;a[i]=base[0]+s;a[i+1]=base[1]+s;a[i+2]=base[2]+s;a[i+3]=255}ctx.putImageData(img,0,0)}
export function roadSkin(w,h){const [c,g]=cv(768,768),r=seed(438+w*123+h);gravel(g,768,768,173,[115,103,92]);
 // Bleached salt stains, patches, worn tire arcs and paint chips.
 for(let i=0;i<18;i++){let x=r()*768,y=r()*768,rd=23+r()*63;let gr=g.createRadialGradient(x,y,0,x,y,rd);gr.addColorStop(0,'rgba(188,163,126,.13)');gr.addColorStop(1,'rgba(170,140,110,0)');g.fillStyle=gr;g.fillRect(x-rd,y-rd,rd*2,rd*2)}
 for(let i=0;i<12;i++){let x=r()*768,y=r()*768,z=70+r()*140;g.strokeStyle='rgba(54,47,45,.11)';g.lineWidth=2+r()*2;for(let p of [0,5]){g.beginPath();g.ellipse(x,y,z+p,z*.73+p,r()*1.1,0,1.3+r()*1.4);g.stroke()}}
 let cw=768/w,ch=768/h;g.lineWidth=4;g.strokeStyle='rgba(252,237,204,.76)';g.lineJoin='round';
 // Painted quay lanes fade at the aisle openings, instead of a graph of crosses.
 g.lineWidth=4.1;g.strokeRect(8,8,752,752);
 for(let i=1;i<w;i++)for(let j=0;j<h;j++){let x=i*cw,y=j*ch;g.beginPath();g.moveTo(x,y+ch*.15);g.lineTo(x,y+ch*.84);g.stroke()}
 for(let j=1;j<h;j++)for(let i=0;i<w;i++){let x=i*cw,y=j*ch;g.beginPath();g.moveTo(x+cw*.085,y);g.lineTo(x+cw*.92,y);g.stroke()}
 for(let i=0;i<12000;i++){let x=r()*768,y=r()*768;g.fillStyle=r()<.5?'rgba(130,113,93,.48)':'rgba(98,89,80,.34)';g.fillRect(x,y,1+r()*2,.8+r()*2)}return newTex(c)}
export function stoneTex(){const [c,g]=cv(512,512),r=seed(12345);gravel(g,512,512,713,[196,165,129],true);const row=512/9;
 for(let j=0;j<9;j++){let off=(j%2)*48-90;for(let i=-1;i<8;i++){let x=i*102.4+off,y=j*row,ww=102.4,hh=row;g.fillStyle='rgba('+ (r()<.4?'116,93,76':'255,235,194')+','+(.11+r()*.31)+')';g.beginPath();g.roundRect(x+2,y+2,ww-4,hh-4,3+r()*4);g.fill();g.strokeStyle='rgba(113,94,77,.53)';g.lineWidth=2.4;g.stroke();g.strokeStyle='rgba(255,244,203,.65)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+4,y+hh-6);g.lineTo(x+3,y+7);g.lineTo(x+7,y+3);g.lineTo(x+ww-7,y+3);g.stroke();for(let k=0;k<8;k++){let a=x+r()*ww,b=y+r()*hh;g.fillStyle='rgba(111,95,71,.16)';g.beginPath();g.ellipse(a,b,r()*3+.6,r()*2+.4,r()*PI,0,TAU);g.fill()}}}
 const tex=newTex(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex}
export function decal(parent,x,y,z,w,d,material){let p=mesh(parent,new T.PlaneGeometry(w,d),material,x,y,z);p.rotation.x=-PI/2;return p}
export function shadowMat(){let [c,g]=cv(64,64),gr=g.createRadialGradient(31,31,3,32,32,31);gr.addColorStop(0,'rgba(21,29,31,.63)');gr.addColorStop(.47,'rgba(29,36,35,.48)');gr.addColorStop(1,'rgba(29,36,35,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
 return new T.MeshBasicMaterial({map:newTex(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})}
// A seamless directional ocean tile is baked once on CPU. The fragment program
// only needs two bilinear samples to advect capillary waves; no per-pixel noise.
let waterTile;
function bakedOcean(){
 if(waterTile)return waterTile;let [c,g]=cv(448,448),N=c.width,arr=g.createImageData(N,N),r=seed(711),h=new Float32Array(N*N);
 const oct=(k)=>{let a=new Float32Array(k*k);for(let i=0;i<a.length;i++)a[i]=r();return (x,y)=>{x=((x%1)+1)%1*k;y=((y%1)+1)%1*k;let ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);return (a[iy*k+ix]*(1-u)+a[iy*k+(ix+1)%k]*u)*(1-v)+(a[((iy+1)%k)*k+ix]*(1-u)+a[((iy+1)%k)*k+(ix+1)%k]*u)*v}};
 const n2=oct(6),n3=oct(14),n4=oct(33),n6=oct(82),ph=r()*TAU;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let xx=x/N,yy=y/N,p=n2(xx,yy),q=n3(xx,yy),f=n4(xx,yy);h[y*N+x]=.39*Math.sin(TAU*(xx*2+yy*6+p*.97+q*.4))+.218*Math.sin(TAU*(yy*12-xx*4+q*.89+f*.42))+.124*Math.sin(TAU*(yy*22+xx*5+p*1.6+f*.98))+.072*Math.sin(TAU*(yy*33-xx*3+f*.98+q*2.7))+.041*Math.sin(TAU*(yy*54+xx*16+n6(xx,yy)*.63+f*1.2))+f*.22}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=y*N+x,xx=x/N,yy=y/N,v=h[i],dx=h[y*N+(x+1)%N]-v,dy=h[((y+1)%N)*N+x]-v,patch=n2(xx,yy)*.5+n3(xx,yy)*.5,slope=(-dy*5.0+dx*3.1),sun=Math.pow(Math.max(0,Math.min(1,(slope-.41)*2.22)),3)*(0.17+.77*patch)*(.74+.26*r()),curl=Math.max(0,v-.58)*n4(xx,yy)*.32,k=arr.data;
 let val=.31+.25*patch+v*.17+slope*.145; k[i*4]=3+val*12+sun*224+curl*175;k[i*4+1]=65+val*106+sun*152+curl*160;k[i*4+2]=92+val*78+sun*143+curl*152;k[i*4+3]=255}
 g.putImageData(arr,0,0);let t=newTex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;waterTile=t;return t
}
export function waterMat(){let t=bakedOcean();return new T.ShaderMaterial({uniforms:{clock:{value:0},waves:{value:t}},vertexShader:`varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec3 wp;uniform float clock;uniform sampler2D waves;void main(){vec2 uv=wp.xz*vec2(.17,.18);vec3 a=texture2D(waves,uv+vec2(.0013,-.0048)*clock).rgb,b=texture2D(waves,uv*1.79+vec2(.0043,.0013)*clock).rgb;vec3 col=a*.78+b*.22;col+=max(vec3(0.),b-.70)*.28;gl_FragColor=vec4(col,1.);}`})}
let foamMat,deckMat;
export function nearHull(){if(foamMat)return foamMat;let [c,g]=cv(256,448),r=seed(902);
 // Sunlit exposed edges and dark hull reflection break up the contact line.
 let sh=g.createRadialGradient(141,224,55,141,224,138);sh.addColorStop(0,'rgba(9,53,71,.48)');sh.addColorStop(1,'rgba(9,53,71,0)');g.fillStyle=sh;g.fillRect(0,0,256,448);
 for(let j=0;j<600;j++){let t=r(),side=r()<.5?-1:1,edge=t<.21?Math.sqrt(t/.21):1,s=side*(78*edge+2*Math.sin(t*21)+r()*17),x=128+s,y=34+t*366;g.fillStyle='rgba(225,255,245,'+(.065+r()*.33)+')';g.beginPath();g.ellipse(x,y,1+r()*3.5,.72+r()*3.36,.1+r()*1.7,0,TAU);g.fill()}
 for(let j=0;j<8;j++){g.strokeStyle='rgba(212,249,246,'+(.035+r()*.10)+')';g.lineWidth=.8+r()*1.5;g.beginPath();let y=56+r()*296,sg=j%2?1:-1;for(let i=0;i<30;i++){let x=128+sg*(80+j*2+Math.sin((y+i*1.3)*.10)*2);if(!i)g.moveTo(x,y);else g.lineTo(x,y+i*1.3)}g.stroke()}foamMat=new T.MeshBasicMaterial({map:newTex(c),transparent:true,depthWrite:false,toneMapped:false});return foamMat}
export function rollingDeck(){if(deckMat)return deckMat;const [c,g]=cv(256,384),r=seed(786);gravel(g,256,384,731,[102,105,104]);g.lineWidth=1.5;
 for(let i=0;i<5;i++){g.strokeStyle='rgba(39,44,45,.29)';g.beginPath();g.moveTo(2,i*86+3);g.lineTo(254,i*86+3);g.stroke();for(let x=6;x<253;x+=14){g.fillStyle='#504f48';g.fillRect(x,i*86+5,1.7,1.6)}}for(let j=0;j<18;j++){let x=r()*256;g.strokeStyle='rgba(190,185,158,.18)';g.beginPath();g.moveTo(x,75+r()*220);g.lineTo(x+r()*4,220+r()*159);g.stroke()}
 for(let x=6;x<254;x+=12){g.fillStyle=x%24===6?'#cc9d4e':'#504f48';g.fillRect(x,369,12,8)}
 let gr=g.createLinearGradient(0,0,0,62);gr.addColorStop(0,'rgba(18,30,34,.5)');gr.addColorStop(1,'rgba(18,30,34,0)');g.fillStyle=gr;g.fillRect(0,0,256,64);
 deckMat=new T.MeshStandardMaterial({map:newTex(c),roughness:.93});return deckMat}
export function envTex(){let [c,g]=cv(256,128),gr=g.createLinearGradient(0,0,0,128);for(let [at,col] of [[0,'#527c9b'],[.25,'#8dc1df'],[.43,'#e6f4f3'],[.49,'#fff4d7'],[.54,'#72878a'],[.56,'#486f75'],[.79,'#697c76'],[1,'#bba285']])gr.addColorStop(at,col);g.fillStyle=gr;g.fillRect(0,0,256,128);g.fillStyle='#fffbea';g.fillRect(30,29,44,12);g.fillStyle='#ffeecc';g.fillRect(187,46,19,8);let t=newTex(c);t.mapping=T.EquirectangularReflectionMapping;return t}
const stone=mat(0xc9ac83),stucco=mat(0xf3d9ac),cream=mat(0xffecc5),roof=mat(0xbb5739),tile=mat(0xcd6842),trim=mat(0x32756d),blue=mat(0x397d9b),glass=mat(0x243b41,'glass'),wood=mat(0x845d42),iron=mat(0x445652,'steel'),red=mat(0xe85637),leaf=mat(0x537947),le2=mat(0x709047),flower=mat(0xca367f),blush=mat(0xf17bb5),moss=mat(0x85885e);
function bush(p,x,y,z,size,r){for(let i=0;i<12;i++){let xx=(r()-.5)*size*.9,zz=(r()-.5)*size*.9;sphere(p,x+xx,y+r()*size*.27,z+zz,size*(.21+r()*.15),size*(.15+r()*.19),size*.24,i%4?leaf:le2)}}
function cypress(p,x,y,z,size){cyl(p,x,y+.31*size,z,.08*size,.13*size,.63*size,wood);sphere(p,x,y+1.03*size,z,.30*size,.9*size,.30*size,leaf);sphere(p,x+.06*size,y+1.37*size,z,.20*size,.71*size,.21*size,le2)}
function building(p,x,z,w,d,h,angle=0){let a=new T.Group();p.add(a);a.position.set(x,.39,z);a.rotation.y=angle;box(a,0,h/2,0,w,h,d,stucco,.055);box(a,0,.14,0,w+.041,.28,d+.06,stone,.026);
 const g=new T.Shape();g.moveTo(-w*.54,0);g.lineTo(0,.66);g.lineTo(w*.54,0);g.closePath();let gg=new T.ExtrudeGeometry(g,{depth:d+.24,bevelEnabled:false});mesh(a,gg,roof,0,h,-d/2-.12);for(let side of [-1,1])for(let i=0;i<13;i++){let xx=side*w*.54*(i+.22)/13;rod(a,[xx,h+.66*(1-Math.abs(xx)/(w*.54))+.015,-d/2-.15],[xx,h+.66*(1-Math.abs(xx)/(w*.54))+.015,d/2+.15],.046,i%4?tile:roof,7)} 
 const zf=d/2;for(let sign of [-1,1])for(let y of [h*.38,h*.76]){let xx=sign*w*.25;box(a,xx,y,zf+.025,.59,.63,.1,cream,.028);box(a,xx,y,zf+.095,.45,.53,.083,glass,.042);box(a,xx,y,zf+.14,.033,.51,.025,cream);for(let s of [-1,1]){box(a,xx+s*.35,y,zf+.09,.166,.57,.07,trim,.014);for(let i=0;i<5;i++)box(a,xx+s*.35,y-.19+i*.09,zf+.134,.14,.017,.024,leaf)}}
 // Canvas awnings alternate ivory and marina blue. Tables in the sun at facade.
 for(let i=0;i<11;i++){let o=box(a,-w*.44+w*.088*i,h*.45,zf+.39,w*.091,.059,.81,i%2?blue:cream);o.rotation.x=.22;box(a,-w*.44+w*.088*i,h*.45-.13,zf+.76,w*.091,.14,.045,i%2?blue:cream,.01)}
 for(let s of [-1,1]){cyl(a,s*w*.31,.49,zf+1.10,.25,.25,.044,wood);cyl(a,s*w*.31,.24,zf+1.10,.041,.07,.45,iron)}
 let rr=seed(455);for(let i=0;i<38;i++){let xx=-w*.45+rr()*.58,yy=.16+rr()*h*.89; sphere(a,xx,yy,zf+.15,rr()*.07+.055,.07,.064,i%3===0?flower:i%6===1?blush:leaf)}
}
function beacon(p,x,z){let a=new T.Group();p.add(a);a.position.set(x,0,z);a.scale.setScalar(.66);let r=seed(938);for(let i=0;i<39;i++){let an=r()*TAU,rad=Math.sqrt(r())*1.69;let geo=new T.DodecahedronGeometry(.36+r()*.41,1);let o=mesh(a,geo,mat([0x686f70,0x9e8d7a,0xbab4a0,0xa1a79c,0x897a6d][i%5]),Math.cos(an)*rad,.06+r()*.20,Math.sin(an)*rad*.67);o.rotation.set(r(),r(),r());o.scale.set(1.0,.73,.77)}cyl(a,0,.31,0,1.37,1.51,.19,moss,14);
 for(let i=0;i<5;i++)cyl(a,-.42,.57+i*.39,-.07,.36-i*.027,.39-i*.026,.41,i%2?red:cream,24);
 cyl(a,-.42,2.4,-.07,.39,.33,.13,cream,24);cyl(a,-.42,2.61,-.07,.257,.257,.35,glass,16);for(let i=0;i<8;i++){let an=i*TAU/8;rod(a,[-.42+Math.sin(an)*.256,2.42,-.07+Math.cos(an)*.256],[-.42+Math.sin(an)*.256,2.78,-.07+Math.cos(an)*.256],.021,cream)}cyl(a,-.42,2.89,-.07,.038,.37,.31,red,20);sphere(a,-.42,3.088,-.07,.053,.085,.053,iron);for(let i=0;i<3;i++)box(a,-.42,.63+i*.55,.27-i*.025,.10,.14,.025,glass,.032);
 let c=new T.Group();a.add(c);c.position.set(.49,.29,.15);c.scale.setScalar(.32);building(c,0,0,2.9,1.9,2.10,.10);cypress(a,1.02,.35,-.52,.62);cypress(a,-1.03,.32,-.3,.51);bush(a,.44,.49,.79,.53,r)}
export function harborProps(l){let g=new T.Group(),r=seed(1927);
 const left=l.land?-8.82:-4.41,right=l.land?8.60:5.07;building(g,left,l.land?-4.76:-3.86,2.90,2.72,2.85,-.06);building(g,left-.63,l.land?-6.65:-6.72,2.6,2.32,2.4,.15);building(g,right+1.32,-3.56,2.8,2.1,3.07,.09);beacon(g,l.land?.30:.86,l.land?-3.66:-5.32);
 for(let s of [-1,1]){let xx=l.roadX+s*(l.roadW/2+.27);
 for(let j=0;j<3;j++){let z=l.roadZ-l.roadD/2+.36+j*(l.roadD*.45);cyl(g,xx,.39,z,.14,.177,.09,stone);cyl(g,xx,.66,z,.108,.13,.51,red,16);cyl(g,xx,.705,z,.112,.12,.171,cream,16);cyl(g,xx,.94,z,.143,.123,.07,red,16)}
 let fx=xx+s*.20,fz=l.roadZ+l.roadD/2+.48;bush(g,fx,.53,fz,.97,r);for(let i=0;i<22;i++)sphere(g,fx+(r()-.5)*.8,.66+r()*.18,fz+(r()-.5)*.49,.033+r()*.035,.039,.037,i%4?flower:blush)}
 for(let i=0;i<4;i++){let xx=l.docks[0].x-1.6+i*(l.docks[1].x-l.docks[0].x+3.2)/3,zz=l.shore+.15;cyl(g,xx,.39,zz,.16,.198,.047,stone);cyl(g,xx,.52,zz,.08,.105,.23,iron);cyl(g,xx,.665,zz,.139,.129,.072,iron);if(i%2===0){for(let j=0;j<3;j++){let o=hoop(g,xx+.20,.4+j*.022,zz+.05,.16+j*.05,.022,wood);o.rotation.x=PI/2}}}
 // Bougainvillea, lime trees and worn small harbor detail live along the edge,
 // outside the navigable yard.
 const vineX=l.land?-8.24:-3.35,vz=l.land?-2.96:-2.36;
 for(let i=0;i<47;i++){let x=vineX+(r()-.5)*.51,z=vz+(r()-.5)*.52,y=.67+r()*1.34;sphere(g,x,y,z,.064+r()*.046,.055+r()*.04,.047,i%4===0?le2:i%3===0?blush:flower)}
 for(let i=0;i<26;i++){let x=l.roadX-l.roadW/2-.16+(r()-.5)*.71,z=l.roadZ+l.roadD/2+.24+(r()-.5)*.44,y=.61+r()*.41;sphere(g,x,y,z,.064+r()*.069,.053+r()*.047,.061,i%4?flower:le2)}
 for(let i=0;i<2;i++){let bx=l.land?-.72-i*.54:-.61-i*.49,bz=l.land?-4.82-i*.71:-5.85-i*.58,by=1.36+i*.26;const gull=new T.Group();g.add(gull);gull.position.set(bx,by,bz);gull.rotation.y=.56+i*.82;gull.scale.setScalar(i?.60:.79);sphere(gull,0,0,0,.068,.071,.165,cream);sphere(gull,0,.031,-.155,.052,.055,.064,cream);rod(gull,[0,.02,-.20],[0,-.004,-.269],.017,mat(0xd29946));for(let side of [-1,1]){rod(gull,[0,0,0],[side*.21,.119,.021],.047,cream,6);rod(gull,[side*.19,.112,.02],[side*.42,.072,.089],.035,cream,5);rod(gull,[side*.40,.08,.08],[side*.56,.006,.136],.019,mat(0x526576),4)}}
 return batch(g)}
