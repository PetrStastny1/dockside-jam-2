/** Real dispatch over certified witnesses, never synthetic per-level payouts. */
import assert from 'node:assert/strict';import fs from 'node:fs';
import {levels} from '../../rework-levels.mjs';import {initial,dispatch} from '../../rework-core.mjs';
import {fresh,award,observation,buy,restoreProfile,compatibleAttempt,boardStamp,assistCost,missions,catalogue,currency,browserLocale,shopStock} from '../../campaign-economy.mjs';
const proofs=JSON.parse(fs.readFileSync('evidence/campaign041/balance-20.json')).levels,base=JSON.parse(fs.readFileSync('evidence/campaign04/star-goals.json'));
let rows=levels.map((l,i)=>{const path=i<20?proofs[i].optimalWitness:base[i].witness;let s=initial(l),commits=[];for(const id of path){const r=dispatch(s,id);assert(r.ok,'dispatch '+i);commits.push({direct:r.destinations[0].type==='boat'});s=r.after;}assert(s.status==='won');return observation(s,commits,0,0)});
const starts=[...Array(20).keys()],keyStats={cars:'cars',boats:'boats',clean:'clean',wins:'wins',stars:'stars',flow:'streak'};
const sum=(a,k)=>a.reduce((s,v)=>s+(['clean','wins'].includes(k)?1:v[keyStats[k]]),0);
const sortedMedian=a=>{a=[...a].sort((a,b)=>a-b);return(a[a.length>>1]+a[(a.length-1)>>1])/2};
const distributions=Object.fromEntries(Object.keys(keyStats).map(k=>[k,starts.map(i=>sum(rows.slice(i,i+5),k))]));
console.log('5-crossing median (first chapter):',Object.fromEntries(Object.entries(distributions).map(([k,a])=>[k,sortedMedian(a)])));
const cadences=starts.flatMap((start)=>Array.from({length:6},(_,d)=>{
 const day='2027-01-0'+(d+1),p=fresh(),m=missions(day),goals={};
 let n=0;
 for(;n<12;n++){const k=start+n;award(p,{number:k+1,day,stats:rows[k]});for(const {key} of m)if(!goals[key]&&p.daily[day].claims.includes(key))goals[key]=n+1;if(m.every(({key})=>goals[key]))break;}
 return {startLevel:start+1,rotation:d+1,completeAfter:n+1,goals};
}));
const durations=cadences.map(v=>v.completeAfter),byMission=Object.fromEntries(Object.keys(keyStats).map(k=>[k,sortedMedian(cadences.flatMap(c=>c.goals[k]?[c.goals[k]]:[]))]));
const pacing={test:'120 combinations: 20 first-chapter start levels × six UTC objective rotations, real unassisted winning routes. Windows run into preserved chapter 2 only for measurement. This is completion pace conditional on wins, not time or player retention.',durationMedian:sortedMedian(durations),durationRange:[Math.min(...durations),Math.max(...durations)],individualMedians:byMission,fiveWinMeasurements:distributions,rotations:cadences};
console.log('All 3 missions complete (median, range, individual)',pacing.durationMedian,pacing.durationRange,pacing.individualMedians);
function simulate(perDay){
 let p=fresh(),purchases=[];for(let i=0;i<rows.length;i++){
 const day=new Date(Date.UTC(2027,0,1+Math.floor(i/perDay))).toISOString().slice(0,10);
 award(p,{number:i+1,day,stats:rows[i]});
 for(const item of catalogue.filter(i=>!p.owned.includes(i.id)).sort((a,b)=>a.price-b.price))if(buy(p,item.id))purchases.push({level:i+1,id:item.id});
 }return {levelsPerDay:perDay,first:purchases[0],last:purchases.at(-1),purchases,wallet:p.coins,items:p.owned.length};
}
const sims=[simulate(1),simulate(5),simulate(100)];console.log(sims.map(s=>({pace:s.levelsPerDay,first:s.first,last:s.last,items:s.items,wallet:s.wallet,purchases:s.purchases.filter(a=>['quay-permit','chest-seal'].includes(a.id))})));
for(const s of sims){assert(s.first.level>=2&&s.first.level<=3);assert(s.items<catalogue.length||s.last.level>=80);}
for(const c of sims.slice(0,2)){assert(c.purchases.find(i=>i.id==='quay-permit')?.level<=20);assert(c.purchases.find(i=>i.id==='chest-seal')?.level<=20);}
let p=fresh();p.owned=['quay-permit','chest-seal'];assert.equal(assistCost(p,'bay'),4);for(let n=1;n<5;n++)award(p,{number:n,stats:rows[n-1],day:'2027-01-01'});const withSeal=structuredClone(p);const aided={...rows[4],assists:1};assert.equal(award(p,{number:5,stats:aided}).chest,12);assert.equal(award(withSeal,{number:5,stats:rows[4]}).chest,16);
assert.deepEqual([1,2,4,5,8,21,42,104].map(n=>currency(n,'cs')),['1 mince','2 mince','4 mince','5 mincí','8 mincí','21 mincí','42 mincí','104 mincí']);assert.equal(currency(1,'en'),'1 coin');
assert.equal(browserLocale('',{languages:['cs-CZ','en-US']}),'cs');assert.equal(browserLocale('',{language:'en-GB'}),'en');assert.equal(restoreProfile({version:4,lang:'en'},null,null,false,'cs').lang,'en');
for(let n=0;n<=100;n++){let v={owned:[],recordCount:n};let locked=['upgrade','style'].flatMap(t=>shopStock(v,t)).filter(i=>i.gate>n);assert(locked.length<=3);assert.deepEqual(locked.map(i=>i.gate).sort((a,b)=>a-b),catalogue.map(i=>i.gate).filter(g=>g>n).sort((a,b)=>a-b).slice(0,3));}
assert.equal(pacing.durationMedian,5);assert(pacing.durationRange[0]>=4&&pacing.durationRange[1]<=7);
const archived=JSON.parse(fs.readFileSync('evidence/campaign04/levels-working.json'));
for(let i=0;i<levels.length;i++){assert.equal(compatibleAttempt(levels[i],{id:levels[i].id}),boardStamp(levels[i])===boardStamp(archived[i]));assert(compatibleAttempt(levels[i],{id:levels[i].id,board:boardStamp(levels[i])}));}
fs.writeFileSync('evidence/campaign041/economy.json',JSON.stringify({pacing,campaign:sims},null,2));
