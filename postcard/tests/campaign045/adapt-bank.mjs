/** Migration seed for offline geometry certification, never used at runtime.
 * Refit old path samples to the in-bay 0.4.5 stops. Certify *every* new
 * obstruction mask against continuous swept OBBs, ramps and deck support.
 * Usage from postcard/: node tests/campaign045/adapt-bank.mjs OLD_BANK NEW_BANK
 */
import fs from 'node:fs';import{execFileSync}from'node:child_process';
import{spec,w}from'../campaign043/geometry-masks.mjs';import{geometryCertificate}from'../campaign043/geometry-proof.mjs';
import{atlasGeometry}from'../../three-paths.mjs';
const [src,dest]=process.argv.slice(2);if(!src||!dest||src===dest)throw Error('Use distinct input/output banks');
const bank=JSON.parse(fs.readFileSync(src)),old=JSON.parse(fs.readFileSync('three-atlas.json'));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));const decode=s=>{const b=Buffer.from(s,'base64');return Array.from({length:b.length/7},(_,i)=>({x:b.readInt16BE(i*7)/2000,z:b.readInt16BE(i*7+2)/2000,yaw:b.readInt16BE(i*7+4)/4000,dir:b.readInt8(i*7+6)}));};
const encode=a=>{const b=Buffer.alloc(7*a.length);a.forEach((p,i)=>{b.writeInt16BE(Math.round(p.x*2000),7*i);b.writeInt16BE(Math.round(p.z*2000),7*i+2);b.writeInt16BE(Math.round(wrap(p.yaw)*4000),7*i+4);b.writeInt8(p.dir,7*i+6)});return b.toString('base64')};
const clamp=n=>Math.min(1,Math.max(0,n)),smooth=n=>(n=clamp(n),n*n*(3-2*n));
const input=Object.fromEntries(Object.entries(bank).map(([k,arr])=>[k,arr.map(r=>r.ref!=null?{...old[k][r.ref],ref:r.ref}:r)]));
for(const [k,rows]of Object.entries(old)){const seen=new Set((input[k]??=[]).map(x=>x.data));for(const q of rows){if(seen.has(q.data)||q.yield?.length)continue;const b=Buffer.from(q.data,'base64');let ok=true;for(let i=13;i<b.length;i+=7)if(b.readInt8(i)!==1){ok=false;break;}if(!ok)continue;input[k].push({...q,ref:rows.indexOf(q)});}}
let records=0,passed=0,waitTracks=0;const out={};const add=(k,item)=>{const a=out[k]??=[];if(a.some(p=>p.data===item.data&&p.ref===item.ref))return;a.push(item);};
for(const[k,arr]of Object.entries(input)){for(const orig of arr){if(orig.yield?.length)continue;records++;const ps=decode(orig.data);const {from,end}=spec(k,0n);
 const startWait=from.type==='wait',endWait=end.type==='wait';let data=orig.data;
 if(startWait||endWait){const d=[0];for(let i=1;i<ps.length;i++)d.push(d.at(-1)+Math.hypot(ps[i].x-ps[i-1].x,ps[i].z-ps[i-1].z));
 const a=startWait?from.z-ps[0].z:0,z=endWait?end.z-ps.at(-1).z:0,dx=startWait?from.x-ps[0].x:0,ex=endWait?end.x-ps.at(-1).x:0;const L=d.at(-1);
 const orig=ps.map(p=>({...p}));
 for(let i=0;i<ps.length;i++){const u=smooth(1-d[i]/Math.min(1.25,L/2)),v=smooth(1-(L-d[i])/Math.min(1.25,L/2));ps[i].z+=a*u+z*v;ps[i].x+=dx*u+ex*v;}
 // Rotate the chassis with the warped tangent, preserving prior slip relative
 // to its centre-line and keeping the origin/destination headings unchanged.
 const hd=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
 for(let i=1;i<ps.length-1;i++){const correction=wrap(hd(ps[i-1],ps[i+1])-hd(orig[i-1],orig[i+1]));ps[i].yaw=wrap(ps[i].yaw+correction);}
 
 data=encode(ps);}
 const cert=geometryCertificate(k,data);if(!cert.valid)continue;passed++;
 add(k,{mask:cert.mask.toString(16),...(data===orig.data&&orig.ref!=null?{ref:orig.ref}:{data})});
}}
function synth(k,effort,xs,tail=0){const {from,end,dest}=spec(k,0n),d=dest.dock,dock=[w.A,w.B][d],m=xs.reduce((a,x)=>a|x.bit,0n);
 const args=[from.x,from.z,from.yaw,end.x,end.z+tail,0,1,1,dock.x,dock.z,w.STERN,w.EDGE,xs.length,effort,...xs.flatMap(p=>[p.x,p.z,p.yaw])];
 const raw=execFileSync(process.env.SOLVER||'/tmp/g45',[],{input:args.join(' ')+'\n',timeout:30000}).toString().trim().split(/\s+/).map(Number);
 if(!raw[0])return false;const ps=Array.from({length:raw[0]},(_,i)=>({x:raw[3*i+1],z:raw[3*i+2],yaw:raw[3*i+3],dir:1}));if(tail)ps.push({x:end.x,z:end.z,yaw:0,dir:1});const data=encode(ps),c=geometryCertificate(k,data);if(!c.valid||c.mask&m)return false;
 add(k,{mask:c.mask.toString(16),data});return true;
}
const fail=[];
for(let i=0;i<5;i++)for(let d=0;d<2;d++)for(let seat=0;seat<4;seat++){
 const k='w'+i+'/0/d'+d+seat;
 const all=atlasGeometry(w).list.filter(o=>o.type==='grid'||(o.type==='wait'&&o.slot<5&&o.slot!==i)||(o.type==='boat'&&o.dock===d&&o.slot<seat));
 let ok=false;for(let attempt=0;attempt<5&&!ok;attempt++)try{
 // Alter obstacle weights via repeated distal/parking poses without altering
 // the certified mask. Makes search try independent equal-cost corridors.
 const obs=attempt===0?all:attempt===1?[...all].reverse():attempt===2?[...all,...all.filter(o=>o.type==='wait')]:attempt===3?all.filter(o=>o.key[0]!=='g'||o.yaw===0):all.filter(o=>o.type!=='grid');
 if(synth(k,attempt<3?0:1,obs)){const m=all.reduce((a,x)=>a|x.bit,0n);ok=out[k].some(p=>(BigInt('0x'+p.mask)&m)===0n);}
 }catch{}
 if(!ok)for(const tail of [.10,.18,.27,.39,.50,.65,.82,1,1.4,1.75,2.1])try{if(synth(k,0,all,tail)){ok=true;break}}catch{}
 if(ok)waitTracks++;else fail.push(k);
}
fs.writeFileSync(dest,JSON.stringify(out));console.log({records,passed,waitTracks,fail,recordsOut:Object.values(out).flat().length,keys:Object.keys(out).length});
