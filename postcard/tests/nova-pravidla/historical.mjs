/** The 0.4.x–0.7.x reports assert historical board data and a byte-exact
 * 0.4.4 core. Keep these tests runnable against the pinned 0.8.1 source
 * snapshot; don't rewrite their old evidence or claim they cover new rules.
 * Live new-rule, geometry and migration checks run separately in npm test. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const base=process.cwd(), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'dockside-081-'));
try{
 fs.cpSync(base,tmp,{recursive:true,filter:f=>!['node_modules','dist','dist-review','.git','nova-pravidla'].includes(path.basename(f))&&!path.basename(f).startsWith('.tmp-')});
 fs.symlinkSync(path.join(base,'node_modules'),path.join(tmp,'node_modules'),'dir');
 for(const f of fs.readdirSync('tests/fixtures/v0.8.1'))if(f!=='scripts.json')fs.copyFileSync(path.join(base,'tests/fixtures/v0.8.1',f),path.join(tmp,f));
 const historical=JSON.parse(fs.readFileSync(path.join(base,'tests/fixtures/v0.8.1','scripts.json'),'utf8')).test;
 console.log('Historical 0.8.1 snapshot — original suite, original fixtures');
 const p=spawnSync(historical,{shell:true,cwd:tmp,stdio:'inherit',env:process.env});
 if(p.status!==0)process.exitCode=p.status??1;
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
