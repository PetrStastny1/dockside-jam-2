/** Native Chromium WebAudio API/cue smoke (not a phone-speaker listening test).
 * QA_CHROME=/path/to/chrome node tests/campaign041/audio-native.mjs
 */
import {createRequire} from 'node:module';import http from 'node:http';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const source=await readFile(new URL('../../audio.mjs',import.meta.url));
const html='<!doctype html><button id=p>Audition</button><script type=module>import {createAudio} from "./audio.mjs";window.audio=createAudio();document.querySelector("button").onclick=()=>{audio.set({music:false,horn:"steam"});audio.unlock();audio.previewHorn("horn-harbor");}</script>';
const host=http.createServer((req,res)=>{const a=req.url==='/audio.mjs';res.writeHead(200,{'content-type':a?'application/javascript':'text/html'}).end(a?source:html);});await new Promise(r=>host.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({executablePath:process.env.QA_CHROME||undefined,headless:true,args:['--disable-gpu']});const page=await browser.newPage();
 await page.addInitScript(()=>{window.noteLog=[];let create=BaseAudioContext.prototype.createOscillator;BaseAudioContext.prototype.createOscillator=function(...args){const o=Reflect.apply(create,this,args),set=o.frequency.setValueAtTime;o.frequency.setValueAtTime=function(f,t){noteLog.push([f,t]);return Reflect.apply(set,this,[f,t]);};return o;};});
 await page.goto('http://127.0.0.1:'+host.address().port);await page.locator('#p').click();await page.waitForFunction(()=>window.noteLog.some(([hz])=>hz===213));
 const data=await page.evaluate(()=>{
  const audition=noteLog.splice(0);audio.effect('depart');const departed=noteLog.splice(0);
  audio.effect('unlockBell');const bell=noteLog.splice(0);audio.set({sfx:false});
  const muted=audio.previewHorn('harbor');audio.effect('unlockBell');const silent=noteLog.splice(0);
  audio.set({sfx:true,blocked:true});const blocked=audio.previewHorn('steam');audio.set({blocked:false});const invalid=audio.previewHorn('nonexistent');
  audio.destroy();return{audition,departed,bell,muted,silent,blocked,invalid};
 });
 assert.equal(data.audition[0][0],213);assert.equal(data.departed[0][0],205);
 const keys=data.bell.filter(([f])=>f===739||f===987);assert.deepEqual(keys.map(a=>a[0]),[739,987]);assert(Math.abs(keys[1][1]-keys[0][1]-.17)<.00001);
 assert.deepEqual(data.silent,[]);assert.equal(data.muted,false);assert.equal(data.blocked,false);assert.equal(data.invalid,false);
 console.log(JSON.stringify({version:browser.version(),fixture:'native WebAudio, muted music, real activation. No physical listening or loudness claim.',tests:{auditionHz:data.audition[0][0],notEquipped_deptHz:data.departed[0][0],pilotBellHz:keys.map(a=>a[0]),twoStrikesMs:Math.round((keys[1][1]-keys[0][1])*1000),mutedSuppressed:!data.muted,adMutedSuppressed:!data.blocked,invalidSuppressed:!data.invalid}},null,2));
}finally{await browser?.close();host.closeAllConnections();host.close();}
