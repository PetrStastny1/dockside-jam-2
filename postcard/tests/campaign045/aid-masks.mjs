import fs from 'node:fs';import{initial,legalMoves,dispatch,tow,extraBay}from'../../rework-core.mjs';import{levels as campaign}from'../../rework-levels.mjs';import{dailyLevels}from'../../daily-levels.mjs';import{chooseWaitingSlot,restoreWaitingSlots}from'../../waiting-slots.mjs';import{canLift,canBuyBay,assistKey043}from'../../three-tow-policy.mjs';
const levels=process.env.QA_DAILY?dailyLevels:campaign,arg=process.argv.slice(2),bit=Array.from({length:48},(_,i)=>1n<<BigInt(i)),DIR={N:0,W:1,S:2,E:3},out=[];
for(const l of levels.slice(+(arg[0]||1)-1,+(arg[1]||100))){
 const code=new Map(l.cars.map(c=>{const d=DIR[c.dir],t=4*c.y+c.x;return[c.id,{p:'g'+c.x+c.y+(d%2)+'/'+d,i:t,bit:bit[2*t+d%2]}]})),seen=new Set,pending=[[initial(l),new Map(),false]],req={},keys={},covered={};
 let es=0,invalid=0,bays=0,cranes=0,reloads=0,win=0,fails=[];const key=(s,p,used)=>assistKey043(s)+';'+s.waiting.map(c=>p.get(c.id)??'x').join('')+';'+Number(used);
 while(pending.length){
 const[s,p,used]=pending.pop(),k=key(s,p,used);if(seen.has(k))continue;seen.add(k);if(s.status==='won'){win++;continue;}
 if(process.env.STALE_STATES){const restore=restoreWaitingSlots(s);if(key(s,restore,used)!==k&&[...restore.values()].every(i=>i>=0)){reloads++;pending.push([s,restore,used]);}}
 if(!s.extraSlotUsed&&canBuyBay(s)){bays++;pending.push([extraBay(s),p,used]);}
 const choices=legalMoves(s).map(a=>dispatch(s,a));if(!used)for(const c of s.cars)if(canLift(s,c.id)){const r=tow(s,c.id);if(r.ok){cranes++;choices.push(r)}}
 let base=0n;for(const c of s.cars)base|=code.get(c.id).bit;for(const i of p.values())base|=bit[24+i];
 for(const r of choices){es++;let b=base;const boats=s.boats.map(q=>q?.loaded||0),q=new Map(p);let ok=true;
 for(const e of r.events){if(e.type==='depart'||e.type==='arrive'){boats[e.dock]=0;continue}if(e.type!=='board'&&e.type!=='wait')continue;let fk;
 if(q.has(e.id)){const a=q.get(e.id);fk='w'+a+'/0';q.delete(e.id);b&=~bit[24+a]}else {fk=code.get(e.id).p;b&=~code.get(e.id).bit}
 let dst,obs=b;if(e.type==='wait'){const a=chooseWaitingSlot(s,e,q);if(a<0){invalid++;ok=false;fails.length<3&&fails.push({k,id:e.id,tow:!!r.towed});break}dst='w'+a;q.set(e.id,a);b|=bit[24+a]}else{dst='d'+e.dock+e.slot;for(let j=0;j<boats[e.dock];j++)obs|=bit[30+4*e.dock+j];boats[e.dock]++;}
 if(!(r.towed&&e.id===r.carIds[0]&&fk[0]==='g'))(req[fk+'/'+dst]??=new Set).add(obs.toString(16));}if(ok)pending.push([r.after,q,used||!!r.towed]);}
 }
 const row={level:l.number,states:seen.size,moves:es,invalid,bays,cranes,reloads,win,fails,needs:Object.fromEntries(Object.entries(req).map(([k,a])=>[k,[...a]]))};out.push(row);console.log(l.number,seen.size,es,bays,cranes,invalid);fs.writeFileSync((arg[2]||'/tmp/dj045-aids')+'-'+l.number+'.json',JSON.stringify(row));}
