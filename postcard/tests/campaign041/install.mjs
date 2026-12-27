import fs from 'node:fs'; import assert from 'node:assert/strict';
const before=JSON.parse(fs.readFileSync('evidence/campaign04/levels-working.json')),first=JSON.parse(fs.readFileSync('evidence/campaign041/first20.json'));assert.equal(before.length,100);assert.equal(first.length,20);
const out=[...first,...before.slice(20)];for(let i=0;i<100;i++){assert.equal(out[i].id,before[i].id);assert.equal(out[i].index,before[i].index);}
const saved=fs.readFileSync('rework-levels.mjs','utf8');const oldData=JSON.parse(saved.substring(saved.indexOf('export const levels=')+20,saved.indexOf(';\nexport const LEVELS')));assert.equal(JSON.stringify(oldData.slice(20)),JSON.stringify(out.slice(20)),'do not replace newer chapters');
fs.writeFileSync('rework-levels.mjs','// Stable campaign IDs. Stage 0.4.1 replaces only 1–20.\nexport const levels='+JSON.stringify(out)+';\nexport const LEVELS=levels;\nexport default levels;\n');
