/** Count complete tap histories, not just graph vertices, without enumerating
 * them one by one. Every legal transition consumes exactly one grid car, so
 * path-counting dynamic programming is exact and the graph is a DAG.
 * Uses full ordered queue IDs and exact boat details rather than color folding.
 * Blocked, non-mutating taps, aids, undo, restarts and timing are excluded. */
import {initial,dispatch,legalMoves} from '../../rework-core.mjs';import {levels} from '../../rework-levels.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
function count(l){const memo=new Map();let edges=0;
 function visit(s){if(s.status==='won')return [1n,0n];if(s.status==='lost')return [0n,1n];
 const k=JSON.stringify([s.cars.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.waiting.map(c=>c.id),s.relays]);
 if(memo.has(k))return memo.get(k);
 const total=[0n,0n];for(const [id] of legalMoves(s)){const r=dispatch(s,id);assert(r.ok);assert.equal(r.after.cars.length,s.cars.length-1);const [w,z]=visit(r.after);total[0]+=w;total[1]+=z;edges++;}
 assert(total[0]+total[1]>0n);memo.set(k,total);return total;}
 const [wins,losses]=visit(initial(l));return {level:l.number,won:String(wins),lost:String(losses),total:String(wins+losses),states:memo.size,edges};}
const rows=levels.slice(0,20).map(count),total={won:0n,lost:0n,total:0n};
for(const r of rows)for(const k of Object.keys(total))total[k]+=BigInt(r[k]);
const result=JSON.stringify({method:'Exact DP of complete sequences of distinct legal car taps through win or loss, first twenty levels, no aids/reloads, excluding blocked taps, arbitrary wall-clock spacing and restarts. Not a claim that every full history was independently rendered in a browser.',levels:rows,total:Object.fromEntries(Object.entries(total).map(([k,v])=>[k,String(v)]))},null,2)+'\n';
const path='evidence/campaign043/legal-history-count.json';if(process.argv.includes('--write'))fs.writeFileSync(path,result);else assert.equal(fs.readFileSync(path,'utf8'),result);console.log('Complete tap histories:',String(total.total),'winning:',String(total.won),'losing:',String(total.lost));
