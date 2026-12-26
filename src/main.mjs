import './style.css';
import {initial,move,preview,getConvoy,getLegalMoves,shuffle,extraSlot,key} from './core.mjs';
import {LEVELS} from './levels.mjs';
import {Scene} from './scene.mjs';
import {createPortal} from './portal.mjs';
import {createAudio} from './audio.mjs';

const $=id=>document.getElementById(id);
const canvas=$('harbor'),hud=$('hud'),overlay=$('overlay'),toast=$('toast'),selectEl=$('selection'),tutorial=$('tutorial');
const audio=createAudio(),saveKey='dockside.jam.2.harbour.v1';
const colors={red:'#f24d39',blue:'#2386dd',yellow:'#ffd128',green:'#56ae50',purple:'#9860cf',orange:'#f18b2d',cyan:'#48c6cb'};
const color=c=>colors[c]||'#b9c9b9',clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const safeNum=(x,d=0)=>Number.isFinite(x)?Math.max(0,Math.floor(x)):d;
let profile=null,scene=null,state=null,level=null,index=0,history=[],commands=[],windowName=null,windowBack=null,adBlocked=false,platformMuted=false,started=false,endCommitted=false,aidUsed=false,undoCount=0,claimedDouble=false,winReward=0,newUnlock='',lastWin=null,selected=null,press=null,toastTimer=0,finishPending=0,seenPointer=false,keyboardCar=null,ready=false,tutorialId=null,storageOK=false;
const t=(en,cs)=>profile?.lang==='cs'?cs:en;
const localName=x=>typeof x==='string'?x:x?.[profile?.lang||'en']||x?.en||'';
const esc=x=>String(x??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const icon=(name)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+({
 anchor:'<path d="M12 7v14M8 10h8M3 14c0 4 3 7 9 7s9-3 9-7M3 14l3 2M21 14l-3 2"/><circle cx="12" cy="4" r="2.8"/>',
 pause:'<path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" stroke="none"/>',
 undo:'<path d="M4 10l5-5v4h7c4 0 5 3 5 5s-1 5-5 5h-3M4 10l5 5"/>',
 shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3M3 18h3c2 0 4-2 5-5M14 8c1-1 2-2 4-2h3M18 3l3 3-3 3M18 15l3 3-3 3"/>',
 plus:'<path d="M12 4v16M4 12h16"/><rect x="3" y="3" width="18" height="18" rx="4" opacity=".5"/>',
 map:'<path d="M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3V5Zm6-3v17m6-14v17"/>',
 gear:'<path d="M10 3h4l.7 3 2.4 1.4 2.9-1 2 3.5-2.2 2.1v2l2.2 2.1-2 3.5-2.9-1-2.4 1.4-.7 3h-4l-.7-3-2.4-1.4-2.9 1-2-3.5L4 14v-2L2 9.9l2-3.5 2.9 1 2.4-1.4z"/><circle cx="12" cy="13" r="3"/>',
 play:'<path d="M7 4l14 8-14 8z" fill="currentColor" stroke="none"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 back:'<path d="M20 12H4m0 0 7-7m-7 7 7 7"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9c2 2 2 4 0 6m3-9c4 4 4 8 0 12"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
 chest:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M3 12h18M10 11h4v5h-4zM7 7V4h10v3"/>',
 ferry:'<path d="M4 14h16l-3 5H7l-3-5Zm4 0V6h8v8M10 3h4m-3 3V3m-9 19c2 0 3-1 4-1s2 1 4 1 3-1 4-1 3 1 5 1"/>',
 car:'<path d="M4 16v-6l4-5h8l4 5v6M4 16h16M8 16v3m8-3v3M5 10h14m-12 3h2m6 0h2"/>',
 film:'<path d="M2 5h20v15H2zM2 5l1-4 19 2-1 4M6 2l-1 4m8-3-1 4m8-3-1 4M10 11l5 3-5 3z"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
 lock:'<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2"/>',
 refresh:'<path d="M19 11a7 7 0 1 0-3 6M19 11v-6m0 6h-6"/>',
 star:'<path d="M12 2l3 6.5 7 .9-5 5 1.2 7.1L12 18l-6.2 3.5L7 14.4l-5-5 7-.9z" fill="currentColor" stroke="none"/>'
}[name]||'')+'</svg>';
const btn=(action,body,className='secondary',label='',disabled=false,extra='')=>'<button type="button" class="'+className+'" data-action="'+action+'" '+(label?'aria-label="'+esc(label)+'" ':'')+(disabled?'disabled ':'')+extra+'>'+body+'</button>';
const helpBtn=(action,name,label,disabled=false)=>btn(action,'<span class="round-btn">'+icon(name)+'</span><small>'+esc(label)+'</small>','help-button',label,disabled);
const starsUI=n=>'<div class="stars" aria-label="'+n+' / 3">'+Array.from({length:3},(_,i)=>'<i '+(i<n?'':'class="empty"')+'>★</i>').join('')+'</div>';
function today(){return new Date().toISOString().slice(0,10)}
function defaults(lang='en'){return {version:1,lang:lang==='cs'?'cs':'en',coins:0,records:{},next:0,attempt:null,streak:0,longest:0,daily:'',chests:0,sfx:true,music:true,mute:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,owned:['classic'],ferrySkin:'classic',carSkin:'classic'}}
function normalize(raw,lang){
 const d=defaults(lang),a=raw&&typeof raw==='object'?raw:{};
 for(const k of ['coins','next','streak','longest','chests'])d[k]=clamp(safeNum(a[k]),0,k==='next'?LEVELS.length-1:999999);
 for(const k of ['sfx','music','mute','reduce'])if(typeof a[k]==='boolean')d[k]=a[k];
 if(['cs','en'].includes(a.lang))d.lang=a.lang;
 if(typeof a.daily==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(a.daily))d.daily=a.daily;
 for(const l of LEVELS){const r=a.records?.[l.id];if(r&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=3)d.records[l.id]={stars:safeNum(r.stars),moves:clamp(safeNum(r.moves),1,1000)}}
 d.next=Math.min(LEVELS.length-1,LEVELS.findIndex(l=>!d.records[l.id])<0?LEVELS.length-1:LEVELS.findIndex(l=>!d.records[l.id]));
 if(Array.isArray(a.owned))d.owned=['classic',...['brass','stripe','pearl'].filter(x=>a.owned.includes(x))];
 for(const k of ['ferrySkin','carSkin'])if(d.owned.includes(a[k]))d[k]=a[k];
 if(a.attempt&&LEVELS.some(l=>l.id===a.attempt.id)&&Array.isArray(a.attempt.commands)&&a.attempt.commands.length<300)d.attempt={id:a.attempt.id,commands:a.attempt.commands.filter(o=>o&&['move','shuffle','extra'].includes(o.k)).map(o=>({k:o.k,id:typeof o.id==='string'||typeof o.id==='number'?o.id:null,seed:safeNum(o.seed)})),aid:!!a.attempt.aid,undoCount:safeNum(a.attempt.undoCount),started:!!a.attempt.started,completed:!!a.attempt.completed};
 return d;
}
function persist(){if(!profile)return false;profile.attempt=state&&level?{id:level.id,commands:[...commands],aid:aidUsed,undoCount,started,completed:endCommitted}:null;storageOK=portal.setItem(saveKey,JSON.stringify(profile));return storageOK}
function loadProfile(){
 let raw=null;try{raw=JSON.parse(portal.getItem(saveKey)||'null')}catch{}
 profile=normalize(raw,/^cs|^sk/i.test(portal.locale()||'en')?'cs':'en');
}
const portal=createPortal({
 onBlocked:v=>{adBlocked=v;syncLifecycle()},
 onMute:v=>{platformMuted=v;syncLifecycle()},
 onLanguage:v=>{if(profile&&!portal.getItem(saveKey)){profile.lang=/^cs|^sk/i.test(v)?'cs':'en';renderHUD();renderOverlay()}},
 onAccount:()=>{if(!ready)return;loadProfile();openLevel(profile.next,{restore:true})}
});
function syncLifecycle(){if(!profile)return;const paused=!!windowName||adBlocked||document.hidden;audio.set({sfx:profile.sfx,music:profile.music,muted:profile.mute||platformMuted||adBlocked||document.hidden});audio.active(!paused&&!!state);portal.playing(started&&!paused&&state?.status==='playing')}
function totalStars(){return Object.values(profile.records).reduce((sum,r)=>sum+r.stars,0)}
function sceneSettings(){scene?.setProgress?.(totalStars());scene?.setCosmetics?.(profile.ferrySkin,profile.carSkin);scene?.setReducedMotion?.(profile.reduce)}
function openLevel(i,{restore=false}={}){
 index=clamp(i,0,LEVELS.length-1);level=LEVELS[index];state=initial(level);history=[];commands=[];aidUsed=false;undoCount=0;started=false;endCommitted=false;claimedDouble=false;winReward=0;newUnlock='';lastWin=null;finishPending=0;windowName=null;windowBack=null;selected=null;press=null;keyboardCar=null;seenPointer=false;tutorialId=null;
 if(restore&&profile.attempt?.id===level.id){
  const at=profile.attempt;for(const c of at.commands){
   const r=c.k==='move'?move(state,c.id,{detail:false}):c.k==='shuffle'?shuffle(state,c.seed):extraSlot(state);
   if(!r.ok)break;history.push(state);commands.push(c);state=r.after;
  }aidUsed=at.aid;undoCount=at.undoCount;started=false;
 }
 scene.setLevel(level,state);sceneSettings();scene.highlight([]);hideToast();renderHUD();renderOverlay();persist();syncLifecycle();
 if(state.status!=='playing'){finishPending=performance.now();finishIfReady(true)}
}
function openWindow(name,back=null){windowName=name;windowBack=back;selected=null;scene.highlight([]);selectEl.hidden=true;tutorial.hidden=true;renderOverlay();renderHUD();syncLifecycle()}
function closeWindow(){windowName=windowBack||null;windowBack=null;renderOverlay();renderHUD();syncLifecycle()}
function showToast(str,good=false){clearTimeout(toastTimer);toast.textContent=str;toast.className=good?'good':'';toast.hidden=false;toastTimer=setTimeout(hideToast,1500)}
function hideToast(){clearTimeout(toastTimer);toast.hidden=true}
function getNextFerry(slot){return state.ferries[slot]?.[state.next[slot]]||null}
function boatBadge(slot){
 const b=state.boats[slot],next=getNextFerry(slot);
 if(!b)return '<div class="ferry-badge" aria-label="'+t('Dock empty','Molo prázdné')+'">'+icon('ferry')+' <span>—</span></div>';
 return '<div class="ferry-badge" aria-label="'+esc(t('Ferry '+(slot+1),'Trajekt '+(slot+1))+' '+localColor(b.color)+' '+b.loaded.length+'/'+b.capacity)+'"><i class="ferry-swatch" style="--boat:'+color(b.color)+'"></i><b>'+b.loaded.length+' / '+b.capacity+'</b>'+(next?'<span class="ferry-next" title="'+esc(t('Next: ','Další: ')+localColor(next.color))+'">› <i class="ferry-swatch" style="--boat:'+color(next.color)+'"></i></span>':'')+'</div>';
}
function localColor(c){return profile.lang==='cs'?({red:'červená',blue:'modrá',yellow:'žlutá',green:'zelená',purple:'fialová',orange:'oranžová',cyan:'tyrkysová'}[c]||c):c}
function renderHUD(){
 if(!state||!profile)return;
 const left=state.waitingCapacity-state.waiting.length,low=left<=1;
 document.documentElement.lang=profile.lang;hud.innerHTML=
 '<div class="top-left"><span class="brand-icon">'+icon('anchor')+'</span><b id="brand">Dockside Jam</b><span class="level-chip" data-level-id="'+level.id+'">'+t('Level ','Úroveň ')+(index+1)+'</span></div>'+
 '<div class="top-right"><span class="coin-chip" aria-label="'+t('Coins','Mince')+'"><i>'+icon('anchor')+'</i><b id="coins">'+profile.coins+'</b></span>'+btn('sound',icon(profile.mute?'mute':'sound'),'round-btn',t('Sound','Zvuk'))+btn('pause',icon('pause'),'round-btn',t('Pause','Pauza'))+'</div>'+
 '<div id="dock-status">'+boatBadge(0)+boatBadge(1)+'</div>'+
 '<div id="bottom-ui"><div class="queue-chip '+(low?'danger':'')+'"><div>'+t('WAITING','ČEKÁNÍ')+' <strong data-wait="'+state.waiting.length+'">'+state.waiting.length+'/'+state.waitingCapacity+'</strong></div><div class="queue-meter">'+Array.from({length:state.waitingCapacity},(_,i)=>'<i class="'+(i<state.waiting.length?'on':'')+'"></i>').join('')+'</div></div><div class="help-row">'+helpBtn('undo','undo',t('Undo','Zpět'),!history.length||endCommitted)+helpBtn('shuffle','shuffle',t('Shuffle','Zamíchat'),state.shuffles>0||state.status==='won')+helpBtn('extra','plus',t('Extra spot','Místo navíc'),state.extraSlotUsed||state.status==='won')+helpBtn('settings','gear',t('Settings','Nastavení'))+'</div></div>';
 if(windowName)hud.inert=true;else hud.inert=false;
}
function rewardLine(){
 const n=Object.keys(profile.records).length,progress=n%10,need=progress===0&&n>0?0:10-progress;
 return '<div class="reward-line"><span>'+icon('chest')+' '+(need===0?t('Chest opened!','Truhla otevřena!'):t('Next chest: ','Další truhla: ')+need+' '+t('levels','úrovní'))+'</span><b>'+(need===0?10:progress)+'/10</b></div><div class="progress-track"><i style="--progress:'+(need===0?100:10*progress)+'%"></i></div>';
}
const skinDefs=[['classic',0,'Classic','Klasický'],['brass',120,'Brass trim','Mosazné lišty'],['stripe',230,'Racing stripe','Závodní pruh'],['pearl',380,'Pearl deck','Perleťová paluba']];
function renderOverlay(){
 if(!windowName){overlay.hidden=true;overlay.innerHTML='';return}
 overlay.hidden=false;let html='';
 if(windowName==='pause'){
  html='<div class="panel-head">'+esc(localName(level.name))+'</div><h1>'+t('Anchored','Zakotveno')+'</h1>'+btn('resume',icon('play')+t('Resume','Pokračovat'),'primary')+'<div class="row">'+btn('restart',icon('refresh')+t('Restart','Znovu'))+btn('map',icon('map')+t('Harbor map','Mapa přístavu'))+'</div>'+btn('settings',icon('gear')+t('Settings','Nastavení'))+btn('shop',icon('ferry')+t('Workshop','Loděnice'));
 }else if(windowName==='settings'){
  html='<div class="panel-head">'+t('Captain’s cabin','Kajuta kapitána')+'</div><h1>'+t('Settings','Nastavení')+'</h1>'+
  [['sfx',t('Sound effects','Zvukové efekty')],['music',t('Music','Hudba')],['reduce',t('Reduced motion','Omezit pohyb')]].map(([k,l])=>'<div class="settings-row"><b>'+l+'</b>'+btn('toggle:'+k,profile[k]?t('On','Zap') :t('Off','Vyp'),'switch',l,false,'aria-pressed="'+profile[k]+'"')+'</div>').join('')+
  '<div class="settings-row"><b>'+t('Language','Jazyk')+'</b><button class="switch" data-action="language">'+(profile.lang==='cs'?'Čeština':'English')+'</button></div>'+btn('back',icon('back')+t('Back','Zpět'),'primary')+(storageOK?'':'<small>'+t('Progress is saved for this session only.','Postup se ukládá jen pro tuto relaci.')+'</small>');
 }else if(windowName==='map'){
  html='<div class="panel-head">'+t('Harbor one','První přístav')+'</div><h1>'+t('Sunlit quay','Slunečné nábřeží')+'</h1><p>'+totalStars()+' / '+LEVELS.length*3+' ★ · '+Object.keys(profile.records).length+' / '+LEVELS.length+'</p><div class="level-grid">'+LEVELS.map((l,i)=>{const done=profile.records[l.id],allowed=i<=profile.next;return btn('level:'+i,'<b>'+(i+1)+'</b><span>'+(done?'★'.repeat(done.stars)+'☆'.repeat(3-done.stars):allowed?'·':icon('lock'))+'</span>','level-card '+(done?'done ':'')+(i===index?'current':''),localName(l.name),!allowed)}).join('')+'</div>'+rewardLine()+'<div class="row">'+btn('shop',icon('ferry')+t('Workshop','Loděnice'))+btn('settings',icon('gear')+t('Settings','Nastavení'))+'</div>'+btn('resume',icon('play')+t('Back to game','Zpět do hry'),'primary');
 }else if(windowName==='shop'){
  html='<div class="panel-head">'+t('Coins & custom looks','Mince a vzhledy')+'</div><h1>'+t('Shipyard','Loděnice')+'</h1><p>'+profile.coins+' '+t('coins','mincí')+'</p>'+
  ['ferrySkin','carSkin'].map((k)=>'<h2 style="font-size:17px">'+(k==='ferrySkin'?t('Ferries','Trajekty'):t('Cars','Auta'))+'</h2><div class="shop-grid">'+skinDefs.map(([id,cost,en,cs])=>btn('skin:'+k+':'+id,'<b>'+t(en,cs)+'</b><small>'+(profile[k]===id?t('Selected','Vybráno'):profile.owned.includes(id)?t('Equip','Vybrat'):cost+' '+icon('anchor'))+'</small>','cosmetic',t(en,cs),!profile.owned.includes(id)&&profile.coins<cost,'aria-pressed="'+(profile[k]===id)+'"')).join('')+'</div>').join('')+btn('back',icon('back')+t('Back','Zpět'),'primary');
 }else if(windowName==='lost'){
  html='<div class="panel-head">'+t('Harbor jam','Zácpa v přístavu')+'</div><h1>'+t('No way out','Cesta zablokována')+'</h1><p>'+t('The waiting line is jammed. Undo or make room — there’s no penalty for a wrong tap.','Čekací řada je ucpaná. Vrať tah nebo udělej místo. Chybné klepnutí se netrestá.')+'</p>'+
  btn('undo',icon('undo')+t('Undo last move','Vrátit poslední tah'),'primary','',!history.length)+'<div class="row">'+btn('shuffle',icon('shuffle')+t('Shuffle','Zamíchat'),'secondary','',state.shuffles>0)+btn('extra',icon('plus')+t('Extra spot','Místo navíc'),'secondary','',state.extraSlotUsed)+'</div>'+btn('restart',icon('refresh')+t('Try again','Zkusit znovu'));
 }else if(windowName==='won'){
  const last=index===LEVELS.length-1,stats=lastWin||{stars:1,bonus:0};
  html='<div class="panel-head">'+esc(localName(level.name))+'</div><h1>'+t(last?'Harbor complete!':'Bon voyage!',last?'Přístav dokončen!':'Šťastnou plavbu!')+'</h1>'+starsUI(stats.stars)+
  '<div class="reward-line"><span>'+t('Coins earned','Získané mince')+'</span><b>+'+winReward+'</b></div>'+(stats.bonus?'<p>'+icon('ferry')+' '+t('Full boat!','Plná loď!')+' ×'+stats.bonus+'</p>':'')+(newUnlock?'<p><b>'+esc(newUnlock)+'</b></p>':'')+rewardLine()+(profile.streak>1?'<small>'+t('Win streak: ','Série výher: ')+profile.streak+'</small>':'')+
  btn(last?'map':'next',icon(last?'map':'play')+t(last?'Explore harbor':'Next level',last?'Prozkoumat přístav':'Další úroveň'),'primary')+(winReward>0&&!claimedDouble&&portal.canBreak(true)?btn('double',icon('film')+t('Double coins','Dvojnásobek mincí'),'reward-ad'):'')+
  '<div class="row">'+btn('restart',icon('refresh')+t('Replay','Opakovat'))+btn('map',icon('map')+t('Map','Mapa'))+'</div>';
 }else if(windowName==='ad'){
  html='<div class="panel-head">'+t('Dockside break','Přestávka v přístavu')+'</div><h1>'+t('One moment…','Okamžik…')+'</h1>';
 }
 overlay.innerHTML='<section class="panel" role="dialog" aria-modal="true">'+html+'</section>';
}
function projected(id){
 try{const p=scene?.screenForCar?.(id);if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))return p;const c=state.cars.find(c=>c.id===id);if(c&&scene?.project){const q=scene.project(c.x,c.y);if(q&&Number.isFinite(q.x))return q}}catch{}
 return null;
}
function setSelection(id){
 selected=id;
 if(id==null||!state.cars.some(c=>c.id===id)){scene.highlight([]);selectEl.hidden=true;return}
 const group=getConvoy(state,id),r=preview(state,id,{detail:false});scene.highlight(group,r.ok);
 selectEl.className='selection'+(r.ok?'':' blocked');selectEl.innerHTML='<b>'+group.length+'</b>'+t(group.length===1?'car':'cars',group.length===1?'auto':'aut');
 selectEl.hidden=false;positionSelection()
}
function positionSelection(){if(selected==null)return;const p=projected(selected);if(!p){selectEl.hidden=true;return}selectEl.style.left=p.x+'px';selectEl.style.top=p.y+'px'}
function updateTutorial(){
 if(!state||windowName||index!==0||seenPointer||commands.length||state.status!=='playing'){tutorial.hidden=true;return}
 const first=getLegalMoves(state).sort((a,b)=>b.size-a.size)[0];if(!first){tutorial.hidden=true;return}
 const p=projected(first.id);if(!p){tutorial.hidden=true;return}
 tutorial.hidden=false;tutorial.style.left=p.x+'px';tutorial.style.top=p.y+'px';
 if(tutorialId!==first.id){tutorialId=first.id;scene.highlight(first.group,true)}
}
function onMove(id){
 if(!state||windowName||adBlocked||document.hidden||state.status!=='playing')return;
 audio.unlock();seenPointer=true;tutorial.hidden=true;
 const r=move(state,id);
 if(!r.ok){audio.effect('blocked');showToast(r.reason==='waiting-full'?t('Waiting line is full','Čekací řada je plná'):r.reason==='blocked-ray'?t('Exit is blocked','Výjezd je blokovaný'):t('This convoy cannot leave','Kolona nemůže vyjet'));return}
 history.push(state);commands.push({k:'move',id});scene.enqueue(r);state=r.after;selected=null;scene.highlight([]);selectEl.hidden=true;
 if(!started){started=true;syncLifecycle()}
 audio.effect('car');if(r.bonus){showToast(t('Full boat!','Plná loď!')+' ×'+r.bonus,true);audio.effect('bell')}
 persist();renderHUD();if(state.status!=='playing'){finishPending=performance.now();portal.playing(false)}
}
function finishIfReady(force=false){
 if(!state||state.status==='playing'||windowName||endCommitted)return;
 const busy=scene?.isAnimating?.()??scene?.busy?.()??false;
 if(!force&&busy)return;
 if(!force&&finishPending&&performance.now()-finishPending<190)return;
 if(state.status==='lost'){
  profile.streak=0;persist();audio.effect('blocked');openWindow('lost');return
 }
 const old=profile.records[level.id],stars=1+Number(!aidUsed)+Number(!aidUsed&&undoCount===0);
 let earned=0;const delta=Math.max(0,stars-(old?.stars||0));
 if(!old)earned+=24+state.bonus*8;earned+=delta*12;
 profile.records[level.id]={stars:Math.max(stars,old?.stars||0),moves:Math.min(state.moves,old?.moves||Infinity)};
 profile.next=Math.max(profile.next,Math.min(LEVELS.length-1,index+1));profile.streak++;profile.longest=Math.max(profile.longest,profile.streak);
 if(profile.daily!==today()){profile.daily=today();earned+=15;newUnlock=t('Daily harbor gift!','Denní přístavní odměna!')}
 const count=Object.keys(profile.records).length,earnedChests=Math.floor(count/10);
 if(earnedChests>profile.chests){profile.chests=earnedChests;earned+=120;if(!profile.owned.includes('brass'))profile.owned.push('brass');newUnlock=t('Chest unlocked · Brass trim','Truhla otevřena · Mosazné lišty')}
 profile.coins+=earned;winReward=earned;lastWin={stars,bonus:state.bonus};endCommitted=true;sceneSettings();persist();audio.effect('success');openWindow('won')
}
function restoreUndo(){
 if(!history.length||endCommitted)return;
 state=history.pop();commands.pop();undoCount++;finishPending=0;selected=null;scene.setLevel(level,state);sceneSettings();scene.highlight([]);windowName=null;renderHUD();renderOverlay();audio.effect('undo');persist();syncLifecycle()
}
function assistance(k){
 if(state.status==='won')return;
 const seed=7919*(state.moves+1)+104729*state.shuffles;
 const r=k==='extra'?extraSlot(state):shuffle(state,seed);
 if(!r.ok){showToast(k==='shuffle'?t('No safe shuffle — undo or restart.','Zamíchání nepomůže – vrať tah nebo restartuj.'):(r.reason==='no-extra-slot-benefit'?t('Extra space will not clear the blocked exit.','Místo navíc neuvolní zablokovaný výjezd.'):t('Extra spot already used.','Místo navíc už bylo použito.')));return}
 history.push(state);commands.push(k==='extra'?{k:'extra'}:{k:'shuffle',seed});aidUsed=true;state=r.after;windowName=null;finishPending=0;scene.setLevel(level,state);sceneSettings();scene.highlight([]);renderHUD();renderOverlay();persist();syncLifecycle();
}
async function action(k){
 if(!k||adBlocked)return;audio.unlock();audio.effect('tap');
 if(k==='pause'){if(!windowName)openWindow('pause');return}
 if(k==='sound'){profile.mute=!profile.mute;persist();syncLifecycle();renderHUD();return}
 if(k==='resume'){if(state.status==='won'&&endCommitted)openWindow('won');else if(state.status==='lost')openWindow('lost');else{windowName=null;windowBack=null;renderHUD();renderOverlay();syncLifecycle()}return}
 if(k==='map'||k==='settings'||k==='shop'){openWindow(k,windowName==='pause'?'pause':windowName==='map'?'map':null);return}
 if(k==='back'){closeWindow();return}
 if(k==='language'){profile.lang=profile.lang==='en'?'cs':'en';persist();renderHUD();renderOverlay();return}
 if(k.startsWith('toggle:')){const field=k.split(':')[1];if(['sfx','music','reduce'].includes(field)){profile[field]=!profile[field];sceneSettings();persist();syncLifecycle();renderOverlay()}return}
 if(k.startsWith('skin:')){const [,field,id]=k.split(':'),skin=skinDefs.find(s=>s[0]===id);if(skin&&['carSkin','ferrySkin'].includes(field)){if(!profile.owned.includes(id)&&profile.coins>=skin[1]){profile.coins-=skin[1];profile.owned.push(id)}if(profile.owned.includes(id))profile[field]=id;sceneSettings();persist();renderHUD();renderOverlay()}return}
 if(k.startsWith('level:')){const i=Number(k.split(':')[1]);if(Number.isInteger(i)&&i>=0&&i<=profile.next)openLevel(i);return}
 if(k==='restart'){if(!endCommitted)profile.streak=0;openLevel(index);return}
 if(k==='undo'){restoreUndo();return}
 if(k==='shuffle'||k==='extra'){assistance(k);return}
 if(k==='next'&&endCommitted){
  if(portal.canBreak(false)){openWindow('ad');await portal.break({rewarded:false})}
  openLevel(Math.min(index+1,LEVELS.length-1));return
 }
 if(k==='double'&&endCommitted&&!claimedDouble&&winReward>0&&portal.canBreak(true)){openWindow('ad');const awarded=await portal.break({rewarded:true});claimedDouble=true;if(awarded){profile.coins+=winReward;persist()}openWindow('won')}
}
hud.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b&&!b.disabled)action(b.dataset.action)});
overlay.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b&&!b.disabled)action(b.dataset.action)});
canvas.addEventListener('pointerdown',e=>{if(!ready||windowName||adBlocked||!state||state.status!=='playing'||e.button!==0)return;e.preventDefault();audio.unlock();seenPointer=true;tutorial.hidden=true;const id=scene.pick(e.clientX,e.clientY);press={id,pointerId:e.pointerId,x:e.clientX,y:e.clientY};setSelection(id);try{canvas.setPointerCapture(e.pointerId)}catch{}});
canvas.addEventListener('pointermove',e=>{if(!ready||windowName||adBlocked||state?.status!=='playing'||press||e.pointerType!=='mouse')return;const id=scene.pick(e.clientX,e.clientY);if(id!==selected){seenPointer=true;setSelection(id)}});
canvas.addEventListener('pointerup',e=>{if(!press||press.pointerId!==e.pointerId)return;const p=press;press=null;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<20&&p.id!=null)onMove(p.id);setSelection(null)});
canvas.addEventListener('pointercancel',()=>{press=null;setSelection(null)});canvas.addEventListener('pointerleave',()=>{if(!press)setSelection(null)});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{if(!ready||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(e.code==='Escape'){e.preventDefault();action(windowName?'resume':'pause');return}
 if(windowName||adBlocked||state.status!=='playing')return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
  e.preventDefault();const cars=state.cars;if(!cars.length)return;let i=cars.findIndex(c=>c.id===keyboardCar);if(i<0)i=0;else i=(i+(['ArrowLeft','ArrowUp','KeyA','KeyW'].includes(e.code)?cars.length-1:1))%cars.length;keyboardCar=cars[i].id;seenPointer=true;setSelection(keyboardCar)
 }else if(e.code==='Enter'||e.code==='Space'){e.preventDefault();const id=keyboardCar??state.cars[0]?.id;if(id!=null)onMove(id)}else if(e.code==='KeyZ'){e.preventDefault();action('undo')}
});
document.addEventListener('visibilitychange',()=>{if(!ready)return;if(document.hidden){persist();if(!windowName&&state.status==='playing')openWindow('pause')}syncLifecycle()});
window.addEventListener('pagehide',()=>{if(ready)persist();audio.active(false);portal.playing(false)});
window.addEventListener('pageshow',syncLifecycle);
window.addEventListener('resize',()=>{scene?.resize();positionSelection()});
let last=0;
function frame(ms){
 const dt=last?Math.min(.5,Math.max(0,(ms-last)/1000)):0;last=ms;
 if(!document.hidden){scene.render(state,windowName||adBlocked?0:dt);positionSelection();updateTutorial();if(finishPending&&!windowName)finishIfReady()}
 requestAnimationFrame(frame)
}
async function boot(){
 try{
  await portal.init();loadProfile();scene=new Scene(canvas,{onSound:k=>audio.effect(k)});ready=true;
  const i=profile.attempt&&!profile.attempt.completed?LEVELS.findIndex(l=>l.id===profile.attempt.id):profile.next;
  openLevel(i<0?profile.next:i,{restore:!profile.attempt?.completed});$('loadscreen').hidden=true;portal.loaded();syncLifecycle();requestAnimationFrame(frame)
  if(import.meta.env.DEV||import.meta.env.VITE_QA==='1')Object.defineProperty(window,'__djQA',{value:{getState:()=>JSON.parse(JSON.stringify(state)),getProfile:()=>JSON.parse(JSON.stringify(profile)),screenPoint:id=>projected(id),settled:()=>!(scene?.isAnimating?.()??scene?.busy?.()??false),getWindow:()=>windowName,level:()=>level.id,metrics:()=>scene.metrics?.(),edition:portal.edition},configurable:false});
 }catch(e){console.error(e);$('loadscreen').innerHTML='<h1>Dockside Jam</h1><p>'+esc(e.message||'WebGL initialization failed')+'</p><p>'+t('Try another browser.','Zkus jiný prohlížeč.')+'</p>'}
}
boot();
