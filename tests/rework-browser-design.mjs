/** Independent simulated player comparison. No hints, no rejected click counted as move. */
import * as C from '../src/rework-core.mjs';import {levels} from '../src/rework-levels.mjs';import fs from 'node:fs/promises';
const rows=[],n=1000;
for(let i=0;i<levels.length;i++){
 const l=levels[i],start=C.initial(l),plan=C.solve(start),policies={};
 for(const strategy of ['tap-random','tap-matching','draw-random','draw-matching']){
 let wins=0,moves=0,bonuses=0,high=0,manualOnlySolves=0;
 for(let seq=0;seq<n;seq++){let seed=(((i+1)*982451653+(seq+1)*131071)>>>0),s=start;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let k=0;k<64&&s.status==='playing';k++){
 let vs=strategy.startsWith('tap')?s.cars.filter(c=>C.autoChain(s,c.id).length).map(c=>c.id):C.legalMoves(s);if(!vs.length)break;
 if(strategy.endsWith('matching')){let qs=vs.filter(m=>{let id=Array.isArray(m)?m[0]:m,col=s.cars.find(c=>c.id===id).color;return s.boats.some(b=>b&&b.color===col)});if(qs.length)vs=qs;}
 const a=vs[Math.floor(rnd()*vs.length)];s=C.dispatch(s,a).after;
 }
 if(s.status==='won'){wins++;moves+=s.moves;bonuses+=s.bonuses;if(s.moves===plan.path.length)high++;}
 }
 policies[strategy]={trials:n,wins,winPercent:wins/n*100,meanWinningMoves:wins?+(moves/wins).toFixed(2):null,meanWinningFullBoats:wins?+(bonuses/wins).toFixed(2):null};
 }
 let s=start,nonDefault=0;for(let a of plan.path){if(JSON.stringify(C.autoChain(s,a[0]))!==JSON.stringify(a))nonDefault++;s=C.dispatch(s,a).after;}
 rows.push({level:l.id,launchChoices:C.legalMoves(start).length,solved:plan.solved,witnessSteps:plan.path.length,witnessNonDefaultDrags:nonDefault,policies});
}
await fs.mkdir('evidence/rework-qa',{recursive:true});await fs.writeFile('evidence/rework-qa/policies.json',JSON.stringify({trialsPerLevelPerPolicy:n,policies:'Random uniform among legal leaders (tap) or distinct legal explicit trails (draw); matching filters same list to occupied ferry colors first. No planning. 0 accidental invalid taps, unlimited thinking time. Not human difficulty.',rows},null,2));console.table(rows.map(r=>({level:r.level,opening:r.launchChoices,witness:r.witnessSteps,nonDefault:r.witnessNonDefaultDrags,...Object.fromEntries(Object.entries(r.policies).map(([k,p])=>[k,p.winPercent.toFixed(1)]))})));
