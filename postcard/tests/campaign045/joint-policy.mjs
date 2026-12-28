/** A geometric AND/OR proof, not a game solver. Every allowed player choice
 * must remain open (AND); only choice of an empty physical marker for parking
 * is up to the renderer (OR). A once-per-level paid crane bypasses only its
 * own road entry. The 0.4.4 helper availability is used without changes.
 * Reopening the supplied save is deterministic through its command history.
 */
import fs from 'node:fs';import{initial,legalMoves,dispatch,tow,extraBay}from'../../rework-core.mjs';import{levels}from'../../rework-levels.mjs';import{chooseWaitingSlot,openWaitingSlots,preferredDock}from'../../waiting-slots.mjs';import{assistKey043,canLift,canBuyBay}from'../../three-tow-policy.mjs';
const arg=process.argv.slice(2),subset=(process.env.QA_ONLY||'').split(',').map(Number).filter(x=>x),input=process.env.QA_BANK||'three-forward-atlas.json',A=Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(input))).map(([k,a])=>[k,a.map(q=>BigInt('0x'+q.mask))])),bit=Array.from({length:48},(_,i)=>1n<<BigInt(i)),once=(k,m)=>A[k]?.some(u=>(u&m)===0n),rcache=new Map,has=(k,m)=>{let a=rcache.get(k);if(!a){a=new Map;rcache.set(k,a)}if(a.has(m))return a.get(m);let ok=once(k,m);if(!ok){const[f,h,d]=k.split('/');ok=f[0]==='g'&&d[0]==='d'&&[0,1,2,3,4].some(i=>!(m&bit[24+i])&&once(f+'/'+h+'/w'+i,m)&&once('w'+i+'/0/'+d,m));}a.set(m,!!ok);return !!ok};
const DIR={N:0,W:1,S:2,E:3},bindings={},rows=[],canonical={};
for(const l of levels.slice(+(arg[0]||1)-1,+(arg[1]||100))){if(subset.length&&!subset.includes(l.number))continue;
 const codes=new Map(l.cars.map(c=>{const d=DIR[c.dir],t=4*c.y+c.x;return[c.id,{p:'g'+c.x+c.y+(d%2)+'/'+d,i:t,bit:bit[2*t+d%2]}]})),seen=new Map,res=new Map,cacheNext=new Map,obsKeys=new Set;let dead=0,visited=0,success=0,budget=false;
 const phys=(s,p)=>assistKey043(s)+';'+s.waiting.map(c=>p.get(c.id)??'x').join(''),key=(s,p,used)=>phys(s,p)+';'+Number(used);
 const actions=(s,used)=>{const k=assistKey043(s)+';'+Number(used);if(cacheNext.has(k))return cacheNext.get(k);const arr=legalMoves(s).map(a=>dispatch(s,a));if(!used)for(const c of s.cars)if(canLift(s,c.id)){const r=tow(s,c.id);if(r.ok)arr.push(r)}if(!s.extraSlotUsed&&canBuyBay(s))arr.push({bay:true,after:extraBay(s)});cacheNext.set(k,arr);return arr};
 function tryRoad(r,s,p,slot,track){const q=new Map(p);let b=0n;for(const c of s.cars)b|=codes.get(c.id).bit;for(const i of p.values())b|=bit[24+i];
 const boats=s.boats.map(q=>q?.loaded||0);for(const e of r.events){if(e.type==='depart'||e.type==='arrive'){boats[e.dock]=0;continue}if(e.type!=='board'&&e.type!=='wait')continue;let fk;if(q.has(e.id)){const a=q.get(e.id);fk='w'+a+'/0';q.delete(e.id);b&=~bit[24+a]}else {fk=codes.get(e.id).p;b&=~codes.get(e.id).bit}
 let dst,obs=b;if(e.type==='wait'){dst='w'+slot;q.set(e.id,slot);b|=bit[24+slot]}else{dst='d'+e.dock+e.slot;for(let j=0;j<boats[e.dock];j++)obs|=bit[30+4*e.dock+j];boats[e.dock]++;}
 if(!(r.towed&&e.id===r.carIds[0]&&fk[0]==='g')&&!has(fk+'/'+dst,obs)){if(track)obsKeys.add(fk+'/'+dst+':'+obs.toString(16));return null}} return q;}
 // Unsafe states in a superseded history cannot withdraw an ordinary move.
 // The return value fails the *build* if no safe allocation policy exists.
 function go(s,p,used,mark=false){if(s.status==='won')return true;const k=key(s,p,used);if(seen.has(k)&&!mark)return seen.get(k);if(!mark&&++visited>Number(process.env.BUDGET||350000)){budget=true;return false}if(mark&&visitedSet.has(k))return true;if(mark)visitedSet.add(k);
 const arr=actions(s,used);for(const r of arr){if(r.bay){if(!go(r.after,p,used,mark)){if(!mark)seen.set(k,false);return false;}continue}
 const id=r.carIds[0],wait=r.events.some(e=>e.type==='wait'),def=wait?chooseWaitingSlot(s,{id,color:s.cars.find(c=>c.id===id).color},p):null,taken=new Set(p.values()),pickKey=phys(s,p)+';'+codes.get(id).i.toString(16);
 let opts=wait?[def,...openWaitingSlots(s,p),0,1,3,4,2].filter((i,j,a)=>i!=null&&i>=0&&!taken.has(i)&&a.indexOf(i)===j):[null];
 // For ordinary 0.4.4 early geometry preserve the majority flow; alternate
 // bay choice is allowed, but never changes number of logical spaces.
 if(mark){if(res.has(k+';'+Number(!!r.towed)+';'+id))opts=[res.get(k+';'+Number(!!r.towed)+';'+id)];else opts=[def];}
 let picked=false;
 for(const n of opts){const q=tryRoad(r,s,p,n,!mark);if(!q)continue;if(go(r.after,q,used||!!r.towed,mark)){picked=true;
 if(wait&&n!==def){if(mark){const key=pickKey+';'+Number(used)+';'+Number(!!r.towed);out[key]=n;}else res.set(k+';'+Number(!!r.towed)+';'+id,n);}break;}}
 if(!picked){if(!mark){seen.set(k,false);dead++;}return false;}}
 if(!mark){seen.set(k,true);success++;}return true;}
 const init=initial(l),out={},visitedSet=new Set;const ok=go(init,new Map(),false);if(ok){const checked=go(init,new Map(),false,true);if(!checked)throw Error('policy walk mismatch L'+l.number)}
 bindings[l.id]=out;const row={n:l.number,ok,checked:visited,seen:seen.size,logical:cacheNext.size,dead,success,certifiedStates:visitedSet.size,overrides:Object.keys(out).length,budget,gaps:obsKeys.size};rows.push(row);
 console.log(JSON.stringify(row));fs.writeFileSync(arg[2]||'/tmp/045joint.json',JSON.stringify(bindings));fs.writeFileSync((arg[2]||'/tmp/045joint.json')+'.rows',JSON.stringify(rows));if(!ok)fs.writeFileSync((arg[2]||'/tmp/045joint.json')+'.invalid-'+l.number,JSON.stringify([...obsKeys]));}
