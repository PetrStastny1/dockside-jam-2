/** Build final third-sea exam: keep physical lot, introduce an alternate
 * timetable to leave a true counterfactual choice after the deadline sign.
 * First train on two predecessors, then combine the three rules in one test. */
import fs from 'node:fs';import {baseLevels} from '../../rework-levels.mjs';import {author} from './select-contracts.mjs';import {certify} from '../campaign050/certify.mjs';
let seed=88546;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296,pick=a=>a[Math.floor(rand()*a.length)],shuffle=a=>a.map(x=>({x,k:rand()})).sort((a,b)=>a.k-b.k).map(v=>v.x);
const l=baseLevels[79],src=new URL('./exam80.json',import.meta.url);let best=9999;
for(let i=0;i<80;i++){
 const orig=l.ferries.flat().map(b=>({...b})),a=shuffle(orig);
 let split=1+(i%(a.length-1)),ferries=[a.slice(0,split),a.slice(split)];
 if(i%4===0)ferries=ferries.map(d=>d.map(({releaseBy,...b})=>b));
 else if(i%4===1)ferries=ferries.map(d=>d.map(({manifest,...b})=>b));
 else if(i%4===2){for(const b of a)if(b.releaseBy&&rand()<.6)b.releaseBy=pick(l.cars.filter(c=>c.color!==b.color)).id;}
 const primary=['tandem','deadline',...(i%3?['express']:[])],w=author({...l,ferries},primary,.04,260);
 if(!w.ev||w.ev.careful<.69||Math.abs(w.ev.random-.04)>=best)continue;
 const rules=w.rules,L={...l,ferries,rules};for(const open of [[1],[3],[0],[4]]){const c=certify(L,{open,spare:2});if(c.ok&&!c.over&&c.denied/(c.tows+c.bays)<.08){
 best=Math.abs(w.ev.random-.04);fs.writeFileSync(src,JSON.stringify({ferries,rules,open,spare:2,relayCount:ferries.flat().filter(x=>x.releaseBy).length,ticketCount:ferries.flat().flatMap(x=>x.manifest||[]).filter(Boolean).length,sample:i},null,1)+'\n');console.log(best,w.ev.random,w.ev.careful,w.ev.forks);break}}
 if(best<.0055)break;
}
if(best===9999)throw Error('No safe timetable.');
