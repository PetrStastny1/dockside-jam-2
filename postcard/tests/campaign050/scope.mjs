/** Which campaign levels may differ from 0.4.7: the 38 that used the old first-in-first-out waiting rule (0.5.0) and ten early ones that could hardly be lost (0.6.0). */
import fs from 'node:fs';
const read=v=>JSON.parse(fs.readFileSync(new URL(`../../evidence/campaign${v}/levels-changed.json`,import.meta.url)));
export const queue=new Set(read('050').map(r=>r.level)),early=new Set(read('060').map(r=>r.level));
export const changed=new Set([...queue,...early]);
/** The other levels, without the chapter title that now carries the name of a real sea. */
export const untouched=levels=>levels.filter(l=>!changed.has(l.number)).map(({chapterName,...rest})=>rest);
