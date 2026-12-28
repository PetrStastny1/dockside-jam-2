/** Which campaign levels 0.5.0 was allowed to change: exactly the 38 that used the old first-in-first-out waiting rule. */
import fs from 'node:fs';
export const changed=new Set(JSON.parse(fs.readFileSync(new URL('../../evidence/campaign050/levels-changed.json',import.meta.url))).map(r=>r.level));
/** The other levels, without the chapter title that now carries the name of a real sea. */
export const untouched=levels=>levels.filter(l=>!changed.has(l.number)).map(({chapterName,...rest})=>rest);
