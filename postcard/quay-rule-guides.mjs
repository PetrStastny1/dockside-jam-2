import {signalBoards} from './quay-rule-art.mjs';
import {destination,preview} from './rework-core.mjs';
import {openWaitingSlots} from './waiting-slots.mjs';
import {waitPoint} from './three-paths.mjs';

// An express car skips this real available bay. Never place its crossed P on water.
export function expressDemoBay(s){return openWaitingSlots(s).slice().sort((a,b)=>Math.abs(a-2)-Math.abs(b-2)||a-b)[0]??null}

export function balanceCatchup(s){
 const r=s.rules?.find(r=>r.type==='balance');if(!r||s.status!=='playing')return [];
 const parked=new Set(s.cars.map(c=>c.id)),gone=ids=>ids.filter(id=>!parked.has(id)).length,diff=gone(r.left)-gone(r.right);
 if(!diff)return [];return (diff>0?r.right:r.left).filter(id=>parked.has(id)&&preview(s,id).ok);
}
export function pendingTandem(s){
 const live=new Set(s.cars.map(c=>c.id)),r=s.rules?.find(r=>r.type==='tandem'&&!live.has(r.first)&&live.has(r.second));
 if(!r)return null;const p=preview(s,r.second);return {rule:r,car:r.second,blocker:p.blockerId||null};
}

/** These markers are camera-facing decals only. Never change a car, ferry, route or input. */
export function updateDispatchSigns(h){
 const w=h.world,s=h.state;if(!w||!s)return;
 h.nextTandem=pendingTandem(s);h.catchupCars=h.nextTandem?[]:balanceCatchup(s);
 const board=h.quaySignals??=[]; const data=signalBoards(s.rules,s,h.ruleLesson?.type);
 for(let i=0;i<Math.max(board.length,data.length);i++){
  let b=board[i];const entry=data[i];
  if(!entry){b.visible=false;continue}
  // A cutout signal stands in the empty strip between the two ramps. Keep the two
  // signs (tide & balance) separate if a late board combines the two conditions.
  const mat=w.symbolMaterial(entry.kind,'turquoise');
  if(!b){b=new w.THREE.Sprite(mat);b.name='dispatch-signal';b.renderOrder=10;board.push(b);w.scene.add(b)}
  b.visible=true;b.material=mat;b.userData.rule=entry.rule;b.userData.emblem=entry.kind;
  if(entry.kind==='nodwell'){
   const slot=expressDemoBay(s);if(slot===null){b.visible=false;continue}
   const p=waitPoint(w,slot);b.position.set(p.x,.29,p.z);b.scale.setScalar(.57);
  }else{b.position.set((w.A.x+w.B.x)*.5,.57+i*.74,w.EDGE-.78);b.scale.setScalar(.96)}
 }
}
/** The rope between a linked pair. It lies over the roofs of both parked cars, so the pair reads without any text. */
export function drawChain(h){
 const w=h.world,r=h.state?.rules?.find(r=>r.type==='tandem'),links=h.chainLinks??=[],a=r&&badge(h,r.first,'link1'),b=r&&badge(h,r.second,'link2');let n=0;
 if(a&&b&&h.cars.get(r.first).userData.status==='parked'&&h.cars.get(r.second).userData.status==='parked'&&h.state.status!=='won'){
  const p=markPoint(h,h.cars.get(r.first),h.chainA??=a.position.clone())&&h.chainA,q=markPoint(h,h.cars.get(r.second),h.chainB??=b.position.clone())&&h.chainB,length=Math.hypot(q.x-p.x,q.z-p.z);n=Math.max(3,Math.round(length/.17));
  for(let i=0;i<n;i++){let o=links[i];if(!o){o=links[i]=new w.THREE.Sprite(w.symbolMaterial('chain','turquoise').clone());o.name='pair-chain';o.renderOrder=9;w.scene.add(o)}
   const k=(i+.5)/n;o.visible=true;o.position.set(p.x+(q.x-p.x)*k,.36,p.z+(q.z-p.z)*k);o.scale.setScalar(.21);o.material.rotation=Math.atan2(p.z-q.z,q.x-p.x)}
 }
 for(let i=n;i<links.length;i++)links[i].visible=false;
}
function badge(h,id,kind){const c=h.cars.get(id);return c?.visible&&c.signs?.find(b=>b.visible&&(!kind||b.userData.markerKind===kind))}
function markPoint(h,m,out){if(!m)return false;m.updateWorldMatrix(true,false);m.getWorldPosition(out);return true;}
function ferryFor(h,id,out){
 const s=h.state,c=s.cars.find(c=>c.id===id);if(!c)return false;
 const d=destination(s,c);
 if(d>=0&&s.boats[d]){const f=h.ferries.get(s.boats[d].key);if(f?.visible){f.updateWorldMatrix(true,false);f.localToWorld(out.set(0,.56,h.world.STERN+.20));return true}}
 // A later boat is visible in the maritime schedule. Point to it instead of pretending
 // that a closed or differently coloured boat at the ramp can receive the car now.
 for(const row of h.world.previews||[])for(const p of row)if(p.visible&&p.userData.color===c.color){p.getWorldPosition(out);return true}
 return false;
}
export function ruleLessonAt(s,level){
 const type=level?.demoRule||({21:'express',41:'tandem',61:'deadline',81:'balance'})[level?.number];
 return (s.rules||[]).find(r=>r.type===type)||null;
}
export function firstLessonCar(r,level){return level?.demoCar||(r?.car??r?.first??r?.left?.[0])||null}
export function drawDispatchLesson(h,t){
 const pending=h.nextTandem,r=pending?.rule||h.ruleLesson,s=h.state;if(!r||(!pending&&(s.status!=='playing'||s.moves>1)))return;
 if(pending&&s.status==='lost'){const stuck=h.cars.get(pending.car),wall=h.cars.get(pending.blocker);if(stuck?.visible)stuck.glow.visible=true;if(wall?.visible)wall.glow.visible=true;return;}
 // At most the teaching move and its immediate consequence; never autoplay.
 const w=h.world,stage=h.reduced?.6:((t-h.introAt)%2.65)/2.65;
 const a=h.demoA,b=h.demoB,token=h.demoToken,signal=h.quaySignals?.find(x=>x.visible&&x.userData.rule===r);
 let from,to,sign,cid;
 if(r.type==='express'){
  cid=r.car;sign=badge(h,cid,'exp');
  from=markPoint(h,sign,a);to=ferryFor(h,cid,b);
 }else if(r.type==='tandem'){
  // The second car is the only next choice: it stays lit until it leaves.
  if(pending){const car=h.cars.get(r.second);if(car?.visible)car.glow.visible=true}
  return; // before that the rope and the pulsing number 1 say it
 }else if(r.type==='deadline'){
  cid=r.car;sign=h.cars.get(cid)?.signs?.find(b=>b.visible&&String(b.userData.markerKind).startsWith('turn:'));
  // When the flagged car is behind another, the glowing car opens its way first. Then the flag points to its ferry.
  if(s.moves===0&&h.demoCar!==cid)return;
  from=markPoint(h,sign,a);to=ferryFor(h,cid,b);
 }else if(r.type==='balance'){
  // Both pans can be played from level start; at +/-1 only the opposite pan can go.
  const gone=ids=>ids.filter(id=>!s.cars.some(c=>c.id===id)).length;
  const diff=gone(r.left)-gone(r.right),left=diff<0||(!diff&&(h.reduced||stage<.5));
  const ids=left?r.left:r.right;cid=ids.find(id=>badge(h,id,left?'panL':'panR'));sign=badge(h,cid,left?'panL':'panR');
  from=markPoint(h,sign,a);to=markPoint(h,signal,b);
 }
 if(!from||!to||!sign)return;
 const head=h.reduced?.55:Math.min(1,Math.max(0,(stage-.12)/.65));
 const arc=(o,k)=>{o.position.lerpVectors(a,b,k);o.position.y+=.05+.28*Math.sin(Math.PI*k)};
 h.demoDots.forEach((d,i)=>{const k=(i+1)/(h.demoDots.length+1);arc(d,k);d.visible=true;d.material=w.dotMaterial('turquoise');d.scale.setScalar(.11+(h.reduced?0:.065*Math.max(0,1-Math.abs(head-k)*6)))});
 if(!h.reduced&&stage>.12&&stage<.83){token.visible=true;arc(token,head);token.material=sign.material;token.scale.setScalar(.40+.07*Math.sin(Math.PI*head))}
}
/** The way of a refused car as red dots. They run towards the car that blocks it. */
export function drawWay(h,t){
 const w=h.world,pts=h.wall.way,n=h.demoDots.length,last=pts.length-1,run=h.reduced?-1:((t*1.3)%1);
 // Start past the bonnet and stop in front of the other car.
 const from=.42,to=last-.42;h.demoDots.forEach((d,i)=>{const u=from+(to-from)*(n>1?i/(n-1):0),k=Math.min(last-1,Math.floor(u)),f=u-k,a=pts[k],b=pts[k+1],use=last>1||i%2===0;
  d.visible=use;d.position.set(a.x+(b.x-a.x)*f,.42,a.z+(b.z-a.z)*f);d.material=w.dotMaterial('alarm');d.scale.setScalar(.15+(run<0?0:.07*Math.max(0,1-Math.abs(run-i/n)*5)))});
}
