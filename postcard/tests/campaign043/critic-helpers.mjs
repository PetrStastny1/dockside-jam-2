// Prove the closure of both optional assists. Every reachable helper state
// is visited with exact car identities and physical waiting places. Reserve
// only actions from which EVERY subsequent ordinary road choice has a certified
// chassis path. The crane has a separate vertical three-phase flight; only its
// own lifted car bypasses the ground certificate. With extra space bought,
// reverse / yielding tracks from the previous release are expressly permitted.
// This is an existence/physical-motion test, not a guarantee of winning a puzzle.
import fs from 'node:fs';import {createHash} from 'node:crypto';
import {initial,dispatch,tow,legalMoves,extraBay} from '../../rework-core.mjs';
import {levels} from '../../rework-levels.mjs';import {chooseWaitingSlot,restoreWaitingSlots} from '../../waiting-slots.mjs';import {assistKey043} from '../../three-tow-policy.mjs';
const arg=process.argv.slice(2),read=name=>JSON.parse(fs.readFileSync(name,'utf8')),strict=read('three-forward-atlas.json'),legacy=read('three-extra-043.json'),out={},rows=[],add=(v,k)=>(v[k]??=new Set),bit=n=>1n<<BigInt(n);
const encoded=table=>Object.fromEntries(Object.entries(table).map(([k,arr])=>[k,arr.map(v=>BigInt('0x'+v.mask))]));
const forward=encoded(strict),legacyMask=encoded(legacy),dir={N:0,W:1,S:2,E:3};
const cache=new Map;function road(k,m,extra){const z=k+':'+m.toString(16)+Number(extra);let q=cache.get(z);if(q!=null)return q;q=!!forward[k]?.some(t=>(t&m)===0n)||!!(extra&&legacyMask[k]?.some(t=>(t&m)===0n));cache.set(z,q);return q}
for(const l of levels.slice(+(arg[0]||1)-1,+(arg[1]||20))){
 const at=new Map(l.cars.map(c=>{const i=4*c.y+c.x,d=dir[c.dir],o=d%2;return [c.id,{tile:i,b:bit(i*2+o),k:'g'+c.x+c.y+o+'/'+d}]}));
 const avail=[],yes={},no={},memo=new Map(),seen=new Set();let choices=0,unsafe=0,initialSafe=false;const missing={};
 const physKey=(s,p)=>assistKey043(s)+';'+s.waiting.map(c=>p.get(c.id)??'x').join('');
 function execute(s,r,p){
  const slots=new Map(p);let m=0n;for(const c of s.cars)m|=at.get(c.id).b;for(const i of slots.values())m|=bit(24+i);
  const ships=s.boats.map(b=>{let v=0n;if(b)for(let i=0;i<b.loaded;i++)v|=bit(30+4*b.dock+i);return v}),isExtra=s.extraSlotUsed;
  let ok=true;for(const e of r.events){
   if(['depart','arrive'].includes(e.type)){ships[e.dock]=0n;continue}if(!['wait','board'].includes(e.type))continue;
   const source=slots.has(e.id)?'w'+slots.get(e.id)+'/0':at.get(e.id).k;
   if(slots.has(e.id)){m&=~bit(24+slots.get(e.id));slots.delete(e.id)}else m&=~at.get(e.id).b;
   let ob=m,d;
   if(e.type==='board'){d='d'+e.dock+e.slot;ob|=ships[e.dock];ships[e.dock]|=bit(30+4*e.dock+e.slot);}
   else{const spot=chooseWaitingSlot(s,e,slots);if(spot<0)return null;d='w'+spot;m|=bit(24+spot);slots.set(e.id,spot);}
   if(!(r.towed&&e.id===r.carIds[0]&&source.startsWith('g'))&&!road(source+'/'+d,ob,isExtra)){ok=false;
    const k=source+'/'+d;if(isExtra===!!process.env.HELPER_EXTRA&&process.env.HELPER_MISSING)add(missing,k).add(ob.toString(16));
   }
  }return {slots,ok};
 }
 function future(s,p){
  const k=physKey(s,p);if(memo.has(k))return memo.get(k);
  let ok=true;const clean=restoreWaitingSlots(s);if([...clean.values()].every(i=>i>=0)&&physKey(s,clean)!==k)ok=future(s,clean);for(const a of legalMoves(s)){const r=dispatch(s,a),e=execute(s,r,p);if(!e||!e.ok||!future(r.after,e.slots)){ok=false;break}}
  memo.set(k,ok);return ok;
 }
 function walk(s,p,towed){
  const k=physKey(s,p)+';'+Number(towed);if(seen.has(k))return;seen.add(k);
  // Explore extra restore states conservatively; runtime replays history when known.
  const compact=restoreWaitingSlots(s);if([...compact.values()].every(i=>i>=0)&&physKey(s,compact)!==physKey(s,p))walk(s,compact,towed);
  const record=(flag,ok)=>{avail.push([assistKey043(s),flag,s.status,towed]);choices++;if(!ok)unsafe++;const tab=ok?yes:no,key=assistKey043(s);tab[key]=(tab[key]||0)|flag;};
  for(const a of legalMoves(s)){const r=dispatch(s,a),e=execute(s,r,p);if(e)walk(r.after,e.slots,towed);}
  if(!s.extraSlotUsed&&s.status!=='won'){const bought=extraBay(s);record(4096,bought.status==='playing'&&future(bought,p));walk(bought,p,towed);}
  if(!towed){for(const c of s.cars){const r=tow(s,c.id);if(!r.ok)continue;
   const e=execute(s,r,p);record(1<<at.get(c.id).tile,!!e&&e.ok&&future(r.after,e.slots));if(e)walk(r.after,e.slots,true);}
  }
 }
 const s0=initial(l);walk(s0,new Map(),false);initialSafe=future(s0,new Map());
 for(const key in yes){yes[key]&=~(no[key]||0);if(!yes[key])delete yes[key];}
 const deny=JSON.stringify(no).length<JSON.stringify(yes).length;
 out[l.id]={deny,keys:deny?no:yes};
 const key0=assistKey043(s0),allowedMask=deny?(8191&~(no[key0]||0)):(yes[key0]||0);
 const allowed=(k,f)=>!!((yes[k]||0)&f),eligible=avail.filter(([k,f])=>allowed(k,f)),activeBay=eligible.filter(e=>e[1]===4096),bayOps=avail.filter(e=>e[1]===4096);
 const row={n:l.number,bayPermitted:activeBay.length,bayPossible:bayOps.length,bayWhenLost:activeBay.filter(e=>e[2]==='lost').length,towPermitted:eligible.length-activeBay.length,towPossible:avail.length-bayOps.length,reachableGeometries:seen.size,continuations:memo.size,helperOpportunities:choices,unsafeCandidates:unsafe,initialUnaidedCertified:initialSafe,initialBay:!!(allowedMask&4096),initialTowTargets:l.cars.filter(c=>allowedMask&(1<<at.get(c.id).tile)).map(c=>c.id),allowKeys:Object.keys(yes).length,blockKeys:Object.keys(no).length,bytes:JSON.stringify(out[l.id]).length};
 rows.push(row);console.log(JSON.stringify(row));
 if(process.env.HELPER_MISSING){const path=process.env.HELPER_MISSING+'-'+l.number+'.json';fs.writeFileSync(path,JSON.stringify([{level:l.number,needs:Object.fromEntries(Object.entries(missing).map(([k,v])=>[k,[...v]]))}]));}
}
const dest=arg[2]||'three-tow-043.json';if(process.env.VERIFY_HELPERS){if(JSON.stringify(out)!==fs.readFileSync(dest,'utf8'))throw Error('Stale assist policy: recompute after geometry or timetable change.')}else fs.writeFileSync(dest,JSON.stringify(out));fs.writeFileSync(arg[3]||'evidence/campaign043/helper-closure.json',JSON.stringify({hashes:Object.fromEntries(['three-forward-atlas.json','three-extra-043.json','rework-levels.mjs','waiting-slots.mjs','three-tow-043.json'].map(f=>[f,createHash('sha256').update(fs.readFileSync(f)).digest('hex')])),method:'Reachable geometry states including both helper orders, compact resume variants and every subsequent unaided drive. Crane excludes only its elevated chassis. Only a road motion into/out of a purchased center P3 may use a swept-certified original multi-point route. No outer parking car may yield; unrelated moves still use a strict forward certificate. A purchase that cannot reopen a lost board is not sold.',levels:rows},null,2));
