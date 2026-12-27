/** Deterministic constrained search, retaining every original stall, nose, capacity
 * and special mechanic. Phase 1 only swaps paint pairs, swaps/inverts boats and
 * moves the author-specified red/green/etc counts as needed. Candidate prefilter
 * bounds actual queue-side contention, before full independent runtime tests. */
import fs from 'node:fs'; import {evaluate,nose} from '../campaign04/model.mjs';
const a=JSON.parse(fs.readFileSync('evidence/campaign041/first20.json'));const origRows=JSON.parse(fs.readFileSync('evidence/campaign041/balance-20.json')).levels;
const config=k=>k<=6?[2,2]:k<=10||k===15?[2,1]:k<=14?[1,2]:k<=18?[0,2]:k===19?[2,0]:[1,1];
function prep(l){
 let seats=l.ferries.map(d=>d.flatMap((f,b)=>Array.from({length:f.capacity},(_,i)=>({c:f.color,g:f.releaseBy??'',pin:f.manifest?.[i]??'',b}))));
 let ids=l.cars.map(c=>c.id),pidx=l.cars.map(c=>4*c.y+c.x),pc=l.cars.map(c=>c.color),n=ids.length,m=(1<<n)-1,legal=new Int16Array(1<<n);
 for(let mask=1;mask<=m;mask++){let grid=0;for(let i=0;i<n;i++)if(mask>>i&1)grid|=1<<pidx[i];let L=0;for(let i=0;i<n;i++)if((mask>>i&1)&&nose(grid,pidx[i],l.cars[i].dir))L|=1<<i;legal[mask]=L;}
 return {l,ids,n,m,pc,legal,seats};
}
const geos=new Map();
function check(l,cap=config(l.number)){
 const ks=l.cars.map(c=>c.x+','+c.y+c.dir).join('|');let q=geos.get(ks);if(!q){q=prep(l);geos.set(ks,q);}
 const {ids,n,m,legal}=q,pc=l.cars.map(c=>c.color),
 tides=l.ferries.map(d=>d.flatMap((f,b)=>Array.from({length:f.capacity},(_,i)=>({c:f.color,g:f.releaseBy?1<<ids.indexOf(f.releaseBy):0,p:f.manifest?.[i]?ids.indexOf(f.manifest[i]):-1,b}))));
 const reserved=Array(n).fill(-1);for(let d=0;d<2;d++)tides[d].forEach((s,i)=>{if(s.p>=0)reserved[s.p]=d*16+i});
 const eligible=(i,s,d,j)=>s&&s.c===pc[i]&&(reserved[i]>=0?reserved[i]===16*d+j:s.p<0);
 const dest=(i,A,B,left)=>{let a=tides[0][A],b=tides[1][B];return eligible(i,a,0,A)&&!(a.g&left)?0:eligible(i,b,1,B)&&!(b.g&left)?1:-1;};
 const pick=(i,A,B,Q)=>{
 if(reserved[i]>=0)return reserved[i]>>4;
 const seats=[];for(let d=0;d<2;d++){const j=d?B:A;for(let k=j;k<tides[d].length;k++)if(eligible(i,tides[d][k],d,k))seats.push((k-j)*2+d);}
 seats.sort((x,y)=>x-y);let skip=Q.filter(v=>pc[v[0]]===pc[i]&&reserved[v[0]]<0).length;
 return seats.length?seats[Math.min(skip,seats.length-1)]%2:-1;};
 const seen=new Set();let fail=null,mx=[0,0],boarded=0;
 function visit(mask,A,B,Q,qm){
 if(fail)return;let k=mask+'|'+A+'|'+B+'|'+Q.map(v=>v[0]*2+v[1]).join(',');if(seen.has(k))return;seen.add(k);
 let pending=mask|qm;
 for(let o=legal[mask];o;o&=o-1){let i=31-Math.clz32(o&-o),d=dest(i,A,B,pending),M=mask^(1<<i),O=Q.slice(),X=A,Y=B,W=qm;
 if(d<0){if(Q.length>=l.waitingCapacity)continue;let side=pick(i,A,B,Q);if(side<0){fail='no projected seat';return};let count=1+Q.filter(v=>v[1]===side).length;mx[side]=Math.max(mx[side],count);if(count>cap[side]){fail='excess '+side;return;}O.push([i,side]);W|=1<<i;}
 else{if(d===0)X++;else Y++;
 while(1){let w=O.findIndex(([p])=>dest(p,X,Y,M|W)>=0);if(w<0)break;const [p,side]=O[w];let board=dest(p,X,Y,M|W);if(board!==side){fail='cross '+p;return};if(board===0)X++;else Y++;W^=1<<p;O.splice(w,1);boarded++;}
 }visit(M,X,Y,O,W);if(fail)return;}
 }visit(m,0,0,[],0);
 return{ok:!fail,fail,mx,states:seen.size,boarded};
}
export {check,config};
if(process.argv[2]==='base'){for(let l of a)console.log(l.number,check(l));}
if(process.argv[2]==='search'){
 const ids=process.argv[3].split(',').map(Number),budget=+process.argv[4]||10000,phase=+process.argv[5]||0;
 let seed=0x43333+(+process.argv[6]||0),random=()=>{let t=seed=(Math.imul(seed,1664525)+1013904223)|0;return(t>>>0)/4294967296},R=n=>Math.floor(random()*n),one=a=>a[R(a.length)],shuffle=a=>a.map(x=>[random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const specs=new Map();
 for(let k of ids){let base=a[k-1],prev=origRows[k-2]?.directFirstPct/100,next=origRows[k]?.directFirstPct/100,ideal=origRows[k-1].directFirstPct/100;
 const paint=[...new Set(base.cars.map(c=>c.color))],G=base.cars.reduce((m,c)=>m|1<<(c.y*4+c.x),0);let found=0,best=Infinity,count=0;
 const name='/tmp/dj43-level-'+k+'.json';if(fs.existsSync(name)){let old=JSON.parse(fs.readFileSync(name));best=old.err;}
 for(let j=0;j<budget;j++){let l={...base,cars:base.cars.map(c=>({...c})),ferries:base.ferries.map(d=>d.map(f=>({...f,manifest:f.manifest?.slice()})))};
 if(j>0&&phase>0&&random()<.8){
 // Constrain the two timetables to disjoint paints, except two-colour levels
 // may need to alternate paints to retain meaningful decisions.
 let palette=shuffle(paint),split=1+R(palette.length-1),dc=[palette.slice(0,split),palette.slice(split)];
 let originalColors=l.cars.map(c=>c.color);
 if(phase>=3&&random()<.65){let c=shuffle(l.cars);let cols=shuffle(paint);for(let z=0;z<c.length;z++)c[z].color=z<cols.length?cols[z]:one(cols);}

 // Preserve original paints for most candidates; stochastic repainting only when necessary.
 if(random()<(phase>=2?.74:.32)&&k!==3&&k!==5){let t=R(5)+1;while(t--){let c=one(l.cars);let other=paint.filter(v=>v!==c.color);c.color=one(other)}}
 if(paint.some(v=>!l.cars.some(c=>c.color===v)))continue;
 let fsched=dc.map(colors=>{let boats=[];for(let color of colors){let n=l.cars.filter(c=>c.color===color).length;while(n){let capacity=(n<=4&&random()<.75)?n:1+R(Math.min(4,n));boats.push({color,capacity});n-=capacity;}}return shuffle(boats);});if(phase>=2&&random()<.86){
  let bags=[[],[]];for(let color of palette){let n=l.cars.filter(c=>c.color===color).length;let side=R(2),split=random()<.65&&n>=2?1+R(n-1):n;
   for(let j=0;j<2;j++){let rem=j?n-split:split;while(rem){let v=random()<.6?Math.min(4,rem):1+R(Math.min(4,rem));bags[side^j].push({color,capacity:v});rem-=v;}}
  }if(!bags[0].length||!bags[1].length)continue;fsched=bags.map(shuffle);
 }l.ferries=fsched;
 let oldGate=base.ferries.flat().find(f=>f.releaseBy)?.releaseBy,oldPin=base.ferries.flat().map(f=>f.manifest?.find(Boolean)).find(Boolean);
 if(oldGate){let gated=R(2),pilots=l.cars.filter(c=>c.color===fsched[1-gated][0].color);if(!pilots.length)continue;
 if(k===4)pilots=pilots.filter(c=>!nose(G,4*c.y+c.x,c.dir));if(k===3)pilots=pilots.filter(c=>c.id===base.demoCar);if(!pilots.length)continue;
 fsched[gated][0].releaseBy=(pilots.find(c=>c.id===oldGate)||one(pilots)).id;}
 if(oldPin){let d=R(2),f=phase>=3&&k>6?one(fsched[d]):fsched[d][0],possible=l.cars.filter(c=>c.color===f.color);
 if(k===6)possible=possible.filter(c=>!nose(G,c.y*4+c.x,c.dir));if(k===5)possible=possible.filter(c=>c.id===base.demoCar);if(!possible.length)continue;f.manifest=Array(f.capacity).fill(null);f.manifest[phase>=3&&k>6?R(f.capacity):0]=(possible.find(c=>c.id===oldPin)||one(possible)).id;}
 }else if(j>0){
 if(random()<.33){let d=R(2);l.ferries[d]=shuffle(l.ferries[d]);}if(random()<.15&&k!==3&&k!==5)l.ferries.reverse();
 let total=1+R(phase?9:5);while(total--){let p=one(l.cars),q=one(l.cars);[p.color,q.color]=[q.color,p.color];}
 if(k===3&&l.ferries.flat().find(f=>f.releaseBy)?.releaseBy!==base.demoCar)continue;
 let invalid=false;for(let d=0;d<2;d++)for(let f of l.ferries[d]){
 if(f.releaseBy){let good=l.cars.filter(c=>c.color===l.ferries[1-d][0].color);if(k===3)good=good.filter(c=>c.id===base.demoCar);if(k===4)good=good.filter(c=>!nose(G,4*c.y+c.x,c.dir));if(!good.length){invalid=true;break;}
 f.releaseBy=(good.find(c=>c.id===f.releaseBy)||one(good)).id;}
 if(f.manifest){let good=l.cars.filter(c=>c.color===f.color);if(k===5)good=good.filter(c=>c.id===base.demoCar);if(k===6)good=good.filter(c=>!nose(G,4*c.y+c.x,c.dir));if(!good.length){invalid=true;break;}
 f.manifest=f.manifest.map(pin=>pin?(good.find(c=>c.id===pin)||one(good)).id:null);}
 }if(invalid)continue;
 }
 // Only first ship teaches keys/tickets in the first few levels.
 if((k===3||k===4)&&!l.ferries.some(d=>d[0].releaseBy))continue;
 if((k===5||k===6)&&!l.ferries.some(d=>d[0].manifest))continue;
 const configs=[config(k)];if(phase>0)for(let left=0;left<=2;left++){let right=l.waitingCapacity-left;if(right<0||right>2||left===config(k)[0])continue;configs.push([left,right]);}
 for(let cap of configs){let ck=check(l,cap);if(!ck.ok)continue;count++;
 let ev=evaluate(l);let D=ev.direct,U=ev.random;if(U===0||([1,2,3,5].includes(k)&&U<1-1e-10)||([4,6].includes(k)&&U>=1)||((k>=6&&k<10)&&D<.7)||(k===10&&D<.4)||(k>=11&&k<20&&(D<.5||D>.75+1e-10))||(k===20&&(D<.15||D>.3))||(k>=11&&U>.5+1e-10)||(k>=8&&ev.traps<2)||(k%10&&prev-D>.25+1e-10)||((k+1)%10&&D-next>.25+1e-10))continue;
 let changes=l.cars.filter((c,i)=>c.color!==base.cars[i].color).length,boatDiff=0;for(let d=0;d<2;d++){for(let i=0;i<Math.max(l.ferries[d].length,base.ferries[d].length);i++){let a=l.ferries[d][i],b=base.ferries[d][i];if(JSON.stringify(a)!==JSON.stringify(b))boatDiff++;}}
 let err=changes*.8+boatDiff*1.3+Math.abs(D-ideal)*5+Math.abs(U-origRows[k-1].randomPct/100)*2+(cap[0]!==config(k)[0]?1.2:0);
 if(err>=best-1e-9)continue;best=err;found++;
 const rec={k,j,phase,err,cap,changes,boatDiff,D,U,traps:ev.traps,ck,level:l};fs.writeFileSync(name,JSON.stringify(rec));console.log('FOUND',k,JSON.stringify({...rec,level:undefined}));if(err<1e-8)break;}
 if(best<1e-8)break;
 }console.log('END',k,'viable',count,'found',found,best);}
}
