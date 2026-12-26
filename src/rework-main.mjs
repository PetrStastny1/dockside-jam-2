import {initial,preview,dispatch,reachable,autoChain,legalMoves,solve} from './rework-core.mjs';
import {levels} from './rework-levels.mjs';
import {HarborScene} from './rework-scene.mjs';
import {createUI} from './rework-ui.mjs';
import {createAudio} from './audio.mjs';
import {createPortal} from './portal.mjs';

const canvas=document.querySelector('#harbor'), hud=document.querySelector('#hud'), boot=document.querySelector('#boot'), meter=document.querySelector('#chain-meter');
const KEY='dockside.jam.sunny.harbor.v1';
const audio=createAudio(), portal=createPortal({onBlocked:()=>lifecycle(),onMute:()=>lifecycle(),onAccount:()=>{load();open(profile.next,true)}});
const defaults=()=>({lang:'en',coins:0,records:{},next:0,settings:{music:true,sfx:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches},attempt:null});
let profile=defaults(),scene,level,state,idx=0,commands=[],history=[],screen='play',returnScreen='play',press=null,started=false,committed=false,earned=0,finishToken=0,finishAt=0,guideKey='',tutorialSeen=false,pausedByVisibility=false,undoCount=0,keyboardId=null;
const t=(en,cs)=>profile.lang==='cs'?cs:en;
const safeNumber=(n,max=999999)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
function load(){
  let p=null;try{p=JSON.parse(portal.getItem(KEY)||'null')}catch{}
  profile=defaults();
  if(p&&typeof p==='object'){
    profile.lang=p.lang==='cs'?'cs':'en';profile.coins=safeNumber(p.coins);
    for(const n of ['music','sfx','reducedMotion'])if(typeof p.settings?.[n]==='boolean')profile.settings[n]=p.settings[n];
    for(let i=1;i<=levels.length;i++){const r=p.records?.[i];if(r&&r.stars>=1&&r.stars<=3)profile.records[i]={stars:safeNumber(r.stars,3),moves:safeNumber(r.moves,200)}}
    if(p.attempt&&Number.isInteger(p.attempt.index)&&p.attempt.index>=0&&p.attempt.index<levels.length&&Array.isArray(p.attempt.moves)&&p.attempt.moves.length<=200)profile.attempt={index:p.attempt.index,moves:p.attempt.moves.filter(x=>Array.isArray(x)&&x.every(y=>typeof y==='string'||typeof y==='number')),committed:!!p.attempt.committed,undoCount:safeNumber(p.attempt.undoCount,200)};
  }
  profile.next=unlocked()-1;
}
function unlocked(){for(let i=1;i<=levels.length;i++)if(!profile.records[i])return i;return levels.length}
function save(){try{profile.next=unlocked()-1; profile.attempt={index:idx,moves:commands,committed,undoCount};portal.setItem(KEY,JSON.stringify(profile))}catch{}}
function lifecycle(){
  const blocked=document.hidden||screen!=='play'||state?.status!=='playing';
  audio.set({sfx:profile.settings.sfx,music:profile.settings.music,muted:document.hidden||portal.muted()||pausedByVisibility});
  audio.active(!blocked&&started);portal.playing(!blocked&&started&&!pausedByVisibility);
}
const ui=createUI(hud,{onAction});
function update(){
  if(!state)return;
  scene?.setReachable?.(state.cars.filter(c=>preview(state,c.id).ok).map(c=>c.id));
  ui.update({lang:profile.lang,level:idx+1,total:levels.length,levelName:level.name?.[profile.lang]??level.name?.en??'',coins:profile.coins,stars:profile.records[idx+1]?.stars??0,moves:state.moves??commands.length,canUndo:history.length>0,settings:profile.settings,screen,records:profile.records,unlocked:unlocked(),earned,nextReward:idx===levels.length-1?t('Harbor complete!','Přístav dokončen!'):t('Next ferry awaits','Další trajekt čeká')});
  document.documentElement.lang=profile.lang; lifecycle();
}
function clearPress(){const active=press;press=null;if(active){try{canvas.releasePointerCapture(active.pointer)}catch{}}meter.hidden=true;scene?.highlight([],'active');}
function open(i,restore=false){
  finishToken++;finishAt=0;clearPress();idx=Math.min(levels.length-1,Math.max(0,i));level=levels[idx];state=initial(level);commands=[];history=[];keyboardId=null;screen='play';started=false;committed=false;earned=0;undoCount=0;tutorialSeen=false;guideKey='';
  if(restore&&profile.attempt?.index===idx){
    const attempt=profile.attempt;
    for(const ids of attempt.moves){const r=dispatch(state,ids);if(!r.ok)break;history.push(state);commands.push([...r.carIds]);state=r.after}
    committed=!!attempt.committed&&state.status==='won';undoCount=attempt.undoCount??0;
  }
  scene.setState(state);scene.setReducedMotion?.(profile.settings.reducedMotion);
  if(state.status!=='playing')settle(true);else{save();update();guide();if(idx===3&&!commands.length)showToast(t('Drag fewer cars to keep a waiting bay free.','Táhni kratší kolonu a nech v řadě volné místo.'))}
}
function changeScreen(s){finishToken++;clearPress();screen=s;guideKey='';ui.guide(null);update();if(s==='play'&&state.status!=='playing')settle(true);else if(s==='play')guide()}
function showToast(str){ui.toast(str)}
function guide(){
  if(idx!==0||tutorialSeen||commands.length||screen!=='play'||press||state.status!=='playing'){if(guideKey){ui.guide(null);guideKey=''}return}
  const move=legalMoves(state)[0], id=level.tutorialCar??move?.[0];if(id==null)return;
  const p=scene.pointForCar(id);if(p){const k=Math.round(p.x)+':'+Math.round(p.y);if(k!==guideKey){guideKey=k;const second=autoChain(state,id)[1],q=second?scene.pointForCar(second):null;ui.guide(q?{...p,toX:q.x,toY:q.y}:p)}}
}
function settle(immediate=false){
  if(state.status==='playing')return;
  const token=++finishToken;const finish=()=>{
    if(token!==finishToken)return;
    if(state.status==='won'){
      if(!committed){const prev=profile.records[idx+1],par=level.par??Math.ceil(state.totalCars/2),rawStars=commands.length<=par+1?3:commands.length<=par+4?2:1,stars=Math.min(undoCount?2:3,rawStars);
        earned=prev?Math.max(0,stars-prev.stars)*15:35+Math.max(0,state.bonuses??0)*15+25;profile.coins+=earned;
        profile.records[idx+1]={stars:Math.max(prev?.stars??0,stars),moves:Math.min(prev?.moves??Infinity,commands.length)};committed=true;save();audio.effect('success');
      }else earned=0;
      screen='won';
    }else{screen='lost';audio.effect('fail')}
    finishAt=0;update();
  };
  if(immediate){finish();return}
  const now=performance.now();finishAt=now+1000;const until=now+(profile.settings.reducedMotion?2400:5500);const check=()=>{if(token!==finishToken)return;const t=performance.now(),busy=scene?.jobs?.length||scene?.boatJobs?.length;if(t>=finishAt&&(!busy||t>=until))finish();else setTimeout(check,90)};setTimeout(check,400);
}
function start(){if(!started){started=true;lifecycle()}audio.unlock()}
function act(ids){
  if(screen!=='play'||state.status!=='playing')return;
  start();const r=dispatch(state,ids);
  if(!r.ok){audio.effect('blocked');showToast(r.reason==='capacity'||r.reason==='full'?t('Not enough room. Try a shorter convoy.','Není dost místa. Zkus kratší kolonu.'):t('Choose a car with a free route.','Vyber auto s volnou cestou.'));return false}
  history.push(state);state=r.after;commands.push([...r.carIds]);
  tutorialSeen=true;guideKey='';ui.guide(null);scene.animate(r);audio.effect('drive');
  if(r.departures?.length){setTimeout(()=>{if(screen==='play')audio.effect('depart')},450);if(r.bonus)showToast(t('FULL BOAT!','PLNÁ LOĎ!'))}
  save();update();if(state.status!=='playing')settle();return true
}
function onAction(action,value){
  if(!state)return; audio.unlock();audio.effect('tap');
  switch(action){
    case 'pause':if(screen==='play')changeScreen('pause');break;
    case 'resume':changeScreen('play');break;
    case 'settings':returnScreen=screen;changeScreen('settings');break;
    case 'back':changeScreen(returnScreen==='settings'?'pause':returnScreen);break;
    case 'undo':if(history.length&&!committed){finishToken++;state=history.pop();commands.pop();undoCount++;scene.setState(state);screen='play';finishAt=0;save();update();}break;
    case 'restart':open(idx);break;
    case 'next':if(state.status==='won'){if(idx<levels.length-1)open(idx+1);else changeScreen('map')}break;
    case 'map':returnScreen=screen;changeScreen('map');break;
    case 'level':{const i=Number(value)-1;if(i>=0&&i<unlocked())open(i);break;}
    case 'setLanguage':profile.lang=value==='cs'?'cs':'en';save();update();break;
    case 'toggleMusic':profile.settings.music=!profile.settings.music;save();update();break;
    case 'toggleSfx':profile.settings.sfx=!profile.settings.sfx;save();update();break;
    case 'toggleMotion':profile.settings.reducedMotion=!profile.settings.reducedMotion;scene.setReducedMotion?.(profile.settings.reducedMotion);save();update();break;
  }
}
function selectPreview(ids,p){
  const r=preview(state,ids);scene.highlight(r.ok?r.carIds:typeof ids==='string'?[ids]:ids);
  const c=r.ok?r.carIds.length:0;if(c>1){meter.hidden=false;meter.textContent=c+' '+t('cars','auta');meter.style.left=Math.max(50,Math.min(innerWidth-50,p.clientX))+'px';meter.style.top=Math.max(60,p.clientY-14)+'px'}else meter.hidden=true;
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
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(screen==='play')onAction('pause');else if(screen==='pause')onAction('resume');return}if(screen!=='play'||state?.status!=='playing')return;if(e.key.toLowerCase()==='z'){onAction('undo');return}if(e.key.toLowerCase()==='r'){onAction('restart');return}if(e.target instanceof HTMLButtonElement)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const cars=state.cars.filter(c=>preview(state,c.id).ok),n=cars.findIndex(c=>c.id===keyboardId),delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;if(cars.length){keyboardId=cars[(Math.max(0,n)+delta+cars.length)%cars.length].id;scene.highlight(autoChain(state,keyboardId));}}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(keyboardId&&preview(state,keyboardId).ok){act(keyboardId);keyboardId=null;scene.highlight([])}}});
document.addEventListener('visibilitychange',()=>{clearPress();pausedByVisibility=document.hidden;lifecycle()});
window.addEventListener('pagehide',()=>{pausedByVisibility=true;clearPress();save();lifecycle()});
window.addEventListener('pageshow',()=>{pausedByVisibility=document.hidden;lifecycle()});
function raf(now){requestAnimationFrame(raf);if(!document.hidden){scene?.frame(now);guide()}}
async function bootGame(){
  try{
    await portal.init();load();
    scene=new HarborScene(canvas);open(profile.attempt?.index??profile.next,true);
    const resize=()=>{scene.resize();guideKey='';guide()};window.addEventListener('resize',resize);new ResizeObserver(resize).observe(canvas);
    resize();boot.hidden=true;portal.loaded();requestAnimationFrame(raf);
    if(import.meta.env.DEV||import.meta.env.VITE_REVIEW_QA==='1')window.__dockReview=Object.freeze({getState:()=>structuredClone(state),getProfile:()=>structuredClone(profile),pointForCar:id=>scene.pointForCar(id),solve:()=>solve(state),legalMoves:()=>legalMoves(state),level:()=>idx+1,viewport:()=>({width:scene.width,height:scene.height,canvasWidth:canvas.width,canvasHeight:canvas.height})});
  }catch(e){boot.innerHTML='Dockside Jam<br><small style="font:16px system-ui">This browser could not start the 3D harbor. Try Safari / Chrome and reload.</small>';console.error(e)}
}
bootGame();
