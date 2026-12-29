/** Check actual bilingual loss outputs and individual sign/car/dock claims.
 * Enumerates current reachable states with at most one tow and one extra bay.
 * This verifies factual targets, not whether a novice understands the copy. */
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {levels} from '../../rework-levels.mjs';
import {dailyLevels,dailyForProgress} from '../../daily-levels.mjs';
import {initial,dispatch,legalMoves,extraBay,tow,preview,ruleIssue,destination,key} from '../../rework-core.mjs';
import {lossReason,lossText} from '../../loss-reason.mjs';
const result={boards:0,states:0,lost:0,markedRules:0,kinds:{},examples:{}};
for(const l of [...levels,...dailyLevels,...dailyLevels.map(b=>dailyForProgress(b,100))]){
 const todo=[[initial(l),0]],seen=new Set();result.boards++;
 while(todo.length){const [s,towed]=todo.pop(),stamp=key(s)+'|'+towed+Number(s.extraSlotUsed);
  if(seen.has(stamp))continue;seen.add(stamp);result.states++;
  if(s.status==='won')continue;
  if(s.status==='lost'){
   result.lost++;const loss=lossReason(s),issue=ruleIssue(s),park=new Set(s.cars.map(c=>c.id));
   assert(loss.kind&&loss.ferry,l.id+' unexplained loss');
   const strings=['en','cs'].map(lang=>{const parts=lossText(loss,s,lang);assert(Array.isArray(parts)&&parts.length>=1);
    const sentence=parts.join(' ').trim();assert(sentence.length>15&&!/\bundefined\b|null|\[object Object\]/i.test(sentence));return sentence});
   if(issue){assert.equal(loss.kind,issue.code);assert(park.has(loss.ruleMarkId));assert(park.has(issue.carId));
    assert(preview({...s,rules:[],status:'playing'},issue.carId).ok,'this car must be otherwise allowed');
    assert.equal(preview({...s,status:'playing'},issue.carId).reason,issue.code);
    if(issue.blockingCarId!=null)assert(park.has(issue.blockingCarId));
    if(issue.code==='express'){assert.equal(destination(s,issue.carId),-1);assert([0,1].includes(issue.dock))}
    if(issue.code==='deadline')assert.equal(issue.remaining,1);
    result.markedRules++;
   }else if(loss.dock!=null){assert(s.boats[loss.dock]);assert.equal(s.boats[loss.dock].color,loss.ferry)}
   if(loss.blockerId!=null){assert(park.has(loss.blockerId));assert.notEqual(loss.blockerId,loss.carId)}
   result.kinds[loss.kind]=(result.kinds[loss.kind]||0)+1;
   result.examples[loss.kind]??={id:l.id,car:loss.ruleMarkId??loss.blockerId??loss.carId,dock:loss.dock,en:strings[0],cs:strings[1]};
  }
  for(const [id] of legalMoves(s))todo.push([dispatch(s,id).after,towed]);
  if(!towed)for(const c of s.cars){const r=tow(s,c.id);if(r.ok)todo.push([r.after,1])}
  if(!s.extraSlotUsed)todo.push([extraBay(s),towed]);
 }
}
assert(result.markedRules>0);for(const code of ['express','tandem-next','deadline','balance'])assert(result.kinds[code]>0,code);
const dest=process.argv.indexOf('--report');if(dest>=0)writeFileSync(process.argv[dest+1],JSON.stringify(result,null,2)+'\n');
console.log('PASS bilingual loss explanations and all sign targets:',JSON.stringify({...result,examples:undefined}));
