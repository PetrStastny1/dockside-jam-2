/** Independent decision audit using the runtime, not the level-author's graph.
 * A new trap is a legal dispatch from a winnable state after which the complete
 * board is lost, but retaining all the other position details and removing the new
 * order rules makes it solvable. Reports concrete witnesses, not player retention. */
import {initial,legalMoves,dispatch,key,ruleIssue} from '../../rework-core.mjs';import {levels} from '../../rework-levels.mjs';import {writeFileSync,mkdirSync} from 'node:fs';
const out=process.env.QA_DECISIONS||'evidence/nova-pravidla/decision-audit.json';const report={method:'Exact full-state DAG using production rules. At a true strategic trap there are at least two legal actions, including a winning continuation; a different allowed tap commits to a loss that would remain solvable without the new constraints. Distinguishes routing decisions from already forbidden or purely decorative taps. Not a human study.',rows:[]};
for(const l of levels.slice(20)){
 const memo=new Map(),plain=new Map(),start=initial(l),row={level:l.number,rules:(l.rules||[]).map(r=>r.type),choices:0,newTrapPositions:0,losingByRule:0,firstWitness:null};
 function visit(s,history,baseline=false){if(s.status==='won')return true;const m=baseline?plain:memo,k=key(s);if(m.has(k))return m.get(k);const opts=legalMoves(s);if(!opts.length){m.set(k,false);if(!baseline&&ruleIssue(s))row.losingByRule++;return false}
 const outcomes=opts.map(([id])=>{const a=dispatch(s,id).after;return {id,a,win:visit(a,baseline?[]:history.concat(id),baseline)}}),wins=outcomes.filter(e=>e.win);if(!baseline&&opts.length>=2){row.choices++;if(wins.length){const bad=outcomes.find(e=>!e.win&&visit({...e.a,rules:[],status:'playing'},[],true));if(bad){row.newTrapPositions++;row.firstWitness??={after:history,try:bad.id,winningAlternative:wins[0].id};}}}
 const w=!!wins.length;m.set(k,w);return w}
 row.solved=visit(start,[]);row.positions=memo.size;report.rows.push(row);}
report.withNewTrap=report.rows.filter(r=>r.newTrapPositions).length;report.withNoNewTrap=report.rows.filter(r=>!r.newTrapPositions).map(r=>r.level);report.solved=report.rows.filter(r=>r.solved).length;writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({solved:report.solved,withNewTrap:report.withNewTrap,noNewTrap:report.withNoNewTrap}));
