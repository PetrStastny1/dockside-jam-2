import {signalBoards} from './quay-rule-art.mjs';
import {destination,preview} from './rework-core.mjs';
import {openWaitingSlots} from './waiting-slots.mjs';
import {gridPoint,waitPoint} from './three-paths.mjs';

// An express car skips this real available bay. Never place its crossed P on water.
export function expressDemoBay(s){return openWaitingSlots(s).slice().sort((a,b)=>Math.abs(a-2)-Math.abs(b-2)||a-b)[0]??null}

export function turnCounterOffset(c,cars,width,height){
 const free=[[-1,0],[1,0],[0,1],[0,-1]].find(([dx,dy])=>c.x+dx>=0&&c.x+dx<width&&c.y+dy>=0&&c.y+dy<height&&!cars.some(a=>a.x===c.x+dx&&a.y===c.y+dy));
 return {dx:free?free[0]*.63:(c.x<width*.5?.50:-.50),dz:free?free[1]*.60:0};
}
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
  }else if(entry.rule.type==='deadline'){
   // The number belongs to THIS car, not to the capacity of either ferry.
   // Pick the nearest open parking square; on a full grid attach it to the
   // inboard side of the flagged car instead. Never put a tide counter on a ramp.
   const car=s.cars.find(c=>c.id===entry.rule.car),p=gridPoint(w,car.x,car.y);
   const {dx,dz}=turnCounterOffset(car,h.authoredSignsLayout||s.cars,s.width,s.height);
   b.position.set(p.x+dx,.61,p.z+dz);b.scale.setScalar(.56);
  }else{b.position.set((w.A.x+w.B.x)*.5,.57+i*.74,w.EDGE-.78);b.scale.setScalar(.78)}
 }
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
  if(pending){
   // The convoy's second car is the only next choice. Tie the real, departing
   // lead vehicle to its mate until it leaves the quay; the mate then stays lit.
   const car=h.cars.get(r.second),lead=h.cars.get(r.first);
   if(car?.visible)car.glow.visible=true;
   sign=badge(h,r.second,'link2');to=markPoint(h,sign,b);
   if(lead?.visible&&['parked','driving','yielding','waiting'].includes(lead.userData.status)){from=markPoint(h,lead,a);a.y+=.36;from=from&&a.z>w.EDGE-.2}
  }else{
   cid=r.first;sign=badge(h,r.first,'link1');
   from=markPoint(h,sign,a);to=markPoint(h,badge(h,r.second,'link2'),b);
  }
 }else if(r.type==='deadline'){
  cid=r.car;sign=badge(h,cid,'turn');const car=h.cars.get(h.demoCar);
  // When the flagged car is behind another, show the setup move and the
  // counter beside the flagged car. Never draw/send a flag to either ramp.
  if(s.moves===0&&h.demoCar!==cid&&car?.visible){from=markPoint(h,car,a);a.y+=.36;}else from=markPoint(h,sign,a);
  to=markPoint(h,signal,b);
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
 if(!h.reduced&&stage>.12&&stage<.83){token.visible=true;arc(token,head);token.material=r.type==='deadline'?w.symbolMaterial('oneTurn','turquoise'):sign.material;token.scale.setScalar(.40+.07*Math.sin(Math.PI*head))}
}
