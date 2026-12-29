/** Regression: a tide deadline can leave the quay blocked even after buying
 * a waiting bay; an available crane may restore play. The ordinary route
 * certificate must cover every subsequent legal drive, not merely the
 * states reached by either helper in isolation. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import os from 'node:os';
import {atlasGeometry,lookupForwardAtlas} from '../../three-paths.mjs';
import {spec,w} from '../campaign043/geometry-masks.mjs';

const tmp=fs.mkdtempSync(join(os.tmpdir(),'nova-61-certificate-')), out=join(tmp,'states');
execFileSync(process.execPath,['tests/campaign045/aid-masks.mjs','61','61',out],{stdio:['ignore','pipe','inherit']});
const graph=JSON.parse(fs.readFileSync(out+'-61.json')), bank=JSON.parse(fs.readFileSync('three-forward-atlas.json'));
const parts=atlasGeometry(w).list, masks=Object.fromEntries(Object.entries(bank).map(([k,a])=>[k,a.map(q=>BigInt('0x'+q.mask))])),has=(k,m)=>masks[k]?.some(u=>(u&m)===0n);
const report={level:61,states:graph.states,moves:graph.moves,bays:graph.bays,cranes:graph.cranes,invalid:graph.invalid,obligations:0,direct:0,joined:0,missing:[]};
for(const [k,vals] of Object.entries(graph.needs))for(const mstr of vals){const m=BigInt('0x'+mstr);report.obligations++;
 if(has(k,m)){report.direct++;continue}
 const [f,h,d]=k.split('/');
 if(f[0]==='g'&&d[0]==='d'&&[0,1,2,3,4].some(i=>!(m&parts.find(o=>o.key==='w'+i).bit)&&has(f+'/'+h+'/w'+i,m)&&has('w'+i+'/0/'+d,m))){
 const g=spec(k,m),q=lookupForwardAtlas(w,g.from,g.dest,g.obstacles);if(q&&q.traffic044&&q.minNose>0){report.joined++;continue}}
 report.missing.push({key:k,mask:mstr});
}
fs.writeFileSync(resolve(process.env.QA_61_PROOF_OUT??'/tmp/nova-aid-closure61.json'),JSON.stringify(report,null,2)+'\n');
console.log(report);assert.equal(report.invalid,0);assert.equal(report.missing.length,0);
