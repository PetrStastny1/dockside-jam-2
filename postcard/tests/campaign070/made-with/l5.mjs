import fs from 'node:fs'
import {levels as now} from '/home/claude/dockside-crazygames/postcard/rework-levels.mjs'
const levels=now
import {evaluate} from '/home/claude/dockside-crazygames/postcard/tests/campaign04/model.mjs'
import {validate,initial,dispatch,legalMoves} from '/home/claude/dockside-crazygames/postcard/rework-core.mjs'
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

const l=(await import('./levels047.mjs')).levels[4],r=rng(5150);console.log(JSON.stringify({cars:l.cars,f:l.ferries}));let n=0,best=null;const hist={}
const t0=Date.now();while(Date.now()-t0<240000){let L=clone(l),log=[];L.waitingCapacity=2+Math.floor(r()*2);
 const k=2+Math.floor(r()*7);for(let i=0;i<k;i++){if(r()<.2){const fs2=L.ferries.flat().filter(f=>f.manifest?.some(Boolean));const f=fs2[0],id=f.manifest.find(Boolean),c=L.cars.filter(c=>c.color===f.color&&c.id!==id);const all=L.ferries.flat().filter(f=>f.capacity>1);const g=all[Math.floor(r()*all.length)],cc=L.cars.filter(c=>c.color===g.color);const slot=Math.floor(r()*g.capacity);delete f.manifest;g.manifest=Array(g.capacity).fill(null);g.manifest[slot]=cc[Math.floor(r()*cc.length)].id;log.push('lístek '+g.manifest[slot]);continue}
  const m=mutate(L,r);if(m){L=m[0];log.push(m[1])}}
 try{validate(L)}catch{continue}if(used.has(grid(L))&&grid(L)!==grid(l)&&grid(L)!==grid(levels[4]))continue;const tk=L.ferries.flat().flatMap(f=>f.manifest||[]).filter(Boolean);if(tk.length!==1)continue;const s0=initial(L),fr=dispatch(s0,tk[0]);if(!fr.ok||!fr.events.some(e=>e.type==='board'&&e.id===tk[0]))continue;const col=L.cars.find(c=>c.id===tk[0]).color;if(!legalMoves(s0).some(([i])=>i!==tk[0]&&L.cars.find(c=>c.id===i).color===col))continue;const m=evaluate(L);n++;if(m.random<.70||m.random>.93||m.cautious<.93)continue;const s=1.5*Math.abs(Math.log(m.random/.81))+1.5*Math.abs(m.cautious-.96)+.03*log.length;if(best&&s>=best.s)continue;const c=fixed(L);hist[c?1:0]=(hist[c?1:0]||0)+1;if(c)best={L,log,m,s,c}}
console.log(n,hist,best&&[best.m.random,best.m.cautious,best.m.traps,best.c.open,best.c.spare,best.log.join('; '),JSON.stringify(best.L.cars),JSON.stringify(best.L.ferries)])
if(best){const out=JSON.parse(fs.readFileSync('/tmp/w050/early.json')),a=evaluate(l);out[5]={before:{capacity:l.waitingCapacity,random:a.random,cautious:a.cautious,traps:a.traps},level:best.L,changes:best.log,m:{random:best.m.random,cautious:best.m.cautious,traps:best.m.traps},open:best.c.open,spare:best.c.spare,overrides:best.c.overrides,deny:best.c.deny};fs.writeFileSync('/tmp/w050/early.json',JSON.stringify(out))}
