// Run inside postcard/ in a checkout with the published 0.4.6 commit present.
// This compares the working tree including untracked production inputs, not merely a git diff.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as eq} from 'node:util';
const base=process.env.QA_BASE_COMMIT||'1e959da45451447e12410a27e6fd4ab77867bd71';
const root=process.cwd(), gitroot=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
const git=(...args)=>execFileSync('git',args,{cwd:gitroot,maxBuffer:40e6});
const hash=b=>createHash('sha256').update(b).digest('hex');
async function images(dir){const out=[]; for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await images(p));else out.push(path.relative(root,p));}return out;}
const productionPath=p=>p.startsWith('public/')||(!p.includes('/')&&!p.endsWith('.md')&&!p.startsWith('.'));
const old=git('ls-tree','-r','--name-only',base,'--','postcard/').toString('utf8').trim().split('\n').map(s=>s.slice('postcard/'.length)).filter(productionPath);
const now=[...(await fs.readdir(root,{withFileTypes:true})).filter(e=>e.isFile()&&productionPath(e.name)).map(e=>e.name),...await images(path.join(root,'public'))];
const files=[],violations=[];for(const p of [...new Set([...old,...now])].sort()){
  const a=old.includes(p)?git('show',base+':postcard/'+p):null,b=now.includes(p)?await fs.readFile(path.join(root,p)):null;
  const item={file:p,beforeSHA256:a&&hash(a),afterSHA256:b&&hash(b),status:'identical'};
  if(!a||!b)item.status='unexpected production input added/deleted';
  else if(!a.equals(b)){
    const A=a.toString(), B=b.toString();
    if(p==='quay-paint046.mjs'){
      // Permit ONLY an inert GLSL template and explanatory comments above it. The entire JS footer including the P markings must be untouched.
      const split=s=>s.match(/^((?:(?:\s*\/\/[^\n]*\n)|\s)*)export const QUAY_PAINT_046 = `([^`]*)`;([\s\S]*)$/);
      const x=split(A),y=split(B);if(x&&y&&!y[2].includes('${')&&x[3]===y[3]){item.status='paint-only';item.unchangedJsFooterSHA256=hash(y[3]);}else item.status='unexpected paint asset structure or P marking change';
    }else if(p==='package.json'||p==='package-lock.json'){
      const normalize=s=>{const d=JSON.parse(s);if(d.version==='0.4.7')d.version='0.4.6';if(d.packages?.['']?.version==='0.4.7')d.packages[''].version='0.4.6';return d;};
      item.status=eq(normalize(A),normalize(B))?'release-version-only':'unexpected package or dependency change';
    }else item.status='unexpected source or asset change';
  }
  files.push(item);if(item.status.startsWith('unexpected'))violations.push(item.file+': '+item.status);
}
const harness='tests/campaign046/bench-taps.mjs', referenceHarness=hash(git('show',base+':postcard/'+harness)),actualHarness=hash(await fs.readFile(harness));if(actualHarness!==referenceHarness)violations.push('test harness differs from frozen 0.4.6');
const output={baseline:base,harness:{file:harness,baselineSHA256:referenceHarness,currentSHA256:actualHarness},purpose:'Compare top-level postcard runtime JS/JSON/CSS/HTML/config/dependency files and all public assets against the exact published 0.4.6 commit. Report templates, tests, evidence and generated output not part of this source audit.',counts:Object.fromEntries([...new Set(files.map(x=>x.status))].map(k=>[k,files.filter(x=>x.status===k).length])),violations,pass:!violations.length,files};
await fs.mkdir('evidence/campaign047',{recursive:true});await fs.writeFile('evidence/campaign047/motion-source-scope.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({total:files.length,counts:output.counts,violations},null,2));if(violations.length)process.exitCode=2;
