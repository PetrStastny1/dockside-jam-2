/** Author data (not a runtime generator): make the express decision consequential.
 * Reassign EXISTING cars' ferries across the two published timetables. Each
 * candidate must create a counterfactual, irreversible fork. On the old quays
 * simply pinning signs usually removed bad choices, without adding one.
 * Running with [first last] writes one independently certified selection per level.
 */
import fs from 'node:fs';import {baseLevels} from '../../rework-levels.mjs';import {createBaseGraph,evaluateGraph} from './analysis.mjs';import {certify} from '../campaign050/certify.mjs';
const outDir=new URL('./express-boards/',import.meta.url);fs.mkdirSync(outDir,{recursive:true});
const goals=[.25,.25,.23,.21,.23,.19,.22,.17,.18,.135,.205,.18,.17,.15,.17,.15,.14,.13,.14,.115];
for(let n=+(process.argv[2]||22);n<=+(process.argv[3]||40);n++){
 const l=baseLevels[n-1],target=goals[n-21];let seed=55008+n*1243+Number(process.env.NOVA_SALT||0);const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const shuffle=arr=>arr.map(x=>({x,k:rand()})).sort((a,b)=>a.k-b.k).map(v=>v.x),pick=a=>a[Math.floor(rand()*a.length)],file=new URL(n+'.json',outDir);
 let best=Infinity,rounds=0,passed=0;const top=[];
 if(process.env.NOVA_SALT&&fs.existsSync(file)){const cur=JSON.parse(fs.readFileSync(file));best=Math.abs(cur.random-target)/target+2.6*Math.max(0,.78-cur.careful)+.05*Math.max(0,3-cur.forks);passed=1}
 for(let i=0;i<200||!passed&&i<900;i++){
  const counts={};for(const c of l.cars)counts[c.color]=(counts[c.color]||0)+1;
  const colors=Object.keys(counts),major=pick(colors.filter(c=>counts[c]>=3));if(!major)continue;
  const boats=[];
  for(const [color,x]of Object.entries(counts)){let rem=x;while(rem){let k=Math.min(4,rem);
    if(color===major&&rem===x)k=Math.min(k,1+Math.floor(rand()*Math.min(2,x-1)));else if(rem>1&&rand()<.20)k=1;
    boats.push({color,capacity:k});rem-=k}}
  if(boats.length<3||boats.length>7)continue;const q=shuffle(boats),split=Math.min(q.length-1,Math.max(1,Math.round(q.length/2+rand()*2-1)));const ferries=[q.slice(0,split),q.slice(split)];
  // Alternate which pile and sailing is the priority, or whether the ship is
  // already at the ramp. Exams combine a known pilot and a seat reservation.
  if(n>23 && (n%4!==1||n%10===0)){const f=pick(boats),pilot=pick(l.cars.filter(c=>c.color!==f.color));if(pilot)f.releaseBy=pilot.id;}
  if(n>23 && (n%3===0||n%10===0)){const f=pick(boats),owner=pick(l.cars.filter(c=>c.color===f.color));f.manifest=Array(f.capacity).fill(null);f.manifest[Math.floor(rand()*f.capacity)]=owner.id;}
  const L={...l,ferries},g=createBaseGraph(L);if(!g.nodes[g.start].possible)continue;rounds++;
  const tickets=boats.flatMap(f=>f.manifest||[]).filter(Boolean),pilots=boats.map(f=>f.releaseBy).filter(Boolean);
  for(const c of shuffle(l.cars)){
   if(tickets.includes(c.id)||pilots.includes(c.id))continue;
   const rules=[{type:'express',car:c.id}];
   if(n%4===0&&rand()<.55){const x=pick(l.cars.filter(z=>z.id!==c.id&&!tickets.includes(z.id)&&!pilots.includes(z.id)));if(x)rules.push({type:'express',car:x.id})}
   const e=evaluateGraph(g,rules,{witness:true});if(e.forks<=0||e.active.length!==rules.length||!e.random||e.careful<.62)continue;
   const err=Math.abs(e.random-target)/target+2.6*Math.max(0,.78-e.careful)+.05*Math.max(0,3-e.forks);
   if(err>=best||top.length>=6&&err>=top.at(-1).err)continue;
   top.push({err,L,rules,e});top.sort((a,b)=>a.err-b.err);if(top.length>6)top.pop();
  }
  if((i%18===17||i>=198)&&top.length){
   // Test actual ground paths including the paid spare and crane; never retain
   // a diagram purely because the logical probabilities look right.
   for(const a of top.splice(0)){
    if(a.err>=best)continue;const l2={...a.L,rules:a.rules};let cert;
    const cfg=l2.waitingCapacity===1?[[1],[3],[0],[4]]:[[1,3],[0,4],[1,4],[0,3]];
    for(const open of cfg){const spare=2,x=certify(l2,{open,spare});if(x.ok&&!x.over&&(!cert||x.denied<cert.x.denied)){cert={open,spare,x};if(!x.denied)break}}
    if(!cert)continue;const {x,open,spare}=cert;
    if(x.denied/(x.tows+x.bays)>.08)continue;
    best=a.err;passed++;
    const obj={ferries:a.L.ferries,rules:a.rules,open,spare,random:a.e.random,careful:a.e.careful,forks:a.e.forks,
      relayCount:pilots.length,ticketCount:tickets.length,sample:rounds};
    obj.relayCount=obj.ferries.flat().filter(f=>f.releaseBy).length;obj.ticketCount=obj.ferries.flat().flatMap(f=>f.manifest||[]).filter(Boolean).length;
    fs.writeFileSync(file,JSON.stringify(obj,null,1)+'\n');break;
   }
   if(best<.12&&rounds>=22)break;
  }
 }
 if(!passed)throw Error('No certified express fork for L'+n+' over '+rounds+' solvable timetables');
 const r=JSON.parse(fs.readFileSync(file));console.log('L',n,'random',+(r.random*100).toFixed(2),'careful',+(r.careful*100).toFixed(2),'new traps',r.forks,'tries',rounds);
}
