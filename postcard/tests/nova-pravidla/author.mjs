// Regenerate feature data from the retained, pre-expansion campaign using
// node tests/nova-pravidla/author.mjs (pure search, does not update route data).
import fs from 'node:fs';import {levels as edited} from '../../rework-levels.mjs';import {dailyLevels} from '../../daily-levels.mjs';
import {createBaseGraph,evaluateGraph,tileId,slot} from './analysis.mjs';import {lesson} from './lessons.mjs';import {certify} from '../campaign050/certify.mjs';
import * as lv from '../../rework-levels.mjs';
const sources=lv.baseLevels??edited, root=new URL('../../',import.meta.url), output='new-rules-data.json';
const types=['express','tandem','deadline','balance'];
const bands=[[25,12],[12,7],[7,4],[4,2]];
const pattern=[0,.03,.008,-.018,.026,-.008,.015,-.015,.008,-.025];
function target(n){if(n%20===0)return bands[Math.floor((n-21)/20)][1]/100;let c=Math.floor((n-21)/20),j=(n-21)%20,[a,b]=bands[c];return Math.max(.012,(a+(b-a)*j/19)/100+pattern[j%10]*[1,.6,.35,.2][c])}
function recipe(n){
 const chap=Math.floor((n-21)/20),j=(n-21)%20,primary=types[chap];
 if(chap===0)return Array(n===22||n===29||n!==30&&(n%4===0||n%10===0)?2:1).fill('express');
 if(n===91)return ['tandem','balance'];
 if(j<3)return [primary];
 if(n%10===0)return [...types.slice(Math.max(0,chap-2),chap+1),...(n===100?['express']:[])];
 if(j===10||n%5===3)return [primary];
 if(j%6===5)return [types[(chap+j)%chap],primary];
 if(j%6===4&&chap>1)return [types[(j+1)%chap],types[j%chap],primary];
 return [types[(j+chap)%chap],primary];
}
const pct=x=>+(100*x).toFixed(4);
const idPaths=[];for(let i=0;i<12;i++)idPaths.push(tileId(i));
function rng(seed){let s=seed|0;return ()=>((s=(Math.imul(s,1664525)+1013904223)|0)>>>0)/4294967296}
function sample(g,rand){let path=[],nodes=[],i=g.start;for(let j=0;j<20;j++){const v=g.nodes[i];if(v.won)return{path,nodes};if(!v.edges.length||!v.possible)return null;
 const choices=v.edges.filter(e=>g.nodes[e.to].possible);if(!choices.length)return null;const e=choices[Math.floor(rand()*choices.length)];path.push(e);nodes.push(v);i=e.to;}return null}
function generate(l,rr,g,rand,w){
 const used=new Set(),out=[],legacy=new Set(l.ferries.flat().flatMap(f=>[f.releaseBy,...f.manifest||[]]).filter(Boolean));
 const pick=(a,need=1)=>{if(!a.length)return null;let filtered=a.filter(p=>!used.has(p.p));if(!filtered.length)return null;let clean=filtered.filter(p=>!legacy.has(tileId(p.p)));if(clean.length>=need&&rand()<.86)filtered=clean;return filtered[Math.floor(rand()*filtered.length)]};
 for(const t of rr){
 let obj;
 if(t==='express'){const e=pick(w.path.filter(e=>e.direct));if(!e)return;obj={type:t,car:tileId(e.p)};used.add(e.p)}
 else if(t==='tandem'){const a=w.path.slice(0,-1).map((e,i)=>({p:e.p,i})).filter(({p,i})=>!used.has(p)&&!used.has(w.path[i+1].p));const e=pick(a);if(!e)return;const b=w.path[e.i+1].p;obj={type:t,first:tileId(e.p),second:tileId(b)};used.add(e.p);used.add(b);}
 else if(t==='deadline'){const e=pick(w.path.slice(1,Math.min(w.path.length-1,8)));if(!e)return;obj={type:t,car:tileId(e.p),by:w.path.indexOf(e)+1+(rand()<.2?1:0)};used.add(e.p);}
 else{const cnt=l.number>=91&&rand()<.22?3:2;let choices=w.path.filter(e=>!used.has(e.p));if(choices.length<cnt*2)return;
 // Preserve at least one known winning interleaving, without exposing it.
 let shuffled=choices.map(e=>({e,k:rand()+(legacy.has(tileId(e.p))?.4:0)})).sort((a,b)=>a.k-b.k).slice(0,cnt*2).map(p=>p.e).sort((a,b)=>w.path.indexOf(a)-w.path.indexOf(b));
 const a=[],b=[];for(let j=0;j<shuffled.length;j+=2){const swap=rand()<.5;a.push(tileId(shuffled[j+(swap?1:0)].p));b.push(tileId(shuffled[j+(swap?0:1)].p));used.add(shuffled[j].p);used.add(shuffled[j+1].p)}obj={type:t,left:a,right:b};}
 out.push(obj);
 }return out;
}
function author(l,rr,goal,tries){const g=createBaseGraph(l),rand=rng(Math.imul(2683,l.number)+127);
 for(const n of g.nodes)n.possible=n.won||n.edges.some(e=>g.nodes[e.to].possible);
 const base=evaluateGraph(g,[]),seen=new Set();let best,bestGood;
 for(let i=0;i<tries;i++){
 const w=sample(g,rand);if(!w)break;const rules=generate(l,rr,g,rand,w);if(!rules)continue;const sig=JSON.stringify(rules);if(seen.has(sig))continue;seen.add(sig);
 const ev=evaluateGraph(g,rules);if(ev.random<=0)continue;
 const err=Math.abs(ev.random-goal)/Math.max(goal,.03)+4*Math.max(0,.70-ev.careful)+.25*Math.max(0,.9-ev.careful);
 if(!best||err<best.err){const deep=evaluateGraph(g,rules,{witness:true});if(deep.active.length!==rules.length||!deep.forks&&l.number>=41&&l.number<=100)continue;best={rules,ev:deep,err};if(err<.009&&seen.size>20)break}
 }
 return{...best,base,candidates:seen.size};
}
function remix(l,rr){
 const ops=[];for(let d=0;d<2;d++)for(let j=0;j<l.ferries[d].length;j++){const f=l.ferries[d][j];
  if(f.releaseBy){ops.push(boats=>{delete boats[d][j].releaseBy});if(l.number===80)for(const c of l.cars.filter(c=>c.id!==f.releaseBy&&c.color!==f.color))ops.push(boats=>{boats[d][j].releaseBy=c.id})}
  if(f.manifest){ops.push(boats=>{delete boats[d][j].manifest});if(l.number===80)for(const c of l.cars.filter(c=>c.color===f.color&&!l.ferries.flat().some(b=>b.manifest?.includes(c.id))))ops.push(boats=>{const idx=boats[d][j].manifest.findIndex(Boolean);if(idx>=0)boats[d][j].manifest[idx]=c.id})}
  if(j>0)ops.push(boats=>{[boats[d][j],boats[d][j-1]]=[boats[d][j-1],boats[d][j]]});
 }
 let best=null;for(const op of ops){const ferries=structuredClone(l.ferries);op(ferries);const ans=author({...l,ferries},rr,target(l.number),650);
 if(!ans.ev||best&&ans.err>=best.err)continue;
 const l2={...l,ferries,rules:ans.rules};
 for(const open of l.waitingCapacity===1?[[1],[3],[0],[4]]:[[1,3],[0,4],[1,4],[0,3]]){if(open.length!==l.waitingCapacity)continue;
 const c=certify(l2,{open,spare:2});if(c.ok&&!c.over&&c.denied/Math.max(1,c.tows+c.bays)<.08){best={...ans,ferries};break}}
 if(best&&best.err<.20)break;
 }return best;
}
// Curatorial sequence: practices are express-only, then bring back familiar
// pilots/tickets. Each existing lot is used exactly once. Assign certified
// quays by play rhythm, not by the order procedural candidates were found.
const sourceFor=[25,29,39,28,26,27,24,34,30,31,32,33,35,36,38,23,22,37,40];
const campaign={},days={},report=[];
for(const l of sources.slice(20)){
 const n=l.number,less=lesson(l),g=less&&createBaseGraph(less);
 const source=n>=22&&n<=40?sources[sourceFor[n-22]-1]:l;
 const special=n>=22&&n<=40?JSON.parse(fs.readFileSync(new URL('./express-boards/'+source.number+'.json',import.meta.url))):null;
 const rr=recipe(n);let ans=special?(()=>{const g=createBaseGraph({...source,ferries:special.ferries});return {rules:special.rules,ev:evaluateGraph(g,special.rules,{witness:true}),base:evaluateGraph(g,[]),candidates:special.sample}})():less?{rules:less.rules,ev:evaluateGraph(g,less.rules,{witness:true}),base:evaluateGraph(g,[]),candidates:1}:author(l,rr,target(n),n>=81?1600:900);
 if(!ans.ev && !less){const primary=types[Math.floor((n-21)/20)];for(const sub of [[...new Set([primary,'tandem'])],[...new Set([primary,'express'])],[primary]]){ans=author(l,sub,target(n),1600);if(ans.ev)break}}if(!ans.ev&&!less){
 for(const a of [[types[Math.floor((n-21)/20)],'deadline','tandem'],[types[Math.floor((n-21)/20)],'tandem'],[types[Math.floor((n-21)/20)],'deadline']]){
 if(a.some(t=>types.indexOf(t)>Math.floor((n-21)/20)))continue;ans=author(l,[...new Set(a)],target(n),2600);if(ans.ev)break;
 }}if(!less&&n>=41&&(!ans.ev||ans.ev.random>1.8*target(n))){
 const alt=remix(l,rr);if(alt&&(!ans.ev||alt.err<ans.err))ans=alt;
 }if(!ans.ev)throw Error('No authoring candidate at '+n+' '+rr);
 const {ev,base,rules}=ans;
 const opts=ans.ferries?{ferries:ans.ferries,relayCount:ans.ferries.flat().filter(f=>f.releaseBy).length,ticketCount:ans.ferries.flat().flatMap(f=>f.manifest||[]).filter(Boolean).length,tutorialCar:ev.path[0],newQuay:true}:special?{cars:source.cars,closedCells:source.closedCells??[],par:source.par,waitingCapacity:source.waitingCapacity,sourceQuay:source.number,ferries:special.ferries,relayCount:special.relayCount,ticketCount:special.ticketCount,tutorialCar:ev.path[0],newQuay:true}:less?{name:less.name,cars:less.cars,closedCells:less.closedCells,ferries:less.ferries,waitingCapacity:less.waitingCapacity,par:less.par,tutorialCar:less.demoCar,demoCar:less.demoCar,demoRule:less.demoRule,relayCount:0,ticketCount:0,difficulty:'tutorial'}:{tutorialCar:ev.path[0]};
 campaign[n]={...opts,rules,starGoal:ev.minWaits};
 report.push({n,rule:rules.map(r=>r.type).join('+'),cars:(opts.cars??l.cars).length,ferries:(opts.ferries??l.ferries).flat().length,wait:opts.waitingCapacity??l.waitingCapacity,goal:pct(target(n)),random:pct(ev.random),careful:pct(ev.careful),minWaits:ev.minWaits,witness:ev.path,preRule:pct(base.random),newForks:ev.forks,states:ev.reachable,candidates:ans.candidates});
 console.log(n,report.at(-1).rule,report.at(-1).random,report.at(-1).careful);
}
for(const [i,l] of dailyLevels.entries()){
 // Each UTC board can gain at most ONE rule, and only after its campaign
 // lesson has been completed. The old, familiar base stays available to new players.
 const j=[0,1,2,3][i%4],ans=author(l,[types[j]],.18+i%5*.02,200);
 if(!ans.ev)throw Error('Unsolved daily variant at '+i);
 days[l.number]={rules:ans.rules,unlock:21+20*j,starGoal:ans.ev.minWaits};
}
fs.writeFileSync(new URL(output,root),JSON.stringify({campaign,days},null,1)+'\n');
fs.writeFileSync(new URL('evidence/nova-pravidla/levels.json',root),JSON.stringify(report,null,1)+'\n');
