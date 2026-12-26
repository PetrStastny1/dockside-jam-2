import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const source=await fs.readFile(new URL('../src/audio.mjs',import.meta.url),'utf8');
const opts={headless:true,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']};if(process.env.QA_CHROME)opts.executablePath=process.env.QA_CHROME;
const b=await chromium.launch(opts);try{
 const page=await b.newPage();await page.setContent('<button>play</button>');await page.addScriptTag({content:source.replace('export function','function')});
 const levels=await page.evaluate(async()=>{
   const Context=AudioContext;let ctx,an;
   window.AudioContext=class extends Context{constructor(...a){super(...a);ctx=this;an=this.createAnalyser();an.fftSize=2048;const cp=this.createDynamicsCompressor.bind(this);this.createDynamicsCompressor=()=>{const v=cp();v.connect(an);return v}}};
   const m=createAudio();m.set({sfx:false,music:true});m.active(true);m.unlock();await ctx.resume();
   const wait=t=>new Promise(r=>setTimeout(r,t));async function read(ms,trigger=false){const a=new Float32Array(an.fftSize);let ss=0,n=0,peak=0;for(let i=0;i<ms/25;i++){if(trigger&&i%7===0)m.effect(['car','dock','boat','water','bell','success'][Math.floor(i/7)%6]);await wait(25);an.getFloatTimeDomainData(a);for(const x of a){ss+=x*x;n++;peak=Math.max(peak,Math.abs(x))}}return {rms:Math.sqrt(ss/n),peak}}
   const musicOnly=await read(1150);m.set({sfx:true,music:false});await wait(250);const effectsOnly=await read(1400,true);
   m.set({sfx:true,music:true,muted:true});await wait(250);const blocked=await read(400,true);m.set({sfx:false,music:false,muted:false});await wait(250);const bothOff=await read(400,true);
   m.destroy();return {musicOnly,effectsOnly,blocked,bothOff};
 });
 assert(levels.musicOnly.rms>.0005);assert(levels.effectsOnly.rms>.0005);assert(levels.blocked.peak<.00001);assert(levels.bothOff.peak<.00001);
 const out={chromium:b.version(),sourceHash:createHash('sha256').update(source).digest('hex'),method:'Actual locally synthesized Web Audio graph to analyser in headless Chromium; not physical phone or human sound-quality test.',...levels};
 const file=resolve('docs/evidence/audio-browser.json');await fs.mkdir(resolve('docs/evidence'),{recursive:true});await fs.writeFile(file,JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out));
}finally{await b.close()}
