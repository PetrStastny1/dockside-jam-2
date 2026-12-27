import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {initial,dispatch,legalMoves} from '../../rework-core.mjs';
const ls=JSON.parse(readFileSync(process.argv[2]||'evidence/campaign04/ten-levels.json'));const out=process.argv[3]||'evidence/campaign04/atlas';mkdirSync(out,{recursive:true});
let nodes=0,steps=0;for(let level of ls){let s=initial(level),states=[s],docs=[],seen=new Map();const key=s=>JSON.stringify([s.cars.map(c=>c.id),s.waiting.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.relays.slice().sort()]);seen.set(key(s),0);
 for(let i=0;i<states.length;i++){s=states[i];let edges=[];for(let [id] of legalMoves(s)){let d=dispatch(s,id),k=key(d.after),j=seen.get(k);if(j==null){seen.set(k,j=states.length);states.push(d.after);}edges.push([id,j,d.paths[id],d.destinations[0],d.autoBoards]);}
 docs.push({remaining:s.cars.map(c=>c.id),waiting:s.waiting.map(c=>c.id),docks:s.boats.map(b=>b?[b.index,b.loaded]:null),edges});steps+=edges.length;}
 nodes+=states.length;writeFileSync(out+'/'+level.id+'.json',JSON.stringify({id:level.id,format:'remaining=grid cars; waiting=logical FIFO; docks=[boat index,loaded]; edges=[tapped id,next state index,route,destination,transfers]. Visual physical bays may not compact when an earlier car boards.',nodes:docs}));}
console.log(JSON.stringify({levels:ls.length,nodes,edges:steps}));
