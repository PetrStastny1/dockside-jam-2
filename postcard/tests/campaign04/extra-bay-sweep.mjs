/** Independent supplement. Raising capacity at level start is a superset of every
 * unassisted prefix + subsequent extra-bay purchase (same slot allocation
 * until additional space is used). Tow actions are tested separately. */
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';
const prefix='evidence/campaign04/',levels=JSON.parse(fs.readFileSync(prefix+'levels-working.json')),scratch=fs.mkdtempSync(path.join(os.tmpdir(),'dockside-bay-')),source=process.argv[2]||'three-atlas.json',output=process.argv[3]||path.join(scratch,'combined-atlas.json');
if(!fs.existsSync(source))throw Error('Missing input atlas');const expanded=levels.map(l=>({...l,waitingCapacity:l.waitingCapacity+1}));
if(expanded.some(l=>l.waitingCapacity>5))throw Error('This checker expects level base capacity <=4.');
const list=path.join(scratch,'subset.json');fs.writeFileSync(list,JSON.stringify([...Array(100).fill(null),...expanded]));fs.copyFileSync(source,output);
let r=spawnSync(process.execPath,['tests/campaign04/motion-atlas.mjs','200','101','0'],{stdio:'inherit',env:{...process.env,MOTION_PARTS:'1',MOTION_FILE:output,MOTION_LEVELS:list}});if(r.status==null)throw r.error;
const report=JSON.parse(fs.readFileSync(prefix+'motion-101-200-0.json'));report.scope='All legal drive sequences on each shipped board, with one extra waiting bay available from the beginning. Does not mix additional tows into the state graph.';fs.writeFileSync(prefix+'motion-extra-bay.json',JSON.stringify(report));console.log('Coverage:',report.stats,'Failures:',report.failures.length,'combined atlas:',output);process.exitCode=r.status;
