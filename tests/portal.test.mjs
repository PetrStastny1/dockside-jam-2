import test from 'node:test';
import assert from 'node:assert/strict';
import {createPortal} from '../src/portal.mjs';
import poki from '../src/portal-poki.mjs';
import cgBasic from '../src/portal-cg-base.mjs';
import cgFull from '../src/portal-cg-full.mjs';

function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
function mockCG(){let log=[],change,account,reply; const sdk={environment:'local',init:async()=>log.push('init'),game:{settings:{muteAudio:true},addSettingsChangeListener:f=>change=f,loadingStart:()=>log.push('load'),loadingStop:()=>log.push('loaded'),gameplayStart:()=>log.push('start'),gameplayStop:()=>log.push('stop')},user:{systemInfo:{locale:'cs-CZ'},addAuthListener:f=>account=f},data:storage(),ad:{requestAd:(kind,cb)=>{reply=cb;log.push(kind)}}};
 return {sdk,log,change:s=>change(s),account:()=>account(),get reply(){return reply}}
}
test('preview physically local, playable without window/document/storage, no ad',async()=>{
 const p=createPortal({root:{}});await p.init();p.loaded();p.playing(true);p.playing(false);assert(!p.canBreak());assert.equal(await p.break({rewarded:true}),false);assert.equal(p.getItem('old'),null);assert.equal(p.setItem('v','123'),false);assert.equal(p.getItem('v'),'123');
});
test('Poki startup and deduplicated loading/gameplay, no local ad-unlock timer and explicit reward',async()=>{
 let log=[],resolve,blocks=[];const sdk={init:async()=>log.push('init'),gameLoadingFinished:()=>log.push('loaded'),gameplayStart:()=>log.push('start'),gameplayStop:()=>log.push('stop'),commercialBreak:f=>{log.push('mid');f();return new Promise(ok=>resolve=ok)},rewardedBreak:f=>{log.push('reward');f();return new Promise(ok=>resolve=ok)}};
 const p=createPortal({edition:'poki',root:{PokiSDK:sdk},driverFactory:poki,onBlocked:v=>blocks.push(v)});
 p.playing(true);await p.init();assert.deepEqual(log,['init']);p.loaded();p.loaded();p.playing(true);assert.deepEqual(log,['init','loaded','start']);const q=p.break();assert.equal(await p.break(),false);assert.equal(blocks.at(-1),true);resolve();assert.equal(await q,false);assert.equal(blocks.at(-1),false);
 p.playing(true);p.playing(false);let r=p.break({rewarded:true});resolve(false);assert.equal(await r,false);r=p.break({rewarded:true});resolve(true);assert.equal(await r,true);
 assert.deepEqual(log,['init','loaded','start','stop','mid','start','stop','reward','reward']);
});
test('CG Basic no ad operations, locale, host mute and distinct account',async()=>{
 const m=mockCG(),mute=[],loc=[],a=[];const p=createPortal({edition:'crazygames-basic',root:{CrazyGames:{SDK:m.sdk}},driverFactory:cgBasic,onMute:v=>mute.push(v),onLanguage:v=>loc.push(v),onAccount:()=>a.push(1)});
 await p.init();assert(p.hasData());assert.equal(p.locale(),'cs-CZ');assert(p.muted());m.change({muteAudio:false});assert.deepEqual(mute,[true,false]);assert.deepEqual(loc,['cs-CZ']);
 p.loaded();p.playing(true);p.playing(false);assert.equal(await p.break(),false);assert.equal(await p.break({rewarded:true}),false);
 m.sdk.data.setItem('save','first');assert.equal(p.getItem('save'),'first');m.sdk.data.setItem('save','second');m.account();assert.equal(p.getItem('save'),'second');assert.deepEqual(a,[1]);assert.deepEqual(m.log,['init','load','loaded','start','stop']);
});
test('CG Full pending ad locks until callback, errors no reward, duplicate callback ignored',async()=>{
 const m=mockCG(),b=[];const p=createPortal({edition:'crazygames-full',root:{CrazyGames:{SDK:m.sdk}},driverFactory:cgFull,onBlocked:v=>b.push(v)});
 await p.init();p.loaded();p.playing(true);let r=p.break({rewarded:true});m.reply.adStarted();let old=m.reply;old.adError({code:'adCooldown'});assert.equal(await r,false);old.adFinished();old.adStarted();assert.equal(b.at(-1),false);
 r=p.break({rewarded:true});m.reply.adStarted();m.reply.adFinished();assert(await r);assert.equal(p.canBreak(false),false);assert.deepEqual(b,[true,false,true,false]);assert.deepEqual(m.log,['init','load','loaded','start','stop','rewarded','rewarded']);
});
test('CG storage read failure/account isolation, UTF8 quota and preserving cloud progress',async()=>{
 const m=mockCG();const p=createPortal({edition:'crazygames-full',root:{CrazyGames:{SDK:m.sdk}},driverFactory:cgFull});await p.init();
 m.sdk.data.setItem('save','real');assert.equal(p.setItem('save','blank'),false);assert.equal(m.sdk.data.getItem('save'),'real');m.account();assert.equal(p.getItem('save'),'real');assert.equal(p.setItem('save','ž'.repeat(530000)),false);
 const f=m.sdk.data.getItem;m.sdk.data.getItem=()=>{throw Error('offline')};m.account();assert.equal(p.getItem('save'),null);m.sdk.data.getItem=f;assert(!p.setItem('save','blank'));assert.equal(m.sdk.data.getItem('save'),'real')
});
test('missing CG SDK must never overwrite private local progress',async()=>{
 const local=storage();local.setItem('save','standalone');
 const p=createPortal({edition:'crazygames-basic',root:{localStorage:local},driverFactory:()=>Promise.reject(Error())});await p.init();assert.equal(p.getItem('save'),null);assert.equal(p.setItem('save','partial'),false);assert.equal(local.getItem('save'),'standalone');assert(p.limited());assert(!p.canBreak())
});
