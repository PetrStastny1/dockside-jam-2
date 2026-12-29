import {starGoals} from './star-goals.mjs';
import {seas} from './harbours.mjs';
import {profileNamespace} from './preview-profile.mjs';
// Port ledger: virtual coins only. All dates in UTC. All inputs to rewards are
// logical boarding events (not animation timing, real time or device speed).
export const saveScope=profileNamespace(globalThis.location?.pathname);
export const BACKUP_040=saveScope.backup040,SAVE_KEY=saveScope.current,OLD_KEY=saveScope.old,ANCIENT_KEY=saveScope.ancient;
export const integer=(n,max=1e7)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
export const chapterNames=seas;
export const chapterPaint=['Citrus','Terracotta','Copper','Moonstone','Aurora'];
const items=[];
function item(id,type,en,cs,price,gate=0,style=id){items.push({id,type,en,cs,price,gate,style})}
item('car-stripe','car','Racing stripe','Závodní pruh',42,2,'stripe');
// Until 0.8.0 the shop sold the view of the second waiting ferry. Everybody sees the whole queue now; who paid gets the coins back.
const LOOKOUT=72;
item('flag-sun','flag','Sun pennant','Sluneční vlajka',56,5,'sun');
item('quay-permit','upgrade','Quay permit: extra bay costs 6 instead of 10','Čekací místo levněji: 6 mincí místo 10',72,4);
item('harbor','horn','Harbor bell','Přístavní zvon',64,8,'harbor');
item('chest-seal','upgrade','Brass seal: +4 coins in each unassisted chest','Mosazná pečeť: +4 mince v každé truhle bez pomoci',82,13);
item('ferry-cream','ferry','Ivory cabin trim','Slonovinový lem kajuty',84,11,'cream');
item('dividend','upgrade','Perfect cargo: +2 coins per clean ferry','Čistý náklad: +2 mince za čistou loď',108,17);
item('car-duo','car','Twin stripes','Dvojitý pruh',124,21,'duo');
item('towpass','upgrade','Tug pass: first tow free each level','Odtahová karta: první odtah v úrovni zdarma',122,24);
item('steam','horn','Steam whistle','Parní píšťala',128,28,'steam');
item('flag-tide','flag','Tide pennant','Přílivová vlajka',134,32,'tide');
item('ferry-navy','ferry','Navy cabin trim','Námořnický lem kajuty',136,36,'navy');
item('car-check','car','Finish line checks','Cílová šachovnice',140,40,'check');
item('flag-swallow','flag','Swallowtail flag','Vlaštovčí vlajka',144,44,'swallow');
item('reed','horn','Reed whistle','Rákosová píšťala',148,48,'reed');
item('ferry-gold','ferry','Golden rail','Zlaté zábradlí',150,52,'gold');
item('car-sun','car','Sun roof medallion','Sluneční medailon',152,56,'sun');
item('flag-compass','flag','Compass pennant','Kompasová vlajka',154,60,'compass');
item('brass','horn','Brass trumpet','Žesťová trubka',156,64,'brass');
item('ferry-wave','ferry','Wave rail','Vlnový lem',158,68,'wave');
item('car-comet','car','Comet pinstripe','Kometa na kapotě',160,72,'comet');
item('flag-night','flag','North Star flag','Vlajka Severky',164,76,'night');
item('echo','horn','Echo whistle','Píšťala s ozvěnou',166,80,'echo');
item('ferry-pearl','ferry','Pearl rail','Perleťové zábradlí',168,84,'pearl');
item('car-laurel','car','Captain’s laurel','Kapitánský vavřín',170,88,'laurel');
export const catalogue=Object.freeze(items.map(Object.freeze));
// Keep attained stock visible. Only the three nearest future unlocks across BOTH tabs are teased.
export function shopStock(p,tab){
 const done=p.recordCount??cleared(p),seen=new Set(catalogue.filter(i=>i.gate>done&&!p.owned.includes(i.id)).sort((a,b)=>a.gate-b.gate||a.price-b.price).slice(0,3).map(i=>i.id));
 return catalogue.filter(i=>((i.type==='upgrade')===(tab==='upgrade'))&&(i.gate<=done||p.owned.includes(i.id)||seen.has(i.id)));
}
export function currency(n,lang='en',labelOnly=false){
 n=integer(n);const label=lang==='cs'?(n>=1&&n<=4?'mince':'mincí'):n===1?'coin':'coins';
 return labelOnly?label:n+' '+label;
}
export function browserLocale(platform,nav=globalThis.navigator){
 const choices=[platform,nav?.languages?.[0],nav?.language].filter(v=>typeof v==='string'&&v.trim());
 return /^cs(?:[-_]|$)/i.test(choices[0]||'en')?'cs':'en';
}
// Only inputs that affect a dispatch. No-parking markings prohibit parking,
 // not driving through an empty lane; demos, names and paint are presentation.
export const boardStamp=l=>JSON.stringify([l.width,l.height,l.cars.map(c=>[c.id,c.x,c.y,c.dir,c.color]),l.ferries,l.waitingPolicy||'eligible',l.waitingCapacity,...(l.rules?.length?[l.rules]:[])]);
const stamp040='yefheb,1lsgjpb,1qbzzsc,167ymf1,2m394y,1uwpz9a,1pp3icc,pfk0no,6ecoof,bejyv5,e3pe4o,jfnfsq,1xohu2d,sjexwm,1984082,v3vvu,uub4t,1fqitdh,5h4xp8,c8qs09'.split(',');
function shortStamp(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36)}
export function compatibleAttempt(l,a){
 if(!a||l.id!==a.id)return false;
 const board=boardStamp(l);return a.board?a.board===board:!l.rules?.length&&(l.number>20||stamp040[l.number-1]===shortStamp(board));
}
export const dayUTC=(date=new Date())=>date.toISOString().slice(0,10);
export const epochDay=d=>Math.floor(Date.parse(d+'T00:00:00Z')/864e5);
const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(epochDay(d));
function plain(x){return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}
export function fresh(){return {version:4,lang:'en',settings:{music:true,sfx:true,reducedMotion:false},coins:0,records:{},owned:[],equipped:{},attempts:{},lastLevel:1,tutorialSeen:false,chests:[],paints:[],rulesMet:[],daily:{},streak:{days:0,last:''},legacy:null,edition:'0.4.3'}}
export function restoreProfile(raw,old,fallback=null,reduced=false,locale='en'){
 const p=fresh(),v=plain(raw?.version===4?raw:null),o=plain(old||fallback),src=Object.keys(v).length?v:o;
 p.lang=src.lang==='cs'?'cs':src.lang==='en'?'en':browserLocale(locale,null);
 p.settings.reducedMotion=!!reduced;for(const k of Object.keys(p.settings))if(typeof src.settings?.[k]==='boolean')p.settings[k]=src.settings[k];
 if(v.version===4){
  p.coins=integer(integer(v.coins)+(Array.isArray(v.owned)&&v.owned.includes('lookout')?LOOKOUT:0));p.lastLevel=Math.max(1,integer(v.lastLevel,100));p.tutorialSeen=!!v.tutorialSeen;p.legacy=v.legacy?{stars:integer(v.legacy.stars,3),score:integer(v.legacy.score),moves:integer(v.legacy.moves),unfinished:!!v.legacy.unfinished}:null;
  for(const [k,r] of Object.entries(plain(v.records)))if(/^[1-9]\d{0,2}$/.test(k)&&+k<=100&&integer(r?.stars,3)>0)p.records[k]={stars:integer(r.stars,3),score:integer(r.score),moves:integer(r.moves),paid:integer(r.paid)};
  p.owned=catalogue.filter(i=>Array.isArray(v.owned)&&v.owned.includes(i.id)).map(i=>i.id);p.chests=(Array.isArray(v.chests)?v.chests:[]).filter(n=>Number.isInteger(n)&&n>=5&&n<=100&&n%5===0);
  p.paints=(Array.isArray(v.paints)?v.paints:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=5);p.rulesMet=(Array.isArray(v.rulesMet)?v.rulesMet:[]).filter(k=>['express','tandem','deadline','balance'].includes(k));
  for(const type of ['car','ferry','horn','flag']){const id=v.equipped?.[type];if(p.owned.includes(id)&&catalogue.find(i=>i.id===id)?.type===type||type==='ferry'&&p.paints.some(c=>id==='chapter-'+c))p.equipped[type]=id}
  p.attempts=Object.fromEntries(Object.entries(plain(v.attempts)).filter(([k,a])=>(/^c:[1-9]\d{0,2}$/.test(k)||/^d:\d{4}-\d\d-\d\d$/.test(k))&&Array.isArray(a?.commands)&&a.commands.length<=128));
  // Keep the most recent 14 calendar visits; daily record cannot balloon indefinitely.
  for(const d of Object.keys(plain(v.daily)).filter(validDay).sort().slice(-14)){const a=plain(v.daily[d]);p.daily[d]={wins:integer(a.wins),clean:integer(a.clean),boats:integer(a.boats),cars:integer(a.cars),stars:integer(a.stars),chain:integer(a.chain),flow:integer(a.flow??a.chain),claims:Array.isArray(a.claims)?a.claims.filter(c=>typeof c==='string'):[],challenge:integer(a.challenge),puzzle:integer(a.puzzle,1e4),...(Number.isInteger(a.ruleTier)?{ruleTier:integer(a.ruleTier,100)}:{}),best:integer(a.best)}}
  if(validDay(v.streak?.last))p.streak={last:v.streak.last,days:integer(v.streak.days)};
 }else if(src===o&&Object.keys(o).length){
  const r=plain(o.records?.[1]);p.legacy={stars:integer(r.stars,3),score:integer(r.score),moves:integer(r.moves),unfinished:!!o.attempt?.moves?.length&&!o.attempt?.committed};
  // Legacy win explicitly unlocks level 2. Different direction rules mean an old
  // 7-dispatch score is not a competing v4 record. Preserve it in a trophy.
  if(p.legacy.stars)p.records[1]={stars:p.legacy.stars,score:0,moves:0,paid:0};
 }
 return p;
}
export function cleared(p){let n=0;while(p.records[n+1])n++;return n}
export function unlocked(p,total){return Math.min(total,cleared(p)+1)}
export const assistCost=(p,kind,used=0)=>kind==='tow'?(p.owned.includes('towpass')&&used===0?0:8):kind==='bay'?(p.owned.includes('quay-permit')?6:10):0;
export function cosmetics(p){return Object.fromEntries(['car','ferry','flag','horn'].map(k=>[k,catalogue.find(i=>i.id===p.equipped[k])?.style||p.equipped[k]||null]))}
export function buy(p,id){
 const i=catalogue.find(i=>i.id===id);if(!i){if(/^chapter-[1-5]$/.test(id)&&p.paints.includes(+id.slice(8))){p.equipped.ferry=id;return true}return false}
 if(p.owned.includes(id)){if(i.type==='upgrade')return false;if(p.equipped[i.type]===id)delete p.equipped[i.type];else p.equipped[i.type]=id;return true}
 if(p.coins<i.price||cleared(p)<i.gate)return false;p.coins-=i.price;p.owned.push(id);if(i.type!=='upgrade')p.equipped[i.type]=id;return true;
}
// 60 daily puzzles of their own. 37 and 60 share no factor: sixty days in a row never repeat one.
// The day's puzzle is pinned in the save, so an update cannot swap it under a player.
export const DAILY_OPENS_AFTER=5;
export function dailyPuzzle(d,count,pinned=0){if(Number.isInteger(pinned)&&pinned>=1&&pinned<=count)return pinned;const m=Math.max(1,count);return (((epochDay(d)*37+11)%m)+m)%m+1}
export function pinDaily(p,d,puzzle){const a=daily(p,d);if(!a.puzzle)a.puzzle=puzzle;return a.puzzle}
// About one short, five-crossing shift. 'flow' is the sum of each crossing’s
// longest direct boarding chain; a peak from a single easy crossing no longer pays.
export const missionPool=[['cars',80,11],['boats',30,10],['clean',9,9],['stars',25,10],['wins',10,10],['flow',60,11]];
export function missions(d){const a=Math.abs(epochDay(d))%missionPool.length;return [a,(a+1)%6,(a+3)%6].map(i=>{const [key,goal,reward]=missionPool[i];return {key,goal,reward}})}
function daily(p,d){return p.daily[d]??={cars:0,boats:0,clean:0,stars:0,wins:0,chain:0,flow:0,claims:[],challenge:0,best:0}}
export function observation(state,commands,assists,undos,goalOverride){
 const cars=state.totalCars,boats=state.departed?.reduce((a,b)=>a+b,0)||0;
 const streak=integer(commands.reduce((acc,r)=>{acc.n=r.direct?acc.n+1:0;acc.max=Math.max(acc.max,acc.n);return acc},{n:0,max:0}).max);
 const perfect=integer(state.bonuses||0);
 const waits=commands.filter(r=>!r.direct).length,waitGoal=goalOverride??starGoals[state.levelId]??0;
 const stars=assists||undos?2:waits<=waitGoal?3:2;
 return {stars:Math.min(stars,assists>1?1:3),score:Math.max(0,cars*100+perfect*80+streak*15-assists*70-undos*35),moves:state.moves,cars,boats,perfect,streak,assists,waits,waitGoal};
}
export function award(p,{number,mode='campaign',day=dayUTC(),stats}){
 const s=stats,a=daily(p,day),prev=p.records[number],stars=integer(s.stars,3);
 let base=0,star=0,loads=0,flow=0,chest=0,bonus=0,dailyReward=0,paint=0;
 const now=mode==='campaign',first=now?!prev:!a.challenge;
 if(now){
  const clearFare=12+stars*3+Math.min(3,integer(s.perfect))*(p.owned.includes('dividend')?4:2)+Math.min(5,integer(s.streak));
  const improvement=prev?Math.max(0,clearFare-(prev.paid??clearFare)):clearFare;
  if(first||!prev?.paid){base=12;star=stars*3;loads=Math.min(3,integer(s.perfect))*(p.owned.includes('dividend')?4:2);flow=Math.min(5,integer(s.streak))}
  else bonus=improvement;
  p.records[number]={stars:Math.max(prev?.stars||0,stars),score:Math.max(prev?.score||0,s.score),moves:Math.min(prev?.moves||Infinity,s.moves),paid:Math.max(prev?.paid||0,clearFare)};
  const c=cleared(p);if(number%5===0&&number<=c&&!p.chests.includes(number)){p.chests.push(number);chest=12+Math.floor(number/20)*2+(!s.assists&&p.owned.includes('chest-seal')?4:0)}
  if(number%20===0&&number<=c&&!p.paints.includes(number/20)){paint=number/20;p.paints.push(paint)}
 }else{if(first){dailyReward=20;a.challenge=1}a.best=Math.max(s.score,a.best||0)}
 a.wins++;a.cars+=integer(s.cars);a.clean+=s.assists?0:1;a.stars+=stars;a.boats+=integer(s.boats);a.chain=Math.max(a.chain,integer(s.streak));a.flow=(a.flow||0)+integer(s.streak);
 const missionCoins=[];for(const m of missions(day))if(a[m.key]>=m.goal&&!a.claims.includes(m.key)&&!(m.key==='flow'&&a.claims.includes('chain'))){a.claims.push(m.key);missionCoins.push(m.reward)}
 let streak=0;if(p.streak.last!==day){const gap=epochDay(day)-epochDay(p.streak.last);if(!p.streak.last||gap>0){p.streak.days=gap<=2&&gap>=1?p.streak.days+1:1;p.streak.last=day;streak=Math.min(7,p.streak.days)+1}}
 const coins=base+star+loads+flow+chest+bonus+dailyReward+streak+missionCoins.reduce((x,y)=>x+y,0);p.coins+=coins;
 return {coins,base,star,loads,flow,chest,bonus,dailyReward,missions:missionCoins.length,streak,paint,waits:integer(s.waits),waitGoal:integer(s.waitGoal),newBest:now?s.score>(prev?.score||0):first,stars,score:s.score};
}
export function nextReward(p){const done=cleared(p),end=100;return {done,target:Math.min(end,(Math.floor(done/5)+1)*5),chapter:Math.min(5,Math.floor(done/20)+1)}}
