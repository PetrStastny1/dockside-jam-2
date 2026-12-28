/** Full production atlas proof + all reachable campaign/assisted ground route
 * obligations; no browser FPS claims. Run from postcard/ with npm run test:forward.
 * QA_045_PROOF_OUT changes destination of new evidence files (e.g. /tmp).
 */
import assert from'node:assert/strict';import fs from'node:fs';import os from'node:os';import{resolve,join}from'node:path';import{execFileSync}from'node:child_process';
import{atlasGeometry,waitPoint,lookupForwardAtlas}from'../../three-paths.mjs';import{spec,w}from'../campaign043/geometry-masks.mjs';import{createHash}from'node:crypto';
const dir=resolve(process.env.QA_045_PROOF_OUT||'evidence/campaign050/forward');fs.mkdirSync(dir,{recursive:true});
const run=(path,args=[],env={})=>execFileSync(process.execPath,[path,...args],{stdio:['ignore','pipe','inherit'],maxBuffer:24e6,env:{...process.env,...env}}).toString();
console.log(run('tests/campaign043/geometry-regressions.mjs'));console.log(run('tests/campaign044/motion-bank.mjs',[],{QA_MOTION_REPORT:join(dir,'motion-bank.json')}));
const cat=atlasGeometry(w).list,bank=JSON.parse(fs.readFileSync('three-forward-atlas.json')),b=Object.fromEntries(Object.entries(bank).map(([k,a])=>[k,a.map(q=>BigInt('0x'+q.mask))])),has=(k,m)=>b[k]?.some(u=>(u&m)===0n);
const universal=[];for(let i=0;i<5;i++)for(let d=0;d<2;d++)for(let s=0;s<4;s++){const k='w'+i+'/0/d'+d+s;
 const m=cat.filter(o=>o.type==='grid'||(o.type==='wait'&&o.slot<5&&o.slot!==i)||(o.type==='boat'&&o.dock===d&&o.slot<s)).reduce((acc,o)=>acc|o.bit,0n);
 const {from,dest,obstacles:o}=spec(k,m),q=lookupForwardAtlas(w,from,dest,o);
 assert.ok(q&&q.traffic044&&q.minNose>0,'universal standing start '+k);universal.push({route:k,duration:q.duration,minNose:q.minNose});}
const audit={universal,rows:[],failures:[],joined:0,regular:0,uniqueObligations:0,reachableStates:0,legalEdges:0,craneOptions:0,bayOptions:0,hashes:{}};
for(const name of ['three-forward-atlas.json','three-paths.mjs','waiting-slots.mjs','rework-core.mjs','rework-levels.mjs','daily-levels.mjs','photo-scene.mjs'])audit.hashes[name]=createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const tmp=fs.mkdtempSync(join(os.tmpdir(),'dj045-proof-')),pre=join(tmp,'states');run('tests/campaign045/aid-masks.mjs',['1','100',pre]);run('tests/campaign045/aid-masks.mjs',['1','60',pre],{QA_DAILY:'1'});
// The 100 campaign levels, then the 60 daily puzzles (numbers 201–260).
for(const n of [...Array(100).keys()].map(i=>i+1).concat([...Array(60).keys()].map(i=>i+201))){const {states,moves,bays,cranes,invalid,needs}=JSON.parse(fs.readFileSync(pre+'-'+n+'.json'));let checked=0,direct=0,joined=0,missing=0;
 for(const[k,vals]of Object.entries(needs))for(const mstr of vals){const m=BigInt('0x'+mstr);checked++;if(has(k,m)){direct++;continue;}
 const [f,h,d]=k.split('/');if(f[0]==='g'&&d[0]==='d'&&[0,1,2,3,4].some(i=>!(m&cat.find(o=>o.key==='w'+i).bit)&&has(f+'/'+h+'/w'+i,m)&&has('w'+i+'/0/'+d,m))){
 const g=spec(k,m),q=lookupForwardAtlas(w,g.from,g.dest,g.obstacles);if(q&&q.traffic044&&q.minNose>0){joined++;continue;}}
 if(audit.failures.length<50)audit.failures.push({n,k,m:mstr});missing++;}
 audit.rows.push({n,states,moves,bays,cranes,invalid,checked,direct,joined,missing});
 audit.joined+=joined;audit.regular+=direct;audit.uniqueObligations+=checked;audit.legalEdges+=moves;audit.reachableStates+=states;audit.craneOptions+=cranes;audit.bayOptions+=bays;}
audit.pass=!audit.rows.some(r=>r.invalid||r.missing);fs.writeFileSync(join(dir,'route-coverage.json'),JSON.stringify(audit,null,2));console.log(JSON.stringify({...audit,universal:universal.length,rows:undefined,failures:audit.failures.slice(0,8)}));assert.ok(audit.pass,'Some permitted routes are not covered: see route-coverage.json');
