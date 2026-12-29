/** Original painted dispatch pennants, drawn locally. They have no physics or hit geometry. */
const CREAM='#fff3d4', NAVY='#193c47', GOLD='#f4bf59', CORAL='#f68a65';
const names=new Set(['exp','link1','link2','chain','turn','panL','panR','nodwell','scaleboard']);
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
// Two loads everybody knows without a word: a round barrel and a square crate. The same two hang on the scale.
function barrel(g,x,y,h){
 g.save();g.translate(x,y);g.scale(h/40,h/40);g.lineJoin=g.lineCap='round';
 g.beginPath();g.moveTo(-24,-38);g.quadraticCurveTo(-42,0,-24,38);g.quadraticCurveTo(0,46,24,38);g.quadraticCurveTo(42,0,24,-38);g.quadraticCurveTo(0,-46,-24,-38);g.closePath();
 g.fillStyle='#d58a3c';g.fill();g.lineWidth=4.5;g.strokeStyle='#5b3216';g.stroke();
 g.lineWidth=3;for(const a of [-11,11]){g.beginPath();g.moveTo(a,-41);g.quadraticCurveTo(a*1.75,0,a,41);g.stroke()}
 g.lineWidth=8;g.strokeStyle='#f6e3b5';for(const [yy,w] of [[-20,31],[20,31]]){g.beginPath();g.moveTo(-w,yy);g.quadraticCurveTo(0,yy+7,w,yy);g.stroke()}
 g.restore();
}
function crate(g,x,y,h){
 g.save();g.translate(x,y);g.scale(h/40,h/40);g.lineJoin='miter';
 g.fillStyle='#e2b266';g.fillRect(-37,-37,74,74);g.lineWidth=4;g.strokeStyle='#6b4a1f';for(const a of [-12,12]){g.beginPath();g.moveTo(-34,a);g.lineTo(34,a);g.stroke()}
 g.lineWidth=17;g.strokeStyle='#6b4a1f';g.beginPath();g.moveTo(-29,29);g.lineTo(29,-29);g.stroke();g.lineWidth=11;g.strokeStyle='#f6dca2';g.stroke();
 g.lineWidth=11;g.strokeStyle='#f6dca2';g.strokeRect(-32,-32,64,64);g.lineWidth=4;g.strokeStyle='#6b4a1f';g.strokeRect(-38,-38,76,76);g.strokeRect(-26,-26,52,52);
 g.restore();
}
const cargo=(g,x,y,h,left)=>(left?barrel:crate)(g,x,y,h);
/** Draw at 160² like the existing roof signs. Every mechanism has its own exterior silhouette. */
export function drawQuayEmblem(g,kind){
 const [k,value='0']=kind.split(':'),v=+value||0;
 if(!names.has(k))return false;
 g.save();g.lineJoin=g.lineCap='round';g.shadowColor='rgba(12,30,40,.44)';g.shadowBlur=5;g.shadowOffsetY=3;
 const noShadow=()=>{g.shadowBlur=g.shadowOffsetY=0};
 if(k==='exp'){
  // A bolt, never an arrow: an arrow on a roof would read as the way the car drives.
  shape(g,[[80,6],[154,78],[80,150],[6,78]],'#0d6b8a',CREAM,8);noShadow();
  shape(g,[[92,26],[48,86],[76,86],[66,130],[112,68],[84,68]],'#ffd34d','#5a3c00',5);
 }else if(k==='link1'||k==='link2'){
  g.beginPath();g.arc(80,77,63,0,Math.PI*2);g.fillStyle=k==='link1'?'#c2541d':'#7a3d1f';g.fill();g.lineWidth=7;g.strokeStyle=CREAM;g.stroke();noShadow();
  g.lineWidth=5;g.strokeStyle=GOLD;g.setLineDash([13,9]);g.beginPath();g.arc(80,77,51,0,Math.PI*2);g.stroke();g.setLineDash([]);num(g,k==='link1'?1:2,80,81,88);
 }else if(k==='chain'){
  noShadow();for(const [w,c] of [[34,'#4a2a10'],[20,GOLD]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.ellipse(80,80,50,34,0,0,Math.PI*2);g.stroke()}
 }else if(k==='turn'){
  // A signal flag with the number of cars that may still leave, this one included. Red on its last call.
  const last=v<=1;line(g,[24,20,24,146],CREAM,17);line(g,[24,20,24,146],'#7a4a22',9);
  shape(g,[[30,22],[150,22],[128,69],[150,116],[30,116]],last?'#d43a2f':'#f2b52f',CREAM,7);noShadow();num(g,v,78,72,86,last?CREAM:'#173a47');
 }else if(k==='panL'||k==='panR'){
  const left=k==='panL';
  g.beginPath();if(left)g.arc(80,78,64,0,Math.PI*2);else g.roundRect(18,16,124,124,16);g.fillStyle=left?'#0f5a66':'#5d2f55';g.fill();g.lineWidth=7;g.strokeStyle=CREAM;g.stroke();noShadow();
  cargo(g,80,78,left?42:38,left);
 }else if(k==='nodwell'){
  g.beginPath();g.roundRect(18,20,124,122,23);g.fillStyle=NAVY;g.fill();g.lineWidth=7;g.strokeStyle=CREAM;g.stroke();noShadow();num(g,'P',78,78,92);line(g,[33,125,124,34],CORAL,12);
 }else if(k==='scaleboard'){
  g.beginPath();g.roundRect(5,14,150,132,20);g.fillStyle=NAVY;g.fill();g.lineWidth=6;g.strokeStyle=CREAM;g.stroke();noShadow();
  // Every car sent lands on its pan. The light pan, drawn in coral, is the one that is due.
  const a=Math.max(-1,Math.min(1,v))*17,l=44+a,r=44-a;
  line(g,[80,34,80,131],CREAM,7);line(g,[58,133,102,133],CREAM,8);line(g,[39,l,121,r],GOLD,8);disk(g,80,42,8,GOLD);
  for(const [x,y,left] of [[39,l,true],[121,r,false]]){line(g,[x,y,x-20,y+52],CREAM,3);line(g,[x,y,x+20,y+52],CREAM,3);cargo(g,x,y+33,17,left);shape(g,[[x-26,y+51],[x+26,y+51],[x+16,y+62],[x-16,y+62]],v&&(v<0)===left?CORAL:CREAM,null);}
 }
 g.restore();return true;
}
export function ruleRoofMarks(rules,id,s){
 // Commit marks are removed on dispatch, not at an arbitrary point in its driving animation.
 if(!rules?.length||!s.cars.some(c=>c.id===id))return [];
 const marks=[];
 for(const r of rules){
  const k=r.type==='express'&&id===r.car?'exp':r.type==='deadline'&&id===r.car?'turn:'+Math.max(0,r.by-s.moves):r.type==='tandem'?(id===r.first?'link1':id===r.second?'link2':''):r.type==='balance'?(r.left?.includes(id)?'panL':r.right?.includes(id)?'panR':''):'';
  if(k)marks.push({kind:k,color:'turquoise',id});
 }
 return marks;
}
/** Counters are derived from the exact committed state, so Undo, tow and reload restore them too. */
export function signalBoards(rules,s,demoType){
 const parked=new Set(s.cars.map(c=>c.id)),signals=[];
 for(const rule of rules||[]){
  if(rule.type==='balance'){
   const gone=ids=>ids.filter(id=>!parked.has(id)).length,l=gone(rule.left),r=gone(rule.right);
   if(l<rule.left.length||r<rule.right.length)signals.push({kind:'scaleboard:'+(l-r),rule});continue
  }
  if(rule.type==='express'&&demoType==='express'&&parked.has(rule.car))signals.push({kind:'nodwell',rule});
 }
 return signals;
}
