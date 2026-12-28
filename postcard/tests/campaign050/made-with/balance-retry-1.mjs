import fs from 'node:fs'
import {levels} from '/home/claude/dockside-crazygames/postcard/rework-levels.mjs'
import {evaluate} from '/home/claude/dockside-crazygames/postcard/tests/campaign04/model.mjs'
import {validate} from '/home/claude/dockside-crazygames/postcard/rework-core.mjs'
import {certify} from './certify.mjs'
const only=process.argv[2].split(',').map(Number),part='x'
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
const out=[];const todo=levels.filter(l=>l.waitingPolicy==='fifo').filter(l=>only.includes(l.number))
for(const l of todo){let win=null;const a=evaluate(l);for(let seed=1;seed<=14;seed++){const r=rng(l.number*7919+seed*104729),dist=(m,n)=>Math.abs(Math.log((m.random+.004)/(a.random+.004)))+2.6*Math.abs(m.cautious-a.cautious)+.05*Math.abs(m.traps-a.traps)+.10*n
 const fits=m=>{const q=m.random/a.random;return q>.72&&q<1.4&&Math.abs(m.cautious-a.cautious)<.075&&m.traps>=Math.min(a.traps,Math.max(2,a.traps-3))}
 let pool=[];const seen=new Set()
 const push=(L,log)=>{const id=JSON.stringify([L.cars.map(c=>[c.id,c.dir,c.color]),L.ferries,L.waitingCapacity]);if(seen.has(id))return;seen.add(id);if(grid(L)!==grid(l)&&used.has(grid(L)))return;try{validate(L)}catch{return}const m=evaluate(L);if(m.random<=0)return;pool.push({L,log,m,s:dist(m,log.length)})}
 for(const c of [1,2,3])push({...clone(l),waitingPolicy:'eligible',waitingCapacity:c},[])
 const base=pool.slice()
 let chosen=null;const t0=Date.now()
 const found=[]
 for(let round=0;round<60&&(round<14||!found.length);round++){
  pool.sort((x,y)=>x.s-y.s);pool=pool.slice(0,60)
  for(const p of pool)if(fits(p.m)&&!p.done&&found.length<40){p.done=true;const c=certify(p.L);if(c.ok&&!c.over&&c.denied<=4)found.push({...p,c,total:p.s+.05*c.denied+.004*Object.keys(c.overrides).length+(c.denied?.3:0)})}
  for(let i=0;i<160;i++){const p=(r()<.35?base:pool)[Math.floor(r()**2*(r()<.35?base.length:pool.length))]||pool[0];if(p.log.length>=6)continue;const m=mutate(p.L,r);if(m)push(m[0],[...p.log,m[1]])}
 }
 found.sort((x,y)=>x.total-y.total);chosen=found[0]
 if(chosen&&(!win||chosen.total<win.total)){win=chosen}
 if(win&&win.c.denied===0&&Object.keys(win.c.overrides).length<40&&win.total<.55)break}
 const chosen=win;if(!chosen){console.log(l.number,'NENALEZENO');continue}
 out.push({n:l.number,before:{policy:'fifo',capacity:l.waitingCapacity,random:a.random,cautious:a.cautious,traps:a.traps},after:{capacity:chosen.L.waitingCapacity,random:chosen.m.random,cautious:chosen.m.cautious,traps:chosen.m.traps},changes:chosen.log,denied:chosen.c.denied,overrides:chosen.c.overrides,deny:chosen.c.deny,states:chosen.c.states,level:chosen.L})
 const f=x=>(100*x).toFixed(1);console.log(l.number,'cap',l.waitingCapacity,'→',chosen.L.waitingCapacity,f(a.random)+'/'+f(a.cautious)+'/'+a.traps,'→',f(chosen.m.random)+'/'+f(chosen.m.cautious)+'/'+chosen.m.traps,'změn',chosen.log.length,'den',chosen.c.denied,'ov',Object.keys(chosen.c.overrides).length)
 fs.writeFileSync('/tmp/w050/bal-'+part+'.json',JSON.stringify(out))
}
