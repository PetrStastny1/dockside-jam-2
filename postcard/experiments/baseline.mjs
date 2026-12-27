/** Matched native taps on the shipped v0.3.0 board. No drag selections. */
import * as core from '../tests/fixtures/v0.3.0/rework-core.mjs';
import {levels} from '../tests/fixtures/v0.3.0/rework-levels.mjs';
import fs from 'node:fs';
const cache=new Map();
function rates(s){
 if(s.status!=='playing')return {rand:+(s.status==='won'),careful:+(s.status==='won')};
 const k=core.key(s);if(cache.has(k))return cache.get(k);
 const candidates=s.cars.filter(c=>core.preview(s,c.id).ok);
 const branches=candidates.map(c=>{const a=core.dispatch(s,c.id).after,
 next=a.cars.filter(n=>core.preview(a,n.id).ok).length;
 return {...rates(a),priority:100*(a.delivered-s.delivered)+(a.status==='won'?10:next)}});
 const best=Math.max(...branches.map(q=>q.priority)),greedy=branches.filter(q=>q.priority===best);
 const mean=(q,f)=>q.reduce((n,x)=>n+x[f],0)/q.length;
 const r={rand:mean(branches,'rand'),careful:mean(greedy,'careful')};cache.set(k,r);return r;
}
const r=rates(core.initial(levels[0]));r.memoStates=cache.size;r.method='Exact, all legal tap IDs, no drags; one-ply cautious maximizes boarded cars then immediate choices (same as prototype comparison).';r.baseCommit='a35eaa0';console.log(r);fs.writeFileSync(new URL('../reports/baseline-tap-probabilities.json',import.meta.url),JSON.stringify(r,null,2)+'\n');
