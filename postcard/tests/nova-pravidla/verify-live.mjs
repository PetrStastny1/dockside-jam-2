/** Independent exact traversal through the shipping UI's logical API. Unlike
 * author.mjs it never implements (or bypasses) a contract; every edge here is
 * an allowed engine dispatch. It proves all star goals and both policies. */
import assert from 'node:assert/strict';import fs from 'node:fs';import {levels,baseLevels} from '../../rework-levels.mjs';import {dailyLevels,dailyForProgress} from '../../daily-levels.mjs';import {starGoals} from '../../star-goals.mjs';
import {initial,dispatch,solve,legalMoves,key,reachable} from '../../rework-core.mjs';import report from '../../evidence/nova-pravidla/levels.json' with {type:'json'};
const totals={campaign:0,baseDaily:0,advancedDaily:0,states:0,edges:0};const labels={express:'Expres',tandem:'Dvojice',deadline:'Příliv',balance:'Váhy'};
function proof(l){const memo=new Map();let edges=0;
 function dp(s){const k=key(s);if(memo.has(k))return memo.get(k);const v=s.status==='won'?{rnd:1,care:1,depth:3,goal:0}:{rnd:0,care:0,depth:0,goal:Infinity};
 if(s.status==='playing'){
 let best=-Infinity,ties=0,bestP=0,allP=0,maxDepth=0;
 const opts=legalMoves(s);assert(opts.length);const reach=new Set(s.cars.filter(c=>reachable(s,c.id)).map(c=>c.id));
 for(const [id]of opts){const z=dispatch(s,id);assert(z.ok);edges++;const child=z.after,r=dp(child),dest=z.destinations[0],direct=dest.type==='boat',c=s.cars.find(c=>c.id===id);
 const opened=child.cars.filter(c=>!reach.has(c.id)&&reachable(child,c.id)).length,soon=s.boats.some((b,d)=>b&&s.ferries[d][b.index+1]?.color===c.color);
 let sc=100*Math.min(2,r.depth)+(direct?6+3*Number(s.boats[dest.dock].loaded+1===s.boats[dest.dock].capacity)+2*Number(s.tickets.includes(id))+Math.min(2,opened):Math.min(2,opened)+Number(soon));
 for(const rule of l.rules??[]){if(rule.car!==id)continue;if(rule.type==='deadline')sc+=8/Math.max(1,rule.by-s.moves);if(rule.type==='express'&&direct)sc+=2}
 maxDepth=Math.max(maxDepth,r.depth);if(sc>best){best=sc;ties=0;bestP=0}if(sc===best){ties++;bestP+=r.care}
 allP+=r.care;v.rnd+=r.rnd;v.goal=Math.min(v.goal,r.goal+Number(!direct));}
 v.rnd/=opts.length;v.care=.90*bestP/ties+.10*allP/opts.length;v.depth=Math.min(3,1+maxDepth);
 }memo.set(k,v);return v}
 const s=initial(l),r=dp(s);const v=solve(s);assert.equal(v.solved,true,l.id);assert.equal(v.path.length,l.cars.length);
 let t=s;for(const [id]of v.path){const m=dispatch(t,id);assert(m.ok);t=m.after}assert.equal(t.status,'won');assert.equal(r.goal,l.starGoal??starGoals[l.id],l.id+' three-star goal');
 if(l.demoRule){const step=dispatch(s,l.demoCar);assert(step.ok&&solve(step.after).solved,'intro cannot demonstrate a losing opening '+l.id);assert.equal(l.rules.length,1);assert(l.ferries.flat().every(f=>!f.releaseBy&&!f.manifest));}
 totals.states+=memo.size;totals.edges+=edges;return r;
}
const rows=[],markdown=[];for(const l of levels){const r=proof(l);totals.campaign++;
 if(l.number<=20){assert.deepEqual(l,baseLevels[l.number-1]);continue}
 const rec=report.find(x=>x.n===l.number);assert(rec);assert(Math.abs(rec.random-100*r.rnd)<.000051,l.id+' random');assert(Math.abs(rec.careful-100*r.care)<.000051,l.id+' cautious '+100*r.care+' vs '+rec.careful);
 let s=initial(l);let waits=0;for(const id of rec.witness){const a=dispatch(s,id);assert(a.ok);waits+=a.destinations[0].type==='wait';s=a.after}assert.equal(s.status,'won');assert.equal(waits,r.goal);
 const boats=l.ferries.flat(), signs=[...(boats.some(b=>b.releaseBy)?['Klíč']:[]),...(boats.some(b=>b.manifest?.some(Boolean))?['Lístek']:[]),...l.rules.map(r=>labels[r.type])].join(' + ');
 const kind=l.demoRule?'Ukázka':l.number%10===0?'Zkouška':(l.number-1)%20<3?'Procvičení':'Trasa';
 rows.push([l.number,kind,signs,l.cars.length,boats.length,l.waitingCapacity,rec.goal,rec.random,rec.careful,r.goal].join(';'));
 markdown.push('| '+[l.number,kind,signs,l.cars.length,boats.length,l.waitingCapacity,rec.random.toFixed(2),rec.careful.toFixed(2),r.goal].join(' | ')+' |');
}
for(const l of dailyLevels){assert.equal(dailyForProgress(l,0),l);proof(l);totals.baseDaily++;const v=dailyForProgress(l,100);assert(v.rules.length);proof(v);totals.advancedDaily++};
if(process.argv.includes('--write')){fs.writeFileSync(new URL('../../evidence/nova-pravidla/urovne-21-100.csv',import.meta.url),'\uFEFFÚroveň;Typ;Pravidla;Aut;Trajektů;Míst P;Cíl náhodně (%);Náhodně přesně (%);Pozorný model přesně (%);Minimum čekajících pro 3 hvězdy\n'+rows.join('\n')+'\n');fs.writeFileSync(new URL('../../evidence/nova-pravidla/urovne-21-100.md',import.meta.url),'# Úrovně 21 až 100: dvě strategie, stejná pravidla\n\nProcenta jsou přesné pravděpodobnosti modelů nad všemi dosažitelnými volbami bez pomůcek. Náhodný hráč vybírá rovnoměrně mezi aktuálně povolenými tahy. Pozorný model si všímá volné paluby, uzávěrky, expresu, pojmenovaného místa a uvolněných cest; kontroluje nejvýše dvě další volby. V 90 % volí podle skóre (shody rovnoměrně), v 10 % zkouší ostatní legální možnosti včetně té nejlepší. Nemá přístup ke svědkům řešení. Výsledek modelu není odhad lidské retence. Číslo v posledním sloupci je nejmenší dosažitelný počet zastávek v P.\n\n| Č. | Typ | Pravidla | Aut | Trajektů | Míst P | Náhodně % | Pozorně % | Minimum P |\n|--:|:--|:--|--:|--:|--:|--:|--:|--:|\n'+markdown.join('\n')+'\n');fs.writeFileSync(new URL('../../evidence/nova-pravidla/proof.json',import.meta.url),JSON.stringify(totals,null,1)+'\n');}
console.log('PASS',totals);
