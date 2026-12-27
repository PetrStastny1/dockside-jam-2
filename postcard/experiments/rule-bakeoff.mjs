/** Re-run: node experiments/rule-bakeoff.mjs • no DOM or animation.
 * Three rule prototypes, same board families, release-car IDs, ferry timetables
 * and bay limits. None is given a private solution or compensated by easier data.
 */
import fs from 'node:fs';
import {initial,step,legalMoves,key,destination,optimum} from '../rework-core.mjs';
function random(seed){return ()=>{let t=seed+=0x6d2b79f5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function boards(n){
 const out=[];
 for(let i=0;i<n;i++){
  const rand=random(0xd0c000+i),cols=['red','blue','yellow','green'],colors=Array.from({length:12},(_,j)=>cols[j%4]);
  for(let j=colors.length-1;j>0;j--){let k=Math.floor(rand()*(j+1));[colors[j],colors[k]]=[colors[k],colors[j]]}
  const cars=colors.map((color,j)=>({x:j%4,y:j/4|0,id:'p'+j,color,dir:'N'}));
  // Some cars turn through an adjacent lane once their own nose is free.
  if(i%3===1)cars[5].dir='E';if(i%3===2)cars[6].dir='W';
  const base={id:'match-'+i,width:4,height:3,cars,waitingCapacity:1+i%3,ferries:[[{color:'red',capacity:3},{color:'green',capacity:3}],[{color:'blue',capacity:3},{color:'yellow',capacity:3}]]};
  const blue=cars.filter(c=>c.color==='blue')[1].id;
  const variant=(v)=>{let l=structuredClone(base);
   if(v==='Head-of-line')l.waitingPolicy='fifo'; // no overtaking on the single quay lane.
   if(v==='Numbered seat')l.ferries[1][0].manifest=[blue]; // own ship awaits pilot.
   if(v==='Cross-berth relay')l.ferries[0][0].releaseBy=blue; // other ship awaits pilot.
   return l;
  };out.push(variant);
 }return out;
}
// Exact absorption probabilities in the finite tapped-car DAG; no sampling
// noise. Cautious bot greedily maximizes immediate boardings (including queue
// cascades), then free choices after the action, tie-breaking uniformly.
function evalBoard(l){
 const memo=new Map();let decisions=0,losingChoices=0;
 function calc(s){
  if(s.status!=='playing')return {r:+(s.status==='won'),c:+(s.status==='won'),can:s.status==='won'};
  const k=key(s);if(memo.has(k))return memo.get(k);
  const a=legalMoves(s).map(([id])=>{let u=step(s,id),o=calc(u);return {...o,score:100*(u.delivered-s.delivered)+(u.status==='won'?10:legalMoves(u).length)}});
  let max=Math.max(...a.map(q=>q.score)),b=a.filter(q=>q.score===max),wins=a.filter(q=>q.can);
  if(wins.length&&wins.length!==a.length){decisions++;losingChoices+=a.length-wins.length}
  const o={r:a.reduce((n,q)=>n+q.r,0)/a.length,c:b.reduce((n,q)=>n+q.c,0)/b.length,can:!!wins.length};memo.set(k,o);return o;
 }
 return {...calc(initial(l)),decisions,losingChoices,states:memo.size};
}
const variants=['Head-of-line','Numbered seat','Cross-berth relay'],cases=boards(48),rows=[];
for(const [i,get] of cases.entries())for(const v of variants)rows.push({board:i,variant:v,...evalBoard(get(v))});
const all3=new Set(cases.map((_,i)=>i).filter(i=>rows.filter(r=>r.board===i).every(r=>r.can)));
const avg=(r,f)=>r.reduce((n,x)=>n+x[f],0)/r.length;
const summary=variants.map(variant=>{let a=rows.filter(q=>q.variant===variant),b=a.filter(q=>all3.has(q.board));return {variant,boards:a.length,solvable:a.filter(q=>q.can).length,common:b.length,randomAll:avg(a,'r'),cautiousAll:avg(a,'c'),randomCommon:avg(b,'r'),cautiousCommon:avg(b,'c'),mixedChoiceNodesCommon:avg(b,'decisions'),states:a.reduce((v,q)=>v+q.states,0)};});
const data={version:1,method:'Exact, uniform legal taps; invalid taps cost nothing and do not change eventual win probabilities. Greedy one-ply cautious bot maximizes direct+automatic loads then count of options.',baseSeed:'0xd0c000',summary,details:rows};fs.writeFileSync(new URL('../reports/rule-bakeoff.json',import.meta.url),JSON.stringify(data,null,2)+'\n');console.table(summary);
