/** 0.5.0: proves the shipped campaign, the 60 daily puzzles, the harbours and the loss reasons. Run from postcard/. */
import fs from 'node:fs';import assert from 'node:assert/strict';
import {levels} from '../../rework-levels.mjs';import {dailyLevels} from '../../daily-levels.mjs';import {starGoals} from '../../star-goals.mjs';
import {validate,initial,solve,legalMoves,dispatch,tow,extraBay,key} from '../../rework-core.mjs';
import {harbours,harbourOf,opensHarbour,harbourOfDay,seas,LEVELS_PER_HARBOUR} from '../../harbours.mjs';
import {boardStamp,compatibleAttempt,dailyPuzzle,epochDay,restoreProfile} from '../../campaign-economy.mjs';
import {lossReason,lossText} from '../../loss-reason.mjs';import {evaluate} from '../campaign04/model.mjs';import {changed,queue,early} from './scope.mjs';import {certify} from './certify.mjs';
const json=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),old=json('./boards-047.json'),rows=[...json('../../evidence/campaign050/levels-changed.json'),...json('../../evidence/campaign060/levels-changed.json')],alloc=json('../../waiting-allocator045.json'),bays=json('../../open-bays060.json'),helpers043=json('../../three-tow-043.json');
const all=[...levels,...dailyLevels];assert.equal(levels.length,100);assert(dailyLevels.length>=60);assert.equal(new Set(all.map(l=>l.id)).size,all.length);
// 1. One waiting rule, everything solvable, star goals exact.
const minWaits=l=>{const memo=new Map(),dp=s=>{if(s.status!=='playing')return s.status==='won'?0:Infinity;const k=key(s);if(memo.has(k))return memo.get(k);let b=Infinity;for(const m of legalMoves(s)){const r=dispatch(s,m);b=Math.min(b,Number(r.destinations[0].type==='wait')+dp(r.after))}memo.set(k,b);return b};return dp(initial(l))};
for(const l of all){validate(l);assert.equal(initial(l).waitingPolicy,'eligible',l.id);const r=solve(initial(l));assert(r.solved,l.id);assert.equal(r.path.length,l.cars.length);assert.equal(starGoals[l.id],minWaits(l),'star goal '+l.id)}
// 2. Only the 38 levels with the old rule changed; records, coins and unfinished games of all others survive.
const fifo=old.filter(o=>JSON.parse(o.board)[4]==='fifo').map(o=>o.number);assert.deepEqual([...queue],fifo);assert.equal(fifo.length,38);assert.deepEqual([...early],[3,4,5,6,7,8,9,11,12,14]);
for(const [i,o] of old.entries()){const l=levels[i];assert.equal(l.id,o.id);assert.deepEqual(l.name,o.name);
 const attempt={id:o.id,board:o.board,commands:[],undos:0,assists:0,tows:0},p=restoreProfile({version:4,edition:'0.4.3',coins:73,lastLevel:o.number,records:{[o.number]:{stars:3,score:900,moves:9}},owned:['flag-star'],attempts:{['c:'+o.number]:attempt}});
 assert.equal(p.coins,73);if(o.number===1)assert.equal(p.records[1].stars,3);assert.equal(compatibleAttempt(l,attempt),!changed.has(o.number),'unfinished game L'+o.number);
 if(!changed.has(o.number)){assert.equal(boardStamp(l),o.board,'L'+o.number+' must not change');assert.equal(starGoals[l.id],o.goal)}}
// 3. Difficulty: the published before/after list is true and nothing jumped.
let drift=0;for(const r of rows){const e=evaluate(levels[r.level-1]);assert.equal(+(100*e.random).toFixed(1),r.afterRandom);assert.equal(+(100*e.cautious).toFixed(1),r.afterCareful);if(queue.has(r.level)){assert(Math.abs(r.afterCareful-r.beforeCareful)<=12,'L'+r.level+' careful play');drift+=(r.afterCareful-r.beforeCareful)/queue.size}}assert(Math.abs(drift)<2);
// The campaign starts safe, can first be lost on level 3 and gets harder step by step up to level 10; a careful player always has a good chance.
const start=levels.slice(0,10).map(evaluate);for(let i=2;i<10;i++)assert(start[i].random<start[i-1].random+.025,'L'+(i+1)+' must not be easier than L'+i);assert(start[2].random<.9&&start[2].traps>0);for(const e of start.slice(0,9))assert(e.cautious>=.9);
for(const l of dailyLevels){const e=evaluate(l);assert(e.random>=.12&&e.random<=.34&&e.cautious>=.78&&e.cautious<=.965,l.id);
 // Nothing a player has not met in the first five levels.
 const boats=l.ferries.flat();assert(boats.filter(b=>b.releaseBy).length<=1&&boats.flatMap(b=>b.manifest||[]).filter(Boolean).length<=1,l.id)}
assert.equal(new Set(all.map(boardStamp)).size,all.length,'every board is different');
// 4. Every allowed move has a certified forward route while the same bays stay open from the first car to the last, the shipped bay
//    choices are the certified ones, and a tool is refused only where no route exists.
let states=0,edges=0,helpers=0,denied=0,loose=[];for(const l of all){const f=bays[l.id],[o,x]=(f??'').split('+'),opts=f?{open:[...o].map(Number),spare:x===undefined?null:+x}:{};if(!f){loose.push(l.number);if(!changed.has(l.number)&&l.number<=200)continue}
 if(f)assert.equal(opts.open.length,l.waitingCapacity,l.id);const c=certify(l,opts);assert(c.ok&&!c.over,l.id);assert.deepEqual(alloc[l.id]??{},c.overrides,l.id);if(f)assert.deepEqual(helpers043[l.id],{deny:true,keys:c.deny},l.id);else assert.equal(c.denied,0);states+=c.states;edges+=c.edges;helpers+=c.tows+c.bays;denied+=c.denied}
assert.deepEqual(loose,[89,227]);assert(denied/helpers<.002,'refused tools');
// 5. Sixty days without a repeat, another harbour every day, starting on any day.
const day=n=>new Date(n*864e5).toISOString().slice(0,10),from=epochDay('2026-12-28');
for(let d=from;d<from+400;d++){assert.equal(new Set(Array.from({length:60},(_,i)=>dailyPuzzle(day(d+i),dailyLevels.length))).size,60);assert.notEqual(harbourOfDay(d).id,harbourOfDay(d+1).id);assert.equal(new Set(Array.from({length:25},(_,i)=>harbourOfDay(d+i).id)).size,25)}
// 6. 25 harbours, four levels each, every picture there.
assert.equal(harbours.length,25);assert.equal(new Set(harbours.map(h=>h.id)).size,25);assert.equal(harbours[0].id,'home');for(const h of harbours){assert.equal(levels.filter(l=>harbourOf(l.number).id===h.id).length,LEVELS_PER_HARBOUR);assert(h.name.en&&h.name.cs&&h.country.en&&h.country.cs);for(const f of h.id==='home'?['-card.webp']:['.webp','-sea.png','-side.webp','-card.webp'])assert(fs.statSync(new URL('../../public/harbours/'+h.id+f,import.meta.url)).size>500)}
assert.equal(levels.filter(l=>opensHarbour(l.number)).length,24);for(const l of levels)assert.deepEqual([l.chapterName.en,l.chapterName.cs],seas[l.chapter-1]);
// 7. Every way to lose, also after a tow or an extra bay, has a concrete reason in both languages.
let lost=0,marked=0;const kinds={};for(const l of all){const seen=new Set(),todo=[[initial(l),false]];while(todo.length){const [s,used]=todo.pop(),k=key(s)+used+s.extraSlotUsed;if(seen.has(k)||s.status==='won')continue;seen.add(k);
 if(s.status==='lost'){lost++;const r=lossReason(s);kinds[r.plain?'plain':r.kind]=(kinds[r.plain?'plain':r.kind]||0)+1;assert(r.kind&&r.ferry,l.id+' '+k);for(const lang of ['en','cs']){const t=lossText(r,s,lang);assert(t[0].length>10&&t[1].length>10&&!/undefined|null/.test(t.join()),t.join())}if(r.blockerId){marked++;assert(s.cars.some(c=>c.id===r.blockerId)&&r.blockerId!==r.carId)}continue}
 for(const m of legalMoves(s))todo.push([dispatch(s,m).after,used]);if(!used&&l.number<=100)for(const c of s.cars){const r=tow(s,c.id);if(r.ok)todo.push([r.after,true])}if(!s.extraSlotUsed&&l.number<=100)todo.push([extraBay(s),used])}}
console.log(`PASS campaign: ${levels.length} levels + ${dailyLevels.length} daily puzzles solved, one waiting rule, exact star goals; ${100-changed.size} boards untouched since 0.4.7, ${changed.size} as listed (careful play ${drift.toFixed(2)} points on average); ${states} states, ${edges} moves and ${helpers} tool options with a certified route (${denied} refused), the same open bays all the time on ${all.length-loose.length} boards; ${lost} lost positions explained (${marked} with a marked car, ${JSON.stringify(kinds)}); 25 harbours.`);
