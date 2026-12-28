/** Offline; compares *actual* traversal time in the shipping zero-reverse motion
 * controller. B may only be dropped when a no-slower A is usable everywhere
 * B was (the blocked obstacle mask for A is a subset of B). Runtime lookup
 * chooses the first safe candidate; shorter certified geometry goes first.
 * No mask, shape or underlying geometry record is modified. */
import fs from 'node:fs';import assert from'node:assert/strict';
import {w,spec} from '../campaign043/geometry-masks.mjs';import{forwardMotion044}from'../../motion044.mjs';
const [src='three-forward-atlas.json',out]=process.argv.slice(2);if(!out)throw Error('Usage: node tests/campaign045/compact-atlas.mjs full-atlas.json output.json (distinct paths)');
if(src===out)throw Error('Refusing to overwrite input');const bank=JSON.parse(fs.readFileSync(src)),old=JSON.parse(fs.readFileSync('three-atlas.json'));let before=0,after=0,priorFirst=0,newFirst=0,faster=0,bytesBefore=0,bytesAfter=0;
for(const [k,recs]of Object.entries(bank)){
 const {from,end,dest}=spec(k,0n),dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 const ranked=recs.map((r,i)=>{const data=r.data??old[k][r.ref].data,raw=Buffer.from(data,'base64'),p=[];
 for(let n=0;n<raw.length;n+=7)p.push({x:raw.readInt16BE(n)/2000,z:raw.readInt16BE(n+2)/2000,yaw:raw.readInt16BE(n+4)/4000,dir:raw.readInt8(n+6)});
 Object.assign(p[0],{x:from.x,z:from.z,yaw:from.yaw});Object.assign(p.at(-1),{x:end.x,z:end.z,yaw:0});
 const q=forwardMotion044(w,p,dock);assert(Number.isFinite(q.T)&&q.minNose>0,k+'@'+i);return{r,m:BigInt('0x'+r.mask),t:q.T,i};
 });
 if(!ranked.length)continue;const first=ranked[0].t;ranked.sort((a,b)=>a.t-b.t||((a.r.ref!=null?0:1)-(b.r.ref!=null?0:1))||a.i-b.i);const kept=[];
 for(const a of ranked)if(!kept.some(b=>(b.m&a.m)===b.m))kept.push(a);
 for(const a of ranked)assert(kept.some(b=>b.t<=a.t+1e-10&&(b.m&a.m)===b.m),'uncovered '+k+'@'+a.i);
 bank[k]=kept.map(a=>a.r);before+=ranked.length;after+=kept.length;priorFirst+=first;newFirst+=kept[0].t;faster+=first-kept[0].t>.01;
}
const payload=JSON.stringify(bank);fs.writeFileSync(out,payload);console.log(JSON.stringify({keys:Object.keys(bank).length,before,after,bytesBefore:fs.statSync(src).size,bytesAfter:payload.length,firstRouteKeysFaster:faster,unobstructedFirstRouteSumBefore:priorFirst,unobstructedFirstRouteSumAfter:newFirst}));
