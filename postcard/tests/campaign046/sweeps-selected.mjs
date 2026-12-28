/** Enumerate the FIRST compatible production record under every supported legal-obstacle mask.
 * Run aid-masks first: node tests/campaign045/aid-masks.mjs 1 100 /tmp/dj046-sw/a
 */
import fs from 'node:fs';import * as T from 'three';import{atlasGeometry}from'../../three-paths.mjs';import{w,spec}from'../campaign043/geometry-masks.mjs';import{forwardMotion044}from'../../motion044.mjs';import assert from'node:assert/strict';
const bank=JSON.parse(fs.readFileSync('three-forward-atlas.json')),legacy=JSON.parse(fs.readFileSync('three-atlas.json')),cat=atlasGeometry(w).list;
const masks=Object.fromEntries(Object.entries(bank).map(([k,a])=>[k,a.map(q=>BigInt('0x'+q.mask))])),sel=(k,m)=>masks[k]?.findIndex(b=>(b&m)===0n)??-1,checkedJoins=new Map();
function read(k,j){const rec=bank[k][j],b=Buffer.from(rec.data??legacy[k][rec.ref].data,'base64'),{from,end}=spec(k,0n),p=Array.from({length:b.length/7},(_,i)=>({x:b.readInt16BE(i*7)/2000,z:b.readInt16BE(i*7+2)/2000,yaw:b.readInt16BE(i*7+4)/4000,dir:b.readInt8(i*7+6)}));Object.assign(p[0],{x:from.x,z:from.z,yaw:from.yaw});Object.assign(p.at(-1),{x:end.x,z:end.z,yaw:0});return p;}
const prefix=process.argv[2]||'/tmp/dj046-sw/a',byLevel=[],all=new Set(),memo=new Map();
let joined=0,direct=0;
function choose(k,m){let j=sel(k,m);if(j>=0)return [k+'@'+j];
const[f,h,d]=k.split('/');assert(f[0]==='g'&&d[0]==='d');const {from,dest}=spec(k,0n),dock=[w.A,w.B][dest.dock],cs=[];
for(let i=0;i<5;i++){const o=cat.find(v=>v.key==='w'+i);if(o.bit&m)continue;const a=f+'/'+h+'/w'+i,b='w'+i+'/0/'+d,ja=sel(a,m),jb=sel(b,m);if(ja>=0&&jb>=0)cs.push({a,b,ja,jb,d:Math.hypot(o.x-from.x,o.z-from.z)+Math.hypot(o.x-dock.x,o.z-dock.z)});}
for(const c of cs.sort((a,b)=>a.d-b.d)){const aa=c.a+'@'+c.ja,bb=c.b+'@'+c.jb,id=aa+';'+bb;if(!checkedJoins.has(id)){const pts=read(c.a,c.ja).concat(read(c.b,c.jb).slice(1)),q=forwardMotion044(w,pts,dock);checkedJoins.set(id,q.minNose>0);}if(checkedJoins.get(id))return [aa,bb];}throw Error(k+' '+m.toString(16));}
for(let n=1;n<=100;n++){let row=JSON.parse(fs.readFileSync(prefix+'-'+n+'.json')),set=new Set(),d=0,j=0;
for(const[k,vals]of Object.entries(row.needs))for(const mstr of vals){const key=k+';'+mstr;if(!memo.has(key))memo.set(key,choose(k,BigInt('0x'+mstr)));const sel=memo.get(key);if(sel.length===1){d++;direct++;}else {j++;joined++;}for(const tag of sel){set.add(tag);all.add(tag);}}
assert.equal(row.invalid,0);byLevel.push({n,states:row.states,moves:row.moves,bays:row.bays,cranes:row.cranes,direct:d,joined:j,records:set.size});}
const camera=new T.PerspectiveCamera(28.0725,9/16,1,60);camera.position.set(0,15.97,12.38885);camera.rotation.x=-52.1972*Math.PI/180;camera.updateMatrixWorld();let offscreenCenterRecords=0,furthestHorizontalCenter=null;const examples=[];
for(const id of all){const [k,j]=id.split('@');let n=0;for(const [i,p]of read(k,+j).entries()){if(p.z<w.EDGE)continue;const uv=new T.Vector3(p.x,0,p.z).project(camera),x=(1+uv.x)*540,y=(1-uv.y)*960,over=Math.max(-x,x-1080);if(over>0){n++;const v={record:id,i,x,y,worldX:p.x,worldZ:p.z};if(!furthestHorizontalCenter||over>furthestHorizontalCenter.over)furthestHorizontalCenter={...v,over};if(examples.length<5&&n===1)examples.push(v);}}offscreenCenterRecords+=Number(n>0);}
fs.writeFileSync('evidence/campaign046/sweeps-selections.json',JSON.stringify({offscreenCenterRecords,furthestHorizontalCenter,examples,records:[...all].sort(),byLevel,direct,joined,uniqueGeometryCombinations:checkedJoins.size},null,2));console.log({records:all.size,direct,joined,byLevel:byLevel.length,combos:checkedJoins.size});
