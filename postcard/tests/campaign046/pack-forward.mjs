/** Offline, lossless transcode of the ordered 0.4.5 certified forward-only bank.
 * Never fits, drops, sorts, simplifies or requantizes a route. Existing int16
 * ordinates are integers throughout. Any future non-forward / yield data fails
 * the build instead of silently changing its meaning. */
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url);
export function pack(source,legacy){
 const out={};
 for(const [key,recs] of Object.entries(source)){
  out[key]=recs.map(rec=>{
   const resolved=rec.ref==null?rec:legacy[key][rec.ref];
   assert.ok(!rec.yield&&!resolved.yield&&Object.keys(rec).every(k=>['data','mask','ref'].includes(k)),key);
   const b=Buffer.from(resolved.data,'base64'),v=[0,0,0],d=[0,0,0],out=[];
   assert.equal(b.length%7,0); assert.ok(b.length>=14);
   for(let p=0;p<b.length;p+=7){
    assert.equal(b.readInt8(p+6),1,'Reverse record '+key);
    for(let i=0;i<3;i++){
     const x=b.readInt16BE(p+2*i),u=x-v[i],n=u-d[i]; v[i]=x;d[i]=u;
     let z=n>=0?2*n:-2*n-1;
     while(z>=128){out.push((z&127)|128);z>>>=7;}out.push(z);
    }
   }
   return [rec.mask,Buffer.from(out).toString('base64')];
  });
 }
 return out;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const src=name=>JSON.parse(fs.readFileSync(new URL(name,root),'utf8'));
 const packed=JSON.stringify(pack(src('three-forward-atlas.json'),src('three-atlas.json')));
 const dst=fileURLToPath(new URL('forward-bank046.json',root));
 if(process.argv.includes('--check'))assert.equal(packed,fs.readFileSync(dst,'utf8'),'Stale forward bank: rerun pack-forward.mjs');
 else fs.writeFileSync(dst,packed);
 console.log('Forward-only bank:',Buffer.byteLength(packed),'bytes');
}
