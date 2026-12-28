/** Build (and separately replay via coverage.mjs) a deterministic rule-transparent parking allocator. A choice of display bay is admissible only when its incoming and every possible outgoing, subsequent player move has a certified path. No moves are hidden and no game rules or capacity changes. */
import fs from 'node:fs';import{initial,legalMoves,dispatch}from'../../rework-core.mjs';import{levels}from'../../rework-levels.mjs';import{preferredDock,slotDock}from'../../waiting-slots.mjs';import{assistKey043}from'../../three-tow-policy.mjs';
const arg=process.argv.slice(2),A=JSON.parse(fs.readFileSync(process.env.QA_BANK||'three-forward-atlas.json')),at=Object.fromEntries(Object.entries(A).map(([k,arr])=>[k,arr.map(r=>BigInt('0x'+r.mask))])),bit=n=>1n<<BigInt(n),DIR={N:0,W:1,S:2,E:3},once=(k,m)=>at[k]?.some(u=>(u&m)===0n),has=(k,m)=>{if(once(k,m))return true;const [f,y,t]=k.split('/');return f[0]==='g'&&t[0]==='d'&&[0,1,2,3,4].some(i=>!(bit(24+i)&m)&&once(f+'/'+y+'/w'+i,m)&&once('w'+i+'/0/'+t,m));};
const bindings={},canonical={},rows=[],allNeeds={};const save=()=>{fs.writeFileSync((arg[2]||'/tmp/dj045-bind.json')+'.restore',JSON.stringify(canonical));fs.writeFileSync(arg[2]||'/tmp/dj045-bind.json',JSON.stringify(bindings));fs.writeFileSync(arg[3]||'/tmp/dj045-alloc.json',JSON.stringify(rows));fs.writeFileSync(arg[4]||'/tmp/dj045-alloc-needs.json',JSON.stringify(Object.entries(allNeeds).map(([k,ms])=>({level:+k,needs:Object.fromEntries(Object.entries(ms).map(([kk,a])=>[kk,[...a]]))}))));};
for(const l of levels.slice(+(arg[0]||21)-1,+(arg[1]||100))){
 const code=new Map(l.cars.map(c=>{const d=DIR[c.dir],t=4*c.y+c.x;return[c.id,{p:'g'+c.x+c.y+(d%2)+'/'+d,i:t,bit:bit(2*t+d%2)}]})),memo=new Map,obj={},sol=new Map,req={},issues={};
 const begin=initial(l);let es=0;
 function add(k,m){(req[k]??=new Set).add(m.toString(16));}
 const prefer=(s,c)=>preferredDock(s,c)===1?[3,4,0,1,2]:[0,1,3,4,2];
 function trial(s,places,r,slot){let b=0n;for(const c of s.cars)b|=code.get(c.id).bit;for(const i of places.values())b|=bit(24+i);
 const boats=s.boats.map(q=>q?.loaded||0),p=new Map(places);let miss=[];
 for(const e of r.events){if(e.type==='depart'||e.type==='arrive'){boats[e.dock]=0;continue}if(e.type!=='board'&&e.type!=='wait')continue;let fk;
 if(p.has(e.id)){const a=p.get(e.id);fk='w'+a+'/0';p.delete(e.id);b&=~bit(24+a)}else {fk=code.get(e.id).p;b&=~code.get(e.id).bit}
 let dst,obs=b;if(e.type==='wait'){dst='w'+slot;p.set(e.id,slot);b|=bit(24+slot)}else{dst='d'+e.dock+e.slot;for(let j=0;j<boats[e.dock];j++)obs|=bit(30+4*e.dock+j);boats[e.dock]++;}
 if(!has(fk+'/'+dst,obs))miss.push([fk+'/'+dst,obs]);}
 return {miss,places:p}}
 function choices(s,p){let res=[],tot=0;for(const [id]of legalMoves(s)){const r=dispatch(s,id),wait=r.events.some(e=>e.type==='wait'),opts=wait?prefer(s,id).filter(i=>![...p.values()].includes(i)):[null],toks=opts.map(slot=>({slot,...trial(s,p,r,slot)}));let best=null;
 for(const t of toks){const fut=visit(r.after,t.places),count=t.miss.length+fut.cost;if(!best||count<best.cost){best={...t,id,after:r.after,cost:count};if(!count)break;}}
 res.push(best);tot+=best.cost;}return {res,cost:tot};}
 function visit(s,p){const k=assistKey043(s)+';'+s.waiting.map(c=>p.get(c.id)).join('');if(memo.has(k))return memo.get(k);const o=choices(s,p);memo.set(k,o);return o}
 function mark(s,p){const k=assistKey043(s)+';'+s.waiting.map(c=>p.get(c.id)).join('');if(sol.has(k))return;sol.set(k,1);
 const rebuild=new Map();for(const c of s.waiting){const i=prefer(s,c.id).find(n=>![...rebuild.values()].includes(n));rebuild.set(c.id,i);}
 const places=s.waiting.map(c=>p.get(c.id)).join(''),base=s.waiting.map(c=>rebuild.get(c.id)).join(''),a=canonical[l.id]??={};
 if(places!==base&&a[assistKey043(s)]==null)a[assistKey043(s)]=places;
 for(const t of visit(s,p).res){es++;for(const[k,m]of t.miss)add(k,m);if(t.slot!==null){const def=prefer(s,t.id).find(i=>![...p.values()].includes(i));if(def!==t.slot)obj[k+';'+code.get(t.id).i.toString(16)]=t.slot;}mark(t.after,t.places);}}
 const result=visit(begin,new Map());mark(begin,new Map());bindings[l.id]=obj;allNeeds[l.number]=req;
 const row={n:l.number,checked:memo.size,states:sol.size,edges:es,cost:result.cost,overrides:Object.keys(obj).length,gaps:Object.values(req).reduce((a,s)=>a+s.size,0)};rows.push(row);console.log(JSON.stringify(row));save();
}
