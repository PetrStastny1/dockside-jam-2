import fs from 'node:fs'
const R='/home/claude/dockside-crazygames/postcard/'
const {levels}=await import(R+'rework-levels.mjs'),{starGoals}=await import(R+'star-goals.mjs'),{evaluate}=await import(R+'tests/campaign04/model.mjs'),core=await import(R+'rework-core.mjs')
const bal=JSON.parse(fs.readFileSync('/tmp/w050/balanced.json')),daily=JSON.parse(fs.readFileSync('/tmp/w050/daily.json')),J=f=>JSON.parse(fs.readFileSync(R+f)),W=(f,o)=>fs.writeFileSync(R+f,JSON.stringify(o))
// 25 real harbours, four levels each. The first one is the original painted quay.
const ports=[['home','Saffron Quay','Šafránové nábřeží','Dockside','Dockside'],['rovinj','Rovinj','Rovinj','Croatia','Chorvatsko'],['split','Split','Split','Croatia','Chorvatsko'],['kotor','Kotor','Kotor','Montenegro','Černá Hora'],['venice','Venice','Benátky','Italy','Itálie'],
['athinios','Santorini','Santorini','Greece','Řecko'],['istanbul','Istanbul','Istanbul','Turkey','Turecko'],['geiranger','Geiranger','Geiranger','Norway','Norsko'],['hamburg','Hamburg','Hamburk','Germany','Německo'],['copenhagen','Copenhagen','Kodaň','Denmark','Dánsko'],
['stockholm','Stockholm','Stockholm','Sweden','Švédsko'],['helsinki','Helsinki','Helsinky','Finland','Finsko'],['tallinn','Tallinn','Tallinn','Estonia','Estonsko'],['gdansk','Gdańsk','Gdaňsk','Poland','Polsko'],['amsterdam','Amsterdam','Amsterdam','Netherlands','Nizozemsko'],
['dover','Dover','Dover','United Kingdom','Velká Británie'],['dublin','Dublin','Dublin','Ireland','Irsko'],['honfleur','Honfleur','Honfleur','France','Francie'],['porto','Porto','Porto','Portugal','Portugalsko'],['lisbon','Lisbon','Lisabon','Portugal','Portugalsko'],
['gibraltar','Gibraltar','Gibraltar','British territory','Britské území'],['barcelona','Barcelona','Barcelona','Spain','Španělsko'],['marseille','Marseille','Marseille','France','Francie'],['naples','Naples','Neapol','Italy','Itálie'],['valletta','Valletta','Valletta','Malta','Malta']]
const seas=[['Adriatic Sea','Jaderské moře'],['From the Aegean to the North','Z Egejského moře na sever'],['Baltic and North Sea','Balt a Severní moře'],['Channel and Atlantic','Kanál a Atlantik'],['Western Mediterranean','Západní Středomoří']]
fs.writeFileSync(R+'harbours.mjs',`// 25 real harbours, four levels each. Pictures: public/harbours (built by tools/harbours/build.py from the owner's paintings).
// 'home' is the original painted quay in public/scene3d and must look exactly as before.
export const LEVELS_PER_HARBOUR=4;
export const harbours=${JSON.stringify(ports.map(([id,en,cs,cen,ccs])=>({id,name:{en,cs},country:{en:cen,cs:ccs}})),null,0).replace(/\},\{"id"/g,'},\n {"id"')};
export const seas=${JSON.stringify(seas)};
export const harbourIndex=number=>Math.min(harbours.length-1,Math.max(0,Math.floor((number-1)/LEVELS_PER_HARBOUR)));
export const harbourOf=number=>harbours[harbourIndex(number)];
/** A new harbour begins with levels 5, 9, 13 … */
export const opensHarbour=number=>number>1&&number<=harbours.length*LEVELS_PER_HARBOUR&&(number-1)%LEVELS_PER_HARBOUR===0;
/** Daily puzzles visit another harbour every day; 7 and 25 share no factor, so all 25 come before one repeats. */
export const harbourOfDay=epochDay=>harbours[(((epochDay*7)%harbours.length)+harbours.length)%harbours.length];
`)
const minWaits=l=>{const memo=new Map(),dp=s=>{if(s.status==='won')return 0;if(s.status==='lost')return Infinity;const k=core.key(s);if(memo.has(k))return memo.get(k);let b=Infinity;for(const m of core.legalMoves(s)){const r=core.dispatch(s,m);b=Math.min(b,Number(r.destinations[0].type==='wait')+dp(r.after))}memo.set(k,b);return b};return dp(core.initial(l))}
const goals={...starGoals},alloc=J('waiting-allocator045.json'),restore=J('waiting-restore045.json'),towp=J('three-tow-policy.json'),by=new Map(bal.map(b=>[b.n,b])),rows=[]
const next=levels.map(l=>{const b=by.get(l.number),ch={en:seas[l.chapter-1][0],cs:seas[l.chapter-1][1]};if(!b)return {...l,chapterName:ch}
 const L={...l,chapterName:ch,cars:b.level.cars,ferries:b.level.ferries,waitingCapacity:b.level.waitingCapacity,waitingPolicy:'eligible',revision:'0.5.0'},v=evaluate(L,{trace:true});L.tutorialCar=v.solution[0];L.intent=L.intent.replace('No-passing lane: only the head can board; bookend','Bookend').replace('No-passing lane; only the head can board; bookend','Bookend')
 const g=minWaits(L);rows.push({level:l.number,name:l.name.en,beforePolicy:'fifo',beforeCapacity:l.waitingCapacity,beforeRandom:+(100*b.before.random).toFixed(1),beforeCareful:+(100*b.before.cautious).toFixed(1),beforeTraps:b.before.traps,beforeGoal:starGoals[l.id],afterCapacity:L.waitingCapacity,afterRandom:+(100*v.random).toFixed(1),afterCareful:+(100*v.cautious).toFixed(1),afterTraps:v.traps,afterGoal:g,changes:b.changes})
 goals[l.id]=g;alloc[l.id]=b.overrides;restore[l.id]={};delete towp[l.id];return L})
const days=daily.map(d=>{const v=evaluate(d.level,{trace:true});goals[d.level.id]=minWaits(d.level);alloc[d.level.id]=d.overrides;return {...d.level,tutorialCar:v.solution[0]}})
fs.writeFileSync(R+'rework-levels.mjs','// Stable campaign IDs. 0.5.0: one waiting rule everywhere; 38 of the levels 51–100 rebalanced for it (see QA-0.5.0.md).\nexport const levels='+JSON.stringify(next)+';\nexport const LEVELS=levels;\nexport default levels;\n')
fs.writeFileSync(R+'daily-levels.mjs','// 60 daily puzzles outside the campaign, generated and certified by tests/campaign050/daily.mjs. Numbers 201–260 keep them apart from the campaign.\nexport const dailyLevels='+JSON.stringify(days)+';\n')
fs.writeFileSync(R+'star-goals.mjs','// Fewest cars that must wait in a clean win; exact, re-proved by tests/campaign050/verify.mjs.\nexport const starGoals='+JSON.stringify(goals)+';\n')
W('waiting-allocator045.json',alloc);W('waiting-restore045.json',restore);W('three-tow-policy.json',towp)
fs.writeFileSync(R+'evidence/campaign050/levels-changed.json',JSON.stringify(rows,null,1));fs.writeFileSync(R+'evidence/campaign050/daily.json',JSON.stringify(daily.map((d,i)=>({id:d.level.id,cars:d.level.cars.length,bays:d.level.waitingCapacity,random:+(100*d.random).toFixed(1),careful:+(100*d.cautious).toFixed(1),traps:d.traps,goal:goals[d.level.id]})),null,1))
const csv=['level,name,before bays,before random win %,before careful win %,before traps,before 3-star waits,after bays,after random win %,after careful win %,after traps,after 3-star waits,changes',...rows.map(r=>[r.level,r.name,r.beforeCapacity,r.beforeRandom,r.beforeCareful,r.beforeTraps,r.beforeGoal,r.afterCapacity,r.afterRandom,r.afterCareful,r.afterTraps,r.afterGoal,'"'+(r.changes.length?r.changes.join('; '):'bays only')+'"'].join(','))];fs.writeFileSync(R+'evidence/campaign050/levels-changed.csv',csv.join('\n')+'\n')
const m=k=>(rows.reduce((s,r)=>s+r[k],0)/rows.length).toFixed(1);console.log(rows.length,'levels; random',m('beforeRandom'),'→',m('afterRandom'),'careful',m('beforeCareful'),'→',m('afterCareful'),'traps',m('beforeTraps'),'→',m('afterTraps'),'goals changed',rows.filter(r=>r.beforeGoal!==r.afterGoal).length,'zero goals',rows.filter(r=>!r.afterGoal).map(r=>r.level))
console.log('daily',days.length,'goal range',Math.min(...days.map(d=>goals[d.id])),Math.max(...days.map(d=>goals[d.id])))
