// The one purchased overflow bay may shunt; it never waives geometry. Reference
// checked original path bytes instead of duplicating the shipped trajectory data.
import fs from 'node:fs';import {geometrySweep as visit} from './geometry-proof.mjs';import {spec,w} from './geometry-masks.mjs';import {atlasGeometry} from '../../three-paths.mjs';
const a=JSON.parse(fs.readFileSync('three-atlas.json')),cat=atlasGeometry(w).list,out={};let records=0,passed=0,wrote=0;
for(const [k,rr] of Object.entries(a)){if(!(k.startsWith('w2/')||k.endsWith('/w2')))continue;const {from,end,dest}=spec(k,0n),target={...end,yaw:0},dock=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 const good=[];
 for(const [ref,q]of rr.entries()){records++;if(q.yield?.length)continue;
  const b=Buffer.from(q.data,'base64'),n=b.length/7;let last=from,ok=true,mask=0n;
  // A displaced waiting body is replaced by its final pose for the drive,
  // but must itself stay on the quay and clear the moving car's start/end
  // plus all other stationary bodies during both legs of its yield.
  const shifts=new Map(q.yield||[]),obs=cat.map(p=>p.type==='wait'&&shifts.has(p.slot)?{...p,z:p.z+shifts.get(p.slot)}:p);
  for(const [slot,dz] of shifts){const p=cat.find(o=>o.key==='w'+slot),z={...p,z:p.z+dz};
   if(!visit(p,z,null,null)||!visit(p,z,from,null)||!visit(p,z,target,null)){mask|=p.bit;continue}
   for(const x of cat)if(x!==p&&!visit(p,z,x,null))mask|=x.bit;
  }
  for(let j=1;j<n;j++){const i=7*j,p=j===n-1?target:{x:b.readInt16BE(i)/2000,z:b.readInt16BE(i+2)/2000,yaw:b.readInt16BE(i+4)/4000};
   if(!visit(last,p,null,dock)){ok=false;break}
   for(const o of obs)if(!(mask&o.bit)&&!visit(last,p,o,dock))mask|=o.bit;
   last=p;
  }
  if(ok){passed++;if(!good.some(m=>(m.v&mask)===m.v))good.push({ref,mask:mask.toString(16),v:mask});}
 }
 if(good.length){out[k]=good.map(({v,...p})=>p);wrote+=good.length;}
}
fs.writeFileSync('three-extra-043.json',JSON.stringify(out));console.log({records,passed,wrote});
