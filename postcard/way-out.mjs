// Presentation only: what a refused or a waiting car is told on the quay.
const D={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]};
/** The cells a blocked car would drive through up to the car in its way, both ends included. */
export function wayTo(s,id,blockerId){
 const c=s.cars.find(a=>a.id===id),b=s.cars.find(a=>a.id===blockerId);if(!c||!b)return [];
 const used=new Set(s.cars.map(a=>a.x+','+a.y)),key=(x,y)=>x+','+y,start={x:c.x+D[c.dir][0],y:c.y+D[c.dir][1],from:{x:c.x,y:c.y}},seen=new Set([key(c.x,c.y),key(start.x,start.y)]),todo=[start];
 for(let i=0;i<todo.length;i++){const p=todo[i];
  if(p.x===b.x&&p.y===b.y){const way=[];for(let q=p;q;q=q.from)way.unshift({x:q.x,y:q.y});return way}
  if(used.has(key(p.x,p.y)))continue;
  for(const [dx,dy] of Object.values(D)){const x=p.x+dx,y=p.y+dy;if(x<0||y<0||x>=s.width||y>=s.height||seen.has(key(x,y)))continue;seen.add(key(x,y));todo.push({x,y,from:p})}
 }
 return [];
}
/** A car that had to wait although a ferry of its color stands there: which sign keeps it out and which car that sign belongs to. */
export function heldBy(r){
 if(!r?.ok||r.destinations?.[0]?.type!=='wait')return null;const s=r.before,c=s.cars.find(a=>a.id===r.carIds[0]);if(!c)return null;
 for(const b of s.boats){if(!b||b.color!==c.color)continue;
  if(b.releaseBy&&!s.relays?.includes(b.releaseBy))return {kind:'lock',id:b.releaseBy};
  const named=b.manifest?.[b.loaded];if(named&&named!==c.id)return {kind:'ticket',id:named};
  if(s.tickets?.includes(c.id))return {kind:'early',id:c.id};
 }
 return null;
}
