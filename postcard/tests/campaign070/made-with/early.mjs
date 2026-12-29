import fs from 'node:fs'
import {levels as now} from '/home/claude/dockside-crazygames/postcard/rework-levels.mjs'
const levels=now
import {evaluate} from '/home/claude/dockside-crazygames/postcard/tests/campaign04/model.mjs'
import {validate} from '/home/claude/dockside-crazygames/postcard/rework-core.mjs'
import {certify} from '/home/claude/dockside-crazygames/postcard/tests/campaign050/certify.mjs'
const only=process.argv[2].split(',').map(Number),part='y'
const rng=seed=>()=>{let t=seed=(seed+0x6d2b79f5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const clone=x=>JSON.parse(JSON.stringify(x))
const grid=l=>{const s=Array(12).fill('.');for(const c of l.cars)s[c.x+4*c.y]=c.dir;return s.join('')}
const used=new Set(levels.map(grid))
function mutate(l,r){const L=clone(l),int=n=>Math.floor(r()*n),k=r()
 if(k<.42){let a=int(L.cars.length),b=int(L.cars.length);if(a===b)return null;const A=L.cars[a],B=L.cars[b];const refs=x=>L.ferries.flat().some(f=>f.releaseBy===x||f.manifest?.includes(x));if(A.color===B.color&&!refs(A.id)&&!refs(B.id))return null
  ;[A.color,B.color]=[B.color,A.color];const m={[A.id]:B.id,[B.id]:A.id};for(const f of L.ferries.flat()){if(m[f.releaseBy])f.releaseBy=m[f.releaseBy];if(f.manifest)f.manifest=f.manifest.map(v=>m[v]??v)}return [L,'swap '+A.id+'/'+B.id]}
 if(k<.78){const c=L.cars[int(L.cars.length)],d='NEWNEWS'[int(7)];if(c.dir===d)return null;const o=c.dir;c.dir=d;return [L,c.id+' '+o+'→'+d]}
 if(k<.9){const d=int(2);if(L.ferries[d].length<2)return null;const i=int(L.ferries[d].length-1);const a=L.ferries[d];[a[i],a[i+1]]=[a[i+1],a[i]];return [L,'loď '+(d?'P':'L')+(i+1)+'↔'+(i+2)]}
 const gated=L.ferries.flat().filter(f=>f.releaseBy);if(!gated.length)return null;const f=gated[int(gated.length)],d=L.ferries[0].includes(f)?0:1,colors=new Set(L.ferries[1-d].map(b=>b.color)),cand=L.cars.filter(c=>colors.has(c.color)&&c.id!==f.releaseBy);if(!cand.length)return null;f.releaseBy=cand[int(cand.length)].id;return [L,'lodivod '+f.releaseBy]}

const T={3:[.86,.97],4:[.78,.95],5:[.80,.95],6:[.72,.92],7:[.66,.90],8:[.62,.88],9:[.56,.86],11:[.46,.92],12:[.44,.90],14:[.42,.85]}
const subsets=k=>[...Array(32).keys()].map(m=>[0,1,2,3,4].filter(i=>m>>i&1)).filter(a=>a.length===k)
const rank=a=>(a.includes(2)?4:0)+Math.abs(a.filter(i=>i<2).length-a.filter(i=>i>2).length)
export function fixed(L){const cap=L.waitingCapacity;for(const open of subsets(cap).filter(a=>rank(a)<4).sort((a,b)=>rank(a)-rank(b))){const c0=certify(L,{helpers:false,open,limit:60000});if(!c0.ok||c0.over)continue;for(const spare of [2,0,1,3,4].filter(i=>!open.includes(i))){const c=certify(L,{open,spare,limit:60000});if(c.ok&&!c.over&&!c.denied)return {open,spare,...c}}}return null}
const out=JSON.parse(fs.existsSync('/tmp/w050/early.json')?fs.readFileSync('/tmp/w050/early.json'):'{}')
for(const n of only){const l=levels[n-1],[tr,tc]=T[n],cost=(m,k)=>1.5*Math.abs(Math.log((m.random+.01)/tr))+1.6*Math.max(0,tc-m.cautious)+.4*Math.max(0,m.cautious-.995)+.05*k,a=evaluate(l)
 let best=null;for(let seed=1;seed<=5;seed++){const r=rng(n*7919+seed*104729);let pool=[];const seen=new Set()
  const push=(L,log)=>{const id=JSON.stringify([L.cars.map(c=>[c.id,c.dir,c.color]),L.ferries,L.waitingCapacity]);if(seen.has(id))return;seen.add(id);if(grid(L)!==grid(l)&&used.has(grid(L)))return;try{validate(L)}catch{return}const m=evaluate(L);if(m.random<=0||m.random>=.999)return;pool.push({L,log,m,s:cost(m,log.length)})}
  for(const c of [2,3,4].filter(c=>c<=Math.max(3,l.waitingCapacity)))pool.push({L:{...clone(l),waitingCapacity:c},log:c===l.waitingCapacity?[]:['míst '+l.waitingCapacity+'→'+c],m:evaluate({...l,waitingCapacity:c}),s:9})
  for(let round=0;round<26;round++){pool.sort((x,y)=>x.s-y.s);pool=pool.slice(0,70)
   for(const p of pool.slice(0,14))if(!p.done&&p.s<.34&&(!best||p.s<best.s)){p.done=true;const c=fixed(p.L);if(c)best={...p,c}}
   for(let i=0;i<120;i++){const p=pool[Math.floor(r()**2*pool.length)];if(p.log.length>=5)continue;const m=mutate(p.L,r);if(m)push(m[0],[...p.log,m[1]])}}}
 const f=x=>(100*x).toFixed(0);if(!best){console.log(n,'NENALEZENO');continue}
 out[n]={before:{capacity:l.waitingCapacity,random:a.random,cautious:a.cautious,traps:a.traps},level:best.L,changes:best.log,m:{random:best.m.random,cautious:best.m.cautious,traps:best.m.traps},open:best.c.open,spare:best.c.spare,overrides:best.c.overrides,deny:best.c.deny};fs.writeFileSync('/tmp/w050/early.json',JSON.stringify(out))
 console.log(n,'míst',l.waitingCapacity,'→',best.L.waitingCapacity,f(a.random)+'/'+f(a.cautious)+'/'+a.traps,'→',f(best.m.random)+'/'+f(best.m.cautious)+'/'+best.m.traps,best.c.open.join('')+'+'+best.c.spare,'výjimek',Object.keys(best.c.overrides).length,best.log.join('; '))}
