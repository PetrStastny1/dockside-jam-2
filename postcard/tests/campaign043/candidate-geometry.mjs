/** Design-time read-only atlas/level candidate ranking. A missing mask is
 * an uncovered obligation, NOT proof that the geometry is impossible.
 * Provide QA_BANK for the strict, swept, forward-only bank. Without QA_BANK
 * results are permissive search hints only; all candidates must be re-baked
 * and recertified by geometry-masks.mjs + geometry-build.mjs. */
import fs from 'node:fs'; import {initial,dispatch,legalMoves} from '../../rework-core.mjs';import {chooseWaitingSlot,restoreWaitingSlots} from '../../waiting-slots.mjs';
let records;const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const dir={N:0,W:1,S:2,E:3};
function bank(){if(records)return records; records=new Map();const get=(k)=>{if(!records.has(k))records.set(k,[]);return records.get(k);};
for(const [k,rows] of Object.entries(JSON.parse(fs.readFileSync(process.env.QA_BANK||'three-forward-atlas.json'))))for(const r of rows)get(k).push(BigInt('0x'+r.mask));
// The original atlas has other already-swept paths for routes not yet needed
// by the selected boards. Only use physically forward records (not yielding).
if(!process.env.QA_BANK)for(const[k,rows]of Object.entries(JSON.parse(fs.readFileSync('three-atlas.json')))){const b=get(k);for(const q of rows){const m=BigInt('0x'+q.mask);if(q.yield||b.includes(m))continue;const data=Buffer.from(q.data,'base64');let good=true;for(let i=7;i<data.length;i+=7){if(data.readInt8(i+6)!==1){good=false;break;}const dx=data.readInt16BE(i)-data.readInt16BE(i-7),dz=data.readInt16BE(i+2)-data.readInt16BE(i-5),h=Math.atan2(-dx,-dz);const y1=data.readInt16BE(i-3)/4000,y2=data.readInt16BE(i+4)/4000;
if(dx||dz){if(Math.max(Math.abs(wrap(h-y1)),Math.abs(wrap(h-y2)))>=Math.PI*.499||Math.abs(wrap(y2-y1))>.9){good=false;break;}}else if(Math.abs(wrap(y2-y1))>.004){good=false;break;}}if(good)b.push(m);}}
return records;}
const bm=(n)=>1n<<BigInt(n);
export function gaps(l,{layout,limit=Infinity,known=null}={}){const keep=bank(),fs=new Set(),memo=new Set();let fail=false;
const init=initial(l);if(layout)init.waitingLayout=layout;const work=[[init,new Map()]];
while(work.length&&!fail){const[s,slots]=work.pop(),key=JSON.stringify([s.cars.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.waiting.map(c=>[c.id,slots.get(c.id)]),s.relays]);
if(memo.has(key))continue;memo.add(key);
const alt=restoreWaitingSlots(s);if(s.waiting.some(c=>alt.get(c.id)!==slots.get(c.id))&&[...alt.values()].every(v=>v>=0))work.push([s,alt]);
for(const[id] of legalMoves(s)){let r=dispatch(s,id),q=new Map(slots),load=s.boats.map(b=>b?.loaded||0),loc=new Map();for(let c of s.cars){const d=dir[c.dir],h=d%2;loc.set(c.id,['g'+c.x+c.y+h,d,bm(2*(c.y*4+c.x)+h)])}
for(const c of s.waiting){const i=q.get(c.id);loc.set(c.id,['w'+i,0,bm(24+i)]);}
for(const e of r.events){if(e.type==='depart'||e.type==='arrive'){load[e.dock]=0;continue}if(!['wait','board'].includes(e.type))continue;
const f=loc.get(e.id);loc.delete(e.id);let mask=0n;for(const p of loc.values())mask|=p[2];let dest;
if(e.type==='wait'){const i=chooseWaitingSlot(s,e,q);if(i<0){fail=true;break;}q.set(e.id,i);dest='w'+i;loc.set(e.id,[dest,0,bm(24+i)]);}
else{if(e.source!=='convoy'&&((q.get(e.id)<=1?0:1)!==e.dock)){fail=true;break;}for(let n=0;n<load[e.dock];n++)mask|=bm(30+4*e.dock+n);dest='d'+e.dock+e.slot;load[e.dock]++;q.delete(e.id);}
let k=f[0]+'/'+f[1]+'/'+dest,ks=k+':'+mask.toString(16);
if(known?(known[k]?.some(f=>(f&mask)===f)):!(keep.get(k)||[]).some(a=>(a&mask)===0n)){fs.add(ks);if(fs.size>=limit)return {count:fs.size,incomplete:true};}}
if(fail)break;work.push([r.after,q]);}}
return {count:fail?1e6:fs.size,states:memo.size,obligations:[...fs]};}
