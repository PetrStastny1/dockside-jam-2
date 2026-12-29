import {initial,preview,dispatch,legalMoves,solve,tow,extraBay,ruleBlock} from './rework-core.mjs';
import {usesForwardBays,replayWaitingSlots} from './waiting-slots.mjs';
import {canBuyBay,canLift} from './three-tow-policy.mjs';
import {levels as fullCampaign} from './rework-levels.mjs';
import {dailyLevels,dailyForProgress} from './daily-levels.mjs';
import {previewStart} from './preview-profile.mjs';
import {ruleHelp,blockedRuleText,firstHint,heldText} from './rule-copy.mjs';
import {heldBy} from './way-out.mjs';
import {starGoals} from './star-goals.mjs';
import {harbours,seas,harbourOf,harbourOfDay,opensHarbour} from './harbours.mjs';
import {lossReason,lossText} from './loss-reason.mjs';
import {HarborScene} from './photo-scene.mjs';
import {createUI} from './rework-ui.mjs';
import {createAudio} from './audio.mjs';
import {createPortal} from './portal.mjs';
import {saveScope,SAVE_KEY,OLD_KEY,ANCIENT_KEY,BACKUP_040,browserLocale,boardStamp,compatibleAttempt,restoreProfile,dayUTC,cleared,unlocked,assistCost,cosmetics,buy,missions,dailyPuzzle,pinDaily,epochDay,DAILY_OPENS_AFTER,observation,award,nextReward,catalogue} from './campaign-economy.mjs';
const levels=fullCampaign.slice(0,Number(import.meta.env.VITE_CAMPAIGN_LIMIT)||fullCampaign.length);
const canvas=document.querySelector('#harbor'),hud=document.querySelector('#hud'),boot=document.querySelector('#boot');
const audio=createAudio(),portal=createPortal({onBlocked:()=>lifecycle(),onMute:()=>lifecycle(),onAccount:()=>{load();if(scene)open(profile.lastLevel,'campaign',true)}});
let rendererFailures=0,hasSavedProfile=false;
const maxSelectable=()=>saveScope.preview?levels.length:unlocked(profile,levels.length);
const nextCampaign=()=>saveScope.preview?profile.lastLevel:unlocked(profile,levels.length);
let profile,scene,level,state,number=1,mode='campaign',date='',commands=[],snapshots=[],observed=[],screen='play',returnScreen='play',subPage=0,shopTab='upgrade',towPick=false,press=null,started=false,committed=false,earned=null,loss=null,token=0,undos=0,assists=0,tows=0,syncing=false,keyboardId=null,guideKey='',physical={delivered:0,bonuses:0},modalDay='';
const t=(en,cs)=>profile?.lang==='cs'?cs:en;
const get=k=>{try{return JSON.parse(portal.getItem(k)||'null')}catch{return null}};
function load(){
 const raw=get(SAVE_KEY);hasSavedProfile=raw?.version===4;if(raw?.version===4&&!raw.edition&&!get(BACKUP_040)){try{portal.setItem(BACKUP_040,JSON.stringify(raw))}catch{}}
 const backup043=saveScope.backup043;if(raw?.version===4&&raw.edition!=='0.4.3'&&!get(backup043)){try{portal.setItem(backup043,JSON.stringify(raw))}catch{}}
 profile=restoreProfile(raw,get(OLD_KEY),get(ANCIENT_KEY),matchMedia('(prefers-reduced-motion: reduce)').matches,browserLocale(portal.locale()));
}
const dailyNumber=()=>{const d=dayUTC();return dailyPuzzle(d,dailyLevels.length,profile.daily[d]?.puzzle)};
const dailyOpen=()=>saveScope.preview||cleared(profile)>=DAILY_OPENS_AFTER;
const list=()=>mode==='daily'?dailyLevels:levels;
const harbourHere=()=>mode==='daily'?harbourOfDay(epochDay(date)):harbourOf(number);
document.documentElement.style.setProperty('--logo',`url("${new URL('./scene3d/logo.webp',document.baseURI).href}")`);
/** The page around the game belongs to the same harbour: town, sea and quay continue left and right on a wide screen. */
let dressedFor=null;const wideWindow=()=>window.innerWidth>window.innerHeight*.6,housesFit=()=>window.innerWidth>=window.innerHeight*1.5,windowKind=()=>+wideWindow()+ +housesFit();
function dress(){
 const h=harbourHere(),url=f=>`url("${new URL(f,document.baseURI).href}")`,css=document.documentElement.style;
 const wide=wideWindow();dressedFor=windowKind();css.setProperty('--plate',url(h.id==='home'&&!wide?'./scene3d/plate.webp':`./harbours/${h.id}${wide?'-wide':''}.webp`));
 for(const side of ['side','side2'])css.setProperty('--'+side,wide?url(`./harbours/${h.id}-${side}.webp`):'none');document.documentElement.dataset.harbour=h.id;const frame=housesFit();for(const [k,f] of [['--houses','left'],['--houses2','right']])css.setProperty(k,frame?url(`./harbours/${h.id}-${f}.webp`):'none');
 scene.setHarbour(h.id).then(()=>{if(harbourHere().id!==h.id)return;if(outside(screen))scene.advance(0,true);
  // One harbour ahead, once this one is on screen.
  const next=mode==='daily'?harbourOf(profile.lastLevel):harbours[Math.min(harbours.length-1,harbours.indexOf(h)+1)];setTimeout(()=>{if(harbourHere().id===h.id)scene.preloadHarbour(next.id)},1500)});
}
const attemptKey=()=>mode==='daily'?'d:'+date:'c:'+number;
function persist(){try{portal.setItem(SAVE_KEY,JSON.stringify(profile))}catch{}}
function save(){if(!state)return;
 if(committed)delete profile.attempts[attemptKey()];else profile.attempts[attemptKey()]={id:level.id,board:boardStamp(level),commands:commands.map(x=>({...x})),undos,assists,tows};
 for(const k of Object.keys(profile.attempts))if(k.startsWith('d:')&&k!=='d:'+dayUTC()&&!(mode==='daily'&&k==='d:'+date))delete profile.attempts[k];
 persist();
}
function lifecycle(){
 if(!profile)return;
 const halted=document.hidden||screen!=='play';
 audio.set({sfx:profile.settings.sfx,music:profile.settings.music,muted:document.hidden||portal.muted(),horn:cosmetics(profile).horn});
 audio.active(!halted&&started&&(state?.status==='playing'||!!scene?.busy));portal.playing(!halted&&started&&state?.status==='playing');
}
function sync(){syncing=true;try{physical={delivered:state.delivered,bonuses:state.bonuses};scene.setState(state,level,usesForwardBays(state)?replayWaitingSlots(level,commands):null);scene.setCosmetics?.(cosmetics(profile))}finally{syncing=false}}
function physicalBoard({delivered,bonuses}){if(!state||syncing)return;const last=physical.bonuses;physical={delivered,bonuses};if(bonuses>last)ui.toast(t('Clean ferry!','Čistá nakládka!'));update()}
function outside(s){return s&&s!=='play'}
function change(s){token++;clearPress();towPick=false;screen=s;guideKey='';ui.guide(null);ui.toast(null);update();if(s==='play'&&state.status!=='playing')settle();else if(s==='play')guide()}
function recordCommand(cmd,after,r=null){
 if(loss){loss=null;scene.markLoss?.(null)}
 snapshots.push(state);commands.push(cmd);
 if(r)observed.push({direct:r.destinations?.[0]?.type==='boat',waiting:after.waiting.length});
 else observed.push({direct:false,waiting:after.waiting.length});
 state=after;
}
function applySaved(cmd){
 if(!cmd||!['drive','tow','bay'].includes(cmd.kind)||state.status==='won')return false;
 if(cmd.kind==='bay'){if(usesForwardBays(state)&&!canBuyBay(state))return false;const after=extraBay(state);if(after===state)return false;recordCommand(cmd,after);return true}
 if(cmd.kind==='tow'&&usesForwardBays(state)&&!canLift(state,cmd.id))return false;
 const r=cmd.kind==='tow'?tow(state,cmd.id):dispatch(state,cmd.id);if(!r.ok)return false;recordCommand(cmd,r.after,r);return true;
}
function open(n,m='campaign',restore=true,review=false,puzzleDay=dayUTC()){
 if(!review&&m==='campaign'&&n>maxSelectable())return false;
 if(m==='daily'&&!review&&!dailyOpen())return false;
 mode=m;n=Math.max(1,Math.min(list().length,n));token++;clearPress();number=n;date=puzzleDay;level=list()[n-1];
 if(m==='daily'){
  const previous=profile.daily[date],alreadyPinned=!!(previous?.puzzle||previous?.challenge||profile.attempts['d:'+date]);
  pinDaily(profile,date,n);const day=profile.daily[date];
  // Players part-way through an older daily retain the base rules and their prizes.
  if(!Number.isInteger(day.ruleTier))day.ruleTier=alreadyPinned?0:cleared(profile);
  level=dailyForProgress(level,day.ruleTier);
 }
 loss=null;state=initial(level);commands=[];snapshots=[];observed=[];screen='play';started=false;committed=false;earned=null;undos=assists=tows=0;towPick=false;keyboardId=null;guideKey='';ui.guide(null);ui.toast(null);
 if(m==='campaign'&&!profile.records[n])profile.lastLevel=n;

 const a=restore?profile.attempts[attemptKey()]:null;
 let incompatible=!!(a?.commands?.length&&!compatibleAttempt(level,a));
 if(a&&!incompatible&&a.id===level.id){
  for(const cmd of a.commands)if(!applySaved(cmd)){incompatible=true;break;}
  undos=Math.min(999,Number(a.undos)||0);assists=Math.min(999,Number(a.assists)||0);tows=Math.min(999,Number(a.tows)||0);
 }
 if(!incompatible&&usesForwardBays(state)&&!replayWaitingSlots(level,commands))incompatible=true;
 if(incompatible){state=initial(level);commands=[];snapshots=[];observed=[];undos=assists=tows=0;}
 scene.setReducedMotion?.(profile.settings.reducedMotion);sync();dress();save();if(state.status!=='playing')settle(true);else{update();guide()}
 if(incompatible)ui.toast(t('This crossing changed. It starts fresh; your coins and records are safe.','Tahle plavba se změnila. Začínáš ji znovu, mince i rekordy ti zůstaly.'),5500);
 return true;
}
function score(){return Math.max(0,physical.delivered*100+physical.bonuses*80)}
function upcoming(){
 return state.boats.map((b,d)=>b?state.ferries[d].slice(b.index+1,b.index+4).map(f=>({color:f.color,capacity:f.capacity,relay:!!f.releaseBy})):[]);
}
/** Takes the last command back. A tool that is taken back is paid back, and a tow can be used again. */
function stepBack(){state=snapshots.pop();observed.pop();const c=commands.pop();if(c?.paid)profile.coins+=Math.min(20,Math.max(0,Math.floor(c.paid)||0));if(c?.kind==='tow')tows=Math.max(0,tows-1)}
/** How many moves back the crossing could still be won: a loss often begins long before the last car. */
let rewindSteps=0;
function lastGood(){for(let k=1;k<=snapshots.length;k++)if(solve(snapshots[snapshots.length-k]).solved===true)return k;return 0}
/** The third star while playing: how many cars had to wait, how many may, and whether it can still be won. */
function starLine(){const waits=observed.filter(r=>!r.direct).length,waitGoal=level.starGoal??starGoals[state.levelId]??0;return {waits,waitGoal,goalHeld:waits<=waitGoal&&!assists&&!undos,goalShown:mode==='daily'||number>=3}}
function canUseExtraBay(){
 if(!canBuyBay(state))return false;
 // Do not sell a bay as a rescue when a mandatory dispatch is still impossible.
 return !state.rules?.length||state.status!=='lost'||extraBay(state).status==='playing';
}
function update(){if(!state)return;
 const legal=legalMoves(state),towTargets=(towPick||screen==='helpers')?state.cars.filter(c=>scene?.canTow?.(state,c.id)!==false&&tow(state,c.id).ok).map(c=>c.id):null;
 if(towPick)scene?.highlight?.(towTargets||[]);scene?.setCapacity?.(state.waitingCapacity);scene?.setReachable?.(legal.map(a=>Array.isArray(a)?a[0]:a));const d=dayUTC();modalDay=d;
 ui.update({lang:profile.lang,level:number,total:levels.length,boardWon:committed,recordCount:cleared(profile),available:nextCampaign(),mapLimit:maxSelectable(),preview:saveScope.preview,ruleHelp:ruleHelp(level.rules,profile.lang),mode,day:d,harbour:harbourHere(),lossText:screen==='lost'&&loss?lossText(loss,state,profile.lang):null,lossMarked:!!(loss?.blockerId||loss?.ruleMarkId),rewindSteps:screen==='lost'?rewindSteps:0,dailyOpen:dailyOpen(),dailyAfter:DAILY_OPENS_AFTER,dailyHarbour:harbourOfDay(epochDay(d)),waitingPolicy:state.waitingPolicy,chapterLabels:seas.map(n=>n[profile.lang==='cs'?1:0]),levelTitle:level.name?.[profile.lang]||'',score:screen==='won'?earned.score:score(),delivered:physical.delivered,totalCars:state.totalCars,waiting:state.waiting.length,capacity:state.waitingCapacity,stars:earned?.stars||0,earned,coins:profile.coins,records:profile.records,settings:profile.settings,screen,hint:hint(),canUndo:!!snapshots.length&&!committed,canTow:!committed&&tows===0&&(!towTargets||towTargets.length>0)&&profile.coins>=assistCost(profile,'tow',tows),bayUnsafe:usesForwardBays(state)&&!state.extraSlotUsed&&!canUseExtraBay(),ruleBayBlocked:state.status==='lost'&&!!state.rules?.length&&canBuyBay(state)&&!canUseExtraBay(),towUnsafe:usesForwardBays(state)&&tows===0&&!!towTargets&&!towTargets.length,canBay:!committed&&!state.extraSlotUsed&&canUseExtraBay()&&profile.coins>=assistCost(profile,'bay'),towPrice:assistCost(profile,'tow',tows),bayPrice:assistCost(profile,'bay'),bayUsed:!!state.extraSlotUsed,towUsed:tows>0,...starLine(),towPick,shopTab,subPage,owned:profile.owned,equipped:profile.equipped,paints:profile.paints,legacy:profile.legacy,streak:profile.streak.days,daily:profile.daily[d]||{},missions:missions(d),dailyN:dailyNumber(),next:nextReward(profile),upcoming:upcoming(),moves:state.moves,best:mode==='daily'?(profile.daily[date]?.best||0):(profile.records[number]?.score||0),tutorial:mode==='campaign'&&number===1&&!profile.tutorialSeen&&!commands.length,pilots:state.pilots||[],relays:state.relays||[]});
 document.documentElement.lang=profile.lang;canvas.setAttribute('aria-label',t('Tap one car with space ahead. Arrow keys select; Enter sends it.','Klepni na auto, které má před sebou volno. Šipky vybírají, Enter ho pošle.'));lifecycle();
}
/** One sentence with its signs, until the first move, the first time a player meets a rule. */
const signImages=new Map();
function signImage(kind){if(!signImages.has(kind)){const c=scene?.world?.symbolMaterial?.(kind,'green')?.map?.image;if(!c?.toDataURL)return '';signImages.set(kind,c.toDataURL())}return signImages.get(kind)}
function hint(){
 if(screen!=='play'||commands.length||towPick||state.status!=='playing')return null;const fresh=mode==='campaign'&&!profile.records[number];
 const kind=fresh&&number===1?'colors':fresh&&number<=5&&({lock:'key',ticket:'ticket'})[level.demo]||(level.rules||[]).find(r=>!profile.rulesMet.includes(r.type))?.type||mode==='campaign'&&level.demoRule,h=kind&&firstHint(kind,profile.lang);
 return h?{text:h.text,signs:h.signs.map(signImage).filter(Boolean)}:null;
}
/** A finger shows the very first tap and, once each, the first car with a key and the first car with a ticket. */
const demoId=()=>scene?.demoCar||level.demoCar;
const pointing=()=>number===1?!profile.tutorialSeen:(!!level.demoRule||!!level.demo&&number<=5)&&!profile.records[number]&&!!demoId()&&preview(state,demoId()).ok;
function guide(){
 // Once the first linked car leaves, its partner is the only next dispatch.
 // This remains a spatial cue in practice, mixed boards, and advanced dailies.
 const partner=state?.status==='playing'&&scene?.nextTandem?.car;
 if(!state||screen!=='play'||press||towPick||(!partner&&(commands.length||mode==='daily'||!pointing()))){if(guideKey){ui.guide(null);guideKey=''}return}
 let id=partner||demoId();
 if(!partner&&number===1){const a=legalMoves(state)[0];id=level.tutorialCar&&preview(state,level.tutorialCar).ok?level.tutorialCar:Array.isArray(a)?a[0]:a}
 if(!id)return;const p=scene.pointForCar(id);
 if(p){const k=id+':'+Math.round(p.x)+':'+Math.round(p.y);if(k!==guideKey){guideKey=k;ui.guide(p)}}else if(guideKey){guideKey='';ui.guide(null)}
}
function settle(immediate=false){if(state.status==='playing')return;const mine=++token;
 function finish(){if(mine!==token)return;if(state.status==='won'){if(!committed){earned=award(profile,{number,mode,day:mode==='daily'?date:dayUTC(),stats:observation(state,observed,assists,undos,level.starGoal)});committed=true;for(const r of level.rules||[])if(!profile.rulesMet.includes(r.type))profile.rulesMet.push(r.type);if(mode==='campaign')profile.lastLevel=saveScope.preview?Math.min(number+1,levels.length):unlocked(profile,levels.length);save();audio.effect(earned.chest?'chest':'success')}screen='won'}else{screen='lost';rewindSteps=lastGood()}
 update();if(earned?.coins&&!profile.settings.reducedMotion)ui.flyCoins?.();}
 // Wait for the final car to board, not the boat's long cinematic departure.
 // A loss points at the quay first: the car in the way gets a red sign, then the card explains it.
 function show(){if(mine!==token)return;if(state.status==='won')return finish();if(screen!=='play'){setTimeout(show,60);return}explain();audio.effect('fail');
  const wait=()=>{if(mine!==token)return;if(document.hidden||screen!=='play')setTimeout(wait,60);else finish()};setTimeout(wait,profile.settings.reducedMotion?500:1100)}
 function check(){if(mine!==token)return;if(!document.hidden&&screen==='play'&&(state.status==='won'?physical.delivered>=state.totalCars:!scene.busy))show();else setTimeout(check,60)}
 if(immediate){if(state.status==='lost')explain();finish()}else setTimeout(check,180);
}
function explain(){loss=lossReason(state);scene.markLoss?.(loss.ruleMarkId?{...loss,blockerId:loss.ruleMarkId}:loss)}
function reject(id,r){const blocker=r.ruleIssue?.blockingCarId??r.blockerId;if(typeof scene.blocked==='function')scene.blocked(id,blocker);else{audio.effect('blocked');scene.highlight([id,blocker].filter(Boolean));setTimeout(()=>scene.highlight([]),300)}
 const note=blockedRuleText(r.reason,profile.lang,r.ruleIssue);if(note)ui.toast(note,3200);
 else if(r.reason==='capacity'||r.reason==='full')ui.toast(t('The quay is full. Board a ferry first.','Řada je plná. Pošli auto na trajekt.'));return false}
function act(id){if(screen!=='play'||(!towPick&&state.status!=='playing')||state.status==='won'||!id)return false;
 audio.unlock();started=true;
 const towing=towPick;if(towing&&tows!==0)return false;if(towing&&scene.canTow?.(state,id)===false){const issue=ruleBlock(state,id);if(issue)return reject(id,{reason:issue.code,ruleIssue:issue});update();scene.blocked?.(id,null);ui.toast(t('Choose a highlighted car.','Vyber zvýrazněné auto.'));return false}const r=towing?tow(state,id):dispatch(state,id);
 if(!r.ok)return reject(id,r);
 const cost=towing?assistCost(profile,'tow',tows):0;if(profile.coins<cost)return false;
 if(scene.animate(r)===false){rendererFailures++;return reject(id,r)}
 recordCommand({kind:towing?'tow':'drive',id,...(cost?{paid:cost}:{})},r.after,r);ui.toast(null);
 if(towing){profile.coins-=cost;assists++;tows++;towPick=false}
 profile.tutorialSeen=true;guideKey='';ui.guide(null);audio.effect('drive');save();update();if(state.status!=='playing')settle();
 else{const why=heldBy(r);scene.hold?.(why);if(why)ui.toast(heldText(why.kind,profile.lang),3600)}
 return true;
}
/** Opens a campaign level; the first visit to a new harbour starts with its postcard. */
function sail(n){
 const arrival=opensHarbour(n)&&!profile.records[n]&&!profile.attempts?.['c:'+n]&&(mode==='daily'||n!==number);
 if(open(n)&&arrival){change('arrival');audio.effect('chest')}
}
function changePage(s){if(s==='map')subPage=Math.floor((number-1)/20);change(s)}
function onAction(action,value){
 if(!state)return;audio.unlock();if(!['toggleSfx','buy','previewHorn'].includes(action))audio.effect('tap');
 switch(action){
 case 'pause':if(screen==='play')change('pause');break;
 case 'resume':change('play');break;
 case 'home':changePage('home');break;
 case 'map':case 'shop':case 'missions':case 'helpers':changePage(action);break;
 case 'settings':returnScreen=screen;change('settings');break;
 case 'rules':if(level.rules?.length)change('rules');break;
 case 'back':change(screen==='settings'?returnScreen:screen==='rules'?'pause':screen==='helpers'?'play':'home');break;
 case 'mapPage':subPage=Math.min(Math.ceil(levels.length/20)-1,Math.max(0,Number(value)||0));update();break;
 case 'shopTab':shopTab=value==='style'?'style':'upgrade';update();break;
 case 'level':if(+value>=1&&+value<=maxSelectable())sail(+value);break;
 case 'continue':sail(nextCampaign());break;
 case 'daily':if(dailyOpen())open(dailyNumber(),'daily');break;
 case 'next':if(mode==='daily'||number>=levels.length)changePage('home');else sail(number+1);break;
 case 'restart':open(number,mode,false,false,mode==='daily'?date:dayUTC());break;
 case 'rewind':if(rewindSteps&&!committed){token++;loss=null;for(let k=0;k<rewindSteps;k++)stepBack();undos++;ui.toast(null);rewindSteps=0;screen='play';towPick=false;sync();save();update();}break;
 case 'undo':if(snapshots.length&&!committed){token++;loss=null;stepBack();undos++;ui.toast(null);screen='play';towPick=false;sync();save();update();}break;
 case 'goal':{const {waits,waitGoal}=starLine();ui.toast(t(`For 3 stars, ${waitGoal===0?'no car':waitGoal===1?'only 1 car':'at most '+waitGoal+' cars'} may wait in P. So far: ${waits}.`,`Na 3 hvězdy ${waitGoal===0?'nesmí na P čekat žádné auto':waitGoal===1?'smí na P čekat jen 1 auto':waitGoal<5?'smí na P čekat nejvýš '+waitGoal+' auta':'smí na P čekat nejvýš '+waitGoal+' aut'}. Zatím: ${waits}.`),4200);break}
 case 'tow':if(!committed&&tows===0&&profile.coins>=assistCost(profile,'tow',tows)){token++;screen='play';towPick=true;ui.guide(null);update();ui.toast(t('Tap the car to lift. The cross cancels.','Klepni na auto, které chceš odtáhnout. Křížkem to zrušíš.'),6000);}break;
 case 'cancelTow':towPick=false;ui.toast(null);scene.highlight([]);update();if(state.status==='lost')settle();break;
 case 'bay':if(!committed&&!state.extraSlotUsed&&canUseExtraBay()&&profile.coins>=assistCost(profile,'bay')){const a=extraBay(state);if(a!==state){const cost=assistCost(profile,'bay');profile.coins-=cost;recordCommand({kind:'bay',paid:cost},a);assists++;token++;screen='play';save();update();if(a.status!=='playing')settle()}}break;
 case 'previewHorn':{const item=catalogue.find(i=>i.id===value&&i.type==='horn');if(item){if(profile.settings.sfx)audio.previewHorn?.(item.style);else ui.toast(t('Sound effects are off in Pause.','Zvukové efekty jsou v pauze vypnuté.'))}break;}
 case 'buy':if(buy(profile,String(value))){persist();scene.setCosmetics?.(cosmetics(profile));update();audio.effect(catalogue.find(i=>i.id===value)?.type==='horn'?'horn':'purchase')}break;
 case 'setLanguage':profile.lang=value==='cs'?'cs':'en';save();update();break;
 case 'toggleMusic':profile.settings.music=!profile.settings.music;save();update();break;
 case 'toggleSfx':profile.settings.sfx=!profile.settings.sfx;save();update();if(profile.settings.sfx)audio.effect('tap');break;
 case 'toggleMotion':profile.settings.reducedMotion=!profile.settings.reducedMotion;scene.setReducedMotion?.(profile.settings.reducedMotion);save();update();break;
 }
}
const ui=createUI(hud,{onAction});
function clearPress(){const p=press;press=null;if(p){try{canvas.releasePointerCapture(p.pointer)}catch{}}scene?.highlight?.([])}
canvas.addEventListener('pointerdown',e=>{if(screen!=='play'||!state||state.status==='won'||(state.status==='lost'&&!towPick)||document.hidden||press||e.button>0)return;if(!towPick&&scene.inspectLockedShip?.(e.clientX,e.clientY)){e.preventDefault();audio.unlock();return}const id=scene.pick(e.clientX,e.clientY);if(id==null)return;audio.unlock();e.preventDefault();press={id,pointer:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);scene.highlight([id]);ui.guide(null);guideKey=''});
canvas.addEventListener('pointerup',e=>{if(press?.pointer!==e.pointerId)return;const p=press;clearPress();if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<20){ui.tap(e.clientX,e.clientY);act(p.id)}});
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(press?.pointer===e.pointerId)clearPress()});
// Esc leaves the portal's full screen, so it only closes windows; P pauses.
window.addEventListener('keydown',e=>{if(e.key?.toLowerCase()==='p'&&['play','pause'].includes(screen)&&!e.repeat){e.preventDefault();onAction(screen==='play'?'pause':'resume');return}if(e.key==='Escape'){if(towPick)onAction('cancelTow');else if(screen==='play')return;else if(['pause','home','arrival'].includes(screen))onAction('resume');else onAction(['won','lost'].includes(screen)?'home':'back');return}if(screen==='arrival'&&[' ','Enter'].includes(e.key)&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();onAction('resume');return}if(e.target instanceof HTMLButtonElement||screen!=='play'||!state||!['playing','lost'].includes(state.status))return;
 if(e.key.toLowerCase()==='z')return onAction('undo');if(e.key.toLowerCase()==='r')return onAction('restart');
 if(['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(e.key)){e.preventDefault();const ids=state.cars.map(c=>c.id),i=ids.indexOf(keyboardId),step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;keyboardId=ids[i<0?step===1?0:ids.length-1:(i+step+ids.length)%ids.length];if(keyboardId)scene.highlight([keyboardId])}
 else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(keyboardId)act(keyboardId);keyboardId=null;scene.highlight([])}});
document.addEventListener('visibilitychange',()=>{clearPress();if(!document.hidden&&scene){scene.last=null;update()}lifecycle()});
window.addEventListener('pagehide',()=>{clearPress();save();lifecycle()});window.addEventListener('pageshow',()=>{if(scene){scene.last=null;update()}});
function raf(now){requestAnimationFrame(raf);if(document.hidden||!scene)return;if(outside(screen)&&!['won','lost','arrival'].includes(screen))scene.last=now;else scene.frame(now);guide();if(now%60000<40&&modalDay!==dayUTC())update()}
async function bootGame(){try{
 await portal.init();load();const first=saveScope.preview?previewStart(location.search,profile.lastLevel,hasSavedProfile,levels.length):Math.min(unlocked(profile,levels.length),profile.lastLevel);
 if(saveScope.preview&&new URLSearchParams(location.search).has('level')){const clean=new URL(location.href);clean.searchParams.delete('level');try{history.replaceState(history.state,'',clean)}catch{}}
 scene=new HarborScene(canvas,{harbour:harbourOf(first).id});scene.onProgress=physicalBoard;scene.onSound=n=>{if(!document.hidden&&(screen==='play'||screen==='won'))audio.effect(n)};await scene.ready;
 open(first,'campaign',true);
 const resize=()=>{scene.resize();if(dressedFor!==null&&dressedFor!==windowKind())dress();guideKey='';guide()};window.addEventListener('resize',resize);new ResizeObserver(resize).observe(canvas);resize();boot.hidden=true;portal.loaded();requestAnimationFrame(raf);
 if(import.meta.env.DEV||import.meta.env.VITE_REVIEW_QA==='1')window.__dockReview=Object.freeze({getState:()=>structuredClone(state),getProfile:()=>structuredClone(profile),pointForCar:id=>scene.pointForCar(id),solve:()=>solve(state),legalMoves:()=>legalMoves(state),level:()=>number,levelCount:()=>levels.length,dailyCount:()=>dailyLevels.length,act:id=>act(id),action:(a,v)=>onAction(a,v),openLevel:(n,m='campaign')=>open(n,m,false,true),loss:()=>loss&&structuredClone(loss),harbour:()=>scene.world.harbour,mode:()=>mode,visual:()=>({...physical,score:score(),rendererFailures,busy:!!scene.busy,screen}),audit:()=>scene.audit?.(),viewport:()=>({width:scene.width,height:scene.height,canvasWidth:canvas.width,canvasHeight:canvas.height})});
 }catch(e){boot.innerHTML='<div>Dockside Jam<small>'+t('The 3D harbor could not load. Enable WebGL and reload.','3D přístav se nenačetl. Povol WebGL a obnov stránku.')+'</small></div>';console.error(e)}}
bootGame();
