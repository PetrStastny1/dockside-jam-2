/** Install/check policies for the four hand-laid teaching boards; general
 * road geometry, timing bank and physical movement code remain untouched. */
import fs from 'node:fs';import assert from 'node:assert/strict';import {levels} from '../../rework-levels.mjs';import {certify} from '../campaign050/certify.mjs';
const src=new URL('../../',import.meta.url),file=k=>new URL(k,src),read=k=>JSON.parse(fs.readFileSync(file(k)));
const configs=['open-bays060.json','waiting-allocator045.json','three-tow-043.json'];const [open,wait,helpers]=configs.map(read);const check=process.argv.includes('--check'),out=[];
for(const l of levels.filter(l=>l.demoRule||l.newQuay)){
 let best;for(const fitting of l.waitingCapacity===1?[[1],[3],[0],[4]]:[[1,3],[0,4],[1,4],[0,3]]){const spare=2,x=certify(l,{open:fitting,spare});if(x.ok&&!x.over&&(!best||x.denied<best.x.denied)){best={fitting,spare,x};if(!x.denied)break}}
 assert(best,l.id+' needs an uncertified road');const {fitting,spare,x}=best;const spec=fitting.join('')+'+'+spare,deny={deny:true,keys:x.deny};
 if(check){assert.equal(open[l.id],spec);assert.deepEqual(wait[l.id],x.overrides);assert.deepEqual(helpers[l.id],deny)}else {open[l.id]=spec;wait[l.id]=x.overrides;helpers[l.id]=deny}
 out.push({level:l.number,open:fitting,spare,states:x.states,edges:x.edges,cranes:x.tows,additionalBays:x.bays,geometricallyUnavailableAssistOptions:x.denied,missingPermittedDrives:0});
}
if(!check){for(const [i,t] of [open,wait,helpers].entries())fs.writeFileSync(file(configs[i]),i===0?JSON.stringify(t).replace(/","/g,'",\n"')+'\n':JSON.stringify(t));fs.writeFileSync(file('evidence/nova-pravidla/lessons-traffic.json'),JSON.stringify(out,null,1)+'\n')}
console.log(out);
