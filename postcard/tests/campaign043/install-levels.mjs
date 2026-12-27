/** Apply explicitly selected timetable/paint edits only; always start from
 * the v0.4.1 release archive, not a partially updated working checkout. */
import fs from 'node:fs';import {evaluate} from '../campaign04/model.mjs';
const catalog=JSON.parse(fs.readFileSync('evidence/campaign04/levels-working.json'));
const released=JSON.parse(fs.readFileSync('evidence/campaign041/first20.json'));const selected=JSON.parse(fs.readFileSync('tests/campaign043/levels-selected.json'));
for(let i=0;i<20;i++){const old=released[i],s=selected[old.number];let l=structuredClone(old);
 if(s){l.cars.forEach(c=>{if(s.paint?.[c.id])c.color=s.paint[c.id]});if(s.timetable)l.ferries=s.timetable;
 // Keep the 0.4.1 ID/positions and record history; only changed dispatch
 // signatures are reconciled on resume by the application.
 if(s.paint||s.timetable){l.revision='0.4.3';const result=evaluate(l,{trace:true});l.par=result.solution.length;
 l.relayCount=l.ferries.flat().filter(f=>f.releaseBy).length;l.ticketCount=l.ferries.flat().flatMap(f=>f.manifest||[]).filter(Boolean).length;
 if(l.demo==='lock')l.demoCar=l.tutorialCar=l.ferries.flat().find(f=>f.releaseBy).releaseBy;else if(l.demo==='ticket')l.tutorialCar=l.demoCar;else l.tutorialCar=result.solution[0];}
 }
 catalog[i]=l;
}
fs.writeFileSync('rework-levels.mjs','// Stable campaign IDs. Stage 0.4.3 edits only 1–20.\nexport const levels='+JSON.stringify(catalog)+';\nexport const LEVELS=levels;\nexport default levels;\n');
