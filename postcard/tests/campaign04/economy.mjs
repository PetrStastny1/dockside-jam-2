import assert from 'node:assert/strict';import fs from 'node:fs';import {initial,dispatch} from '../../rework-core.mjs';
import {fresh,award,observation,buy,pinDaily,restoreProfile,assistCost,dailyLevel,epochDay,missions,cleared,cosmetics,catalogue} from '../../campaign-economy.mjs';
const a='evidence/campaign04/',levels=JSON.parse(fs.readFileSync(a+'levels-working.json')),analysis=JSON.parse(fs.readFileSync(a+'analysis-working.json'));assert.equal(levels.length,100);
const stats=levels.map((level,k)=>{let s=initial(level),seen=[];for(const id of analysis[k].witness){let r=dispatch(s,id);assert(r.ok);seen.push({direct:r.destinations[0].type==='boat',waiting:r.after.waiting.length});s=r.after;}assert.equal(s.status,'won');return observation(s,seen,0,0)});
const simulate=(perDay,max)=>{let p=fresh(),purchases=[],income=0,all=[],last=0;
 for(let k=0;k<levels.length;k++){const day=new Date(Date.UTC(2026,0,1+Math.floor(k/perDay))).toISOString().slice(0,10),r=award(p,{number:k+1,day,stats:stats[k]});income+=r.coins;
  for(const item of catalogue.filter(i=>!p.owned.includes(i.id)).sort((a,b)=>a.price-b.price))if(buy(p,item.id)){purchases.push({level:k+1,id:item.id,gap:k+1-last});last=k+1;}
  all.push({level:k+1,coins:r.coins,balance:p.coins,worldPaint:r.paint,clean:stats[k].perfect,streak:stats[k].streak,stars:r.stars,upgrades:p.owned.length});
 }
 assert.equal(p.paints.length,5);assert.equal(p.chests.length,20);assert(purchases[0].level>=2&&purchases[0].level<=3);
 if(max)assert(p.owned.length===catalogue.length);assert.equal(cleared(p),100);let final=purchases.at(-1)?.level;if(p.owned.length===catalogue.length)assert(final>=80);
 const averageGap=purchases.slice(1).reduce((a,r)=>a+r.gap,0)/Math.max(1,purchases.length-1);
 return {levelsPerDay:perDay,earned:income,coinsLeft:p.coins,items:p.owned.length,firstPurchase:purchases[0].level,lastPurchase:final,averageGap,levels:all,purchases};
};
const makeDay=(day)=>new Date(Date.UTC(2026,0,day)).toISOString().slice(0,10);
let o={lang:'cs',settings:{music:false,sfx:true,reducedMotion:true},records:{1:{stars:3,score:1050,moves:7}},attempt:{moves:[['c1','c2']],committed:false}};
let m=restoreProfile(null,o),r=restoreProfile(m,o);assert.deepEqual(m,r);assert.deepEqual(m.legacy,{stars:3,score:1050,moves:7,unfinished:true});assert.equal(m.records[1].stars,3);assert.equal(m.lang,'cs');assert.equal(m.settings.music,false);assert.equal(JSON.stringify(o).includes('campaign'),false);assert.equal(restoreProfile({},'bad input').lang,'en');
const q=fresh(),st=stats[0],args={number:1,day:makeDay(1),stats:st};const first=award(q,args);const replay=award(q,args);const again=award(q,args);assert.equal(again.coins,0);assert(first.coins>replay.coins);assert.equal(q.streak.days,1);award(q,{...args,day:makeDay(3)});assert.equal(q.streak.days,2);award(q,{...args,day:makeDay(6)});assert.equal(q.streak.days,1);
let daily=fresh();award(daily,{...args,mode:'daily'});assert.equal(cleared(daily),0);assert.equal(daily.daily[args.day].challenge,1);
for(let i=0;i<365;i++){const d=makeDay(i+1);assert.equal(missions(d).length,3);assert.equal(new Set(missions(d).map(m=>m.key)).size,3);assert(dailyLevel(d,100)>=1&&dailyLevel(d,100)<=100);assert.equal(dailyLevel(d,100),dailyLevel(d,100));assert.equal(epochDay(makeDay(i+2))-epochDay(d),1);}
assert.equal(assistCost(fresh(),'tow'),8);let x=fresh();x.owned.push('towpass');assert.equal(assistCost(x,'tow',0),0);assert.equal(assistCost(x,'tow',1),8);assert.equal(assistCost(x,'bay'),6);assert.deepEqual(cosmetics(x),{car:null,ferry:null,flag:null,horn:null});
const starProofs=JSON.parse(fs.readFileSync(a+'star-goals.json'));
for(let i=0;i<levels.length;i++){let s=initial(levels[i]),obs=[];for(const id of starProofs[i].witness){let r=dispatch(s,id);assert(r.ok);obs.push({direct:r.destinations[0].type==='boat'});s=r.after;}assert.equal(s.status,'won');assert.equal(observation(s,obs,0,0).stars,3,levels[i].id);assert.equal(observation(s,obs,0,1).stars,2);assert.equal(observation(s,obs,1,0).stars,2);}
for(let i=27;i<32;i++){const d='2026-12-'+i;assert.equal(dailyLevel(d,10),dailyLevel(d,100));}
const pin=fresh(),pday='2027-01-03';pinDaily(pin,pday,7);assert.equal(dailyLevel(pday,100,restoreProfile(pin).daily[pday].challengeLevel),7);
const doc={method:'Actual immutable dispatch over all 100 campaign solver witnesses. Virtual wallets start empty, clean runs, no paid help, buy cheapest eligible items immediately. Three separate calendar cadences, no daily challenge played. Additional purchase gates shown, no player-money transactions.',variants:[simulate(100,false),simulate(5,true),simulate(1,true)]};
fs.writeFileSync(a+'economy.json',JSON.stringify(doc,null,2));console.log(doc.variants.map(({levels,purchases,...summary})=>summary));console.log('PASS: prices, replay idempotency, 365 UTC days, migration, helpers, 20 chests/5 chapter paints × 3 full campaign runs.');
