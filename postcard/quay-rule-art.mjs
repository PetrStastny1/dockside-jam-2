/** Original painted dispatch pennants, drawn locally. They have no physics or hit geometry. */
const CREAM='#fff3d4', NAVY='#193c47', GOLD='#f4bf59', MINT='#9fe4cf', CORAL='#f68a65';
const names=new Set(['exp','link1','link2','turn','panL','panR','nodwell','scaleboard','turnboard','oneTurn']);
export function isQuayEmblem(kind){return names.has(String(kind).split(':')[0]);}
function shape(g,points,fill,stroke=CREAM,line=5){
 g.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];if(i)g.lineTo(x,y);else g.moveTo(x,y)}
 g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke()}
}
function line(g,xy,color,width){
 g.beginPath();for(let i=0;i<xy.length;i+=2){if(i)g.lineTo(xy[i],xy[i+1]);else g.moveTo(xy[i],xy[i+1])}g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function disk(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function num(g,n,x,y,size,c=CREAM){
 g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font='900 '+size+'px system-ui, sans-serif';g.fillText(String(n),x,y);
}
// Two cargo silhouettes (never 1/2 or left/right arrows). The same emblems
// also sit on the scale pans, so their meaning survives monochrome screenshots.
function cargo(g,x,y,h,triangle,color,ink){
 if(triangle){shape(g,[[x-h,y+h*.68],[x,y-h*.92],[x+h,y+h*.68]],color,ink,Math.max(1,h*.11));line(g,[x-h*.36,y+h*.30,x+h*.36,y+h*.30],ink,Math.max(1,h*.13));}
 else{shape(g,[[x-h*.78,y-h*.72],[x+h*.78,y-h*.72],[x+h*.78,y+h*.7],[x-h*.78,y+h*.7]],color,ink,Math.max(1,h*.11));line(g,[x-h*.43,y+h*.36,x+h*.43,y-h*.38],ink,Math.max(1,h*.14));}
}
/** Draw at 160² like the existing roof signs. Every mechanism has its own exterior silhouette. */
export function drawQuayEmblem(g,kind){
 const [k,value='0',sub='0']=kind.split(':'),v=+value||0;
 if(!names.has(k))return false;
 g.save();g.lineJoin=g.lineCap='round';g.shadowColor='rgba(12,30,40,.44)';g.shadowBlur=5;g.shadowOffsetY=3;
 const noShadow=()=>{g.shadowBlur=g.shadowOffsetY=0};
 if(k==='exp'){
  shape(g,[[13,41],[102,41],[149,78],[102,117],[13,117],[36,78]],'#075b72');noShadow();
  for(const x of [51,82])line(g,[x,59,x+25,78,x,97],CREAM,12);
 }else if(k==='link1'||k==='link2'){
  g.beginPath();g.roundRect(11,28,138,101,32);g.fillStyle=k==='link1'?'#844026':'#714025';g.fill();g.lineWidth=7;g.strokeStyle=CREAM;g.stroke();noShadow();
  g.save();g.translate(48,79);g.rotate(-.63);for(const y of [-12,11]){g.beginPath();g.roundRect(-12,y-17,24,34,11);g.lineWidth=7;g.strokeStyle=GOLD;g.stroke()}g.restore();num(g,k==='link1'?1:2,103,78,74);
 }else if(k==='oneTurn'){
  // One dispatch: a tiny vehicle nose, wheels and a rightward arrow.
  g.beginPath();g.roundRect(11,42,138,76,23);g.fillStyle=NAVY;g.fill();g.lineWidth=7;g.strokeStyle=CREAM;g.stroke();noShadow();
  shape(g,[[25,78],[35,76],[45,61],[68,61],[78,76],[88,78],[88,91],[25,91]],CREAM,null);
  for(const x of [40,74])disk(g,x,92,7,GOLD);line(g,[96,78,129,78,118,65],GOLD,7);line(g,[129,78,118,90],GOLD,7);
 }else if(k==='turn'||k==='turnboard'){
  shape(g,[[29,19],[109,19],[139,50],[139,126],[103,145],[24,131],[19,41]],'#345669');noShadow();
  if(k==='turnboard'){
   // Counting *turns*, not seconds: the dial advances only on a dispatched car.
   const max=Math.min(12,Math.max(1,+sub||1)),active=Math.min(max,Math.max(0,v));
   for(let i=0;i<max;i++){const a=-Math.PI*.83+i/Math.max(1,max-1)*Math.PI*1.65;disk(g,78+49*Math.cos(a-1.57),78+46*Math.sin(a-1.57),5.4,i<active?GOLD:'#677e84')}
   num(g,v,79,76,69);
   // A miniature car under the count means cars sent, not ferry seats or seconds.
   shape(g,[[53,112],[58,110],[65,101],[80,101],[88,110],[94,112],[94,119],[53,119]],v<=1?CORAL:GOLD,null);
   disk(g,63,120,4,CREAM);disk(g,85,120,4,CREAM);line(g,[102,113,116,113,110,107],CREAM,4);
  }else{
   line(g,[51,114,51,43],CREAM,9);shape(g,[[55,42],[113,42],[95,61],[112,75],[55,75]],GOLD,null);
   line(g,[43,116,69,116],CREAM,7);
  }
 }else if(k==='panL'||k==='panR'){
  const left=k==='panL',fill=left?'#14666e':'#703b63';
  g.beginPath();g.roundRect(17,29,127,99,left?40:14);g.fillStyle=fill;g.fill();g.lineWidth=7;g.strokeStyle=CREAM;g.stroke();noShadow();
  cargo(g,80,80,35,left,CREAM,fill);
 }else if(k==='nodwell'){
  g.beginPath();g.roundRect(18,20,124,122,23);g.fillStyle=NAVY;g.fill();g.lineWidth=7;g.strokeStyle=CREAM;g.stroke();noShadow();num(g,'P',78,78,92);line(g,[33,125,124,34],CORAL,12);
 }else if(k==='scaleboard'){
  g.beginPath();g.roundRect(5,22,150,117,20);g.fillStyle=NAVY;g.fill();g.lineWidth=6;g.strokeStyle=CREAM;g.stroke();noShadow();
  const a=Math.max(-1,Math.min(1,v))*17,l=57+a,r=57-a;
  line(g,[80,45,80,116],CREAM,6);line(g,[60,119,101,119],CREAM,7);line(g,[25,l,135,r],GOLD,7);
  for(const [x,y,side] of [[37,l,true],[123,r,false]]){const lag=side?v<0:v>0,c=lag?CREAM:side?MINT:'#ecc6e4';
   line(g,[x,y+3,x-16,y+35,x+16,y+35,x,y+3],c,lag?6:4);
   shape(g,[[x-19,y+34],[x+19,y+34],[x+10,y+44],[x-11,y+44]],c,null);cargo(g,x,y+28,11,side,c,NAVY);}

  disk(g,80,57,7,GOLD);
 }
 g.restore();return true;
}
export function ruleRoofMarks(rules,id,s){
 // Commit marks are removed on dispatch, not at an arbitrary point in its driving animation.
 if(!rules?.length||!s.cars.some(c=>c.id===id))return [];
 const marks=[];
 for(const r of rules){
  const k=r.type==='express'&&id===r.car?'exp':r.type==='deadline'&&id===r.car?'turn':r.type==='tandem'?(id===r.first?'link1':id===r.second?'link2':''):r.type==='balance'?(r.left?.includes(id)?'panL':r.right?.includes(id)?'panR':''):'';
  if(k)marks.push({kind:k,color:'turquoise',id});
 }
 return marks;
}
/** Counters are derived from the exact committed state, so Undo, tow and reload restore them too. */
export function signalBoards(rules,s,demoType){
 const parked=new Set(s.cars.map(c=>c.id)),signals=[];
 for(const rule of rules||[]){
  if(rule.type==='deadline'&&parked.has(rule.car)){signals.push({kind:'turnboard:'+Math.max(0,rule.by-s.moves)+':'+rule.by,rule});continue}
  if(rule.type==='balance'){
   const gone=ids=>ids.filter(id=>!parked.has(id)).length,l=gone(rule.left),r=gone(rule.right);
   if(l<rule.left.length||r<rule.right.length)signals.push({kind:'scaleboard:'+(l-r),rule});continue
  }
  if(rule.type==='express'&&demoType==='express'&&parked.has(rule.car))signals.push({kind:'nodwell',rule});
 }
 return signals;
}
