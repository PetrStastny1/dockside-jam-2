import {levels} from '../../rework-levels.mjs';
import {initial,dispatch,legalMoves,key,solve} from '../../rework-core.mjs';

// Find genuine reachable save prefixes with a waiting car unloading to each quay on the next tap.
export function witnesses(){
 const best=[null,null];
 for(let i=0;i<20;i++){
  const l=levels[i], init=initial(l), todo=[[init,[]]], seen=new Set(),found=[null,null];
  for(let n=0;n<todo.length;n++){
   const [s,p]=todo[n],k=key(s);if(seen.has(k))continue;seen.add(k);
   for(const a of legalMoves(s)){
    const id=a[0],r=dispatch(s,id);
    if(r.after.status==='playing')todo.push([r.after,[...p,id]]);
    if(r.after.status!=='playing'||r.autoBoards.length!==1||s.waiting.length!==1)continue;
    const auto=r.autoBoards[0],e=r.events.filter(x=>x.type==='depart').length;
    // We prefer the simplest cut with a lone, legible waiting car.
    if(!solve(r.after).solved)continue;
    const rank=e*4+p.length*.25+(l.cars.length-p.length)*.03 + i*.04;
    const w={n:i+1,level:l.id,init:p,id,waiting:s.waiting[0],color:auto.color,dock:auto.dock,board:auto.boatKey,slot:auto.slot,other:r.events.filter(x=>x.type==='board'&&x.id!==auto.id),rank};
    if(!found[w.dock]||found[w.dock].rank>rank)found[w.dock]=w;
   }
  }
  for(let d=0;d<2;d++)if(found[d]&&(!best[d]||best[d].rank>found[d].rank))best[d]=found[d];
 }
 if(best.includes(null))throw Error('Missing valid ordinary queue release for one of the quays');
 return best;
}
if(import.meta.url===new URL('file://'+process.argv[1]).href)console.log(JSON.stringify(witnesses(),null,2));
