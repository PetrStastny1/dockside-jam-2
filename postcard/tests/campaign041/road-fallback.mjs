/** Offline level-design fast rejection against the current path atlas. A
 * candidate still requires the separate swept-geometry and tow audits. */
import fs from 'node:fs'; import path from 'node:path'; import {initial,dispatch,extraBay,legalMoves} from '../../rework-core.mjs';import {evaluate} from '../campaign04/model.mjs'; import {candidate,bounds,briefs} from './select.mjs';
const atlas=JSON.parse(fs.readFileSync(process.env.ROAD_ATLAS||'three-atlas.json'));
for(let f of (process.env.ROAD_ATLAS||!fs.existsSync('.motion041')?[]:fs.readdirSync('.motion041')).filter(f=>/^repair-\d+\.json$/.test(f))){try {let d=JSON.parse(fs.readFileSync('.motion041/'+f));
for(let [k,rows] of Object.entries(d)){let a=atlas[k]??=[],seen=new Set(a.map(e=>e.mask)); for(let e of rows)if(!seen.has(e.mask)){a.push(e);seen.add(e.mask);}atlas[k]=a;}}catch{}}
const masks=Object.fromEntries(Object.entries(atlas).map(([k,a])=>[k,a.map(q=>BigInt('0x'+q.mask))])),maskCache=new Map();
const bit=n=>1n<<BigInt(n),seat=(d,i)=>bit(30+4*d+i),wb=i=>bit(24+i),DIR={N:0,W:1,S:2,E:3};
function check(level,limit=4){let gaps=new Set,seen=new Set,steps=0;
 const ids=new Map(level.cars.map(c=>{const dir=DIR[c.dir],p=c.x+4*c.y;return [c.id,{b:bit(2*p+dir%2),k:'g'+c.x+c.y+(dir%2)+'/'+dir}]}));
 function ok(k,m){let x=k+':'+m.toString(16);let res=maskCache.get(x);if(res==null){res=!!masks[k]?.some(q=>(q&m)===0n);maskCache.set(x,res);}if(!res)gaps.add(x);}
 function walk(s,Q){if(gaps.size>limit)return;const sig=JSON.stringify([s.cars.map(c=>c.id),s.boats.map(b=>b?[b.index,b.loaded]:null),s.waiting.map(c=>[c.id,Q.get(c.id)]),s.relays]);if(seen.has(sig))return;seen.add(sig);if(s.waiting.some((c,i)=>Q.get(c.id)!==i))walk(s,new Map(s.waiting.map((c,i)=>[c.id,i])));
 for(let [car] of legalMoves(s)){if(gaps.size>limit)break;let r=dispatch(s,car),q=new Map(Q),m=0n;for(let c of s.cars)m|=ids.get(c.id).b;for(let i of q.values())m|=wb(i);let ships=s.boats.map(b=>{let m=0n;if(b)for(let i=0;i<b.loaded;i++)m|=seat(b.dock,i);return m;});for(let e of r.events){if(e.type==='depart'||e.type==='arrive'){ships[e.dock]=0n;continue;}if(e.type!=='board'&&e.type!=='wait')continue;let i=q.get(e.id),from=i==null?ids.get(e.id).k:'w'+i+'/0';m&=~(i==null?ids.get(e.id).b:wb(i));q.delete(e.id);if(e.type==='board'){ok(from+'/d'+e.dock+e.slot,m|ships[e.dock]);ships[e.dock]|=seat(e.dock,e.slot);}else{let j=e.slot;if(m&wb(j)){j=0;while(m&wb(j))j++;}ok(from+'/w'+j,m);m|=wb(j);q.set(e.id,j);}steps++;}
 walk(r.after,q);}}walk(extraBay(initial(level)),new Map());return {gaps:[...gaps],states:seen.size,steps};}
const [kk,out='/tmp/dockside041-spares.json',num='4']=process.argv.slice(2),k=+kk;if(kk==='all'){const first=JSON.parse(fs.readFileSync('evidence/campaign041/first20.json')),rows=first.map(l=>({level:l.number,...check(l,Infinity)}));fs.writeFileSync(out,JSON.stringify(rows));console.log(rows.map(r=>[r.level,r.gaps.length]));process.exit(0);}if(!k)throw Error('pass level number or all');const shapes=(process.env.SHAPES??'0123456789,012345689a,012345679ab,01245679a,01234569b').split(','),colours=(process.env.COLOURS??'2,3,4').split(',').map(Number),spares=[];
let baseline=JSON.parse(fs.readFileSync('evidence/campaign041/selection.json'));let best=1e9,foundGood=0;
for(let j=2000;j<45000&&foundGood<+num;j++)for(let ncol of colours) {let outline=shapes[(j-2000)%shapes.length],opts={j,ncol,outline};let l=candidate(k,j,opts);if(!l)continue;
 let v=evaluate(l);if(k===4&&v.random>=.995)continue;if(Math.abs(v.direct-briefs[k-1][3])>(process.env.DEV?Number(process.env.DEV):.105))continue;if(!bounds(k,v,baseline[k-2]?.direct??0)||(k%10!==9&&(v.direct-(baseline[k]?.direct??v.direct)>.25000000001)))continue;
 let cover=check(l,Math.min(5,best));if(cover.gaps.length>best)continue;best=cover.gaps.length;
 if(!cover.gaps.length)foundGood++;spares.push({k,opts,gaps:cover.gaps,coverage:cover.states,random:v.random,direct:v.direct,record:l});
 fs.writeFileSync(out,JSON.stringify(spares));console.log(k,opts,cover.gaps.length,v.random,v.direct,cover.states);}
