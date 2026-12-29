// Evaluate two transparent players over the entire acyclic state graph, no samples.
// Geometry is 4×3, so a car's cell names a permanent bit in the departure mask.
// The base graph is built via actual standard dispatch. New sign restrictions
// are implemented separately here; verify-live replays witnesses and recomputes
// probabilities directly against the changed core.
import {initial,legalMoves,dispatch,key,reachable,destination} from '../../rework-core.mjs';
export const slot=id=>+id.charAt(1)+4*(+id.charAt(3));
export const pop=x=>{let r=0;while(x){x&=x-1;r++}return r};
export const maskIds=ids=>ids.reduce((m,id)=>m|(1<<slot(id)),0);
export const tileId=p=>'c'+(p%4)+'_'+(p>>2);
export function createBaseGraph(l){
 const nodes=[],memo=new Map(),initialState=initial({...l,rules:[]});
 const full=maskIds(l.cars.map(c=>c.id)),nCars=l.cars.length;
 const goals=s=>{let n=0;for(const c of s.cars)if(reachable(s,c.id))n|=1<<slot(c.id);return n};
 function visit(s){const k=key(s);if(memo.has(k))return memo.get(k);
 const mask=maskIds(s.cars.map(c=>c.id)),reach=goals(s);
 const n={mask,moves:s.moves,won:s.status==='won',edges:[]};
 for(const [id] of legalMoves(s)){
 const p=slot(id),r=dispatch(s,id),d=destination(s,id),direct=d>=0,soon=s.boats.some((b,i)=>b&&s.ferries[i][b.index+1]?.color===s.cars.find(c=>c.id===id).color);
 const score=direct?(6+(s.boats[d].loaded+1===s.boats[d].capacity?3:0)+(s.tickets.includes(id)?2:0)+Math.min(2,pop(goals(r.after)&~reach))):(Math.min(2,pop(goals(r.after)&~reach))+(soon?1:0));
 n.edges.push({p,bit:1<<p,to:visit(r.after),direct,score});
 }const i=nodes.push(n)-1;memo.set(k,i);return i;}
 const start=visit(initialState);for(const n of nodes)n.possible=n.won||n.edges.some(e=>nodes[e.to].possible);return{nodes,start,full,nCars};
}
export function compileRules(rs){return rs.map(r=>r.type==='express'?{t:0,a:1<<slot(r.car)}:r.type==='tandem'?{t:1,a:1<<slot(r.first),b:1<<slot(r.second)}:r.type==='deadline'?{t:2,a:1<<slot(r.car),d:r.by}:{t:3,a:maskIds(r.left),b:maskIds(r.right)});}
export function permits(n,e,r){
 const {t,a,b,d}=r,m=n.mask,x=e.bit;
 if(t===0)return x!==a||e.direct;
 if(t===1)return !(m&b)||((m&a)?x!==b:x===b);
 if(t===2)return !(m&a)||n.moves+1<d||x===a;
 const mm=m^x;return Math.abs(pop(mm&a)-pop(mm&b))<=1;
}
export function evaluateGraph(g,rules,{witness=false}={}){
 const rs=compileRules(rules),nn=g.nodes.length;
 const chance=new Float64Array(nn),attention=new Float64Array(nn),min=new Uint8Array(nn).fill(99),survival=new Uint8Array(nn),choice=witness?new Int16Array(nn).fill(-1):null;
 // A cautious policy can read shipping and at most TWO further moves. It does
 // not know which branches eventually win: short forced failures are avoided.
 // On 9/10 choices it selects max score, uniform ties; on 1/10 it explores.
 const allowed=[];
 for(let i=0;i<nn;i++){
  const n=g.nodes[i];if(n.won){chance[i]=attention[i]=1;min[i]=0;survival[i]=3;continue}
  allowed.length=0;for(const e of n.edges){if(rs.every(r=>permits(n,e,r)))allowed.push(e)}
  if(!allowed.length)continue;
  let c=0,all=0,best=-1e9,bn=0,b=0,longest=0;
  for(const e of allowed){
   const t=e.to,depth=survival[t];longest=Math.max(longest,depth);
   let score=e.score+100*Math.min(2,depth);
   for(const r of rs){if(!(n.mask&r.a))continue;
    if(r.t===2&&r.a===e.bit)score+=8/Math.max(1,r.d-n.moves);
    if(r.t===0&&r.a===e.bit&&e.direct)score+=2;}
   if(score>best){best=score;bn=0;b=0}if(score===best){bn++;b+=attention[t]}
   c+=chance[t];all+=attention[t];
   const cost=min[t]+(+!e.direct);if(cost<min[i]){min[i]=cost;if(choice)choice[i]=t;}
  }
  chance[i]=c/allowed.length;attention[i]=.9*b/bn+.1*all/allowed.length;survival[i]=Math.min(3,1+longest);
 }
 const start=g.start;const out={random:chance[start],careful:attention[start],minWaits:min[start],nodes:nn};
 if(witness){out.path=[];let i=start;while(choice[i]>=0){const t=choice[i];out.path.push(tileId(g.nodes[i].edges.find(e=>e.to===t).p));i=t}
 let forks=0;const active=new Set(),pending=[start],seen=new Set();while(pending.length){const i=pending.pop();if(seen.has(i))continue;seen.add(i);const n=g.nodes[i];let hasBad=false;for(const e of n.edges){let pass=true;for(let j=0;j<rs.length;j++)if(!permits(n,e,rs[j])){active.add(j);pass=false}if(pass){pending.push(e.to);if(chance[i]>0&&!chance[e.to]&&g.nodes[e.to].possible)hasBad=true}}if(hasBad)forks++}out.forks=forks;
 out.active=[...active].sort();out.reachable=seen.size;
 }
 return out;
}
