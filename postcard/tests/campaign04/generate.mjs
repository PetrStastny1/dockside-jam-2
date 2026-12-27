import {writeFileSync,mkdirSync,readFileSync,existsSync} from 'node:fs';import {evaluate,nose} from './model.mjs';import {district,folios} from './names.mjs';
const seed0=0x40b027,allColors=['blue','yellow','red','green'],pct=f=>+(100*f).toFixed(4);
const rng=seed=>()=>{let t=seed=(seed+0x6d2b79f5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
const selected=[],stats=[],usedGrid=new Set();
function candidate(k,j){const r=rng((Math.imul(k,2654435761)^Math.imul(j+1,1664525)^seed0)>>>0),int=n=>Math.floor(r()*n),mix=a=>a.map(x=>[r(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),sample=a=>a[int(a.length)],act=(k-1)/10|0,step=(k-1)%10,boss=step===9,rest=step===0;
const fifo=act>=5&&(act===5||step%3!==2);const cap=fifo?(boss?2:2+int(2)):k<=5?[4,4,4,4,3][k-1]:boss?1:k<15?1+int(2):rest?2:1+(int(3)===0?1:0);
const nc=k===1?6:k===2?8:k<=5?8+((k+1)%3):boss?12:rest?9+int(2):10+int(3);
const layout=k===1?[0,1,2,4,5,6]:mix(Array.from({length:12},(_,i)=>i)).slice(0,nc);const set=new Set(layout);let m=layout.reduce((m,p)=>m|1<<p,0),order=[],dirs=new Array(12);
while(m){const opts=[];for(let p of set)if(m&(1<<p)){let d=(k===1?['N']:k===2?['N','E','W']:['N','N','E','W',...(k>10?['S']:[])]).filter(d=>nose(m,p,d));if(d.length)opts.push([p,d]);}if(!opts.length)return null;const [p,d]=sample(opts);dirs[p]=sample(d);order.push(p);m^=1<<p;}
// Two independent manifests. Every physical car slot is traced to its specific scheduled boat.
const colors=mix(allColors),split=k===1?3:Math.max(3,Math.min(nc-3,Math.round(nc*(.39+r()*.22))));const boats=[[],[]],seatIndices=[[],[]];let pieces=(n,d)=>{let a=[];while(n){let low=k<=2?3:2,sz=n<=4?n:(int(3)+low);sz=Math.min(4,n,sz);if(n-sz===1&&sz>2)sz--;a.push(sz);n-=sz;}if(k>=81&&d===0&&a.length<3&&split>=5){let v=a.shift();let t=Math.max(1,v-1);a.unshift(t,v-t);}return a;};
for(let d=0;d<2;d++){const ns=pieces(d?nc-split:split,d);for(let b=0;b<ns.length;b++){boats[d].push({color:colors[d*2+(b%2)],capacity:ns[b]});for(let i=0;i<ns[b];i++)seatIndices[d].push({d,b,i});}}
let idx=[0,0],time=[];for(let n=0;n<nc;n++){let open=[0,1].filter(d=>idx[d]<seatIndices[d].length);const d=sample(open),s=seatIndices[d][idx[d]++];time.push({...s,p:order[n],t:n});}if(k>=10){let n=1+int(boss?10:7);for(let z=0;z<n;z++){let i=int(time.length),j=int(time.length);[time[i].p,time[j].p]=[time[j].p,time[i].p];}}const carId=p=>'c'+(p%4)+'_'+(p>>2),cars=layout.slice().sort((a,b)=>a-b).map(p=>{const s=time.find(v=>v.p===p);return {id:carId(p),x:p%4,y:p>>2,color:boats[s.d][s.b].color,dir:dirs[p]};});let locks=0,named=0;
function gate(dst,source){if(!dst||!source)return false;const b=boats[dst.d][dst.b];if(b.releaseBy)return false;b.releaseBy=carId(source.p);locks++;return true;}
function pilot(s){if(!s)return;const b=boats[s.d][s.b];b.manifest??=Array(b.capacity).fill(null);if(!b.manifest[s.i]){b.manifest[s.i]=carId(s.p);named++;}}
let firsts=time.filter(s=>!s.i),gateChoices=[];for(let s of firsts)for(let pilot of time)if(pilot.d!==s.d&&pilot.t<s.t)gateChoices.push([s,pilot]);if(k>=3){let cand=gateChoices.filter(([b])=>b.b===0);if(!cand.length)return null;const first=sample(cand);gate(...first);
 if(act===1){const later=gateChoices.filter(([s])=>s.b>0);if(!later.length)return null;gate(...sample(later));}
 if(act>=2){let others=gateChoices.filter(([s,q])=>!boats[s.d][s.b].releaseBy&&s.d!==first[0].d&&s.b>0);if(!others.length)return null;gate(...sample(others));}
 if(act>=6){let more=gateChoices.filter(([s])=>!boats[s.d][s.b].releaseBy&&s.b>0);if(!more.length)return null;gate(...sample(more));}
}
if(act===3)pilot(sample(firsts));if(act===4)pilot(sample(time.filter(s=>s.i>0&&s.i===boats[s.d][s.b].capacity-1)));
if(act===5){const x=sample(firsts.filter(s=>boats[s.d][s.b].capacity>=2));pilot(x);pilot(time.find(v=>v.d===x.d&&v.b===x.b&&v.i===boats[x.d][x.b].capacity-1));}
if(act>=6)pilot(sample(time.filter(s=>s.i>0)));if(act>=7){const x=sample(time.filter(s=>s.i>0&&s.i<boats[s.d][s.b].capacity-1));if(!x)return null;pilot(x);}if(act>=8)pilot(sample(firsts));if(act>=9){pilot(sample(time.filter(s=>s.i===boats[s.d][s.b].capacity-1)));if(named<3)return null;}
const text=folios[act][step].split('|'),dist=district[(k-1)/20|0],L={id:'harbor04-'+String(k).padStart(3,'0'),index:k-1,number:k,name:{en:text[0],cs:text[1]},chapter:((k-1)/20|0)+1,chapterName:{en:dist[0],cs:dist[1]},width:4,height:3,cars,ferries:boats,waitingCapacity:cap,...(k<=10?{}:{waitingPolicy:fifo?'fifo':'eligible'}),tutorialCar:carId(order[0]),par:nc,difficulty:boss?'exam':rest?'breather':k<6?'tutorial':'normal',lesson:act,relayCount:locks,ticketCount:named};return L;}
const themes=['Learn the traffic lanes; ring the opposite pier’s signal by actually boarding its pilot.','Release a follow-up sailing as well as a vessel already alongside.','Pass the signal back in the opposite direction on a later sailing.','Open the first reserved seat; a wildcard cannot take it.','Hold a specific passenger for the ferry’s final seat.','No-passing lane: only the head can board; bookend a departure with two reserved seats.','Pass three signals through successive sailings.','Open a middle berth after the ferry has already begun loading.','Distinguish a returning paint colour from its previous sailing.','Solve an interlocked signal exchange with multiple named seats.'];
function structural(l){let s=Array(12).fill('.');for(let c of l.cars)s[c.x+4*c.y]=c.dir;const a=s.join('');const reflected=s.map((_,p)=>s[(p&~3)+3-(p&3)]).map(d=>({W:'E',E:'W'}[d]??d)).join('');return a<reflected?a:reflected;}
const last=+(process.argv[2]||100),start=+(process.argv[3]||1),pre=process.argv[4]||'';if(pre){selected.push(...JSON.parse(readFileSync(pre+'/levels.json')));stats.push(...JSON.parse(readFileSync(pre+'/analysis.json')));for(let l of selected)usedGrid.add(structural(l));}
function save(){const dir='evidence/campaign04';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/levels-working.json',JSON.stringify(selected));writeFileSync(dir+'/analysis-working.json',JSON.stringify(stats));}
for(let k=start;k<=last;k++){let chosen,best=-1e9,trials=0;const exam=k%10===0,breath=k%10===1,kTrap=k>=8?2:0,hi=k<=5?1:exam?.05:k<=20?.5:.2,
 lo=k<=5?.97:exam?.008:breath?(k<21?.30:.10):k<=20?.08:.019,goal=k<=5?.998:exam?.03:breath?(k<20?.4:.16):hi*(.28+(.46*((k*7)%11)/10));
 for(let j=0;j<32000;j++){trials=j+1;let l=candidate(k,j);if(!l||usedGrid.has(structural(l)))continue;if(k>2&&l.cars.every(c=>c.dir==='N'))continue;const r=evaluate(l);if(r.random<lo||r.random>hi||r.traps<kTrap)continue;if(exam&&k>=20&&r.cautious>.57)continue;if(l.waitingPolicy==='fifo'&&Math.abs(evaluate({...l,waitingPolicy:'eligible'}).random-r.random)<.005)continue;const score=-Math.abs(r.random-goal)/Math.max(goal,.1)-Math.abs(r.cautious-(exam?.53:.79))*.35;if(score>best){best=score;chosen={j,l,r};}if(chosen&&(k<6||score>-.10||j>1000))break;}
 if(!chosen){console.error('NO MATCH',k,trials);save();process.exit(1);}
 let {j,l}=chosen;
 // Individual QA correction: the south row's second car originally faced the
 // channel whose exit conflicted with an occupied third waiting bay on #88.
 // A forward east exit and two standard bays passed the swept-volume audit.
 if(k===67)l.cars.find(c=>c.id==='c2_0').dir='N'; // direct northern exit removes reversing for a tight western nose.
 if(k===16)l.cars.find(c=>c.id==='c1_0').dir='E'; // keep waiting bay 2's exit clear even on a purchased third bay.
 if(k===88){l.waitingCapacity=2;l.cars.find(c=>c.id==='c1_2').dir='E';}
 const v=evaluate(l,{trace:true});usedGrid.add(structural(l));const rel=l.ferries.flatMap((f,d)=>f.map((b,i)=>b.releaseBy?`${b.releaseBy}→${d?'E':'W'}${i+1}`:null).filter(Boolean)).join('; ');
 l.intent=k<=2?(k===1?'Match both directly served paints; no losing move.':'Use the empty side street after clearing a nose.'):themes[l.lesson]+' '+rel;
 l.tutorialCar=v.solution[0];selected.push(l);stats.push({level:k,id:l.id,title:l.name.en,chapter:l.chapter,difficulty:l.difficulty,novelty:l.intent,shortest:v.solution.length,randomPct:pct(v.random),carefulPct:pct(v.cautious),traps:v.traps,reachableNonterminal:v.states,doomedNonterminal:v.losing,witness:v.solution,trapExamples:v.trapExamples,searchCandidate:j});console.log(k,l.name.en,pct(v.random),pct(v.cautious),v.traps,'candidates',trials);save();}
