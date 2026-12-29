/** Fewer signs on one quay (0.9.0, after a review of the preview): levels 82-100 carried 10-15 signs and up to six kinds of rules.
 * Every level of chapters III-V keeps its cars. Keys and tickets of the old campaign are thinned out, two practices after each
 * lesson show the new rule alone, and no car wears two signs outside the exams. Difficulty, certified roads and proofs as in author.mjs.
 * node tests/nova-pravidla/simplify.mjs [first last]  -> writes /tmp/dockside-simple/<n>.json;  --install merges them into the game data. */
import fs from 'node:fs';import {baseLevels} from '../../rework-levels.mjs';import {createBaseGraph,evaluateGraph} from './analysis.mjs';import {author} from './select-contracts.mjs';import {certify} from '../campaign050/certify.mjs';
const dir=new URL('file:///tmp/dockside-simple/'),root=new URL('../../',import.meta.url),types=['express','tandem','deadline','balance'];fs.mkdirSync(dir,{recursive:true});
const WIDE=process.argv.includes('--wide'); // second pass: a ferry may also change its quay
const pct=x=>+(100*x).toFixed(4);
// kinds beside the chapter's own rule, and how many keys + tickets stay
function recipe(n){const c=Math.floor((n-21)/20),j=(n-21)%20,main=types[c],older=types.slice(0,c);
 if(j<3)return {rules:[main],legacy:0};
 if(j===9)return {rules:[older.at(-1),main],legacy:2,exam:true};
 if(j===19)return n===100?{rules:['express','deadline','balance'],legacy:1,exam:true}:{rules:[older[0],main],legacy:2,exam:true};
 if(j===10)return {rules:[main],legacy:1};
 return [{rules:[main],legacy:1},{rules:[main],legacy:2},{rules:[older[j%older.length],main],legacy:0},{rules:[older[(j+1)%older.length],main],legacy:1}][j%4];
}
const band=[,[.20,.10],[.15,.075],[.12,.05]],wave=[0,.02,0,-.02,.025,0,.015,-.015,.005,-.03];
const target=n=>{const c=Math.floor((n-21)/20),j=(n-21)%20,[a,b]=band[c];return j===19?b:Math.max(b*.8,a+(b-a)*j/19+wave[j%10]*[,1,.7,.5][c])};
const combos=(a,k)=>k===0?[[]]:a.flatMap((x,i)=>combos(a.slice(i+1),k-1).map(r=>[x,...r]));
const fit=cap=>cap===1?[[1],[3],[0],[4]]:cap===3?[[0,1,3],[0,3,4],[1,3,4],[0,1,4]]:[[1,3],[0,4],[1,4],[0,3]];
function thin(l,n){ // every way to keep n of the old keys and seat reservations
 const all=[];l.ferries.forEach((q,d)=>q.forEach((f,j)=>{if(f.releaseBy)all.push(['k',d,j]);(f.manifest||[]).forEach((id,s)=>{if(id)all.push(['t',d,j,s])})}));
 return combos(all,Math.min(n,all.length)).map(keep=>l.ferries.map((q,d)=>q.map((f,j)=>{const g={color:f.color,capacity:f.capacity};if(keep.some(k=>k[0]==='k'&&k[1]===d&&k[2]===j))g.releaseBy=f.releaseBy;
  if(keep.some(k=>k[0]==='t'&&k[1]===d&&k[2]===j))g.manifest=f.manifest.map((id,s)=>keep.some(k=>k[0]==='t'&&k[1]===d&&k[2]===j&&k[3]===s)?id:null);return g})));
}
const swaps=f=>{const out=[f];for(let d=0;d<2;d++)for(let j=1;j<f[d].length;j++){const g=structuredClone(f);[g[d][j-1],g[d][j]]=[g[d][j],g[d][j-1]];out.push(g)}
 if(WIDE)for(let d=0;d<2;d++)for(let j=0;j<f[d].length;j++)if(f[d].length>1)for(let k=0;k<=f[1-d].length;k++){const g=structuredClone(f),[b]=g[d].splice(j,1);g[1-d].splice(k,0,b);out.push(g)}
 return out};
const signed=(f,rules)=>{const m={};const add=id=>{if(id)m[id]=(m[id]||0)+1};for(const b of f.flat()){add(b.releaseBy);(b.manifest||[]).forEach(add)}for(const r of rules)[r.car,r.first,r.second,...r.left||[],...r.right||[]].forEach(add);return m};
if(process.argv.includes('--install')){
 const data=JSON.parse(fs.readFileSync(new URL('new-rules-data.json',root))),file=new URL('evidence/nova-pravidla/levels.json',root),report=JSON.parse(fs.readFileSync(file));
 for(const f of fs.readdirSync(dir)){const n=+f.slice(0,-5),s=JSON.parse(fs.readFileSync(new URL(f,dir)));data.campaign[n]=s.level;const i=report.findIndex(r=>r.n===n);report[i]=s.report}
 fs.writeFileSync(new URL('new-rules-data.json',root),JSON.stringify(data,null,1)+'\n');fs.writeFileSync(file,JSON.stringify(report,null,1)+'\n');console.log('installed',fs.readdirSync(dir).length);process.exit();
}
for(let n=+(process.argv[2]||42);n<=+(process.argv[3]||100);n++){
 if(n%20===1||n<42)continue;const base=baseLevels[n-1],rec=recipe(n),goal=target(n);let best=null,tries=0;
 // A timetable that is too strict with its old signs may drop one more of them.
 const orders=[rec.legacy,...rec.legacy>0?[rec.legacy-1]:[]].flatMap(k=>thin(base,k)).flatMap(swaps),seen=new Set(),pool=[];
 for(const ferries of orders){const key=JSON.stringify(ferries);if(seen.has(key))continue;seen.add(key);const l={...base,ferries,pairsOnly:true},g=createBaseGraph(l);if(!g.nodes[g.start].possible)continue;
  const free=rules=>{const m=signed(ferries,rules),two=Object.values(m).filter(v=>v>1).length;return Object.values(m).every(v=>v<3)&&two<=(rec.exam?1:0)};
  const a=author(l,rec.rules,goal,rec.rules.length>1?260:200,free);tries++;if(!a.ev)continue;a.err+=.12*Math.max(0,3-a.ev.forks)+2*Math.max(0,a.ev.random/goal-1.35);pool.push({...a,ferries});if(a.err<.03&&pool.length>(WIDE?25:6))break;
 }
 pool.sort((a,b)=>a.err-b.err);
 for(const a of pool.slice(0,40)){const l={...base,ferries:a.ferries,rules:a.rules};let cert;
  for(const open of fit(l.waitingCapacity)){const x=certify(l,{open,spare:2,completeAidClosure:rec.rules.includes('deadline')});if(x.ok&&!x.over&&(!cert||x.denied<cert.denied)){cert=x;if(!x.denied)break}}
  if(cert&&cert.denied/Math.max(1,cert.tows+cert.bays)<.08){best=a;break}}
 if(!best){console.log(n,'NENALEZENO',pool.length);continue}
 const {ev,rules,ferries}=best,b0=evaluateGraph(createBaseGraph({...base,ferries}),[]),boats=ferries.flat();
 const level={ferries,relayCount:boats.filter(f=>f.releaseBy).length,ticketCount:boats.flatMap(f=>f.manifest||[]).filter(Boolean).length,tutorialCar:ev.path[0],newQuay:true,rules,starGoal:ev.minWaits};
 const report={n,rule:rules.map(r=>r.type).join('+'),cars:base.cars.length,ferries:boats.length,wait:base.waitingCapacity,goal:pct(goal),random:pct(ev.random),careful:pct(ev.careful),minWaits:ev.minWaits,witness:ev.path,preRule:pct(b0.random),newForks:ev.forks,states:ev.reachable,candidates:tries};
 fs.writeFileSync(new URL(n+'.json',dir),JSON.stringify({level,report},null,1)+'\n');
 console.log(n,report.rule,'klíče',level.relayCount,'lístky',level.ticketCount,'cíl',report.goal,'náhodně',report.random,'pozorně',report.careful,'pasti',report.newForks,'značek',Object.values(signed(ferries,rules)).reduce((a,b)=>a+b,0));
}
