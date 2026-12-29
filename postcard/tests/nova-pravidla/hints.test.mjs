import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initial,legalMoves,dispatch,preview} from '../../rework-core.mjs';
import {levels} from '../../rework-levels.mjs';
import {wayTo,heldBy} from '../../way-out.mjs';
import {heldText} from '../../rule-copy.mjs';
import {lossReason,lossText} from '../../loss-reason.mjs';

test('every car blocked at the start has a drawn way that ends at the car named as its obstacle',()=>{
 let n=0;for(const l of levels){const s=initial(l);for(const c of s.cars){const r=preview(s,c.id);if(r.ok||r.reason!=='blocked'||!r.blockerId)continue;
  const way=wayTo(s,c.id,r.blockerId),b=s.cars.find(a=>a.id===r.blockerId);n++;
  assert(way.length>=2,l.number+' '+c.id);assert.deepEqual(way[0],{x:c.x,y:c.y});assert.deepEqual(way.at(-1),{x:b.x,y:b.y});
  for(let i=1;i<way.length;i++)assert.equal(Math.abs(way[i].x-way[i-1].x)+Math.abs(way[i].y-way[i-1].y),1);
  assert(way.slice(1,-1).every(p=>!s.cars.some(a=>a.x===p.x&&a.y===p.y)));
 }}assert(n>300);
});
test('a car that waits although its ferry is moored always gets a reason, any other move never does',()=>{
 const kinds={};for(const l of levels.slice(2,60)){const todo=[initial(l)];for(let i=0;i<todo.length&&i<60;i++)for(const [id] of legalMoves(todo[i])){
  const r=dispatch(todo[i],id),h=heldBy(r),c=r.before.cars.find(a=>a.id===id),moored=r.before.boats.some(b=>b?.color===c.color);
  assert.equal(!!h,r.destinations[0].type==='wait'&&moored,l.number+' '+id);
  if(h){kinds[h.kind]=1;for(const lang of ['en','cs'])assert(heldText(h.kind,lang).length>20)}todo.push(r.after)}}
 assert.deepEqual(Object.keys(kinds).sort(),['early','lock','ticket']);
});
test('a key car lost in a waiting bay is named in the reason of the loss (level 3)',()=>{
 let lost=0;const go=s=>{if(s.status==='lost'){lost++;assert.match(lossText(lossReason(s),s,'en').join(' '),/key/);return}for(const [id] of legalMoves(s))go(dispatch(s,id).after)};go(initial(levels[2]));assert(lost>0);
});
test('the button that cancels a tow keeps the place of the tools button on wide windows',()=>{
 const css=fs.readFileSync(new URL('../../rework-ui.css',import.meta.url),'utf8');
 assert(!/dj2-foot>\[data-cmd=(helpers|home)\]\{/.test(css));assert(/dj2-foot>\.dj4-tools\{left:/.test(css)&&/dj2-foot>\.dj4-office\{left:/.test(css));
});
