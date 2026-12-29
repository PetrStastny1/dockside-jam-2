/** Exact dynamic programming over all legal, unassisted dispatches in the
 * production game. No RNG, sampling, tie order, human play or hidden solver hints.
 * Cross-checked against the independent bitmask/data oracle. See BALANCE.md. */
import fs from 'node:fs'; import assert from 'node:assert/strict';
import {initial,legalMoves,dispatch,key,preview} from '../../rework-core.mjs';
import {evaluate} from '../campaign04/model.mjs';
import {levels as activeLevels} from '../../rework-levels.mjs';
import {untouched,early} from '../campaign050/scope.mjs';
const stage043=process.argv.includes('--v043');
const root=stage043?'evidence/campaign043/':'evidence/campaign041/',read=p=>JSON.parse(fs.readFileSync(p)),historical=read('evidence/campaign04/levels-working.json'),oldRates=read('evidence/campaign04/strategy-profiles.json').levels,oldStars=read('evidence/campaign04/star-goals.json'),writeMode=process.argv.includes('--write');
// Keep original 0.4.1 QA artifacts immutable. Validate its historical level
// data, then run --v043 against actual shipping rules, levels and star targets.
const preceding=stage043?read('evidence/campaign041/balance-20.json').levels:null;
const levels=stage043?activeLevels:[...read('evidence/campaign041/first20.json'),...historical.slice(20)];
const pct=x=>+(x*100).toFixed(6),close=(a,b,msg)=>assert(Math.abs(a-b)<1e-10,msg);
function audit(l) {
 let mem=new Map(),edges=0,endWins=0,endLoss=0;
 function walk(s){if(s.status!=='playing'){const w=Number(s.status==='won');w?endWins++:endLoss++;return {random:w,direct:w,short:w?0:Infinity,waits:w?0:Infinity};}
 const k=key(s),known=mem.get(k);if(known)return known;
 const moves=legalMoves(s);assert(moves.length);let acc=0,directAcc=0,allDirect=0,dCount=0,minWait=Infinity,minSteps=Infinity,pick=null;
 for(const [id] of moves){let r=dispatch(s,id);assert(r.ok);assert.equal(r.carIds.length,1);assert.equal(s.cars.length-r.after.cars.length,1);
 let d=r.destinations[0].type==='boat'; // Only the ACTUALLY tapped car, not any rectified auto-boarding.
 let v=walk(r.after);edges++;acc+=v.random;allDirect+=v.direct;if(d){directAcc+=v.direct;dCount++;}
 minSteps=Math.min(minSteps,v.short+1);let cost=v.waits+Number(!d);if(cost<minWait){minWait=cost;pick=id;}}
 const result={random:acc/moves.length,direct:dCount?directAcc/dCount:allDirect/moves.length,short:minSteps,waits:minWait,pick};mem.set(k,result);return result;}
 const s=initial(l),r=walk(s),oracle=evaluate(l,{trace:true});assert.equal(r.short,l.cars.length);assert.equal(oracle.solution.length,r.short);
 close(r.random,oracle.random,l.id+' random cross-check');close(r.direct,oracle.direct,l.id+' direct-first cross-check');
 let t=s,witness=[];while(t.status==='playing'){let id=mem.get(key(t)).pick;assert(id);witness.push(id);t=dispatch(t,id).after;}assert.equal(t.status,'won');
 if(l.demo){if(!stage043||!early.has(l.number))assert.equal(endLoss,0,l.id+' intentional tutorial can never lose'); // 0.6.0: levels 3 and 5 teach with something at stake
let first=dispatch(s,l.demoCar);assert(first.ok,l.id+' demo first move');if(l.demo==='lock'){assert(s.boats.some(b=>b.releaseBy===l.demoCar));assert(first.events.some(e=>e.type==='board'&&e.id===l.demoCar));assert(first.after.relays.includes(l.demoCar));}
 if(l.demo==='ticket'){assert(s.boats.some(b=>b.manifest?.[0]===l.demoCar));assert(first.events.some(e=>e.type==='board'&&e.id===l.demoCar&&e.slot===0));}}
 // Unguided checks really make the learner apply the previous demonstration.
 if([2,4,6].includes(l.number))assert(!l.demo,l.id+' unexpected demonstration');
 if(l.number===2)assert(l.cars.some(c=>preview(s,c.id).reason==='blocked'&&c.dir!=='N'));
 if(l.number===4||l.number===6){const car=l.number===4?s.boats.find(b=>b.releaseBy)?.releaseBy:s.tickets[0];
   assert(car&&preview(s,car).reason==='blocked',l.id+' must free the rule car without the demonstration');assert(endLoss>0);}
 const i=l.number,h=oldRates[i-1],prev=preceding?.[i-1];const signs=new Set(l.ferries.flat().flatMap(f=>[...(f.releaseBy?['key','lock']:[]),...(f.manifest?['ticket']:[])]));assert(signs.size<=2);
 const status={1:'Přímá jízda: první ukázka',2:'Volná zatáčka a směr výjezdu',3:'Klíč a sklopení rampy: ukázka',4:'Najdi cestu k autu s klíčem',5:'Rezervované místo: ukázka',6:'Vyber auto s rezervací',7:'První tříčlenná čekárna',8:'Odblokuj klíč zezadu',9:'Využij volný roh',10:'Zkouška: tři čekací místa',11:'Oddech v zúženém dvoře',12:'Rezervace na rozděleném dvoře',13:'Pořadí v zalomené uličce',14:'Dvě cesty kolem vynechaných stání',15:'Příliš brzy naplněná čekárna',16:'Dvě místa, časný odjezd',17:'Klíč za dvěma mezerami',18:'Krátká směna se zamluveným místem',19:'Uvolni auto s klíčem včas',20:'Zkouška: společný plán pro obě mola'}[i];
 return {level:i,id:l.id,title:l.name.cs,intro:status,cars:l.cars.length,colours:new Set(l.cars.map(c=>c.color)).size,waiting:l.waitingCapacity,closed:l.closedCells,shortest:r.short,minimumWaits:r.waits,randomPct:pct(r.random),directFirstPct:pct(r.direct),priorRandomPct:prev?.randomPct??h.random,priorDirectFirstPct:prev?.directFirstPct??h.directGreedy,states:mem.size,edges,observedLossEdges:endLoss,trapsOnOneWinningPath:oracle.traps,optimalWitness:witness};}
const rows=levels.slice(0,20).map(audit);assert.equal(levels.length,100);assert.equal(JSON.stringify(untouched(levels.slice(20))),JSON.stringify(untouched(historical.slice(20))));
for(let i=0;i<20;i++){let r=rows[i],l=levels[i],n=i+1,d=r.directFirstPct;assert.equal(l.id,historical[i].id);assert.equal(l.index,i);if(stage043&&early.has(n))continue; // 0.6.0 levels: bounds in campaign050/verify.mjs
 if(n>=6&&n<=9)assert(d>=70);if(n===10)assert(d>=40);if(n>=11&&n<20)assert(d>=50&&d<=75);
 if(n===20)assert(d>=15&&d<=30);if(n>=11)assert(r.randomPct<=50);if(i&&n%10&&!(stage043&&early.has(n-1)))assert(rows[i-1].directFirstPct-d<=25+1e-5);if(n>=8)assert(r.trapsOnOneWinningPath>=2);assert(r.cars>=6&&r.cars<=12&&r.colours>=2&&r.colours<=4);assert(r.waiting>=2&&r.waiting<=4);if(i&&!(stage043&&early.has(n-1)))assert(r.waiting<=rows[i-1].waiting);}
assert.equal(new Set(rows.map(r=>r.cars)).size,7);assert.equal(new Set(rows.map(r=>r.colours)).size,3);
const csv='Úroveň;Název;Mechanika nebo záměr;Auta;Barvy;Čekací místa;Nejkratší řešení (tahy);Minimum zastávek v čekárně;Náhodný (%);Přímo na loď, jinak náhodně (%);'+(stage043?'Přímo na loď 0.4.1/0.4.2 (%)':'Původní přímo na loď (%)')+'\n'+rows.map(r=>[r.level,r.title,r.intro,r.cars,r.colours,r.waiting,r.shortest,r.minimumWaits,...[r.randomPct,r.directFirstPct,r.priorDirectFirstPct].map(x=>x.toFixed(3).replace('.',','))].join(';')).join('\n')+'\n';
const json=JSON.stringify({method:'Production all-legal-state DP; equal probability among tied eligible taps, direct-first policy prioritises direct boarding of the selected car. Bitmask oracle independently agrees to absolute 1e-10. Unassisted; no undo, purchases or waiting upgrades. Percentages rounded to six decimal places.',levels:rows},null,2)+'\n';
const goal=Object.fromEntries(oldStars.map(x=>[x.id,x.parWaits]));for(let r of rows)goal[r.id]=r.minimumWaits;
// The 0.4.3 tables stay in evidence/campaign043; the shipping ones live in campaign060.
const place=stage043?'evidence/campaign060/':root,outputs=new Map([[place+(stage043?'prvnich-20-urovni.csv':'Dockside-Jam-0.4.1-20-urovni.csv'),'\uFEFF'+csv],[place+'balance-20.json',json]]);
// 0.5.0 rebalanced 38 later levels, so only the untouched goals must still match the archive (see tests/campaign050/verify.mjs for the rest).
if(stage043){const {starGoals}=await import('../../star-goals.mjs');for(const l of untouched(levels))assert.equal(starGoals[l.id],goal[l.id],'star goal '+l.id)}
for(const [p,s] of outputs)if(writeMode)fs.writeFileSync(p,s);else assert.equal(fs.readFileSync(p,'utf8'),s,p+' stale: review then node tests/campaign041/verify.mjs --write');
console.log('PASS',rows.length,'levels;',rows.reduce((n,a)=>n+a.states,0),'production states;',rows.reduce((n,a)=>n+a.edges,0),'edges. All bounds, shortest/clean-star witnesses, intro demonstrations and the levels of L21–100 that 0.5.0 left alone verified.');
