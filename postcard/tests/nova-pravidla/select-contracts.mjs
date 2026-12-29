import {createBaseGraph,evaluateGraph,tileId} from './analysis.mjs';
function rng(seed){let s=seed|0;return ()=>((s=(Math.imul(s,1664525)+1013904223)|0)>>>0)/4294967296}
function sample(g,rand){let path=[],nodes=[],i=g.start;for(let j=0;j<20;j++){const v=g.nodes[i];if(v.won)return{path,nodes};if(!v.edges.length||!v.possible)return null;
 const choices=v.edges.filter(e=>g.nodes[e.to].possible);if(!choices.length)return null;const e=choices[Math.floor(rand()*choices.length)];path.push(e);nodes.push(v);i=e.to;}return null}
function generate(l,rr,g,rand,w){
 const used=new Set(),out=[],legacy=new Set(l.ferries.flat().flatMap(f=>[f.releaseBy,...f.manifest||[]]).filter(Boolean));
 const pick=(a,need=1)=>{if(!a.length)return null;let filtered=a.filter(p=>!used.has(p.p));if(!filtered.length)return null;let clean=filtered.filter(p=>!legacy.has(tileId(p.p)));if(clean.length>=need&&rand()<.86)filtered=clean;return filtered[Math.floor(rand()*filtered.length)]};
 for(const t of rr){
 let obj;
 if(t==='express'){const e=pick(w.path.filter(e=>e.direct));if(!e)return;obj={type:t,car:tileId(e.p)};used.add(e.p)}
 else if(t==='tandem'){const a=w.path.slice(0,-1).map((e,i)=>({p:e.p,i})).filter(({p,i})=>!used.has(p)&&!used.has(w.path[i+1].p));const e=pick(a);if(!e)return;const b=w.path[e.i+1].p;obj={type:t,first:tileId(e.p),second:tileId(b)};used.add(e.p);used.add(b);}
 else if(t==='deadline'){const e=pick(w.path.slice(1,Math.min(w.path.length-1,8)));if(!e)return;obj={type:t,car:tileId(e.p),by:w.path.indexOf(e)+1+(rand()<.2?1:0)};used.add(e.p);}
 else{const cnt=l.pairsOnly?2:l.number>=91&&rand()<.22?3:2;let choices=w.path.filter(e=>!used.has(e.p));if(choices.length<cnt*2)return;
 // Preserve at least one known winning interleaving, without exposing it.
 let shuffled=choices.map(e=>({e,k:rand()+(legacy.has(tileId(e.p))?.4:0)})).sort((a,b)=>a.k-b.k).slice(0,cnt*2).map(p=>p.e).sort((a,b)=>w.path.indexOf(a)-w.path.indexOf(b));
 const a=[],b=[];for(let j=0;j<shuffled.length;j+=2){const swap=rand()<.5;a.push(tileId(shuffled[j+(swap?1:0)].p));b.push(tileId(shuffled[j+(swap?0:1)].p));used.add(shuffled[j].p);used.add(shuffled[j+1].p)}obj={type:t,left:a,right:b};}
 out.push(obj);
 }return out;
}
export function author(l,rr,goal,tries,accept=null){const g=createBaseGraph(l),rand=rng(Math.imul(2683,l.number)+127);
 for(const n of g.nodes)n.possible=n.won||n.edges.some(e=>g.nodes[e.to].possible);
 const base=evaluateGraph(g,[]),seen=new Set();let best,bestGood;
 for(let i=0;i<tries;i++){
 const w=sample(g,rand);if(!w)break;const rules=generate(l,rr,g,rand,w);if(!rules||accept&&!accept(rules))continue;const sig=JSON.stringify(rules);if(seen.has(sig))continue;seen.add(sig);
 const ev=evaluateGraph(g,rules);if(ev.random<=0)continue;
 const err=Math.abs(ev.random-goal)/Math.max(goal,.03)+4*Math.max(0,.70-ev.careful)+.25*Math.max(0,.9-ev.careful);
 if(!best||err<best.err){const deep=evaluateGraph(g,rules,{witness:true});if(deep.active.length!==rules.length||!deep.forks&&l.number>=41&&l.number<=100)continue;best={rules,ev:deep,err};if(err<.009&&seen.size>20)break}
 }
 return{...best,base,candidates:seen.size};
}
