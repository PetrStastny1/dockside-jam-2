/** Offline forward atlas builder/checker. Run from postcard. Compiler:
 * c++ -std=c++17 -O3 tests/campaign043/geometry-solve.cpp -o /tmp/dockside043-solve
 * node tests/campaign043/geometry-masks.mjs /tmp/dockside043-masks.json
 * node tests/campaign043/geometry-build.mjs /tmp/dockside043-masks.json three-forward-atlas.json
 * VERIFY=1 repeats continuous OBB/shore and signed-displacement checks without a compiler.
 */
import fs from 'node:fs';import {execFile} from 'node:child_process';import {spec,w} from '../campaign043/geometry-masks.mjs';import {geometryCertificate as cert} from '../campaign043/geometry-proof.mjs';
const [input,out='three-forward-atlas.json']=process.argv.slice(2),legacy=JSON.parse(fs.readFileSync('three-atlas.json')),atl=fs.existsSync(out)?JSON.parse(fs.readFileSync(out)):{};
const rows=JSON.parse(fs.readFileSync(input)),groups={},fail=[],stats={masks:0,cached:0,old:0,made:0,gaps:0};let ticks=0;
for(const r of rows)for(const[k,values] of Object.entries(r.needs)){let g=groups[k]??=new Map;for(const m of values)g.set(m,new Set([...(g.get(m)||[]),r.level]));}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));const bits=n=>{let k=0;for(;n;n&=n-1n)k++;return k};
function inspect(k,data){let raw=Buffer.from(data,'base64'),min=1,sum=0;
 const {from,end}=spec(k,0n);let a=from;
 for(let i=7;i<raw.length;i+=7){if(raw.readInt8(i+6)!==1)return null;let b=i+7===raw.length?{...end,yaw:0}:{x:raw.readInt16BE(i)/2000,z:raw.readInt16BE(i+2)/2000,yaw:raw.readInt16BE(i+4)/4000};
  const dx=b.x-a.x,dz=b.z-a.z,ds=Math.hypot(dx,dz),da=wrap(b.yaw-a.yaw);
  if(ds<.00005){if(Math.abs(da)>.004)return null;}else{const h=Math.atan2(-dx,-dz);const err=Math.max(Math.abs(wrap(h-a.yaw)),Math.abs(wrap(h-b.yaw)));if(err>Math.PI*.499||Math.abs(da)>.9)return null;min=Math.min(min,Math.cos(err));sum+=ds;}a=b;
 }return {min,sum};
}
function unpack(k,r){return r.ref!=null?legacy[k][r.ref]:r;}
const covers=(x,m)=>(BigInt('0x'+x.mask)&m)===0n;
const save=()=>{fs.writeFileSync(out+'.tmp',JSON.stringify(Object.fromEntries(Object.keys(atl).sort().map(k=>[k,atl[k]]))));fs.renameSync(out+'.tmp',out);};
async function synth(k,m,effort){
 const {from,dest,obstacles:o,end}=spec(k,m),dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 const args=[from.x,from.z,from.yaw,end.x,end.z,0,+(from.type==='wait'),+!!dock,dock?.x||0,dock?.z||0,w.STERN,w.EDGE,o.length,effort,...o.flatMap(p=>[p.x,p.z,p.yaw])];
 const raw=await new Promise((ok,fail)=>{const p=execFile(process.env.SOLVER||'/tmp/dockside043-solve',{timeout:+(process.env.TIMEOUT||16000),maxBuffer:2**21},(err,stdout)=>{if(err)ok('0');else ok(stdout)});p.stdin.end(args.join(' ')+'\n');});
 const a=raw.trim().split(/\s+/).map(Number);if(!a[0])return null;const b=Buffer.alloc(7*a[0]);
 for(let i=0;i<a[0];i++){b.writeInt16BE(Math.round(a[3*i+1]*2000),i*7);b.writeInt16BE(Math.round(a[3*i+2]*2000),i*7+2);b.writeInt16BE(Math.round(wrap(a[3*i+3])*4000),i*7+4);b.writeInt8(1,i*7+6);}
 let data=b.toString('base64');if(!inspect(k,data))return null;let proof=cert(k,data);if(!proof.valid||proof.mask&m)return null;
 return {data,mask:proof.mask.toString(16)};
}
if(process.env.VERIFY)for(const k of Object.keys(atl))groups[k]??=new Map;
const priority=k=> k[0]==='w' ? 0 : k.split('/')[2][0]==='w'?1:2; const keys=Object.keys(groups).sort((a,b)=>priority(a)-priority(b)||a.localeCompare(b));
let totalFramePoints=0,minForward=1;
async function run(k){
 let items=groups[k],list=atl[k]??=[],legacyRefs=new Set(list.map(r=>r.ref)),olds=(legacy[k]||[]).map((q,i)=>({...q,ref:i})).filter(q=>!q.yield&&!legacyRefs.has(q.ref)&&inspect(k,q.data)).flatMap(q=>{const c=cert(k,q.data);return c.valid?[{ref:q.ref,mask:c.mask.toString(16)}]:[]});
 let req=[...items.keys()].map(x=>BigInt('0x'+x)).sort((a,b)=>bits(b)-bits(a));
 for(const m of req){stats.masks++;if(list.some(q=>covers(q,m))){stats.cached++;continue}
  if(!process.env.VERIFY){
   // Join a grid approach to a certified forward-only waiting-to-berth track.
   // Waiting at the seam is unnecessary: both tangents point up the same bay.
   const [start,yaw,target]=k.split('/');
   if(start[0]==='g'&&target[0]==='d'){let joined=null;for(const slot of target[1]==='0'?[0,1,2,3,4]:[3,4,2,1,0]){
    const akey=[start,yaw,'w'+slot].join('/'),bkey='w'+slot+'/0/'+target;
    const ar=atl[akey]?.find(r=>covers(r,m)),br=atl[bkey]?.find(r=>covers(r,m));if(!ar||!br)continue;
    const a=Buffer.from(unpack(akey,ar).data,'base64'),b=Buffer.from(unpack(bkey,br).data,'base64');
    const data=Buffer.concat([a,b.subarray(7)]).toString('base64'),c=cert(k,data);
    if(c.valid&&!(c.mask&m)){joined={data,mask:c.mask.toString(16)};break;}}
    if(joined){list.push(joined);stats.made++;continue;}}
   const match=olds.find(q=>covers(q,m));if(match){list.push({ref:match.ref,mask:match.mask});stats.old++;continue}
   for(let effort=0;effort<=+(process.env.EFFORT||'0');effort++){const r=await synth(k,m,effort);if(r){list.push(r);stats.made++;if(stats.made%25===0){save();console.log('made',stats.made,k,'fail',fail.length)}break;}}
  }if(!list.some(q=>covers(q,m))){stats.gaps++;fail.push({key:k,mask:m.toString(16),levels:[...items.get(m.toString(16))]});}
 }
 if(!list.length)delete atl[k];
 if(process.env.VERIFY){for(const r of list){let q=unpack(k,r);const geom=inspect(k,q.data),proof=cert(k,q.data);totalFramePoints+=Buffer.from(q.data,'base64').length/7;if(q.yield||!geom||!proof.valid||(proof.mask&~BigInt('0x'+r.mask)))throw Error('uncertified '+k);minForward=Math.min(minForward,geom.min);}}
}
let at=0;await Promise.all(Array.from({length:Math.min(+(process.env.WORKERS||6),keys.length)},async()=>{while(at<keys.length){let k=keys[at++];await run(k);ticks++;if(ticks%40===0){if(!process.env.VERIFY)save();console.log(ticks,'/',keys.length,stats)}}}));if(!process.env.VERIFY)save();
const summary={description:'All attainable geometry masks, adaptive continuous swept OBB + ramp-margin checks on exact runtime endpoint poses and all quantised playback segments, covering the pier, clipped ramp, full-width deck and cabin limit. Signed displacement is positive along both endpoint headings and the intermediate shortest arc of yaw; hence no backwards motion even between sampled frames.',stats,keys:keys.length,totalFramePoints,minForward,levels:rows.map(({needs,...r})=>r),fail};fs.writeFileSync(process.env.QA_043_GEOMETRY||'/tmp/dockside043-geometry-report.json',JSON.stringify(summary,null,2));console.log(JSON.stringify({...summary,fail:fail.slice(0,5),levels:undefined}));if(fail.length||rows.some(r=>r.invalid>0))process.exitCode=2;
