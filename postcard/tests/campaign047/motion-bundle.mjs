// Run after the final production Vite build to validate the game file actually distributed.
import fs from 'node:fs/promises';import path from 'node:path';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {gzipSync} from 'node:zlib';
const base=process.env.QA_BASE_COMMIT||'1e959da45451447e12410a27e6fd4ab77867bd71',dist=path.resolve(process.env.QA_DIST||'../docs/postcard');
const git=(...args)=>execFileSync('git',args,{cwd:path.resolve('..'),maxBuffer:40e6});const hash=b=>createHash('sha256').update(b).digest('hex');
const oldDir='docs/postcard/assets',oldFiles=git('ls-tree','--name-only',base+':'+oldDir).toString().trim().split('\n'),newFiles=await fs.readdir(path.join(dist,'assets'));
const pick=(arr,suffix)=>{const a=arr.filter(x=>x.endsWith(suffix));if(a.length!==1)throw Error('Need exactly one '+suffix+': '+a.join(','));return a[0];};
const oldName=pick(oldFiles,'.js'),newName=pick(newFiles,'.js'),b=git('show',base+':'+oldDir+'/'+oldName),c=await fs.readFile(path.join(dist,'assets',newName));
const shader=s=>s.match(/export const QUAY_PAINT_046 = `([^`]*)`;/)[1];const os=shader(git('show',base+':postcard/quay-paint046.mjs').toString()),ns=shader(await fs.readFile('quay-paint046.mjs','utf8'));
const split=(bytes,needle)=>{const s=bytes.toString('utf8').split(needle);if(s.length!==2)throw Error('Expected exactly one occurrence of original shader');return s;};
const [ob,oa]=split(b,os),[nb,na]=split(c,ns);const css=Buffer.compare(git('show',base+':'+oldDir+'/'+pick(oldFiles,'.css')),await fs.readFile(path.join(dist,'assets',pick(newFiles,'.css'))))===0;
const stats=(file,raw)=>({file,bytes:raw.length,gzip9Bytes:gzipSync(raw,{level:9}).length,sha256:hash(raw)});
const o={base,gzipImplementation:"node:zlib level 9; "+process.versions.zlib,artShaderOccurredExactlyOnceInEachBundle:true,before:stats(oldName,b),after:stats(newName,c),exactSamePrefix:ob===nb,exactSameSuffix:oa===na,cssByteIdentical:css,prefixSHA256:{before:hash(ob),after:hash(nb)},suffixSHA256:{before:hash(oa),after:hash(na)},note:'Literal byte comparison before/after the embedded paint shader, independent of movement instrumentation. If the minifier renames variables due to altered source, this optional binary-identity check must not be reported as a pass.'};
await fs.writeFile('evidence/campaign047/motion-bundle.json',JSON.stringify(o,null,2)+'\n');console.log(JSON.stringify(o,null,2));if(!css||!o.exactSamePrefix||!o.exactSameSuffix)process.exitCode=2;
