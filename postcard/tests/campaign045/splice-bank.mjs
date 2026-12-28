/** Offline alternative for tightly packed assistant states. For a prescribed
 * obstructed route, splice a safe prefix and suffix of *different* previously
 * certified roads at a forward-tangent connector. Each output data payload is
 * validated again from scratch by geometryCertificate. */
import fs from'node:fs';import{spec,w}from'../campaign043/geometry-masks.mjs';import{atlasGeometry}from'../../three-paths.mjs';import{geometrySweep,geometryCertificate}from'../campaign043/geometry-proof.mjs';
const [base,list,out]=process.argv.slice(2),seed=JSON.parse(fs.readFileSync(base)),old=JSON.parse(fs.readFileSync('three-atlas.json')),ob=atlasGeometry(w).list,rows=JSON.parse(fs.readFileSync(list));
const fromsets={},tosets={},added={},failed=[];let poses=0,tries=0,found=0;const obs=(k,m)=>[...(added[k]||[]),...(seed[k]||[])].some(r=>!(BigInt('0x'+r.mask)&m));const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));const encode=(ps)=>{const b=Buffer.alloc(ps.length*7);for(let i=0;i<ps.length;i++){b.writeInt16BE(Math.round(ps[i].x*2000),7*i);b.writeInt16BE(Math.round(ps[i].z*2000),7*i+2);b.writeInt16BE(Math.round(wrap(ps[i].yaw)*4000),7*i+4);b.writeInt8(1,i*7+6);}return b.toString('base64');};
const all=[];for(const row of rows)for(const[k,vals]of Object.entries(row.needs))for(const h of vals)all.push([k,BigInt('0x'+h)]);const relevantStarts=new Set(all.map(([k])=>k.split('/').slice(0,2).join('/'))),maskCache=new Map();
for(const[k,recs]of Object.entries(seed)){const [f,y,t]=k.split('/'),fromkey=f+'/'+y;const {from,end}=spec(k,0n);
 for(const r of recs){const data=r.data??old[k][r.ref].data,raw=Buffer.from(data,'base64'),p=[];for(let i=0;i<raw.length;i+=7)p.push({x:raw.readInt16BE(i)/2000,z:raw.readInt16BE(i+2)/2000,yaw:raw.readInt16BE(i+4)/4000});
 Object.assign(p[0],{x:from.x,z:from.z,yaw:from.yaw});Object.assign(p.at(-1),{x:end.x,z:end.z,yaw:0});
 // Segment occupancy masks are invariant under the later conjunction with
 // a specific live physical arrangement. Cache duplicate shared raw edges.
 const m=[],dist=[0];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],edge=raw.toString('base64',(i-1)*7,(i+1)*7);let mask=maskCache.get(edge);if(mask==null){mask=0n;for(const o of ob){if(Math.abs(a.x-o.x)>1.8||Math.abs(a.z-o.z)>1.8)continue;if(!geometrySweep(a,b,o,null))mask|=o.bit;}maskCache.set(edge,mask);}m.push(mask);dist.push(dist.at(-1)+Math.hypot(a.x-b.x,a.z-b.z));}
 poses+=p.length;const rec={p,m,dist};if(relevantStarts.has(fromkey))(fromsets[fromkey]??=[]).push(rec);(tosets[t]??=[]).push(rec);}
}
const bucket=(x,z)=>Math.floor(x/.32)+':'+Math.floor(z/.32);console.log('Indexed',poses,maskCache.size);
function attempt(k,mask){if(obs(k,mask))return true;const[f,h,t]=k.split('/');const starts=fromsets[f+'/'+h]||[],ends=tosets[t]||[],bins=new Map(),seen=new Set();for(const r of ends){for(let j=r.p.length-1,oldDist=999;j>=0;j--){if(j<r.p.length-1&&r.m[j]&mask)break;const p=r.p[j];if(oldDist-r.dist[j]<.085)continue;oldDist=r.dist[j];
 const id=Math.round(p.x*30)+':'+Math.round(p.z*30)+':'+Math.round(wrap(p.yaw)*12);
 const b=bucket(p.x,p.z);let group=bins.get(b);if(!group){group=new Map();bins.set(b,group);}const remain=r.dist.at(-1)-r.dist[j],old=group.get(id);if(!old||old.remain>remain)group.set(id,{r,j,p,remain});}}
 const cand=[];
 for(const a of starts){for(let i=0,last=-999;i<a.p.length;i++){if(i&&a.m[i-1]&mask)break;const p=a.p[i];if(a.dist[i]-last<.08)continue;last=a.dist[i];
 const cx=Math.floor(p.x/.32),cz=Math.floor(p.z/.32);for(let x=cx-3;x<=cx+3;x++)for(let z=cz-3;z<=cz+3;z++){const bin=bins.get(x+':'+z);if(!bin)continue;for(const v of bin.values()){const q=v.p,dx=q.x-p.x,dz=q.z-p.z,ds=Math.hypot(dx,dz);if(ds<.05||ds>.78)continue;let y=Math.atan2(-dx,-dz),a0=Math.abs(wrap(y-p.yaw)),a1=Math.abs(wrap(q.yaw-y));
 if(a0>1.03||a1>1.03||Math.abs(wrap(q.yaw-p.yaw))>1.35)continue;const score=a.dist[i]+v.remain+ds+.7*(a0+a1),id=Math.round(p.x*35)+':'+Math.round(p.z*35)+':'+Math.round(y*18)+':'+Math.round(q.x*35)+':'+Math.round(q.z*35);if(seen.has(id))continue;seen.add(id);cand.push({a,i,v,ds,score});}}}}
 cand.sort((a,b)=>a.score-b.score);for(const {a,i,v,ds}of cand.slice(0,1500)){const p=a.p[i],q=v.p;let b=a.p.slice(0,i+1);const n=Math.max(8,Math.ceil(ds/.028)),c1={x:p.x-.37*ds*Math.sin(p.yaw),z:p.z-.37*ds*Math.cos(p.yaw)},c2={x:q.x+.37*ds*Math.sin(q.yaw),z:q.z+.37*ds*Math.cos(q.yaw)};
 let okay=true;const dock=t[0]==='d'?[w.A,w.B][+t[1]]:null,obst=ob.filter(x=>x.bit&mask);for(let j=1;j<=n;j++){const u=j/n,l=1-u,xyz=(v)=>l*l*l*p[v]+3*l*l*u*c1[v]+3*l*u*u*c2[v]+u*u*u*q[v],d=(v)=>l*l*(c1[v]-p[v])+2*l*u*(c2[v]-c1[v])+u*u*(q[v]-c2[v]),v0={x:xyz('x'),z:xyz('z'),yaw:Math.atan2(-d('x'),-d('z'))};
 if(!geometrySweep(b.at(-1),v0,null,dock)||obst.some(o=>!geometrySweep(b.at(-1),v0,o,dock))){okay=false;break;}b.push(v0);}if(!okay)continue;
 b=b.concat(v.r.p.slice(v.j+1));const data=encode(b),cert=geometryCertificate(k,data);tries++;if(cert.valid&&!(cert.mask&mask)){(added[k]??=[]).push({mask:cert.mask.toString(16),data});found++;return true;}}
 return false;}
for(let n=0;n<all.length;n++){const[k,m]=all[n];if(!attempt(k,m)){const [f,h,d]=k.split('/');if(d[0]!=='d'||![0,1,2,3,4].some(i=>!(m&ob.find(o=>o.key==='w'+i).bit)&&obs('w'+i+'/0/'+d,m)&&attempt(f+'/'+h+'/w'+i,m)))failed.push([k,m.toString(16)]);}if(n%25===0){console.log(n,all.length,tries,found,failed.length);fs.writeFileSync(out,JSON.stringify(added));}}
fs.writeFileSync(out,JSON.stringify(added));fs.writeFileSync(out+'.miss.json',JSON.stringify(failed));console.log({tries,found,fail:failed.length});
