/* Validate the static, published-preview candidate, without opening a network.
 * Build paths relative to root HTML for project Pages/subpath and iframe. */
import fs from 'node:fs/promises';
import {resolve,dirname,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]||'dist');
async function walk(dir){
 let result=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){
   const f=join(dir,e.name);if(e.isDirectory())result.push(...await walk(f));else if(e.isFile())result.push(f);else throw Error('Unsupported built resource '+f);
 }return result;
}
const entries=await walk(dir),html=await fs.readFile(join(dir,'index.html'),'utf8'),manifest={edition:process.argv[3]||'preview',files:{}};
assert(entries.length>=2,'No local bundled source');
for(const k of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)){
 const u=k[1];if(u.startsWith('#')||u.startsWith('data:'))continue;assert(!/^(?:\/|\w+:)/.test(u),'Nonrelative URL '+u);assert((await fs.stat(resolve(dir,u))).isFile(),'Missing resource '+u)
}
const all=[];
for(const f of entries){const b=await fs.readFile(f);manifest.files[relative(dir,f)]={bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};if(/\.(?:js|css|html)$/.test(f))all.push(b.toString());assert(!f.endsWith('.map'))}
const body=all.join('\n'),m=manifest.edition;
assert(!body.includes('__djQA')&&!body.includes('__DOCK_QA__')&&!body.includes('__dockReview'),'QA-only state observer accidentally included in playable release');
const poki=body.includes('https://game-cdn.poki.com/scripts/v2/poki-sdk.js'),cg=body.includes('https://sdk.crazygames.com/crazygames-sdk-v3.js');
assert.equal(poki,m==='poki');assert.equal(cg,m.startsWith('crazygames-'));
if(!cg&&m!=='poki')assert(!body.includes('rewardedBreak(')&&!body.includes('requestAd('));
if(m==='crazygames-basic')assert(!body.includes('requestAd(')&&!body.includes('midgame'));
manifest.totalBytes=Object.values(manifest.files).reduce((s,f)=>s+f.bytes,0);
assert(manifest.totalBytes<=8000000,'Internal 8 MB review-build cap exceeded: '+manifest.totalBytes);
console.log(JSON.stringify(manifest,null,2))
