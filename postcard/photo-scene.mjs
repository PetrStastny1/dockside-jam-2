/** Dockside Jam • Sunny Harbour, single-level visual showcase.
 * Photographic 2.5D treatment with separately composited vehicle/ship sprites;
 * gameplay state is independent of every presentation timer. Only visual
 * devices (lighting, waves, and soft contact shadows) are procedural here.
 */
import {dispatch as traceConvoy,preview as previewConvoy} from './rework-core.mjs';
import {sampleSailing,clipWakeToWater} from './navigation-geometry.mjs';
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),ease=t=>t*t*(3-2*t);
const KEYCOL={red:'#f04740',yellow:'#ffd329',green:'#66b73a',blue:'#2386eb',purple:'#b25aca',orange:'#f17a29',teal:'#22a39b'};
const HUECOL={red:.003,yellow:.133,green:.292,blue:.578,purple:.784,orange:.07,teal:.48};
const DIRA=['N','E','S','W'],P=(x,y)=>({x,y});
const image=(url)=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Could not load '+url));i.src=url});
function surface(w,h){let c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function extract(img,sx=0,sy=0,sw=img.width,sh=img.height){
 const c=surface(sw,sh),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);let d=ctx.getImageData(0,0,c.width,c.height).data,minX=c.width,minY=c.height,maxX=-1,maxY=-1,n=0;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){let q=((y*c.width+x)<<2)+3;if(d[q]>12){n++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}}
 if(maxX<0)throw Error('Empty transparent asset');
 const pad=2, x=Math.max(0,minX-pad),y=Math.max(0,minY-pad),w=Math.min(c.width-x,maxX-x+1+pad),h=Math.min(c.height-y,maxY-y+1+pad);
 const out=surface(w,h);out.getContext('2d').drawImage(c,x,y,w,h,0,0,w,h);return out
}
function rgbHue(r,g,b,max,min){let d=max-min;if(d<.00001)return 0;return ((max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4)/6+1)%1}
function rgbOut(h,s,l){let k=(n)=>(n+h*12)%12,a=s*Math.min(l,1-l),f=(n)=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return [f(0)*255,f(8)*255,f(4)*255]}
// The original plate depicts a narrow crossing launch. This sister ship is a
// broad-beam vehicle ferry: refit the unobstructed steel-and-rail section, not
// the cargo sprites. Build the new plate just once, before recolouring it.
const HULL_SECTIONS=[[0,.047],[.20,.134],[.406,.235],[.768,.867],[1,1]];
const shipY=y=>{let i=1;while(i<HULL_SECTIONS.length-1&&y>HULL_SECTIONS[i][0])i++;let [a,b]=HULL_SECTIONS[i-1],[c,d]=HULL_SECTIONS[i];return b+(y-a)/(c-a)*(d-b)};
const HINGE=shipY(.768);
function vehicleFerry(src){let o=surface(src.width,src.height),c=o.getContext('2d');c.imageSmoothingQuality='high';
 for(let i=1;i<HULL_SECTIONS.length;i++){let [a,b]=HULL_SECTIONS[i-1],[e,f]=HULL_SECTIONS[i];let y=Math.round(b*o.height),end=Math.round(f*o.height);c.drawImage(src,0,a*src.height,src.width,(e-a)*src.height,0,y,o.width,end-y)}return o}
function splitRamp(src){let body=surface(src.width,src.height),cut=HINGE,sh=Math.ceil(src.height*(1-cut)),ramp=surface(src.width,sh),c=body.getContext('2d'),r=ramp.getContext('2d');
 c.drawImage(src,0,0);function path(ctx){let w=src.width,h=src.height;ctx.beginPath();[[.246,.767],[.753,.767],[.789,.856],[.858,.899],[.87,1],[.125,1],[.14,.899],[.209,.858]].forEach(([x,y],i)=>i?ctx.lineTo(w*x,h*shipY(y)):ctx.moveTo(w*x,h*shipY(y)));ctx.closePath()}
 r.save();r.translate(0,-src.height*cut);path(r);r.clip();r.drawImage(src,0,0);r.restore();c.save();c.globalCompositeOperation='destination-out';path(c);c.fill();c.fillRect(0,src.height*shipY(.914),src.width,src.height*(1-shipY(.914)));c.restore();return {body,ramp}
}
// Contact shadow is derived from the exact photographed car alpha. Keeps
// sun direction consistent across all independently moving cutouts.
function shadowCutout(src){let c=surface(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);g.globalCompositeOperation='source-in';g.fillStyle='rgba(38,33,29,.68)';g.fillRect(0,0,c.width,c.height);let o=surface(c.width,c.height),ctx=o.getContext('2d');ctx.filter='blur(3px)';ctx.drawImage(c,0,0);ctx.filter='none';return o}
function scaleImage(src,max){if(Math.max(src.width,src.height)<=max)return src;let scale=max/Math.max(src.width,src.height),o=surface(src.width*scale,src.height*scale),g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,o.width,o.height);return o}
function foamCutout(bg){let c=surface(180,220),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bg,bg.width*.29,bg.height*.133,bg.width*.25,bg.height*.205,0,0,c.width,c.height);let d=g.getImageData(0,0,c.width,c.height),p=d.data;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){let k=(y*c.width+x)*4,r=p[k],v=p[k+1],b=p[k+2],bright=(r*.36+v*.39+b*.25),f=ease(clamp((bright-125)/117,0,1))*ease(clamp((Math.min(x,c.width-x,y,c.height-y))/22,0,1));p[k]=226;p[k+1]=248;p[k+2]=245;p[k+3]=255*f*.78}g.putImageData(d,0,0);return c}

// Sample real sun glints from the source image, then pulse them gently.
// They always remain underneath independently moving boats and never
// appear over the photographic stone quay.
function glintSet(bg,maxY=.39,minX=.13){let c=surface(180,Math.round(180*bg.height/bg.width)),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bg,0,0,c.width,c.height);let d=g.getImageData(0,0,c.width,c.height).data,out=[],seed=9723;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<1900&&out.length<80;i++){let x=Math.floor(c.width*minX+rand()*c.width*(.973-minX)),y=Math.floor(c.height*(.014+rand()*(maxY-.014))),k=(y*c.width+x)*4,r=d[k],gg=d[k+1],b=d[k+2];if(gg>142&&b>r*1.04&&b>=gg*.79&&r>62)out.push({x:x/c.width,y:y/c.height,phase:rand()*TAU,r:rand()*.95+.35})}return out
}
function distanceHue(a,b){return Math.min(Math.abs(a-b),1-Math.abs(a-b))}
function recolor(base,color,kind){
 if(color==='red'&&kind==='car'||color==='blue'&&kind==='ship')return base;let o=surface(base.width,base.height),c=o.getContext('2d',{willReadFrequently:true});c.drawImage(base,0,0);
 const d=c.getImageData(0,0,o.width,o.height),pix=d.data,target=HUECOL[color]??.285;
 for(let i=0;i<pix.length;i+=4){if(pix[i+3]<8)continue;let r=pix[i]/255,g=pix[i+1]/255,b=pix[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,range=max-min,s=range/(1-Math.abs(2*l-1)+1e-8),h=rgbHue(r,g,b,max,min),matches=kind==='car'?Math.max(0,1-distanceHue(h,.02)/.123):Math.max(0,1-distanceHue(h,.583)/.20);
 let weight=ease(clamp((s-.12)/.26,0,1))*ease(clamp((matches-.02)/.39,0,1))*ease(clamp(range/.13,0,1));if(kind==='car'&&r>g*1.12&&r>b*1.11&&l>.1&&l<.92)weight=Math.max(weight,ease(clamp((r-Math.max(g,b))/.20,0,1))*.98);if(!weight)continue;
 let tint=(((h-(kind==='car'?.013:.575)+1.5)%1)-.5)*.47;
 let hue=(target+tint+1)%1,light=clamp(l+(color==='yellow'?.080:color==='blue'?.028:color==='green'?.018:0)*s,.0,1),a=rgbOut(hue,clamp(s*1.04,0,1),light);pix[i]=r*255*(1-weight)+a[0]*weight;pix[i+1]=g*255*(1-weight)+a[1]*weight;pix[i+2]=b*255*(1-weight)+a[2]*weight
 }c.putImageData(d,0,0);return o
}
function drawRegion(ctx,img,region,box){let [x,y,w,h]=region;ctx.drawImage(img,x*img.width,y*img.height,w*img.width,h*img.height,box.x,box.y,box.w,box.h)}
function box(x,y,w,h){return {x,y,w,h}}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else ctx.rect(x,y,w,h)}
function paintShadow(ctx,cx,cy,w,h,amount=.56){ctx.save();ctx.translate(cx+w*.070,cy+h*.055);ctx.scale(w*.56,h*.55);let g=ctx.createRadialGradient(0,0,.2,0,0,1.05);g.addColorStop(0,'rgba(22,24,20,'+amount+')');g.addColorStop(.58,'rgba(22,24,20,'+(amount*.58)+')');g.addColorStop(1,'rgba(22,24,20,0)');ctx.fillStyle=g;ctx.fillRect(-1.1,-1.1,2.2,2.2);ctx.restore()}
function pathCurve(points){let seq=points.filter((p,i)=>!i||Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y)>1);if(seq.length<2)seq=[seq[0]||P(0,0),P((seq[0]?.x||0)+1,seq[0]?.y||0)];let p=seq[0],arr=[p],lerp=(a,b,t)=>P(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
 for(let i=1;i<seq.length-1;i++){let b=seq[i],a=seq[i-1],c=seq[i+1],rad=Math.min(45,Math.hypot(a.x-b.x,a.y-b.y)*.43,Math.hypot(c.x-b.x,c.y-b.y)*.43),f=lerp(b,a,rad/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))),q=lerp(b,c,rad/Math.max(1,Math.hypot(c.x-b.x,c.y-b.y)));arr.push(f);for(let z=1;z<=8;z++){let u=z/8,v=1-u;arr.push(P(v*v*f.x+2*v*u*b.x+u*u*q.x,v*v*f.y+2*v*u*b.y+u*u*q.y))}}
 arr.push(seq.at(-1));let sums=[0],dist=0;for(let i=1;i<arr.length;i++){dist+=Math.hypot(arr[i].x-arr[i-1].x,arr[i].y-arr[i-1].y);sums.push(dist)}
 return {length:dist,at(u){let where=clamp(u,0,1)*dist,idx=1;while(idx<sums.length-1&&sums[idx]<where)idx++;let a=arr[idx-1],b=arr[idx],q=(where-sums[idx-1])/Math.max(.001,sums[idx]-sums[idx-1]);return {...lerp(a,b,q),angle:Math.atan2(b.x-a.x,-(b.y-a.y))}}}
}
// Normalized coordinates of real hand-authored photograph plates. Ship deck
// interior and ramp location use the cutout's own geometry, not game state.
const SOURCE={parking:[.045,.528,.92,.35],waiting:[.106,.421,.788,.092],shore:.398,boat:[.171,.145,.282,.252],deckTop:shipY(.415),deckBottom:shipY(.761),ramp:shipY(.925)};
function makeLayout(w,h,s){
 const landscape=w/h>1.18,compact=h<500,cols=s?.width||4,rows=s?.height||4,cnt=s?.waitingCapacity||5;
 let park,wait,ships,base=1,shipPart,parkingPart,ground,landLeftTop,landLeftBottom,rightGrid,routeLaneY;
 if(!landscape){
   let pad=w*.036;const shore=h*.397,waitY=h*.419,waitH=h*.087,parkY=h*.530,parkH=h*.344;
   park=box(pad,parkY,w-2*pad,parkH);wait=box(w*.130,waitY,w*.740,waitH);
   let sw=Math.min(w*.398,h*.218),shipH=Math.min(h*.269,sw*1.64),bottom=shore-h*.005;
   ships=[box(w*.355-sw*.5,bottom-shipH,sw,shipH),box(w*.757-sw*.5,bottom-shipH,sw,shipH)];
   base=w/390;ground=shore;
 }else{
   // A continuous marina viewed from above; road on left, moorings right.
   const split=w*.550,pTop=Math.max(90,h*.202),pBot=h*.806;
   // Painted lanes sit within the actual photo's tapering asphalt. Reserve
   // generous upper and right driving aisles so the convoy does not cross sand/water.
   landLeftTop=w*(.112-.083*clamp((pTop/h-.14)/.67,0,1));landLeftBottom=w*(.035);rightGrid=w*.490;
   park=box(landLeftBottom,pTop,rightGrid-landLeftBottom,pBot-pTop);
   routeLaneY=Math.max(h*.161,pTop-(pBot-pTop)/Math.max(rows,1)*.47);
   let right=w-split,sw=Math.min(w*.177,h*.356),shipH=Math.min(h*.401,sw*1.49),bottom=h*.541;
   // Moor the wide starboard hull inboard of the raised end bollard,
   // including its full five-car load and landing bounce.
   ships=[box(w*.666-sw*.5,bottom-shipH,sw,shipH),box(w*.853-sw*.5,bottom-shipH,sw,shipH)];
   wait=box(w*.579,h*.625,w*.367,h*.146);
   base=Math.min(h/680,w/1000);ground=bottom-h*.007;
   shipPart=box(split,0,right,h);parkingPart=box(0,0,split,h)
 }
 const cw=park.w/cols,ch=park.h/rows,ww=wait.w/cnt,wh=wait.h;
 const edge=(col,row)=>{let r=clamp(row/rows,0,1),y=park.y+row*ch;if(landscape){if(row<0)y=routeLaneY;let left=landLeftTop+(landLeftBottom-landLeftTop)*r;return P(left+col*(rightGrid-left)/cols,y)}let bias=(.030*(1-r)-.008*r)*w;return P(park.x+bias+col*(park.w-2*bias)/cols,y)};

 return {w,h,landscape,park,wait,ships,cw,ch,ww,wh,cols,rows,ground,base,shipPart,parkingPart,
  edge,routeLaneY,xy(x,y){return edge(x+.5,y+.5)},
  waitAt(i){return {...P(wait.x+(i+.5)*ww,wait.y+wh*.49),w:ww*.83,h:wh*.83}},
  // Every car, including the first car of a five-car sailing, is the same
  // model at the same quay depth. Capacity selects marked berths, not scale.
  berth(d,k,b){let q=ships[d],cap=b?.capacity||4,front=Math.min(3,cap),row=k<front?0:1,n=row?cap-front:front,
   col=row?k-front:k,step=.240,cx=.5+(col-(n-1)/2)*step,
   top=SOURCE.deckTop,span=SOURCE.deckBottom-top,cy=top+span*(row?.749:.249);
   return {x:q.x+q.w*cx,y:q.y+q.h*cy,w:q.w*.225,h:q.h*span*.485}},
  ramp(d){let q=ships[d];return P(q.x+.50*q.w,q.y+shipY(.957)*q.h)},
  carBox(dir,row=null){let horiz=dir==='E'||dir==='W',r=row==null?rows*.5:row+.5,w=edge(1,r).x-edge(0,r).x;return {w:w*(horiz?.91:.84),h:ch*(horiz?.88:.872)}},
 };
}
export class HarborScene{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Could not create the harbour canvas');this.state=null;this.clock=0;this.last=null;this.jobs=[];this.boatJobs=[];this.arrivals=new Map();this.select=[];this.lanePreview=null;this.reach=[];this.reduced=false;this.imgs=null;this.width=0;this.height=0;this.dpr=1;this._dirty=true;this.colors=new Map();this.staticLayer=null;this.shadows=new Map();this.jolts=new Map();this.rings=[];this.fullBadge=[];
 this._lost=false;this.onContextLoss=()=>{this._lost=true;this._dirty=true};this.onContextRestore=()=>{this.ctx=canvas.getContext('2d',{alpha:false});this._lost=false;this._dirty=true;this.resize(true);this.render()};canvas.addEventListener('contextlost',this.onContextLoss);canvas.addEventListener('contextrestored',this.onContextRestore);this.ready=this.load().then(()=>{this.resize(true);this.render()});this.resize();
 }
 async load(){let root='./photo/';const [bg,ship,atlas,landscape]=await Promise.all([image(root+'background.webp'),image(root+'ferry.webp'),image(root+'cars.webp'),image(root+'landscape.webp')]);this.imgs={bg,landscape,ship:vehicleFerry(scaleImage(extract(ship),1250)),cars:{}};
 const crops={N:[0,0,500,630],W:[510,0,744,630],S:[0,640,500,614],E:[510,640,744,614]};for(let [dir,[x,y,w,h]] of Object.entries(crops)){this.imgs.cars[dir]=extract(atlas,x*atlas.width/1254,y*atlas.height/1254,w*atlas.width/1254,h*atlas.height/1254)}
 this.glints=glintSet(bg);this.wideGlints=glintSet(landscape,.54,.56);this.foam=foamCutout(bg);this.assetLoaded=true;
 }
 resize(force=false){let r=this.canvas.getBoundingClientRect(),w=Math.max(2,Math.round(r.width||this.canvas.clientWidth||innerWidth)),h=Math.max(2,Math.round(r.height||this.canvas.clientHeight||innerHeight));if(!force&&w===this.width&&h===this.height)return;this.width=w;this.height=h;
 this.dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3000000/(w*h)));let dw=Math.round(w*this.dpr),dh=Math.round(h*this.dpr);if(this.canvas.width!==dw||this.canvas.height!==dh){this.canvas.width=dw;this.canvas.height=dh}this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);this.layout=makeLayout(w,h,this.state);this.layoutVersion=(this.layoutVersion||0)+1;this.compileBg();this._dirty=true;
 if(this.state)this.render();
 }
 setState(state){const prev=this.state,rebuild=!this.staticLayer||!prev||prev.width!==state.width||prev.height!==state.height||prev.waitingCapacity!==state.waitingCapacity;this.state=state;this.jobs=[];this.boatJobs=[];this.arrivals.clear();this.jolts.clear();this.rings=[];this.fullBadge=[];this.select=[];this.lanePreview=null;this.reach=[];this.layout=makeLayout(this.width,this.height,state);this.layoutVersion=(this.layoutVersion||0)+1;if(rebuild)this.compileBg();this._dirty=true;this.render()}
 setBoard(s){this.setState(s)}
 setReachable(ids){this.reach=ids?[...ids]:[];this._dirty=true}
 highlight(ids){
  this.select=Array.isArray(ids)?ids:ids==null?[]:[ids];
  this.lanePreview=null;
  if(this.select.length&&this.state?.status==='playing'){
   const t=traceConvoy(this.state,this.select),head=this.select[0],dest=t.destinations[0];
   if(t.ok&&dest){const boat=[...this.state.boats,...t.arrivals].find(b=>b?.key===dest.boatKey);
    this.lanePreview={id:head,path:t.paths[head],dest,boat};}
  }
  this._dirty=true;this.render()
 }
 setReducedMotion(on){this.reduced=!!on}
 currentFleet(key,d,sBefore){let b=sBefore?.boats[d];if(b?.key===key)return b;b=this.state?.boats[d];if(b?.key===key)return b;return this.boatJobs.find(j=>j.b.key===key)?.b}
 compileBg(){if(!this.imgs||!this.layout)return;let L=this.layout,B=this.imgs.bg;if(this.staticLayer){this.staticLayer.width=1;this.staticLayer.height=1}let g=this.staticLayer=surface(L.w*this.dpr,L.h*this.dpr),c=g.getContext('2d');c.imageSmoothingQuality='high';c.setTransform(this.dpr,0,0,this.dpr,0,0);
 if(!L.landscape){c.drawImage(B,0,0,L.w,L.h)}
 else if(this.imgs.landscape){c.drawImage(this.imgs.landscape,0,0,L.w,L.h)}
 else{
  // Continuous L-shaped stone quay: no duplicated foreground wall.
  const part=L.shipPart,leftW=part.x,p=L.park,shore=L.ground,bot=p.y+p.h,h=L.h,rightW=L.w-leftW;
  drawRegion(c,B,[.11,0,.89,.400],box(leftW,0,rightW,shore));
  drawRegion(c,B,[.02,.405,.96,.109],box(leftW,shore,rightW,h*.788-shore));
  drawRegion(c,B,[.04,.514,.89,.014],box(leftW,h*.788,rightW,bot-h*.788));
  drawRegion(c,B,[0,.404,1,.124],box(0,0,leftW,p.y));
  drawRegion(c,B,[0,.528,1,.351],box(0,p.y,leftW,p.h));
  // Narrow weathered edge at the side of the peninsula.
  c.save();let lip=Math.max(3,L.w*.009);c.translate(leftW,shore*.5);c.rotate(Math.PI/2);drawRegion(c,B,[.05,.866,.91,.016],box(-shore*.5,-lip*.48,shore,lip));c.restore();
  let shadow=c.createLinearGradient(leftW,0,leftW+Math.max(4,L.w*.016),0);shadow.addColorStop(0,'rgba(14,32,31,.36)');shadow.addColorStop(1,'rgba(14,32,31,0)');c.fillStyle=shadow;c.fillRect(leftW,0,L.w*.016,shore);
  // One uninterrupted foreground coping, consistent plants and stones.
  drawRegion(c,B,[0,.879,1,.121],box(0,bot,L.w,h-bot));
 }
 this.bakeGrid();
 }
 bakeGrid(){if(!this.layout||!this.staticLayer)return;let L=this.layout,g=surface(L.w*this.dpr,L.h*this.dpr),c=g.getContext('2d');c.setTransform(this.dpr,0,0,this.dpr,0,0);this.drawGrid(c);
 // Distress painted asphalt lines at the same scale as the photograph.
 let seed=812868,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),q=L.park;
 c.globalCompositeOperation='destination-out';for(let i=0;i<Math.min(12000,Math.floor(q.w*q.h/9));i++){let x=q.x+rand()*q.w,y=q.y+rand()*q.h,a=rand()*.83; c.fillStyle='rgba(0,0,0,'+a+')';c.fillRect(x,y,rand()*1.7+.3,rand()*1.3+.2)}
 this.staticLayer.getContext('2d').drawImage(g,0,0,L.w,L.h);g.width=1;g.height=1;
 }
 carSprite(color,dir){let id='car:'+color+dir;if(!this.colors.has(id))this.colors.set(id,recolor(this.imgs.cars[dir]||this.imgs.cars.N,color,'car'));return this.colors.get(id)}
 shipSprite(color){let id='ship:'+color;if(!this.colors.has(id)){let source=recolor(this.imgs.ship,color,'ship'),parts=splitRamp(source);this.colors.set(id,{source,...parts})}return this.colors.get(id)}
 drawCar(color,dir,p,dims,scale=1,angDelta=0,active=false){let ctx=this.ctx,b=this.carSprite(color,dir);let s=Math.min(dims.w/b.width,dims.h/b.height)*scale,w=b.width*s,h=b.height*s;if(w<=0||h<=0)return;paintShadow(ctx,p.x+w*.033,p.y+h*.16,w*1.12,h*.79,.58);
 if(!this.shadows.has(dir))this.shadows.set(dir,shadowCutout(this.imgs.cars[dir]||this.imgs.cars.N));
 ctx.save();ctx.translate(p.x+w*.085,p.y+h*.063);if(angDelta)ctx.rotate(angDelta);ctx.drawImage(this.shadows.get(dir),-w*.51,-h*.445,w*1.02,h*.98);ctx.restore();
 ctx.save();ctx.translate(p.x,p.y);if(angDelta)ctx.rotate(angDelta);
 if(active){ctx.shadowColor='#65d8ff';ctx.shadowBlur=Math.max(6,w*.13)}ctx.drawImage(b,-w/2,-h/2,w,h);if(active){ctx.shadowBlur=Math.max(3,w*.06);ctx.shadowColor='#edfaff';ctx.drawImage(b,-w/2,-h/2,w,h)}ctx.restore()}
 drawCue(car,select=false){if(!select)return;let L=this.layout,c=this.ctx,p=L.xy(car.x,car.y),dir=this.parkedFacing(car),d=L.carBox(dir,car.y),b=this.carSprite(car.color,dir),s=Math.min(d.w/b.width,d.h/b.height);
  const primary=car.id===this.select[0],rx=Math.min(d.w*.53,Math.max(b.width*s*.58,17)),ry=Math.min(L.ch*.49,Math.max(b.height*s*.52,13)),pulse=this.reduced?0:Math.sin(this.clock*4)*.03;
  c.save();c.lineWidth=(primary?2.45:1.55)*Math.max(.82,L.base);c.shadowColor='#147bba';c.shadowBlur=primary?7:4;c.strokeStyle=primary?'#e4fffd':'rgba(172,255,255,.92)';
  c.beginPath();c.ellipse(p.x,p.y+1,rx*(1+pulse),ry*(1+pulse),0,0,TAU);c.stroke();
  if(primary){c.shadowBlur=0;c.lineWidth=Math.max(.85,L.base*.95);c.strokeStyle='rgba(99,212,239,.86)';c.beginPath();c.ellipse(p.x,p.y+1,rx*(1+pulse)+3,ry*(1+pulse)+3,0,0,TAU);c.stroke()}c.restore()
 }
 // The same cache determines both the revealed driving direction and its
 // stencil. The core stays immutable, including original parked headings.
 routesFor(state=this.state){
  if(this.arrowState!==state){
   this.arrowState=state;
   this.arrowPaths=new Map(state.cars.map(v=>{
    const route=previewConvoy(state,[v.id]);return [v.id,route.ok?route.paths[v.id]:null];
   }));
  }
  return this.arrowPaths
 }
 parkedFacing(car,state=this.state){
  const route=this.routesFor(state).get(car.id);
  if(!route||route.length<2)return car.dir||'N';
  const dx=route[1].x-route[0].x,dy=route[1].y-route[0].y;
  return dx===1?'E':dx===-1?'W':dy===1?'S':'N'
 }
 asphaltArrow(car){
  const L=this.layout,c=this.ctx,p=L.xy(car.x,car.y),dir=this.parkedFacing(car);
  const route=this.routesFor().get(car.id);
  if(!route||route.length<2)return;
  const dx=route[1].x-route[0].x,dy=route[1].y-route[0].y,a=Math.atan2(dx,-dy);
  const dim=L.carBox(dir,car.y),b=this.carSprite(car.color,dir),fit=Math.min(dim.w/b.width,dim.h/b.height);
  const
    length=Math.min(Math.max(8,Math.min(L.ch,L.cw)*.20),25),
    carEdge=(Math.abs(dx)*b.width+Math.abs(dy)*b.height)*fit*.5;
  // Place the stencil on asphalt along this route. If the aisle is too
  // tight, omit it instead of printing an arrow on the bodywork.
  let center=P(p.x+dx*(carEdge+length*.40+1.6),p.y+dy*(carEdge+length*.40+1.6));
  const neighbour=this.state.cars.find(v=>v.x===car.x+Math.round(dx)&&v.y===car.y+Math.round(dy));
  if(neighbour){let np=L.xy(neighbour.x,neighbour.y),ndir=this.parkedFacing(neighbour),nd=L.carBox(ndir,neighbour.y),nb=this.carSprite(neighbour.color,ndir),ns=Math.min(nd.w/nb.width,nd.h/nb.height);
   const clear=(np.x-p.x)*dx+(np.y-p.y)*dy-carEdge-(Math.abs(dx)*nb.width+Math.abs(dy)*nb.height)*ns*.5;
   if(clear<length+3)return;center=P(p.x+dx*(carEdge+clear/2),p.y+dy*(carEdge+clear/2))}
  let r=length*.5;c.save();c.translate(center.x,center.y);c.rotate(a);c.fillStyle='rgba(253,243,216,.83)';c.beginPath();
  c.moveTo(0,-r);c.lineTo(r*.8,-r*.10);c.lineTo(r*.30,-r*.10);c.lineTo(r*.30,r*.86);c.lineTo(-r*.31,r*.86);c.lineTo(-r*.31,-r*.10);c.lineTo(-r*.80,-r*.10);c.closePath();c.fill();c.restore()
 }
 drawRouteInk(curve,u=0,alpha=1){
  if(!curve||curve.length<8||alpha<.025)return;const L=this.layout,c=this.ctx;
  const step=Math.max(8,Math.min(15,9.3*Math.max(.80,L.base))),r=step*.205;
  const from=clamp(u,0,1)*curve.length,phase=this.reduced?0:(this.clock*step*.89)%step;
  c.save();c.globalAlpha=alpha;c.shadowBlur=0;
  // One ribbon of white painted-light beads, with a turquoise pool at its tip.
  for(let i=phase;i<curve.length;i+=step){if(i<from+step*.65)continue;const p=curve.at(i/curve.length);
   c.beginPath();c.fillStyle='rgba(19,113,139,.65)';c.arc(p.x,p.y,r*1.52,0,TAU);c.fill();c.beginPath();c.fillStyle='#ccffff';c.arc(p.x,p.y,r,0,TAU);c.fill();
  }
  let tip=curve.at(1),pr=step*(.63+.08*(this.reduced?0:Math.sin(this.clock*4)));
  c.strokeStyle='rgba(235,255,248,.86)';c.lineWidth=Math.max(1.6,r*.82);c.beginPath();c.arc(tip.x,tip.y,pr,0,TAU);c.stroke();c.restore()
 }
 drawGrid(c=this.ctx){let L=this.layout,q=L.park;ctxSave(c);c.strokeStyle='rgba(255,248,224,.87)';c.lineWidth=Math.max(2.2,L.base*3.4);c.lineCap='round';c.lineJoin='round';
 const edge=L.edge;
 let poly=[edge(0,0),edge(L.cols,0),edge(L.cols,L.rows),edge(0,L.rows)];c.beginPath();c.moveTo(poly[0].x+3,poly[0].y+3);c.lineTo(poly[1].x-3,poly[1].y+3);c.lineTo(poly[2].x-2,poly[2].y-3);c.lineTo(poly[3].x+2,poly[3].y-3);c.closePath();c.stroke();
 for(let j=0;j<L.rows;j++)for(let i=0;i<L.cols;i++){let a=edge(i,j),b=edge(i+1,j),d=edge(i,j+1);if(i+1<L.cols){c.beginPath();let aa=edge(i+1,j+.13),bb=edge(i+1,j+.88);c.moveTo(aa.x,aa.y);c.lineTo(bb.x,bb.y);c.stroke()}if(j+1<L.rows){c.beginPath();let aa=edge(i+.10,j+1),bb=edge(i+.90,j+1);c.moveTo(aa.x,aa.y);c.lineTo(bb.x,bb.y);c.stroke()}}
 c.restore();
 }
 drawWait(){let L=this.layout,c=this.ctx,q=L.wait,w=L.ww,h=L.wh;c.save();for(let i=0;i<(this.state?.waitingCapacity||5);i++){let p=L.waitAt(i);let ww=w*.84,hh=h*.80;rounded(c,p.x-ww/2,p.y-hh/2,ww,hh,Math.min(7,w*.12));c.fillStyle='rgba(41,32,28,.16)';c.fill();c.lineWidth=Math.max(1.1,L.base*1.55);c.strokeStyle='rgba(255,243,217,.82)';c.stroke();if(!this.state.waiting[i]){c.fillStyle='rgba(255,248,226,.78)';c.font='italic 800 '+Math.min(h*.47,ww*.60)+'px Georgia, serif';c.textAlign='center';c.textBaseline='middle';c.fillText('P',p.x,p.y+1)}}
 c.restore();for(let i=0;i<this.state.waiting.length;i++){let item=this.state.waiting[i];if(this.jobs.some(j=>j.id===item.id&&this.clock<j.end))continue;let p=L.waitAt(i);this.drawCar(item.color,'N',p,p,.90)}
 }
 boatMotion(b,d){let L=this.layout,t=this.clock,deps=this.boatJobs.find(j=>j.b.key===b.key),ar=this.arrivals.get(b.key);let q=L.ships[d],progress=0,ripple=0,fold=0;
 // One geometrically safe waterway for the entire cutout, traveled in
 // reverse while arriving. The hinged ramp is stowed before sailing.
 if(ar&&t<ar.start)return null;if(ar&&t<ar.end){let u=ease((t-ar.start)/(ar.end-ar.start));progress=1-u;ripple=1-u;fold=1-ease(clamp((t-(ar.end-.30))/.30,0,1))}
 if(deps&&t>=deps.start){let u=clamp((t-deps.start)/(deps.end-deps.start),0,1);if(u>=1)return null;fold=ease(clamp(u/.30,0,1));progress=ease(clamp((u-.30)/.70,0,1));ripple=Math.sin(progress*Math.PI*.7)}
 const pose=sampleSailing(L,d,progress);
 pose.y+=this.reduced?0:Math.sin(t*2.1+d)*.70*(1-progress);
 return {...pose,orig:q,ripple,fold,progress}
 }
 drawWake(q){let ctx=this.ctx;ctx.save();clipWakeToWater(ctx,this.layout);
 if(q.angle){const x=q.x+q.w*.5,y=q.y+q.h*.5;ctx.translate(x,y);ctx.rotate(q.angle);ctx.translate(-x,-y)}
 ctx.globalCompositeOperation='screen';let cx=q.x+q.w*.5,cy=q.y+q.h*.86,t=this.clock;
 // A photo-derived translucent wake, wider and quieter at its far end.
 if(q.ripple>.035){
  // Sculling propellers open a broad V behind the hull. The bubbly wakes
  // are localized to water, remain textured and dissipate with distance.
  for(let lane=0;lane<2;lane++)for(let n=0;n<40;n++){
   const k=(n/40+t*.32)%1,side=lane?1:-1;let radius=q.w*(.018+k*.077),
    px=cx+side*q.w*(.15+k*.37+Math.sin(n*2.37)*.038),py=cy+q.h*(k*.63),
    fog=ctx.createRadialGradient(px,py,0,px,py,radius);
   fog.addColorStop(0,'rgba(226,255,248,'+((.21+.15*Math.sin(n*1.86)**2)*(1-k)*q.ripple)+')');
   fog.addColorStop(.64,'rgba(116,225,230,'+(.105*(1-k)*q.ripple)+')');
   fog.addColorStop(1,'rgba(118,228,228,0)');ctx.fillStyle=fog;ctx.fillRect(px-radius,py-radius,radius*2,radius*2);
  }
 }
 if(this.foam&&q.ripple>.03){for(let side of [-1,1])for(let row=0;row<3;row++){let d=row/3,ww=q.w*(.25+d*.20),hh=q.h*(.10+d*.04);ctx.globalAlpha=(.63-d*.11)*Math.min(1,q.ripple*1.65);ctx.save();ctx.translate(cx+side*q.w*(.27+d*.21),cy+d*q.h*.30);ctx.rotate(side*(-.31-d*.09));ctx.drawImage(this.foam,-ww/2,Math.sin(t*2.3+row)*hh*.16-hh*.35,ww,hh*1.3);ctx.restore()}ctx.globalAlpha=1}
 for(let i=0;i<32;i++){let side=i%2?1:-1,z=i/32,xx=cx+side*q.w*(.14+z*.51+Math.sin(i*2.7)*.039),yy=cy+q.h*(z*.37+Math.cos(i*1.17)*.034),w=q.w*(.008+Math.sin(i*4.9)**2*.020),h=q.w*(.003+Math.cos(i*.9)**2*.005);ctx.fillStyle='rgba(200,254,252,'+(.03+.16*(1-z)*q.ripple)+')';ctx.beginPath();ctx.ellipse(xx,yy,w,h,Math.sin(i*.72)*.43,0,TAU);ctx.fill()}ctx.restore()}
 drawSea(){if(this.reduced||!this.glints)return;let L=this.layout,c=this.ctx,t=this.clock;c.save();c.globalCompositeOperation='screen';for(let g of (L.landscape&&this.wideGlints?this.wideGlints:this.glints)){let v=Math.max(0,Math.sin(t*1.71+g.phase));if(v<.18)continue;let x,y;if(L.landscape&&this.wideGlints){x=g.x*L.w;y=g.y*L.h}else if(L.landscape){x=L.shipPart.x+(g.x-.11)/.89*L.shipPart.w;y=g.y/.400*L.ground}else{x=g.x*L.w;y=g.y*L.h}if(y>=L.ground||L.landscape&&x<L.shipPart.x)continue;c.fillStyle='rgba(223,254,255,'+(v*v*.35)+')';let radius=g.r*Math.max(.7,L.w/570);c.beginPath();c.ellipse(x,y,radius*1.55,Math.max(.35,radius*.35),-.10,0,TAU);c.fill()}c.restore()}
 drawShip(b,d){let L=this.layout,c=this.ctx,q=this.boatMotion(b,d);if(!q)return;let sprite=this.shipSprite(b.color);if(q.ripple>.1)this.drawWake(q);let visibleLoaded=b.loaded;
 const pending=this.jobs.filter(j=>j.dest.boatKey===b.key&&this.clock<j.end);visibleLoaded-=pending.length;visibleLoaded=Math.max(0,visibleLoaded);
 let spring=this.reduced?0:visibleLoaded*Math.max(.7,L.base*.85);let jolt=this.jolts.get(b.key);if(!this.reduced&&jolt!==undefined){let a=this.clock-jolt;if(a>=0&&a<.52)spring+=Math.sin(a*16)*Math.exp(-a*7)*q.h*.009}
 q.y+=spring*(1-q.progress);
 // Rotation applies to hull, rigging, loading stencils, cars, ramp and
 // capacity sign together, while the water mask remains in world space.
 c.save();
 if(q.angle){const x=q.x+q.w*.5,y=q.y+q.h*.5;c.translate(x,y);c.rotate(q.angle);c.translate(-x,-y)}
 if(q.fold<.01)c.drawImage(sprite.source,q.x,q.y,q.w,q.h);
 else c.drawImage(sprite.body,q.x,q.y,q.w,q.h);
 // Draw real capacity markings and cargo exactly, individually. Existing
 // painted reference ship plate contains no cars and no fake seat markers.
 for(let i=0;i<b.capacity;i++){let spot=L.berth(d,i,b),x=q.x+(spot.x-q.orig.x)*q.w/q.orig.w,y=q.y+(spot.y-q.orig.y)*q.h/q.orig.h,w=spot.w*q.w/q.orig.w,h=spot.h*q.h/q.orig.h;
  c.save();c.lineWidth=Math.max(.85,q.w*.008);c.strokeStyle='rgba(255,250,226,.60)';c.lineJoin='round';
  // A pair of tyre stops and a stencilled car on the steel deck, not floating UI boxes.
  c.beginPath();c.moveTo(x-w*.55,y+h*.34);c.lineTo(x-w*.55,y+h*.44);c.lineTo(x-w*.32,y+h*.44);
  c.moveTo(x+w*.55,y+h*.34);c.lineTo(x+w*.55,y+h*.44);c.lineTo(x+w*.32,y+h*.44);c.stroke();
  if(i>=visibleLoaded){let ww=Math.min(w*.8,h*.68),hh=ww*.65;c.save();c.translate(x,y);c.scale(ww,hh);c.lineWidth=1.15/ww;c.beginPath();c.moveTo(-.47,.36);c.lineTo(-.47,-.02);c.lineTo(-.34,-.16);c.lineTo(-.24,-.43);c.lineTo(.22,-.43);c.lineTo(.36,-.16);c.lineTo(.46,-.02);c.lineTo(.46,.36);c.lineTo(.32,.36);c.lineTo(.32,.22);c.lineTo(-.32,.22);c.lineTo(-.32,.36);c.closePath();c.moveTo(-.32,-.12);c.lineTo(.32,-.12);c.stroke();c.restore()}c.restore();
  if(i<b.loaded&&!pending.some(j=>j.dest.slot===i)){
   let glow=this.rings.find(j=>j.key===b.key&&j.slot===i),age=glow?this.clock-glow.t:2;
   if(age>=0&&age<.55&&!this.reduced){c.save();c.globalAlpha=(1-age/.55)*.76;c.strokeStyle='#fff7c0';c.shadowColor='#ffcf6a';c.shadowBlur=6;c.lineWidth=Math.max(1.2,q.w*.009);rounded(c,x-w*(.55+age*.25),y-h*(.44+age*.14),w*(1.1+age*.5),h*(.88+age*.28),Math.max(1,q.w*.035));c.stroke();c.restore()}
   this.drawCar(b.color,'N',P(x,y),{w,h},1)}}
 if(q.fold>=.01){let m=sprite.ramp,cut=HINGE,f=q.fold,top=q.y+cut*q.h;
  // Pivot around the actual hinge. The outside of the loading gate rotates
  // back into view after passing edge-on, rather than sliding up the deck.
  const projected=Math.cos(f*Math.PI*.85),rh=q.h*(1-cut),thick=Math.max(1.2,q.w*.022)*Math.sin(f*Math.PI*.85);
  c.save();c.translate(q.x,top);c.scale(1,projected);if(Math.abs(projected)>.022)c.drawImage(m,0,0,q.w,rh);c.restore();
  if(thick>.45){c.save();c.strokeStyle=projected<0?'rgba(26,35,38,.78)':'rgba(249,231,173,.78)';c.lineWidth=thick;
   c.beginPath();c.moveTo(q.x+q.w*.151,top+projected*rh*.95);c.lineTo(q.x+q.w*.847,top+projected*rh*.95);c.stroke();c.restore()}
 }
 // A small enamel sign matches the original visual language and leaves livery visible.
 let next=this.state?.ferries?.[d]?.[b.index+1]?.color,txt=visibleLoaded+'/'+b.capacity,ww=q.w*.42,hh=Math.max(13,q.w*.12),x=q.x+(q.w-ww)/2,y=q.y+q.h*shipY(.302)-hh*.48;
 c.save();rounded(c,x,y,ww,hh,hh*.42);c.fillStyle=visibleLoaded===b.capacity?'rgba(152,101,28,.96)':'rgba(13,42,59,.90)';c.fill();c.strokeStyle=visibleLoaded===b.capacity?'#ffde82':'rgba(240,223,181,.86)';c.lineWidth=.9;c.stroke();c.fillStyle='#ffefd2';c.font='800 '+(hh*.72)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x+ww*(next?.37:.5),y+hh*.53);if(next){c.fillStyle='#ead9ad';c.beginPath();c.moveTo(x+ww*.64,y+hh*.34);c.lineTo(x+ww*.71,y+hh*.50);c.lineTo(x+ww*.64,y+hh*.66);c.fill();c.fillStyle=KEYCOL[next]||'#fff';c.beginPath();c.arc(x+ww*.83,y+hh*.5,hh*.28,0,TAU);c.fill();c.strokeStyle='#ffebbb';c.stroke()}c.restore();c.restore()
 }
 pointForCar(id){let c=this.state?.cars.find(a=>a.id===id);if(!c)return null;let p=this.layout.xy(c.x,c.y),r=this.canvas.getBoundingClientRect();return {x:r.left+p.x,y:r.top+p.y}}
 pick(clientX,clientY){if(!this.state||this._lost)return null;let L=this.layout,r=this.canvas.getBoundingClientRect(),x=clientX-r.left,y=clientY-r.top,best=null,dist=1000;
 for(let c of this.state.cars){let p=L.xy(c.x,c.y),dx=(p.x-x)/Math.max(21,L.cw*.55),dy=(p.y-y)/Math.max(21,L.ch*.52),d=dx*dx+dy*dy;if(d<1.17&&d<dist){best=c.id;dist=d}}return best
 }
 route(id,path,dest,boat,from=null){let L=this.layout,pts=[],fromWait=from!=null;if(fromWait){let p=L.waitAt(from);pts.push(P(p.x,p.y))}
 else for(let q of path||[]){pts.push(L.xy(q.x,q.y))}
 if(!pts.length)pts.push(L.xy(0,0));
 const end=dest.type==='wait'?L.waitAt(dest.slot):L.berth(dest.dock,dest.slot,boat);
 if(dest.type==='wait'){
   if(L.landscape){let lane=L.w*.522;pts.push(P(pts.at(-1).x,L.routeLaneY),P(lane,L.routeLaneY),P(lane,L.h*.792),P(end.x,L.h*.792))}
   else pts.push(P(pts.at(-1).x,L.wait.y+L.wait.h*1.15),P(end.x,L.wait.y+L.wait.h*1.15))
 }else{
  let ramp=L.ramp(dest.dock);
  if(!fromWait){if(L.landscape){let lane=L.w*.522;pts.push(P(pts.at(-1).x,L.routeLaneY),P(lane,L.routeLaneY),P(lane,L.h*.605),P(ramp.x,L.h*.605))}
   else {let q=L.wait,needed=Math.max(this.state?.waiting?.length||0,0),choices=[L.w*.087,L.w*.913];for(let z=needed;z<(this.state?.waitingCapacity||5);z++)choices.push(L.waitAt(z).x);let prev=pts.at(-1),bx=needed>=(this.state?.waitingCapacity||5)?(dest.dock===0?L.w*.087:L.w*.913):choices.sort((a,b)=>Math.abs(a-prev.x)+Math.abs(a-ramp.x)*1.5-Math.abs(b-prev.x)-Math.abs(b-ramp.x)*1.5)[0];pts.push(P(bx,q.y+q.h*1.12),P(bx,q.y-q.h*.10),P(ramp.x,q.y-q.h*.10))}}
  pts.push(ramp,P(ramp.x,L.ships[dest.dock].y+L.ships[dest.dock].h*shipY(.835)));
  // Align with the marked lane before stopping: the moving car and its
  // parked sprite share heading and footprint at the handoff.
  pts.push(P(end.x,end.y+end.h*.47));
 }pts.push(end);return pathCurve(pts)
 }
 animate(r){if(!r?.ok||!r.after)return;let now=this.clock,before=r.before,known=new Map((before.boats||[]).filter(Boolean).map(b=>[b.key,b]));for(let b of r.arrivals||[])known.set(b.key,b);
 const starts=new Map(),finishes=new Map(),autoPrevious=new Map(),pendingByDock=[now,now],red=this.reduced,waitThisTurn=new Map();this.select=[];this.lanePreview=null;
 const headway=red?.075:.28;
 // Reserve both the entry aisle and the arrival slot even across rapid taps.
 // The logical dispatch remains instant, while cars physically follow each other.
 let lastGrid=this.jobs.filter(j=>j.from==null).reduce((a,j)=>Math.max(a,j.start),-Infinity);
 let loc=this.layout;const stride=Math.max(255,loc.h*.66,loc.w*.43);
 for(let j of this.jobs){if(j.dest.boatKey)finishes.set(j.dest.boatKey,Math.max(finishes.get(j.dest.boatKey)||0,j.end))}
 // Read the core's chronological ferry events. It may service an older
 // waiting car immediately, or launch multiple ferries with one drawn convoy.
 for(let [i,e] of (r.events||[]).entries()){
   if(e.type==='board'||e.type==='wait'){
    let car=before.cars.find(c=>c.id===e.id)||before.waiting.find(c=>c.id===e.id)||{id:e.id,color:e.color,dir:'N'},d=e.type==='board'?{type:'boat',boatKey:e.boatKey,dock:e.dock,slot:e.slot}:{type:'wait',slot:e.slot};
    const isAuto=e.type==='board'&&e.source!=='convoy',boat=known.get(d.boatKey),already=isAuto?waitThisTurn.get(e.id)||this.jobs.find(j=>j.id===e.id&&j.dest.type==='wait'):null;
    const originalSlot=isAuto?before.waiting.findIndex(c=>c.id===e.id):-1,from=isAuto?(already?.dest.slot??(originalSlot>=0?originalSlot:e.source.slot)):null;
    let start=Math.max(now+(red?.037:.12)*i,already?already.end+.025:now,d.type==='boat'?(this.arrivals.get(d.boatKey)?.end||now)-.21:now);
    if(isAuto)start=Math.max(start,(autoPrevious.get(d.boatKey)??-Infinity)+(red?.04:.29));
    if(!isAuto){start=Math.max(start,lastGrid+headway);lastGrid=start}
    let params={id:e.id,c:car,heading:isAuto?'N':this.parkedFacing(car,before),path:r.paths[e.id]||[],dest:d,boat,from:isAuto?from:null,start};let curve=this.route(e.id,params.path,d,boat,params.from),duration=red?.26:clamp(.51+curve.length/stride,.72,2.85);
    if(isAuto&&finishes.has(d.boatKey)){start=Math.max(start,finishes.get(d.boatKey)+(red?.035:.18)-duration);params.start=start}if(isAuto)autoPrevious.set(d.boatKey,start);
    if(!red&&d.type==='boat'&&finishes.has(d.boatKey))start=Math.max(start,finishes.get(d.boatKey)+.19-duration);
    if(!isAuto)lastGrid=start;params.start=start;
    let j={...params,curve,layoutVersion:this.layoutVersion||0,duration,end:start+duration};
    this.jobs.push(j);if(e.type==='wait')waitThisTurn.set(e.id,j);if(d.type==='boat')finishes.set(d.boatKey,Math.max(finishes.get(d.boatKey)||0,j.end));starts.set(e.id,start)
   }else if(e.type==='depart'){
     let b=e.boat,home=this.arrivals.get(e.boatKey)?.end||now,from=Math.max(home+.04,finishes.get(e.boatKey)||now)+.08,end=from+(red?.30:1.63);this.boatJobs.push({b,d:e.dock,start:from,end});pendingByDock[e.dock]=end
   }else if(e.type==='arrive'){
     let start=pendingByDock[e.dock],end=start+(red?.26:1.12);this.arrivals.set(e.boat.key,{start,end,d:e.dock})
   }
 }
 this.state=r.after;this._dirty=true;this.render()
 }
 drawMovers(){let L=this.layout,t=this.clock;for(let j of this.jobs){if(t>=j.end)continue;let u=clamp((t-j.start)/j.duration,0,1);if(j.from!=null&&t<j.start){if(!this.jobs.some(k=>k!==j&&k.id===j.id&&k.end<=j.start&&t<k.end)){let p=L.waitAt(j.from);this.drawCar(j.c.color,'N',p,p,.90)}continue}
 if(j.layoutVersion!==this.layoutVersion){j.curve=this.route(j.id,j.path,j.dest,j.boat,j.from);j.layoutVersion=this.layoutVersion}let curve=j.curve,p=curve.at(ease(u)),angle=p.angle,heading=j.heading||j.c.dir||'N',startAngle=DIRA.indexOf(heading)*Math.PI/2;
 // Keep the queued car's visible parked heading; when a follower needs to
 // pivot, animate the shortest angular turn instead of snapping at start.
 const turn=ease(clamp(u/.16,0,1));
 if(u<.16){const delta=Math.atan2(Math.sin(angle-startAngle),Math.cos(angle-startAngle));angle=startAngle+delta*turn}
 const dir=t<j.start?heading:DIRA[((Math.round(angle/(Math.PI/2))%4)+4)%4],base=L.carBox(dir,j.c.y),dest=j.dest.type==='wait'?L.waitAt(j.dest.slot):L.berth(j.dest.dock,j.dest.slot,j.boat);
 // Interpolate the *same bitmap scale* that will actually be painted at each
 // endpoint. Side and end views have different trim sizes in the photo atlas:
 // interpolating rectangles instead made a car change size with steering.
 const unit=(dims,d)=>{let b=this.imgs.cars[d];return Math.min(dims.w/b.width,dims.h/b.height)};
 let K=(j.from!=null?unit(L.waitAt(j.from),'N')*.90:unit(L.carBox(heading,j.c.y),heading)),endK=unit(dest,'N')*(j.dest.type==='wait'?.90:1);
 // Atlas side/end photos use different pixel scales. Normalize to the actual
 // road view for each heading, and complete the perspective change by the ramp.
 const roadK=unit(base,dir),roadStartK=unit(L.carBox(heading,j.c.y),heading),roadNorthK=unit(L.carBox('N',j.c.y),'N');
 const blend=ease(clamp((u-.12)/.77,0,1));let s=roadK*((K/roadStartK)*(1-blend)+endK/roadNorthK*blend);
 let bit=this.imgs.cars[dir],dims={w:bit.width*s,h:bit.height*s};
 if(t<j.start){let b=j.path[0];if(b){let p=L.xy(b.x,b.y);this.drawCar(j.c.color,dir,p,base)}continue}if(!this.reduced){p.y-=.85*Math.sin(u*Math.PI);if(j.dest.type==='boat'&&u>.65&&u<.91)p.y-=Math.sin((u-.65)/.26*Math.PI)*Math.max(1.0,L.base*1.8)}let theta=angle-Math.round(angle/(Math.PI/2))*Math.PI/2;this.drawCar(j.c.color,dir,p,dims,1,theta)}
 }
 emitSound(name){try{this.onSound?.(name)}catch{}}
 frame(ms){let dt=this.last===null?0:clamp((ms-this.last)*.001,0,.30);this.last=ms;this.clock+=dt;if(!this.imgs||!this.state)return;
 const t=this.clock;for(let j of this.jobs){if(t>=j.end&&!j.settled){j.settled=true;if(j.dest.boatKey){this.jolts.set(j.dest.boatKey,t);this.rings.push({key:j.dest.boatKey,slot:j.dest.slot,t});this.emitSound('dock')}}}
 for(let d of this.boatJobs){if(t>=d.start&&!d.bell){d.bell=true;this.emitSound('bell')}if(t>=d.start+(d.end-d.start)*.24&&!d.horn){d.horn=true;this.emitSound('depart')}}
 for(let a of this.arrivals.values())if(t>=a.start&&!a.water){a.water=true;this.emitSound('splash')}
 let active=this.jobs.some(j=>t<j.end)||this.boatJobs.some(j=>t<j.end)||[...this.arrivals.values()].some(j=>t<j.end)||this.rings.some(j=>t-j.t<.55);
 if(active||this._dirty||(!this.reduced&&ms-(this.lastDraw||0)>48)){this.render();this.lastDraw=ms}
 this.jobs=this.jobs.filter(j=>j.end>t);this.boatJobs=this.boatJobs.filter(j=>j.end>t);this.rings=this.rings.filter(j=>t-j.t<.58);for(let [k,a] of this.arrivals)if(a.end+1<t)this.arrivals.delete(k)
 }
 render(){if(!this.imgs||!this.state||!this.layout||!this.staticLayer||this._lost||this.ctx.isContextLost?.())return;let c=this.ctx,L=this.layout;c.setTransform(this.dpr,0,0,this.dpr,0,0);c.imageSmoothingQuality='high';c.drawImage(this.staticLayer,0,0,L.w,L.h);this.drawSea();
 const ships=[...(this.boatJobs||[]).map(d=>({d:d.d,b:d.b})),...(this.state.boats||[]).map((b,d)=>({b,d})).filter(v=>v.b)];for(let {b,d} of ships)this.drawShip(b,d);
 this.drawWait();
 let activeRoute=this.lanePreview?null:this.jobs.find(j=>this.clock>=j.start&&this.clock<j.end);
 if(this.lanePreview){let j=this.lanePreview;if(j.layoutVersion!==this.layoutVersion){j.curve=this.route(j.id,j.path,j.dest,j.boat);j.layoutVersion=this.layoutVersion}this.drawRouteInk(j.curve,0,.98)}
 else if(activeRoute&&!this.reduced){let j=activeRoute,u=clamp((this.clock-j.start)/j.duration,0,1);if(j.layoutVersion!==this.layoutVersion){j.curve=this.route(j.id,j.path,j.dest,j.boat,j.from);j.layoutVersion=this.layoutVersion}this.drawRouteInk(j.curve,ease(u),.88*(1-ease(clamp((u-.71)/.29,0,1))))}
 for(const q of this.state.cars)this.asphaltArrow(q);
 let order=this.state.cars.slice().sort((a,b)=>a.y-b.y||a.x-b.x);for(let q of order){let p=L.xy(q.x,q.y),dir=this.parkedFacing(q),dims=L.carBox(dir,q.y),active=this.select.includes(q.id);if(active)this.drawCue(q,true);this.drawCar(q.color,dir,p,dims,1,0,active)}
 const sel=this.select.map(id=>this.state.cars.find(c=>c.id===id)).filter(Boolean);if(sel.length>1){c.save();c.strokeStyle='#5de7fe';c.lineWidth=Math.max(2.4,L.base*2.8);c.setLineDash([2.5,5.5]);c.lineCap='round';c.shadowColor='#1b75ec';c.shadowBlur=3;for(let i=1;i<sel.length;i++){let a=L.xy(sel[i-1].x,sel[i-1].y),b=L.xy(sel[i].x,sel[i].y),v=P(b.x-a.x,b.y-a.y),l=Math.hypot(v.x,v.y);if(l<1)continue;c.beginPath();c.moveTo(a.x+v.x*.23,a.y+v.y*.23);c.lineTo(b.x-v.x*.23,b.y-v.y*.23);c.stroke()}c.restore()}
 this.drawMovers();this._dirty=false
 }
 dispose(){this.canvas.removeEventListener('contextlost',this.onContextLoss);this.canvas.removeEventListener('contextrestored',this.onContextRestore);this.jobs=[];this.boatJobs=[];this.arrivals.clear();this.colors.clear();this.shadows.clear();this.jolts.clear();this.rings=[];if(this.staticLayer){this.staticLayer.width=1;this.staticLayer.height=1;this.staticLayer=null}this.imgs=null}
}
function ctxSave(c){c.save()}
