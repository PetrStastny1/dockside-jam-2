/** App/renderer contract regression. This is a DOM/renderer test double, not browser or device QA. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import vm from 'node:vm';
import * as core from './fixtures/v0.3.0/rework-core.mjs';import {levels} from './fixtures/v0.3.0/rework-levels.mjs';
const main=(await readFile(new URL('./fixtures/v0.3.0/photo-main.mjs',import.meta.url),'utf8')).replace(/^import .*?;\n/gm,'').replaceAll("import.meta.env.DEV","true").replaceAll("import.meta.env.VITE_REVIEW_QA","'0'").replace(/bootGame\(\);\s*$/,'globalThis.controls={act,onAction}; globalThis.booted=bootGame();');
async function boot(saved=null){
 const mk=()=>({setAttribute(){},addEventListener(){},releasePointerCapture(){},getBoundingClientRect(){return {width:390,height:693,left:0,top:75}},hidden:false});
 const canvas=mk(),boot=mk(),hud=mk(),meter=mk(),doc={documentElement:{},hidden:false,querySelector(sel){return {'#harbor':canvas,'#hud':hud,'#boot':boot,'#chain-meter':meter}[sel]},addEventListener(){}};
 const store=new Map(saved?[['dockside.jam.sunny.v1',saved]]:[]),noop=()=>{};let scene,view;
 class Scene {constructor(){scene=this;this.ready=Promise.resolve();this.jobs=[]}setState(s){this.delivered=s.delivered;this.bonuses=s.bonuses;this.jobs=[];this.onProgress({delivered:s.delivered,bonuses:s.bonuses});}animate(r){this.jobs.push(...r.events)}pointForCar(){return null}highlight(){}resize(){}get busy(){return !!this.jobs.length} events(){while(this.jobs.length){const e=this.jobs.shift();if(e.type==='board')this.delivered++;else if(e.type==='bonus')this.bonuses++;else continue;this.onProgress({delivered:this.delivered,bonuses:this.bonuses,carId:e.type==='board'?e.id:undefined});return e;}return null;}}
 const ctx=vm.createContext({...core,levels,HarborScene:Scene,document:doc,window:{addEventListener:noop},matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},structuredClone,performance,requestAnimationFrame:noop,setTimeout:noop,console,
 createPortal:()=>({init:noop,getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),playing:noop,muted:()=>false,loaded:noop}),createAudio:()=>({set:noop,active:noop,effect:noop,unlock:noop}),createUI:()=>({update:x=>view={...x},guide:noop,toast:noop})});
 vm.runInContext(main,ctx);await ctx.booted;assert(!boot.innerHTML,'no boot error');
 return {scene,controls:ctx.controls,view:()=>view,saved:()=>store.get('dockside.jam.sunny.v1')};
}
test('seven rapid dispatches: every point earned only after physical landing; every car earns at least 75',async()=>{
 const x=await boot(),ids=['c0_0','c2_0','c3_0','c3_1','c3_2','c2_1','c0_2'];
 ids.forEach(id=>{assert.equal(x.controls.act(id),true);assert.equal(x.view().delivered,0);assert.equal(x.view().score,0);});
 let prev=0,count=0,event;
 while(event=x.scene.events()){const v=x.view();if(event.type==='board'){count++;assert.equal(v.delivered,count);assert([75,100].includes(v.score-prev),'move fare belongs only to its own convoy leader');}else assert.equal(v.score-prev,250);prev=v.score;}
 assert.equal(count,12);assert.equal(prev,1275);
});
test('undo, restart and reload preserve score policy, settings and old records',async()=>{
 const old={lang:'cs',records:{1:{stars:3,moves:7,score:1500}},settings:{sfx:false,music:true,reducedMotion:true},attempt:{index:0,moves:[['c0_0','c0_1']],undoCount:0,committed:false}};
 const x=await boot(JSON.stringify(old));assert.equal(x.view().lang,'cs');assert.equal(x.view().score,425);assert.equal(x.view().best,1500);assert.equal(x.view().settings.sfx,false);
 assert.equal(x.controls.act('c2_0'),true);while(x.scene.events()){}assert.equal(x.view().score,425,'a convoy on the quay earns/debits nothing until boarding');
 const y=await boot(x.saved());assert.equal(y.view().score,425);y.controls.onAction('undo');assert.equal(y.view().score,375);y.controls.onAction('restart');assert.equal(y.view().score,0);assert.equal(y.view().best,1500);assert.equal(y.view().lang,'cs');
});
test('a renderer route certification failure is atomic and never consumes a move',async()=>{
 const x=await boot(),before=x.saved(),orig=x.scene.animate;x.scene.animate=()=>false;
 assert.equal(x.controls.act('c0_0'),false);assert.equal(x.view().moves,0);assert.equal(x.view().score,0);assert.equal(x.saved(),before);
 x.scene.animate=orig;assert.equal(x.controls.act('c0_0'),true);while(x.scene.events()){}assert.equal(x.view().moves,1);assert.equal(x.view().score,425);
});
