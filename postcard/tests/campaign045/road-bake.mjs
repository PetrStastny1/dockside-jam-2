/** Build reusable shortest forward-only grid/quarter-arc routes alongside the
 * non-lattice routes. Every output is checked against the exact runtime
 * geometry. Inputs GEN_BANK masks ...; output explicit supplemental bank. */
import fs from 'node:fs';import{execFileSync}from'node:child_process';
import{spec,w}from'../campaign043/geometry-masks.mjs';import{geometryCertificate}from'../campaign043/geometry-proof.mjs';import{atlasGeometry}from'../../three-paths.mjs';
const [base,out,...files]=process.argv.slice(2),seed=JSON.parse(fs.readFileSync(base)),cat=atlasGeometry(w).list,groups={},A=Object.fromEntries(Object.entries(seed).map(([k,a])=>[k,a.map(q=>BigInt('0x'+q.mask))])),has=(k,m)=>A[k]?.some(u=>(u&m)===0n);
const covered=(k,m)=>{if(has(k,m))return true;const[f,h,d]=k.split('/');return f[0]==='g'&&d[0]==='d'&&[0,1,2,3,4].some(i=>has(f+'/'+h+'/w'+i,m)&&has('w'+i+'/0/'+d,m));}
for(const f of files){const json=JSON.parse(fs.readFileSync(f));for(const row of Array.isArray(json)?json:[json])for(const[k,vals]of Object.entries(row.needs))for(const m of vals){if(!covered(k,BigInt('0x'+m)))(groups[k]??=new Set).add(m);}}
const queries=[];for(const[k,a] of Object.entries(groups)){let nums=[...a].map(x=>BigInt('0x'+x)),v=process.env.QA_ALL?nums:nums.filter((x,i)=>!nums.some((y,j)=>j!==i&&(x&y)===x));for(const m of v)queries.push([k,m]);}
const lines=[[w.EDGE,w.STERN,w.A.x,w.B.x,w.A.z,cat.length].join(' '),...cat.map(p=>[p.x,p.z,p.yaw].join(' ')),queries.length];
for(const[i,[k,m]]of queries.entries()){const[f,h,d]=k.split('/');lines.push([i,cat.findIndex(o=>o.key===f),h,cat.findIndex(o=>o.key===d),d[0]==='w'?-1:Number(d[1]),m].join(' '));}
console.log('Lattice obligations',queries.length,Object.keys(groups).length);const linesOut=execFileSync(process.env.LATTICE||'/tmp/g45-lattice',[],{input:lines.join('\n')+'\n',maxBuffer:512*1024*1024,timeout:480000}).toString().trim().split('\n');
const bank={},failed=[];let passed=0,gap=0,unsafe=0;for(const raw of linesOut){const row=raw.split(' ').map(Number),[index,N]=row,[k,m]=queries[index];if(!N){gap++;failed.push([k,m.toString(16),'no-path']);continue;}if(bank[k]?.some(v=>(BigInt('0x'+v.mask)&m)===0n))continue;
const b=Buffer.alloc(N*7);for(let i=0;i<N;i++){const j=2+3*i;b.writeInt16BE(Math.round(row[j]*2000),7*i);b.writeInt16BE(Math.round(row[j+1]*2000),7*i+2);b.writeInt16BE(Math.round(row[j+2]*4000),7*i+4);b.writeInt8(1,7*i+6);}const data=b.toString('base64'),c=geometryCertificate(k,data);if(!c.valid||c.mask&m){unsafe++;failed.push([k,m.toString(16),'proof']);continue;}(bank[k]??=[]).push({mask:c.mask.toString(16),data});passed++;}
fs.writeFileSync(out,JSON.stringify(bank));fs.writeFileSync(out+'.miss.json',JSON.stringify(failed));console.log({passed,gap,unsafe,total:queries.length});
