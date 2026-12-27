/** Interactive design briefs with fixed footprint, seating budget, palette size and
 * placement constraints. Deterministic search fills the authored first-chapter
 * plans and discards runs outside the learning curve. Never writes L21–100. */
import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import assert from 'node:assert/strict';
import {evaluate,nose} from '../campaign04/model.mjs';
const old=JSON.parse(fs.readFileSync('evidence/campaign04/levels-working.json'));
const O='0123456789ab',colors=['blue','red','green','yellow'];
// outline, legal wait spaces, distinct paints, preferred one-step success, design intent
export const briefs=[
 ['012456',4,2,1,'Match the two bow colours on paired straight streets.'],
 ['236578ab',4,2,1,'Turn behind the cafe after clearing the nose ahead of you.'],
 ['01347',4,3,1,'A yellow pilot lowers the opposite ramp: watch the full crossing.'],
 ['01234568a',4,3,.94,'Find the key car without the guided hand; work backward from its nose.'],
 ['013457ab',4,3,.99,'The reserved-seat demonstration gives one matching car priority, safely.'],
 ['01234578ab',4,3,.85,'Read the reserved boarding slot without a demonstration.'],
 ['012345679ab',3,4,.83,'Leave a bay free for the colour waiting behind the front rank.'],
 ['0123456789ab',3,4,.79,'A key sits behind a tempting pair of early departures.'],
 ['0123456789a',3,3,.80,'The inset corner offers a shortcut, but only one colour can use it in time.'],
 ['0123456789ab',3,4,.50,'Bellmaker exam: clear the pilot while sharing three bays.'],
 ['0124569a',3,3,.69,'A clear centre lane gives relief after the first exam.'],
 ['01345789ab',3,4,.62,'Choose which side of the open square to free first.'],
 ['01234569b',3,3,.65,'Read the boats before entering the tight L-shaped lane.'],
 ['01234679ab',3,4,.56,'An empty inside corner makes two tempting departures available at once.'],
 ['0123456789ab',3,4,.62,'The apparently fastest ferry can consume the bays needed by its pilot.'],
 ['0124679a',2,3,.69,'Two bays and a cut-back road: clear one full sailing early.'],
 ['01345678ab',2,4,.60,'Dispatch around two gaps while keeping the lock opener mobile.'],
 ['012467a',2,3,.67,'A matching colour is not always ready to occupy the reserved seat.'],
 ['0123456789b',2,4,.53,'One lane is missing at the rear; do not bury the unlocking colour.'],
 ['0123456789ab',2,4,.24,'Harbourmaster exam: sequence both quays without using more than two bays.'],
];
const seed=0x041590c,idx=p=>parseInt(p,16),id=p=>'c'+p%4+'_'+(p>>2),pct=f=>+(100*f).toFixed(5);
function rng(s){return ()=>{let t=s=(s+0x6d2b79f5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function special(k){let l=structuredClone(old[k-1]);if(k===5){
 l.cars=[['c0_0',0,0,'blue','N'],['c1_0',1,0,'yellow','N'],['c3_0',3,0,'yellow','N'],['c0_1',0,1,'blue','E'],['c1_1',1,1,'yellow','N'],['c3_1',3,1,'red','W'],['c2_2',2,2,'red','N'],['c3_2',3,2,'blue','W']].map(([id,x,y,color,dir])=>({id,x,y,color,dir}));l.ferries=[[{color:'blue',capacity:3,manifest:['c0_0',null,null]}],[{color:'yellow',capacity:3},{color:'red',capacity:2}]];l.tutorialCar='c0_0';
 }if(k===3){l.tutorialCar=l.ferries.flat().find(f=>f.releaseBy)?.releaseBy;}l.waitingCapacity=4;return l;}
export function candidate(k,j,override={}){const [shape,capacity,palette]=briefs[k-1],outline=override.outline??shape,cap=override.cap??capacity,ncol=override.ncol??palette,r=rng((Math.imul(k,2654435761)^Math.imul(j+1,1664525)^seed)>>>0),rand=n=>Math.floor(r()*n),sample=a=>a[rand(a.length)],shuffle=a=>a.map(x=>[r(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const layout=[...outline].map(idx),nc=layout.length,paint=shuffle(colors).slice(0,ncol),cars=layout.map(p=>({id:id(p),x:p%4,y:p>>2,color:'',dir:'N'})),m0=layout.reduce((m,p)=>m|1<<p,0);let m=m0,order=[];
 while(m){let opts=[];for(let p of layout)if(m&(1<<p)){let dirs=['N','N','E','W'].filter(d=>nose(m,p,d));if(dirs.length)opts.push([p,dirs]);}if(!opts.length)return null;const [p,dirs]=sample(opts);cars.find(c=>c.id===id(p)).dir=sample(dirs);order.push(p);m^=1<<p;}
 let split=Math.max(2,Math.min(nc-2,Math.floor(nc/2)-1+rand(3))); const ferries=[[],[]],seats=[[],[]];
 for(let d=0;d<2;d++){let n=d?nc-split:split,last=null;while(n){let capacity=n<=3?n:(1+rand(Math.min(4,n-1)));if(n===4&&r()<.4)capacity=4;
 let choices=!ferries[d].length?[paint[d]]:paint.filter(c=>c!==last&&(!(d===1&&ncol>2)||c!==paint[0]));let color=sample(choices);last=color;let f={color,capacity},fi=ferries[d].length;ferries[d].push(f);for(let i=0;i<capacity;i++)seats[d].push({f,fi,d,i});n-=capacity;}}if(new Set(ferries.flat().map(x=>x.color)).size!==ncol)return null;
 let placed=[],i=[0,0];for(let p of order){let d=sample([0,1].filter(d=>i[d]<seats[d].length));let seat={...seats[d][i[d]++],p};placed.push(seat);}
 // Tuning explores car/seat interleavings within a fixed lot and fixed palette;
 // the solver rejects physically inaccessible or circular manifests.
 for(let z=rand(k<10?4:8);z;z--){let a=sample(placed),b=sample(placed);[a.p,b.p]=[b.p,a.p];}
 for(let s of placed)cars.find(c=>c.id===id(s.p)).color=s.f.color;
 const reserved=[6,12,18].includes(k),needKey=!reserved&&k>=3;
 if(needKey){let side=rand(2),pilots=placed.filter(s=>s.d!==side&&s.fi===0&&ferries[side][0].color!==s.f.color);if(!pilots.length)return null;let p=sample(pilots);ferries[side][0].releaseBy=id(p.p);
 if(k===4&&nose(m0,p.p,cars.find(c=>c.id===id(p.p)).dir))return null;}
 if(reserved){let d=rand(2);let on=placed.filter(s=>s.d===d&&s.fi===0);let f=ferries[d][0];f.manifest=Array(f.capacity).fill(null);f.manifest[0]=id(sample(on).p);}
 return {...old[k-1],cars,ferries,waitingCapacity:cap,tutorialCar:id(order[0])};}
export function bounds(k,r,last){let strict=k===1||k===2||k===3||k===5;
 return r.random>0&&(!strict||Math.abs(1-r.random)<1e-10)&&
  (k<6||k===10?r.direct>=(k===10?.4:0):k<=9?r.direct>=.7:k<20?r.direct>=.50&&r.direct<=.75:r.direct>=.15&&r.direct<=.30)&&
  (k<=10||r.random<=.50+1e-12)&&(k%10===0||last-r.direct<=.25000000001)&&
  (k<8||r.traps>=2);
}
const result=[],stats=[];function save(){const dir='evidence/campaign041';fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/first20.json',JSON.stringify(result));fs.writeFileSync(dir+'/selection.json',JSON.stringify(stats,null,2));}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)for(let k=1;k<=20;k++){let [_,cap,__,target,intent]=briefs[k-1],best=null;
 const specialLevel=[1,2,3,5].includes(k); const override=fs.existsSync('tests/campaign041/selected-repairs.json')?JSON.parse(fs.readFileSync('tests/campaign041/selected-repairs.json'))[k]:null;
 for(let j=0;j<(specialLevel?1:45000);j++){if(override&&j!==override.j)continue;let l=specialLevel?special(k):candidate(k,j,override??{});if(!l)continue;
 let v=evaluate(l);if(!bounds(k,v,stats.at(-1)?.direct||0))continue;
 const err=Math.abs(v.direct-target)+(k===4?Math.abs(v.random-.87)*.04:0);
 if(!best||err<best.err)best={j,l,err};
 if(err<.026||best&&j>950||specialLevel||override)break;}
 if(!best){console.error('No result at',k);process.exit(1);}
 const {j,l}=best,r=evaluate(l,{trace:true});l.intent=intent;l.revision='0.4.1';l.closedCells=Array.from({length:12},(_,p)=>p).filter(p=>!l.cars.some(c=>p===4*c.y+c.x));
 const all=l.ferries.flat();l.relayCount=all.filter(f=>f.releaseBy).length;l.ticketCount=all.flatMap(f=>f.manifest||[]).filter(Boolean).length;
 l.tutorialCar=k===3?all.find(f=>f.releaseBy).releaseBy:k===5?'c0_0':r.solution[0];
 delete l.demo;if(k===1||k===3||k===5){l.demo=k===1?'forward':k===3?'lock':'ticket';l.demoCar=l.tutorialCar;}
 l.lesson=k<3?0:k<5?1:2;
 if(k===5)l.name={en:'A seat with your flag',cs:'Místo s tvou vlajkou'};if(k===6)l.name={en:'The reserved crossing',cs:'Zamluvená plavba'};if(k===15)l.name={en:'Two-colour quay',cs:'Dvoubarevné nábřeží'};
 result.push(l);stats.push({level:k,id:l.id,title:l.name.en,random:r.random,direct:r.direct,cautious:r.cautious,randomPct:pct(r.random),directPct:pct(r.direct),cautiousPct:pct(r.cautious),optimal:r.solution.length,solution:r.solution,traps:r.traps,trapExamples:r.trapExamples,states:r.states,j});
 console.log(k,l.cars.length,cap,pct(r.random),pct(r.direct),'seed index',j);save();}
