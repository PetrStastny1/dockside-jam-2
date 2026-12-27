/** Design-time constrained early-level fixes; preferences rank fewest edits
 * and keep original parking layout unless that cannot produce both goals. */
import fs from 'node:fs';import {levels} from '../../rework-levels.mjs';import {check,config} from './level-seek.mjs';import {evaluate,nose} from '../campaign04/model.mjs';import {auditSlots} from './slots-audit.mjs';
const arg=process.argv.slice(2),k=Number(arg[0]),N=Number(arg[1]||80000),base=levels[k-1],prevData=JSON.parse(fs.readFileSync('evidence/campaign041/balance-20.json')).levels,l0=prevData[k-1];
let seed=(+arg[2]||17)+k*12345;const F=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296},R=n=>Math.floor(F()*n),one=a=>a[R(a.length)],shuffle=a=>a.map(x=>[F(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const cols=[...new Set(base.cars.map(c=>c.color))],G=base.cars.reduce((m,c)=>m|1<<(c.y*4+c.x),0),file='/tmp/dj43-level-'+k+'.json';
const bestAtStart=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
const cost=(l,b)=>{let bc=0;for(let i=0;i<2;i++)for(let j=0;j<Math.max(b.ferries[i].length,l.ferries[i].length);j++)bc+=JSON.stringify(l.ferries[i][j])!==JSON.stringify(b.ferries[i][j]);return l.cars.filter((c,i)=>c.color!==b.cars[i].color).length*.8+bc*1.3;};
let best=bestAtStart?.err??Infinity;
for(let j=1;j<=N;j++){
 const l={...base,cars:base.cars.map(c=>({...c})),ferries:[]};
 // Randomise a small set of car paints. Keep the nose/geometry/species inventory.
 let edits=R(base.cars.length+1);for(let n=0;n<edits;n++)one(l.cars).color=one(cols);
 let counts=cols.map(col=>l.cars.filter(c=>c.color===col).length);if(counts.some(x=>x===0))continue;
 let colorQuays=cols.map((_,i)=>R(2));if(!colorQuays.includes(0)||!colorQuays.includes(1))continue;
 let ferry=[[],[]];for(let i=0;i<cols.length;i++){
  for(let n=counts[i];n;){const d=F()<.16?R(2):colorQuays[i],c=n<=4&&F()<.75?n:1+R(Math.min(n,4));ferry[d].push({color:cols[i],capacity:c});n-=c;}
 }if(ferry.some(t=>!t.length))continue;l.ferries=ferry.map(shuffle);
 let oldPin=base.ferries.flat().flatMap(f=>f.manifest||[]).find(Boolean),oldGate=base.ferries.flat().find(f=>f.releaseBy)?.releaseBy;
 if(oldGate){let d=R(2),p=l.cars.filter(c=>c.color===l.ferries[1-d][0].color);if(k===3)p=p.filter(c=>c.id===base.demoCar);if(k===4)p=p.filter(c=>!nose(G,4*c.y+c.x,c.dir));if(!p.length)continue;l.ferries[d][0].releaseBy=(p.find(c=>c.id===oldGate)||one(p)).id;}
 if(oldPin){let d=R(2),f=l.ferries[d][0],p=l.cars.filter(c=>c.color===f.color);
 if(k===5)p=p.filter(c=>c.id===base.demoCar);if(k===6)p=p.filter(c=>!nose(G,4*c.y+c.x,c.dir));if(!p.length)continue;f.manifest=Array(f.capacity).fill(null);f.manifest[0]=(p.find(c=>c.id===oldPin)||one(p)).id;}
 const cst=cost(l,base);if(cst>best)continue;
 for(let left=0;left<=2;left++){let right=l.waitingCapacity-left;if(right<0||right>2)continue;
 let cap=[left,right],penalty=left!==config(k)[0]?1.2:0;if(cst+penalty>=best)continue;
 const fast=check(l,cap);if(!fast.ok)continue;
 const ev=evaluate(l),D=ev.direct,U=ev.random;
 if(!ev.solved&&!(U>0))continue;
 if(k===3&&U<1-1e-10||k===6&&(U>=1-1e-10||D<.75-1e-10)||[8,9].includes(k)&&(D<.70||ev.traps<2))continue;
 if(k%10&&prevData[k-2].directFirstPct/100-D>.25+1e-10||((k+1)%10)&&D-prevData[k].directFirstPct/100>.25+1e-10)continue;
 const err=cst+penalty+Math.abs(D-l0.directFirstPct/100)*5+Math.abs(U-l0.randomPct/100)*2;
 if(err>=best-1.e-10)continue;
 const pp=[...([0,1].slice(0,left)),...([3,4].slice(0,right))],ck=auditSlots({...l,waitingLayout:pp},{stopEarly:true});if(!ck.pass)continue;
 const rec={k,j,phase:'slots-wide',err,cap,D,U,traps:ev.traps,ck:fast,level:l};best=err;fs.writeFileSync(file,JSON.stringify(rec));console.log(k,j,'best',best,D,U,cap);
 }
}console.log('end',k,N,best)
