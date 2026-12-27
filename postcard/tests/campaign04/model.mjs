// Independent, data-only oracle. No calls to the game rules or its pathfinder.
export const W=4,H=3,V={N:[0,-1],W:[-1,0],E:[1,0],S:[0,1]};
export const pop=x=>{let n=0;while(x){x&=x-1;n++;}return n;};
const adj=Array.from({length:12},(_,p)=>Object.values(V).map(([dx,dy])=>{let x=p%4+dx,y=(p>>2)+dy;return x>=0&&x<4&&y>=0&&y<3?1<<(x+4*y):0;}).reduce((a,b)=>a|b));
const open=new Uint16Array(4096);
for(let mask=0;mask<4096;mask++){let free=4095^mask,a=free&15,b=0;while(a!==b){b=a;for(let i=0;i<12;i++)if(b&(1<<i))a|=adj[i]&free;}open[mask]=a;}
export function nose(mask,p,dir){if(p<4&&dir==='N')return true;const [dx,dy]=V[dir],x=p%4+dx,y=(p>>2)+dy;return x>=0&&x<4&&y>=0&&y<3&&(open[mask]&(1<<(y*4+x)));}
export function evaluate(L,{trace=false}={}){
 const cars=Array(12),P=Object.fromEntries(L.cars.map(c=>[c.id,c.y*4+c.x])),reserved=Array(12),tides=L.ferries.map(d=>{let arr=[];for(let boat=0;boat<d.length;boat++)for(let slot=0;slot<d[boat].capacity;slot++){const pin=d[boat].manifest?.[slot];arr.push({color:d[boat].color,boat,slot,gate:d[boat].releaseBy==null?0:1<<P[d[boat].releaseBy],pin:pin==null?-1:P[pin],last:slot===d[boat].capacity-1});}return arr;});
 for(let d=0;d<2;d++)tides[d].forEach((seat,i)=>{if(seat.pin>=0)reserved[seat.pin]=d*16+i;});let initialMask=0;for(let c of L.cars){const p=P[c.id];cars[p]=c;initialMask|=1<<p;}
 const noseCache=new Int16Array(4096).fill(-1),seats=(m)=>{if(noseCache[m]!==-1)return noseCache[m];let n=0;for(let p=0;p<12;p++)if((m>>p&1)&&nose(m,p,cars[p].dir))n|=1<<p;return noseCache[m]=n;};
 const dest=(p,a,b,pending)=>{for(let d=0;d<=1;d++){const i=d?b:a,s=tides[d][i];if(s&&!(s.gate&pending)&&s.color===cars[p].color&&(reserved[p]!=null?reserved[p]===d*16+i:s.pin<0))return d;}return -1;};
 const memo=new Map();let states=0,losing=0;
 function dp(mask,a,b,q){if(!mask){const win=(q.length===0&&a===tides[0].length&&b===tides[1].length);return {win:+win,caut:+win,direct:+win,choice:-1,traps:0,death:!win};}
 const key=mask+'|'+a+'|'+b+'|'+q.join(','),seen=memo.get(key);if(seen)return seen;states++;
 const n=seats(mask),moves=[],pending=q.reduce((u,p)=>u|1<<p,mask);let opt=-1,bestTrap=-1,good=0,nov=0,total=0,totalC=0,maxScore=-Infinity;
 for(let opts=n;opts;opts&=opts-1){const p=31-Math.clz32(opts&-opts),dock=dest(p,a,b,pending),nextMask=mask^(1<<p);if(dock<0&&q.length>=L.waitingCapacity)continue;
 let A=a,B=b,Q=q;if(dock<0)Q=q.concat(p);else{if(dock===0)A++;else B++;if(q.length){Q=q.slice();let left=pending^(1<<p);for(;;){let j=L.waitingPolicy==='fifo'?(Q.length&&dest(Q[0],A,B,left)>=0?0:-1):Q.findIndex(v=>dest(v,A,B,left)>=0);if(j<0)break;if(dest(Q[j],A,B,left)===0)A++;else B++;left^=1<<Q[j];Q.splice(j,1);}}}
 const r=dp(nextMask,A,B,Q),opened=pop(seats(nextMask)&~n),direct=dock>=0,soon=tides.some((t,i)=>{const u=i?b:a;const s=t.slice(u+1).find(x=>x.boat!==t[u]?.boat);return s?.color===cars[p].color;});
 const score=direct?(6+(tides[dock][dock?b:a].last?3:0)+(reserved[p]!=null?2:0)+Math.min(opened,2)):(Math.min(opened,2)+(soon?1:0));maxScore=Math.max(maxScore,score);moves.push({p,r,score,direct,tempt:direct||opened>0||soon,next:[nextMask,A,B,Q]});total+=r.win;}
 let isTrap=moves.some(e=>e.tempt&&e.r.win===0)&&moves.some(e=>e.r.win>0);
 for(let e of moves){if(e.r.win>0&&e.r.traps>bestTrap){bestTrap=e.r.traps;opt=e;}if(e.score===maxScore){totalC+=e.r.caut;good++;}nov+=e.r.caut;}
 const immediate=moves.filter(e=>e.direct); const policy=immediate.length?immediate:moves; const direct=policy.length?policy.reduce((v,e)=>v+e.r.direct,0)/policy.length:0;
 const R={direct,win:moves.length?total/moves.length:0,caut:moves.length?(0.9*totalC/good+0.1*nov/moves.length):0,choice:opt?.p??-1,traps:isTrap+(opt===-1?0:bestTrap),isTrap};if(trace&&opt!==-1){R.next=opt.next;if(isTrap)R.trapMove=moves.find(e=>e.tempt&&e.r.win===0)?.p;}if(R.win===0)losing++;memo.set(key,R);return R;}
 let args=[initialMask,0,0,[]],r=dp(...args),out={random:r.win,direct:r.direct,cautious:r.caut,states,losing,traps:r.traps,solution:[],trapExamples:[]};if(trace){while(args[0]){let cur=dp(...args);if(!cur.next)break;if(cur.isTrap)out.trapExamples.push({after:[...out.solution],wrong:cars[cur.trapMove].id});out.solution.push(cars[cur.choice].id);args=cur.next;}}return out;
}
