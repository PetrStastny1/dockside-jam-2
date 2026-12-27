/** Certify the clean 3-star goal: fewest admissions to the waiting bays among
 * all unassisted winning routes. A complete acyclic DP; not sample-based. */
import fs from 'node:fs';import assert from 'node:assert/strict';import {initial,dispatch,legalMoves,key} from '../../rework-core.mjs';
let lev=JSON.parse(fs.readFileSync('evidence/campaign04/levels-working.json')),data=[],goals={};
for(const l of lev){const memo=new Map();let visited=0;function dp(s){if(s.status==='won')return 0;if(s.status==='lost')return Infinity;let k=key(s);if(memo.has(k))return memo.get(k);visited++;let best=Infinity;for(let m of legalMoves(s)){let r=dispatch(s,m);best=Math.min(best,Number(r.destinations[0].type==='wait')+dp(r.after))}memo.set(k,best);return best}
let s=initial(l),min=dp(s);assert(Number.isInteger(min));const witness=[];while(s.status==='playing'){let r=legalMoves(s).map(m=>dispatch(s,m)).find(r=>Number(r.destinations[0].type==='wait')+dp(r.after)===dp(s));assert(r);s=r.after;witness.push(r.carIds[0])}assert.equal(s.status,'won');goals[l.id]=min;data.push({id:l.id,parWaits:min,visited,witness})}
fs.writeFileSync('star-goals.mjs','// Generated and proven by tests/campaign04/star-goals.mjs.\nexport const starGoals='+JSON.stringify(goals)+';\n');
fs.writeFileSync('evidence/campaign04/star-goals.json',JSON.stringify(data,null,2));console.log('PASS '+lev.length+' levels: attainable minimum-wait 3★ targets and witnesses.');
