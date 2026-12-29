// Exact AND/OR certificate: every allowed move must have a certified forward route.
import fs from 'node:fs'
import {initial,legalMoves,dispatch,tow,extraBay} from '../../rework-core.mjs'
import {preferredDock} from '../../waiting-slots.mjs'
import {assistKey043} from '../../three-tow-policy.mjs'
const A=JSON.parse(fs.readFileSync(new URL('../../three-forward-atlas.json',import.meta.url)))
const at=Object.fromEntries(Object.entries(A).map(([k,a])=>[k,a.map(r=>BigInt('0x'+r.mask))]))
export const bit=Array.from({length:48},(_,i)=>1n<<BigInt(i)),DIR={N:0,W:1,S:2,E:3}
const once=(k,m)=>at[k]?.some(u=>(u&m)===0n),rc=new Map
export function has(k,m){let a=rc.get(k);if(!a)rc.set(k,a=new Map);let v=a.get(m);if(v!==undefined)return v;v=!!once(k,m);if(!v){const[f,h,d]=k.split('/');v=f[0]==='g'&&d[0]==='d'&&[0,1,2,3,4].some(i=>!(m&bit[24+i])&&once(f+'/'+h+'/w'+i,m)&&once('w'+i+'/0/'+d,m))}a.set(m,v);if(a.size>200000)a.clear();return v}
export const prefer=(s,c)=>preferredDock(s,c)===1?[3,4,0,1,2]:[0,1,3,4,2]
/** `open`: the only bays the level may use (always the same ones), `spare`: the bay an extra permit opens. Without them any free bay will do. */
export function certify(l,{helpers=true,limit=400000,open=null,spare=null,completeAidClosure=false}={}){
 const may=(s,id)=>open?prefer(s,id).filter(i=>open.includes(i)||s.extraSlotUsed&&i===spare):prefer(s,id)
 const code=new Map(l.cars.map(c=>{const d=DIR[c.dir],t=4*c.y+c.x;return[c.id,{p:'g'+c.x+c.y+(d%2)+'/'+d,t,bit:bit[2*t+d%2]}]}))
 const good=new Map(),pick=new Map(),miss=new Map();let visited=0,over=false
 const pk=(s,p)=>assistKey043(s)+';'+s.waiting.map(c=>p.get(c.id)??'x').join('')
 function run(r,s,p,slot,track){const q=new Map(p);let b=0n;for(const c of s.cars)b|=code.get(c.id).bit;for(const i of p.values())b|=bit[24+i]
  const boats=s.boats.map(q=>q?.loaded||0)
  for(const e of r.events){if(e.type==='depart'||e.type==='arrive'){boats[e.dock]=0;continue}if(e.type!=='board'&&e.type!=='wait')continue;let fk
   if(q.has(e.id)){const a=q.get(e.id);fk='w'+a+'/0';q.delete(e.id);b&=~bit[24+a]}else{const c=code.get(e.id);fk=c.p;b&=~c.bit}
   let dst,obs=b;if(e.type==='wait'){dst='w'+slot;q.set(e.id,slot);b|=bit[24+slot]}else{dst='d'+e.dock+e.slot;for(let j=0;j<boats[e.dock];j++)obs|=bit[30+4*e.dock+j];boats[e.dock]++}
   if(!(r.towed&&e.id===r.carIds[0]&&fk[0]==='g')&&!has(fk+'/'+dst,obs)){if(track){const k=fk+'/'+dst+':'+obs.toString(16);miss.set(k,(miss.get(k)||0)+1)}return null}}
  return q}
 function ok(s,p){if(s.status==='won')return true;const k=pk(s,p);const g=good.get(k);if(g!==undefined)return g;if(++visited>limit){over=true;return false}
  let all=true
  for(const [id] of legalMoves(s)){const r=dispatch(s,id),wait=r.events[0]?.type==='wait'||r.events.some(e=>e.type==='wait'),taken=new Set(p.values());let found=null
   for(const n of wait?may(s,id).filter(i=>!taken.has(i)):[null]){const q=run(r,s,p,n,true);if(q&&ok(r.after,q)){found=n??-1;break}}
   if(found===null){all=false;break}
   if(wait)pick.set(k+';'+code.get(id).t.toString(16),found)}
  good.set(k,all);return all}
 const s0=initial(l),base=ok(s0,new Map());if(!base)return {ok:false,over,visited,miss:[...miss]}
 // Reachable certified states, helper options that keep the certificate, and slot overrides.
 const deny={},overrides={},seen=new Set(),todo=[[s0,new Map(),false]];let tows=0,bays=0,denied=0,edges=0
 const flag=(s,f)=>{const k=assistKey043(s);if(!((deny[k]||0)&f))denied++;deny[k]=(deny[k]||0)|f}
 while(todo.length){const[s,p,used]=todo.pop();if(s.status==='won')continue;const k=pk(s,p),kk=k+';'+Number(used);if(seen.has(kk))continue;seen.add(kk);if(seen.size>limit){over=true;break}
  const taken=new Set(p.values()),legal=new Set(legalMoves(s).map(a=>a[0]))
  const setPick=(id,n)=>{const key=k+';'+code.get(id).t.toString(16),def=may(s,id).find(i=>!taken.has(i));if(n!==def)overrides[key]=n}
  for(const id of legal){edges++;const r=dispatch(s,id),wait=r.events.some(e=>e.type==='wait'),n=wait?pick.get(k+';'+code.get(id).t.toString(16)):null;if(wait)setPick(id,n);const q=run(r,s,p,n);if(!q)throw Error('walk mismatch '+l.id);todo.push([r.after,q,used])}
  if(helpers){
   if(!used)for(const c of s.cars){const r=tow(s,c.id);if(!r.ok)continue;tows++;const wait=r.events.some(e=>e.type==='wait'),f=1<<code.get(c.id).t;let done=false
    for(const n of wait?(legal.has(c.id)?[pick.get(k+';'+code.get(c.id).t.toString(16))]:may(s,c.id).filter(i=>!taken.has(i))):[null]){const q=run(r,s,p,n);if(q&&ok(r.after,q)){done=true;if(wait)setPick(c.id,n);todo.push([r.after,q,true]);break}}
    if(!done)flag(s,f)}
   if(!s.extraSlotUsed){bays++;const a=extraBay(s);if(a.status!=='won'&&(a.status==='lost'||ok(a,p))){if(a.status!=='lost'||completeAidClosure)todo.push([a,p,used])}else if(a.status!=='won')flag(s,4096)}}
 }
 return {ok:true,over,visited,states:seen.size,edges,tows,bays,denied,overrides,deny}
}
