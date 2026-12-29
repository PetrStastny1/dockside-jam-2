import test from 'node:test';
import assert from 'node:assert/strict';
import {profileNamespace,previewStart} from '../../preview-profile.mjs';
import {initial,step} from '../../rework-core.mjs';
import {boardStamp,compatibleAttempt,restoreProfile,observation,award} from '../../campaign-economy.mjs';
import {ruleHelp,blockedRuleText,firstHint} from '../../rule-copy.mjs';
import {isQuayEmblem} from '../../quay-rule-art.mjs';
import {lossReason,lossText} from '../../loss-reason.mjs';
import {createPortal} from '../../portal.mjs';

const base={id:'ui-fixture',number:22,width:4,height:2,waitingCapacity:2,
 cars:[['a','red',0,0],['b','blue',0,1],['c','blue',1,0],['d','red',2,0]].map(([id,color,x,y])=>({id,color,x,y,dir:'N'})),
 ferries:[[{color:'red',capacity:2}],[{color:'blue',capacity:2}]]};
const dated={...base,rules:[{type:'deadline',car:'b',by:2}]};
test('real and preview games never share primary, migration or backup keys, including with SDK storage',async()=>{
 const live=profileNamespace('/dockside-jam-2/postcard/'),play=profileNamespace('/dockside-jam-2/nova-pravidla/index.html');
 assert.deepEqual(profileNamespace('/dockside-jam-2/nova-pravidla-other/'),live);
 const keys=x=>Object.values(x).filter(v=>typeof v==='string');assert(!keys(live).some(k=>keys(play).includes(k)));
 for(const cloud of [false,true]){
  const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)},p=createPortal({edition:cloud?'crazygames-basic':'preview',root:{localStorage:storage},driverFactory:async()=>({data:storage})});
  await p.init();for(const k of keys(live))p.setItem(k,'live-'+k);
  for(const k of keys(play)){assert.equal(p.getItem(k),null);p.setItem(k,'preview')}
  for(const k of keys(live))assert.equal(p.getItem(k),'live-'+k);p.close();
 }
 assert.equal(previewStart('',1,false,100),21);assert.equal(previewStart('',43,true,100),43);
 for(const id of [1,21,41,61,81,100])assert.equal(previewStart('?level='+id,2,true,100),id);
 for(const bad of ['-2','0','101','2e1','<script>'])assert.equal(previewStart('?level='+bad,48,true,100),48);
});
test('changed rules invalidate ONLY a stale attempt; tokens, stars, best, settings survive',()=>{
 const oldStamp=JSON.stringify([base.width,base.height,base.cars.map(c=>[c.id,c.x,c.y,c.dir,c.color]),base.ferries,'eligible',2]);
 assert.equal(boardStamp(base),oldStamp);assert.notEqual(boardStamp(dated),oldStamp);
 const attempt={id:base.id,board:oldStamp,commands:[{kind:'drive',id:'d'}]};
 const old={version:4,coins:87,records:{22:{moves:4,score:740,stars:3,paid:23}},settings:{sfx:false},attempts:{'c:22':attempt},owned:['flag-sun'],equipped:{flag:'flag-sun'}};
 const a=restoreProfile(old);assert.equal(a.coins,87);assert.deepEqual(a.records,old.records);assert.deepEqual(a.owned,old.owned);assert.deepEqual(a.equipped,old.equipped);assert.equal(a.settings.sfx,false);
 assert(compatibleAttempt(base,a.attempts['c:22']));assert(!compatibleAttempt(dated,a.attempts['c:22']));
 const freshAttempt={...attempt,board:boardStamp(dated)};assert(compatibleAttempt(dated,freshAttempt));
 assert(!compatibleAttempt(dated,{id:base.id,commands:attempt.commands}));
});
test('daily difficulty tier survives including 0; exact daily star target used, no second daily reward',()=>{
 const date='2026-12-29';for(const tier of [0,21,100]){
  const p=restoreProfile({version:4,daily:{[date]:{ruleTier:tier,puzzle:11,best:222,challenge:1}}});
  assert.equal(p.daily[date].ruleTier,tier);assert.equal(p.daily[date].puzzle,11);
  const a=observation({levelId:'test',totalCars:4,moves:4},[{direct:false}],0,0,1);assert.equal(a.waitGoal,1);assert.equal(a.stars,3);
  assert.equal(award(p,{number:11,mode:'daily',day:date,stats:a}).dailyReward,0);
 }
});
test('lost rule points to a parked car and one direct sentence in both languages',()=>{
 const state=step(initial(dated),'d');assert.equal(state.status,'lost');
 const loss=lossReason(state);assert.equal(loss.kind,'deadline');assert.equal(loss.ruleMarkId,'b');
 for(const lang of ['en','cs']){const msg=lossText(loss,state,lang).join(' ');assert(!/null|undefined/.test(msg));assert(msg.length>30);assert.equal((msg.match(/[.!?]/g)||[]).length,1)}
 assert.notEqual(lossText(loss,state,'en')[0],lossText(loss,state,'cs')[0]);
 for(const type of ['express','tandem','deadline','balance']){
  assert.notDeepEqual(ruleHelp([{type}],'en'),ruleHelp([{type}],'cs'));assert.equal(ruleHelp([{type},{type}]).length,1);
 }
 for(const reason of ['express','tandem-first','tandem-next','deadline','balance']){
  assert(blockedRuleText(reason,'cs').length>10);assert.notEqual(blockedRuleText(reason,'en'),blockedRuleText(reason,'cs'));
 }
});
test('the first meeting with a rule has its signs and one short text, and a met rule survives reload',()=>{
 for(const kind of ['colors','key','ticket','express','tandem','deadline','balance'])for(const lang of ['en','cs']){
  const h=firstHint(kind,lang);assert(h.text.length>15&&h.text.length<=80,kind+' '+lang+' '+h.text.length);assert(h.signs.every(s=>isQuayEmblem(s)||['key','lock','ticket'].includes(s)));
 }
 assert.equal(firstHint(undefined),null);
 assert.deepEqual(restoreProfile({version:4,rulesMet:['tandem','nonsense','balance']}).rulesMet,['tandem','balance']);assert.deepEqual(restoreProfile({version:4}).rulesMet,[]);
});
test('a refused barrel asks for a crate and a refused crate for a barrel',()=>{
 const rule={type:'balance',left:['a'],right:['b']};
 assert.match(blockedRuleText('balance','en',{rule,carId:'a'}),/Send a crate/);assert.match(blockedRuleText('balance','en',{rule,carId:'b'}),/Send a barrel/);
});
