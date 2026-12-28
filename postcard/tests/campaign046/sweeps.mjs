/** Conservative native-pixel land envelope, all forward-bank alternatives plus every parked orientation.
 * Run from postcard/; photographs/art are never used as sources of coordinates.
 * Requires Node ≥22 and project's pinned Three. */
import fs from 'node:fs';import{deflateSync}from'node:zlib';import{MeshoptDecoder}from'three/examples/jsm/libs/meshopt_decoder.module.js';import assert from'node:assert/strict';import{createHash}from'node:crypto';import * as T from 'three';
import{w,spec}from'../campaign043/geometry-masks.mjs';import{atlasGeometry}from'../../three-paths.mjs';
const DIR='evidence/campaign046',W=1080,H=1920,EDGE=w.EDGE;
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const camera=new T.PerspectiveCamera(28.0725,9/16,1,60);camera.position.set(0,15.97,12.38885);camera.rotation.x=-52.1972*Math.PI/180;camera.updateMatrixWorld();
const mat=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements;
function proj(x,z){const h=mat[3]*x+mat[11]*z+mat[15];return [W*.5*(1+(mat[0]*x+mat[8]*z+mat[12])/h),H*.5*(1-(mat[1]*x+mat[9]*z+mat[13])/h)];}
const quay=proj(0,EDGE)[1],row0=Math.floor(quay);const stride=W+1,diff=new Int32Array(stride*H),seen=new Set();let routes=0,poses=0,substeps=0,minX=1e9,maxX=-1e9,bottom=-1e9;
const file='public/scene3d/car.glb',glb=fs.readFileSync(file),g=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))),p=g.accessors[g.meshes[0].primitives[0].attributes.POSITION],scale=g.nodes[0].scale[0],si=p.max.map((v,i)=>(v-p.min[i])/32767*scale/1.903),[hx,height,hz]=[si[2]*1.27/2,si[1]*1.1,si[0]*1.06/2],R=Math.hypot(hx,hz);
// Independently decode all meshopt coordinates, not only the glTF accessor header.
const bufView=g.bufferViews[p.bufferView],ext=bufView.extensions.EXT_meshopt_compression,binStart=20+glb.readUInt32LE(12)+8,out=new Uint8Array(ext.count*ext.byteStride);await MeshoptDecoder.ready;MeshoptDecoder.decodeGltfBuffer(out,ext.count,ext.byteStride,glb.subarray(binStart+ext.byteOffset,binStart+ext.byteOffset+ext.byteLength),ext.mode,ext.filter??'NONE');
const dv=new DataView(out.buffer),mins=[Infinity,Infinity,Infinity],maxs=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.count;i++)for(let j=0;j<3;j++){const v=dv.getInt16(i*ext.byteStride+2*j,true);mins[j]=Math.min(mins[j],v);maxs[j]=Math.max(maxs[j],v);}assert.deepEqual(mins,p.min);assert.deepEqual(maxs,p.max);
const sampleError=.015,bin=.012,ab=.015; // grid center ±bin/2 and heading ±ab/2
const discretization=sampleError+Math.sqrt(2)*bin/2+R*(ab/2)+.000521;
// Absolute world-XZ AABB expansion per local axis. Banking pitch ≤.045, roll ≤.07 on flat asphalt.
// Additional footage/safety inflation: .014 rejected bump, .025 extra near ramp, including mechanical suspension.
const Hx=hx+discretization+height*.07+.014+.025,Hz=hz+discretization+height*.045+.014+.025;
function add(x,z,a,hx=Hx,hz=Hz){
 // The near-ramp pitch can exceed flat-road pitch: production clamps sin(pitch) to .4 before adding cosmetic .045 rad. Use the full upright height, independent of actual bow or animation phase, in all near-edge poses. Roll is already covered by Hx. Dry ground interaction only; a vertical crane lift occurs at a covered stationary pose, never rolls over intervening scenery.
 if(z<EDGE+1.1)hz+=height*(.45-.045);
 if(z+Math.hypot(hx,hz)<EDGE)return;const ix=Math.round(x/bin),iz=Math.round(z/bin),ia=Math.round(Math.atan2(Math.sin(a),Math.cos(a))/ab),key=ix+','+iz+','+ia;
 if(seen.has(key))return;seen.add(key);x=ix*bin;z=iz*bin;a=ia*ab;const s=Math.sin(a),c=Math.cos(a),q=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([u,v])=>proj(x+c*u+s*v,z-s*u+c*v));
 const ylo=Math.max(row0,Math.floor(Math.min(...q.map(o=>o[1])))-1),yhi=Math.min(H-1,Math.ceil(Math.max(...q.map(o=>o[1])))+1);
 if(yhi<row0)return; // each pixel SQUARE, not center (one-pixel superspace conservatism)
 for(let y=ylo;y<=yhi;y++){let l=Infinity,r=-Infinity;for(let i=0;i<4;i++){let [x0,y0]=q[i],[x1,y1]=q[(i+1)%4];if(y0>y1){[x0,x1]=[x1,x0];[y0,y1]=[y1,y0];}const lo=Math.max(y-.0001,y0),hi=Math.min(y+1.0001,y1);if(lo>hi)continue;const slope=(x1-x0)/(y1-y0||1);const aa=x0+(lo-y0)*slope,bb=x0+(hi-y0)*slope;l=Math.min(l,aa,bb);r=Math.max(r,aa,bb);}
 if(!(l<=r))continue;minX=Math.min(minX,l);maxX=Math.max(maxX,r);bottom=Math.max(bottom,y);
 let i=y*stride+Math.max(0,Math.floor(l)-1),j=y*stride+Math.min(W,Math.ceil(r)+2);if(i<j){diff[i]++;diff[j]--;}}
 poses++;
}
const selected=process.argv.includes('--selected')?new Set(JSON.parse(fs.readFileSync(DIR+'/sweeps-selections.json')).records):null,tag=selected?'-selected':'';
const bank=JSON.parse(fs.readFileSync('three-forward-atlas.json')),legacy=JSON.parse(fs.readFileSync('three-atlas.json'));
for(const [k,recs]of Object.entries(bank)){const {from,end}=spec(k,0n);
 for(const [idx,rec] of recs.entries()){if(selected&&!selected.has(k+'@'+idx))continue;const data=rec.data??legacy[k][rec.ref].data,raw=Buffer.from(data,'base64'),n=raw.length/7;let prev;
 for(let i=0;i<n;i++){let x=raw.readInt16BE(i*7)/2000,z=raw.readInt16BE(i*7+2)/2000,a=raw.readInt16BE(i*7+4)/4000;if(!i){x=from.x;z=from.z;a=from.yaw;}if(i===n-1){x=end.x;z=end.z;a=0;}
 if(prev){const [x0,z0,a0]=prev,A=Math.atan2(Math.sin(a-a0),Math.cos(a-a0)),d=Math.hypot(x-x0,z-z0)+R*Math.abs(A),m=Math.max(1,Math.ceil(d/(2*sampleError)));
 for(let j=0;j<m;j++){const f=j/m;add(x0+(x-x0)*f,z0+(z-z0)*f,a0+A*f);}substeps+=m;}prev=[x,z,a];}add(...prev);routes++;}}
for(const q of atlasGeometry(w).list){if(q.type==='grid'){for(let i=0;i<4;i++)add(q.x,q.z,i*Math.PI/2);}else if(q.type==='wait'&&q.slot<5)add(q.x,q.z,0);}
const mask=Buffer.alloc(W*H),stats=[];for(let y=0;y<H;y++){let m=0,l=W,r=-1;for(let x=0;x<W;x++){m+=diff[y*stride+x];if(m>0){mask[y*W+x]=255;l=Math.min(l,x);r=x;}}if(r>=0)stats.push({y,l,r});}
// A native lossless binary PNG, tiny enough to store rerunnable QA evidence with source.
function chunk(name,b){let nb=Buffer.from(name),head=Buffer.alloc(4),crc=0xffffffff;head.writeUInt32BE(b.length);for(const v of Buffer.concat([nb,b])){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}let c=Buffer.alloc(4);c.writeUInt32BE((~crc)>>>0);return Buffer.concat([head,nb,b,c]);}
const header=Buffer.alloc(13),scan=Buffer.alloc((W+1)*H);header.writeUInt32BE(W);header.writeUInt32BE(H,4);header[8]=8;for(let y=0;y<H;y++)mask.copy(scan,y*(W+1)+1,y*W,(y+1)*W);fs.writeFileSync(DIR+'/sweeps'+tag+'-mask.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(scan)),chunk('IEND',Buffer.alloc(0))]));
const report={routes,substeps,poses,sourceGLB:{decodedMeshoptMin:mins,decodedMeshoptMax:maxs,vertices:p.count,hx,height,hz,R},quay,discretization,Hx,Hz,minX,maxX,bottom,inFramePixels:mask.reduce((s,v)=>s+Number(v>0),0),intervalSamples:stats.filter(({y})=>y%40===0),hashes:Object.fromEntries([file,'three-forward-atlas.json','three-atlas.json','motion044.mjs'].map(k=>[k,sha(k)]))};
fs.writeFileSync(DIR+'/sweeps'+tag+'-envelope.json',JSON.stringify(report,null,2));console.log(report);
