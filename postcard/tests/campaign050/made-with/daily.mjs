import fs from 'node:fs'
import {levels} from '/home/claude/dockside-crazygames/postcard/rework-levels.mjs'
import {evaluate,nose} from '/home/claude/dockside-crazygames/postcard/tests/campaign04/model.mjs'
import {validate} from '/home/claude/dockside-crazygames/postcard/rework-core.mjs'
import {certify} from './certify.mjs'
const rng=seed=>()=>{let t=seed=(seed+0x6d2b79f5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const bal=['bal-0','bal-1','bal-x','bal-y'].flatMap(f=>JSON.parse(fs.readFileSync(f+'.json')))
const shape=l=>{const s=Array(12).fill('.');for(const c of l.cars)s[c.x+4*c.y]=c.dir;const a=s.join(''),m=s.map((_,p)=>s[(p&~3)+3-(p&3)]).map(d=>({W:'E',E:'W'}[d]??d)).join('');return a<m?a:m}
const used=new Set([...levels,...bal.map(b=>b.level)].map(shape))
const N=60,out=[]
function make(k,r){const int=n=>Math.floor(r()*n),pick=a=>a[int(a.length)],mix=a=>a.map(x=>[r(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])
 const nc=9+int(3),cells=mix([...Array(12).keys()]).slice(0,nc),dirs=[],order=[];let m=cells.reduce((a,p)=>a|1<<p,0)
 while(m){const o=[];for(const p of cells)if(m&(1<<p)){const d=['N','N','E','W','S'].filter(d=>nose(m,p,d));if(d.length)o.push([p,d])}if(!o.length)return null;const[p,d]=pick(o);dirs[p]=pick(d);order.push(p);m^=1<<p}
 const colors=mix(['blue','yellow','red','green']),split=Math.max(3,Math.min(nc-3,Math.round(nc*(.39+r()*.22)))),boats=[[],[]],seats=[[],[]]
 const pieces=n=>{const a=[];while(n){let z=n<=4?n:int(3)+2;z=Math.min(4,n,z);if(n-z===1&&z>2)z--;a.push(z);n-=z}return a}
 for(let d=0;d<2;d++){pieces(d?nc-split:split).forEach((cap,b)=>{boats[d].push({color:colors[d*2+b%2],capacity:cap});for(let i=0;i<cap;i++)seats[d].push({d,b,i})})}
 const idx=[0,0],time=[];for(let n=0;n<nc;n++){const open=[0,1].filter(d=>idx[d]<seats[d].length),d=pick(open);time.push({...seats[d][idx[d]++],p:order[n],t:n})}
 for(let z=1+int(7);z--;){const i=int(nc),j=int(nc);[time[i].p,time[j].p]=[time[j].p,time[i].p]}
 const id=p=>'c'+(p%4)+'_'+(p>>2),cars=cells.slice().sort((a,b)=>a-b).map(p=>{const s=time.find(v=>v.p===p);return{id:id(p),x:p%4,y:p>>2,color:boats[s.d][s.b].color,dir:dirs[p]}})
 // Only what the first five levels teach: colours, waiting bays, one pilot and at most one reserved seat.
 let relay=0,ticket=0
 if(k%3!==0){const g=[];for(const s of time.filter(s=>!s.i))for(const q of time)if(q.d!==s.d&&q.t<s.t)g.push([s,q]);if(!g.length)return null;const[s,q]=pick(g);boats[s.d][s.b].releaseBy=id(q.p);relay=1}
 if(k%3!==1){const s=pick(time),b=boats[s.d][s.b];if(b.capacity<2)return null;b.manifest=Array(b.capacity).fill(null);b.manifest[s.i]=id(s.p);ticket=1}
 return {id:'harbor05-day-'+(201+k),index:k,number:201+k,name:{en:'Daily crossing',cs:'Denní plavba'},width:4,height:3,cars,ferries:boats,waitingCapacity:1+int(3),waitingPolicy:'eligible',par:nc,difficulty:'daily',lesson:2,relayCount:relay,ticketCount:ticket}}
let tried=0
for(let k=0;k<N;k++){const target=[.16,.24,.2,.28,.18][k%5];let best=null
 for(let j=0;j<20000;j++){tried++;const l=make(k,rng((Math.imul(k+1,2654435761)^Math.imul(j+1,1664525)^0x50d5)>>>0));if(!l||used.has(shape(l))||l.cars.every(c=>c.dir==='N'))continue
  const e=evaluate(l);if(e.random<.12||e.random>.34||e.cautious<.78||e.cautious>.965||e.traps<2||e.traps>6)continue
  const s=Math.abs(e.random-target)*4+Math.abs(e.cautious-.88);if(best&&s>=best.s)continue
  validate(l);const c=certify(l);if(!c.ok||c.over||c.denied||Object.keys(c.overrides).length>12)continue
  best={s,l,e,c};if(s<.07||j>4000)break}
 if(!best){console.log('NENALEZENO',k);continue}
 used.add(shape(best.l));out.push({level:best.l,random:best.e.random,cautious:best.e.cautious,traps:best.e.traps,states:best.c.states,overrides:best.c.overrides,deny:best.c.deny})}
fs.writeFileSync('daily.json',JSON.stringify(out));const f=k=>[Math.min(...out.map(o=>o[k])),out.reduce((s,o)=>s+o[k],0)/out.length,Math.max(...out.map(o=>o[k]))].map(x=>x.toFixed(3)).join(' / ')
console.log(out.length,'random',f('random'),'cautious',f('cautious'),'traps',f('traps'),'cars',f.call,'overrides',out.reduce((s,o)=>s+Object.keys(o.overrides).length,0),'cap',[1,2,3].map(c=>out.filter(o=>o.level.waitingCapacity===c).length),'cars',[9,10,11].map(c=>out.filter(o=>o.level.cars.length===c).length))
