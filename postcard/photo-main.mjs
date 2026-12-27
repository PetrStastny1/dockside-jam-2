import {initial,preview,dispatch,reachable,autoChain,legalMoves,solve} from './rework-core.mjs';
import {levels} from './rework-levels.mjs';
import {HarborScene} from './photo-scene.mjs';
import {createUI} from './rework-ui.mjs';
import {createAudio} from './audio.mjs';
import {createPortal} from './portal.mjs';

const canvas=document.querySelector('#harbor'), hud=document.querySelector('#hud'), boot=document.querySelector('#boot'), meter=document.querySelector('#chain-meter');
// This 4 × 3 crossing is not replay-compatible with the 16-car showcase.
const KEY='dockside.jam.sunny.v1', LEGACY_KEY='dockside.jam.showcase.v1';
const audio=createAudio(), portal=createPortal({onBlocked:()=>lifecycle(),onMute:()=>lifecycle(),onAccount:()=>{load();if(scene)open(0,true)}});
const defaults=()=>({lang:'en',records:{},tutorialSeen:false,settings:{music:true,sfx:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches},attempt:null});
let physical={delivered:0,bonuses:0,charged:0},syncing=false;
const moveLeaders=new Set(),paidLeaders=new Set();
let profile=defaults(),scene,level,state,idx=0,commands=[],history=[],screen='play',returnScreen='play',press=null,started=false,committed=false,earned=0,finishToken=0,finishAt=0,guideKey='',tutorialSeen=false,pausedByVisibility=false,undoCount=0,keyboardId=null,earnedStars=0,newBest=false;
const t=(en,cs)=>profile.lang==='cs'?cs:en;
const safeNumber=(n,max=999999)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
function load(){
  let p=null;try{p=JSON.parse(portal.getItem(KEY)||'null')}catch{}
  profile=defaults();
  // Preserve preferences, not scores or move IDs from a different puzzle.
  // Never write to the legacy key. The old crossing remains independently resumable.
  if(!p||typeof p!=='object'){
    try{const old=JSON.parse(portal.getItem(LEGACY_KEY)||'null');
      if(old&&typeof old==='object')p={lang:old.lang,settings:old.settings};
    }catch{}
  }
  if(p&&typeof p==='object'){
    profile.lang=p.lang==='cs'?'cs':'en';profile.tutorialSeen=!!p.tutorialSeen;
    for(const n of ['music','sfx','reducedMotion'])if(typeof p.settings?.[n]==='boolean')profile.settings[n]=p.settings[n];
    const r=p.records?.[1];if(r&&r.stars>=1&&r.stars<=3)profile.records[1]={stars:safeNumber(r.stars,3),moves:safeNumber(r.moves,200),score:safeNumber(r.score)};
    if(p.attempt&&Number.isInteger(p.attempt.index)&&p.attempt.index>=0&&p.attempt.index<levels.length&&Array.isArray(p.attempt.moves)&&p.attempt.moves.length<=200)profile.attempt={index:p.attempt.index,moves:p.attempt.moves.filter(x=>Array.isArray(x)&&x.every(y=>typeof y==='string'||typeof y==='number')),committed:!!p.attempt.committed,undoCount:safeNumber(p.attempt.undoCount,200)};
  }
}
// Score rewards real boarding and whole-convoy perfect loads; efficient routing and clean play count.
function scoreOf(s,counts=s){return Math.max(0,100*counts.delivered+250*counts.bonuses-25*(counts.charged??s.moves)-50*undoCount)}
// Rules reserve seats at dispatch. The score and manifest follow the cars rather than the reservation.
function onBoarding({delivered,bonuses,carId}){if(!state||syncing)return;const prev=physical;
 // A move's fare is collected on its leader's real landing. Rapidly reserving seven
 // routes never charges seven fares against a first car that is still on the ramp.
 if(carId&&moveLeaders.has(carId))paidLeaders.add(carId);
 physical={delivered,bonuses,charged:paidLeaders.size};
 if(bonuses>prev.bonuses)showToast(t('Perfect load!','Plná loď!')+' +'+(bonuses-prev.bonuses)*250);
 else if(delivered===state.totalCars&&prev.delivered<delivered)showToast(t('All aboard!','Všichni na palubě!'));
 update();}
function syncScene(){syncing=true;try{
 const ashore=new Set([...state.waiting,...state.cars].map(c=>c.id));moveLeaders.clear();paidLeaders.clear();
 for(const ids of commands){const id=ids[0];moveLeaders.add(id);if(!ashore.has(id))paidLeaders.add(id);}
 physical={delivered:state.delivered,bonuses:state.bonuses,charged:paidLeaders.size};scene.setState(state);
 }finally{syncing=false;}}
function starsOf(){const par=level.par??Math.ceil(state.totalCars/2),raw=state.moves<=par?3:state.moves<=par+3?2:1;return Math.min(undoCount?2:3,raw)}
function save(){if(!state)return;try{profile.attempt={index:0,moves:commands,committed,undoCount};portal.setItem(KEY,JSON.stringify(profile))}catch{}}
function lifecycle(){
  const blocked=document.hidden||screen!=='play'||pausedByVisibility;
  audio.set({sfx:profile.settings.sfx,music:profile.settings.music,muted:document.hidden||portal.muted()||pausedByVisibility});
  audio.active(!blocked&&started&&(state?.status==='playing'||!!scene?.busy));portal.playing(!blocked&&started&&state?.status==='playing');
}
const ui=createUI(hud,{onAction});
function update(){
  if(!state)return;
  scene?.setReachable?.(state.cars.filter(c=>preview(state,c.id).ok).map(c=>c.id));
  ui.update({lang:profile.lang,level:1,total:1,score:scoreOf(state,physical),delivered:physical.delivered,totalCars:state.totalCars,stars:screen==='won'?earnedStars:0,moves:state.moves,canUndo:history.length>0&&!committed,settings:profile.settings,screen,best:profile.records[1]?.score??0,bonuses:physical.bonuses,newBest,tutorial:!tutorialSeen&&state.moves===0});
  document.documentElement.lang=profile.lang;canvas.setAttribute('aria-label',t('Interactive harbour. Tap a car or draw a convoy. Arrow keys select; Enter dispatches.','Přístav. Klepni na auto, nebo táhni kolonu. Šipky vybírají, Enter odešle.')); lifecycle();
}
function clearPress(){const active=press;press=null;if(active){try{canvas.releasePointerCapture(active.pointer)}catch{}}meter.hidden=true;scene?.highlight([],'active');}
function open(i,restore=false){
  finishToken++;finishAt=0;clearPress();idx=0;level=levels[0];state=initial(level);commands=[];history=[];keyboardId=null;screen='play';started=false;committed=false;earned=0;earnedStars=0;newBest=false;undoCount=0;tutorialSeen=profile.tutorialSeen;guideKey='';ui.toast(null);
  if(restore&&profile.attempt?.index===idx){
    const attempt=profile.attempt;
    for(const ids of attempt.moves){const r=dispatch(state,ids);if(!r.ok)break;history.push(state);commands.push([...r.carIds]);state=r.after}
    committed=!!attempt.committed&&state.status==='won';undoCount=attempt.undoCount??0;
  }
  syncScene();scene.setReducedMotion?.(profile.settings.reducedMotion);
  if(state.status!=='playing')settle(true);else{save();update();guide()}
}
function changeScreen(s){finishToken++;clearPress();screen=s;guideKey='';ui.guide(null);update();if(s==='play'&&state.status!=='playing')settle(false);else if(s==='play')guide()}
function showToast(str){ui.toast(str)}
function guide(){
  if(tutorialSeen||commands.length||screen!=='play'||press||state.status!=='playing'){if(guideKey){ui.guide(null);guideKey=''}return}
  const move=legalMoves(state)[0], id=level.tutorialCar??move?.[0];if(id==null)return;
  const p=scene.pointForCar(id);if(p){const k=Math.round(p.x)+':'+Math.round(p.y);if(k!==guideKey){guideKey=k;const second=autoChain(state,id)[1],q=second?scene.pointForCar(second):null;ui.guide(q?{...p,toX:q.x,toY:q.y}:p)}}
}
function settle(immediate=false){
  if(state.status==='playing')return;
  const token=++finishToken;const finish=()=>{
    if(token!==finishToken)return;
    if(state.status==='won'){
      earnedStars=starsOf();earned=scoreOf(state);
      if(!committed){
        const prev=profile.records[1];newBest=!prev||earned>prev.score;
        profile.records[1]={stars:Math.max(prev?.stars??0,earnedStars),moves:Math.min(prev?.moves??Infinity,state.moves),score:Math.max(prev?.score??0,earned)};
        committed=true;save();audio.effect('success');
      }
      screen='won';
    }else{screen='lost';audio.effect('fail')}
    finishAt=0;update();
  };
  if(immediate){finish();return}
  // The animation clock freezes while paused or backgrounded. Do not use a wall-clock
  // deadline: the last action can legitimately dispatch three successive east ferries.
  const check=()=>{if(token!==finishToken)return;
    if(screen==='play'&&!document.hidden&&!pausedByVisibility&&!scene.busy)finish();else setTimeout(check,80);
  };setTimeout(check,80);
}
function start(){if(!started){started=true;lifecycle()}audio.unlock()}
function act(ids){
  if(screen!=='play'||state.status!=='playing')return;
  start();const r=dispatch(state,ids);
  if(!r.ok){audio.effect('blocked');showToast(r.reason==='capacity'||r.reason==='full'?t('Not enough room. Try a shorter convoy.','Není dost místa. Zkus kratší kolonu.'):t('Choose a car with a free route.','Vyber auto s volnou cestou.'));return false}
  // A road plan must be accepted as a unit. If geometry cannot certify a
  // route, the game never half-commits or charges for the failed request.
  if(scene.animate(r)===false){audio.effect('blocked');showToast(t('No safe route on the quay. Try another convoy or undo.','U mola není bezpečný průjezd. Zkus jinou kolonu nebo krok zpět.'));return false;}
  history.push(state);state=r.after;commands.push([...r.carIds]);moveLeaders.add(r.carIds[0]);
  tutorialSeen=true;profile.tutorialSeen=true;guideKey='';ui.guide(null);audio.effect('drive');
  if(r.before.waiting.length===0&&r.after.waiting.length>0)showToast(t('Waiting cars board automatically.','Čekající auta najedou sama.'));
  save();update();if(state.status!=='playing')settle();return true
}
function onAction(action,value){
  if(!state)return; audio.unlock();audio.effect('tap');
  switch(action){
    case 'pause':if(screen==='play')changeScreen('pause');break;
    case 'resume':changeScreen('play');break;
    case 'settings':returnScreen=screen;changeScreen('settings');break;
    case 'back':changeScreen('pause');break;
    case 'undo':if(history.length&&!committed){finishToken++;state=history.pop();commands.pop();undoCount++;syncScene();screen='play';finishAt=0;save();update();}break;
    case 'restart':open(idx);break;
    case 'setLanguage':profile.lang=value==='cs'?'cs':'en';save();update();break;
    case 'toggleMusic':profile.settings.music=!profile.settings.music;save();update();break;
    case 'toggleSfx':profile.settings.sfx=!profile.settings.sfx;save();update();break;
    case 'toggleMotion':profile.settings.reducedMotion=!profile.settings.reducedMotion;scene.setReducedMotion?.(profile.settings.reducedMotion);save();update();break;
  }
}
function selectPreview(ids,p){
  const r=preview(state,ids);scene.highlight(r.ok?r.carIds:typeof ids==='string'?[ids]:ids);
  const c=r.ok?r.carIds.length:0;if(c>1){const b=canvas.getBoundingClientRect();meter.hidden=false;meter.textContent=c+' '+t('cars','auta');meter.style.left=Math.max(50,Math.min(b.width-50,p.clientX-b.left))+'px';meter.style.top=Math.max(60,p.clientY-b.top-14)+'px'}else meter.hidden=true;
}
canvas.addEventListener('pointerdown',e=>{
  if(screen!=='play'||state?.status!=='playing'||document.hidden||press||e.button>0)return;
  const id=scene.pick(e.clientX,e.clientY);if(id==null)return;
  audio.unlock();const leg=reachable(state,id);
  if(!leg){audio.effect('blocked');scene.highlight([id]);setTimeout(()=>{if(!press)scene.highlight([])},250);showToast(t('Clear a path to the quay first.','Nejdřív uvolni cestu k molu.'));return}
  e.preventDefault();press={pointer:e.pointerId,x:e.clientX,y:e.clientY,chain:[id],drag:false};canvas.setPointerCapture(e.pointerId);selectPreview(id,e);ui.guide(null);guideKey='';
});
canvas.addEventListener('pointermove',e=>{
  if(!press||e.pointerId!==press.pointer)return;
  if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)press.drag=true;
  if(!press.drag)return;
  const id=scene.pick(e.clientX,e.clientY);if(id==null||press.chain.at(-1)===id)return;
  if(press.chain.length>1&&press.chain.at(-2)===id){press.chain.pop();selectPreview(press.chain,e);return}
  const a=state.cars.find(c=>c.id===press.chain.at(-1)),b=state.cars.find(c=>c.id===id);
  if(!a||!b||a.color!==b.color||Math.abs(a.x-b.x)+Math.abs(a.y-b.y)!==1||press.chain.includes(id))return;
  const next=press.chain.concat(id);if(preview(state,next).ok){press.chain=next;audio.effect('tap');selectPreview(next,e)}
});
canvas.addEventListener('pointerup',e=>{
  if(!press||e.pointerId!==press.pointer)return;
  const ids=press.drag?press.chain:press.chain[0];clearPress();act(ids)
});
for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(press&&press.pointer===e.pointerId)clearPress()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(screen==='play')onAction('pause');else if(screen==='pause')onAction('resume');return}if(screen!=='play'||state?.status!=='playing')return;if(e.key.toLowerCase()==='z'){onAction('undo');return}if(e.key.toLowerCase()==='r'){onAction('restart');return}if(e.target instanceof HTMLButtonElement)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const cars=state.cars.filter(c=>preview(state,c.id).ok),n=cars.findIndex(c=>c.id===keyboardId),delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;if(cars.length){keyboardId=cars[(n<0?(delta===1?0:cars.length-1):(n+delta+cars.length)%cars.length)].id;scene.highlight(autoChain(state,keyboardId));}}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(keyboardId&&preview(state,keyboardId).ok){act(keyboardId);keyboardId=null;scene.highlight([])}}});
document.addEventListener('visibilitychange',()=>{clearPress();pausedByVisibility=document.hidden;if(scene&&!document.hidden)scene.last=null;lifecycle()});
window.addEventListener('pagehide',()=>{pausedByVisibility=true;clearPress();save();lifecycle()});
window.addEventListener('pageshow',()=>{pausedByVisibility=document.hidden;if(scene&&!document.hidden)scene.last=null;lifecycle()});
function raf(now){requestAnimationFrame(raf);if(!document.hidden){if(scene){if(screen==='pause'||screen==='settings')scene.last=now;else scene.frame(now)}guide()}}
async function bootGame(){
  try{
    await portal.init();load();
    scene=new HarborScene(canvas);scene.onProgress=onBoarding;scene.onSound=name=>{if(screen==='play'&&!document.hidden&&!pausedByVisibility)audio.effect(name)};await scene.ready;open(0,true);
    const resize=()=>{scene.resize();guideKey='';guide()};window.addEventListener('resize',resize);new ResizeObserver(resize).observe(canvas);
    resize();boot.hidden=true;portal.loaded();requestAnimationFrame(raf);
    if(import.meta.env.DEV||import.meta.env.VITE_REVIEW_QA==='1')window.__dockReview=Object.freeze({getState:()=>structuredClone(state),getProfile:()=>structuredClone(profile),pointForCar:id=>scene.pointForCar(id),solve:()=>solve(state),legalMoves:()=>legalMoves(state),level:()=>idx+1,visual:()=>({...physical,score:scoreOf(state,physical),busy:!!scene.busy,screen}),audit:()=>scene.audit?.(),viewport:()=>({width:scene.width,height:scene.height,canvasWidth:canvas.width,canvasHeight:canvas.height})});
  }catch(e){boot.innerHTML='<div>Dockside Jam<small>'+t('The 3D harbour could not load. Turn on WebGL and reload.','3D přístav se nenačetl. Povol WebGL a obnov stránku.')+'</small></div>';console.error(e)}
}
bootGame();
