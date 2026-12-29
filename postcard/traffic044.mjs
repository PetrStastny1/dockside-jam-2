import {occupiedDrive,occupiedStop,sweptClear} from "./traffic-bounds046.mjs";
import {ACC} from "./motion044.mjs";
// Continuous time/space reservations. All times are seconds in the same scene clock.
// A certificate covers the full two OBBs, not just a distance between their centres.
const W=.247, L=.531, R=Math.hypot(W+.022,L+.022), EPS=.00025;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const ease=t=>t*t*t*(10+t*(-15+6*t));
const spans=new WeakMap(), Q=16384;
const duration=d=>d.duration??d.T;
function envelope(d){
 let c=spans.get(d);
 if(!c){c={cache:new Map(),linear:d.maxLinear??12,angular:d.maxAngular??30,T:duration(d)};spans.set(d,c);}
 return c;
}
function poseAt(d,t){
 const e=envelope(d),end=e.T;
 let key=t<=0?-1:t>=end?-2:Math.round(t*Q);const hold=d.stillDuring;
 if(key>=0&&hold&&key>=hold.lo&&key<=hold.hi)key=-3;
 let p=e.cache.get(key);
 if(!p){
   let u=key===-1?0:key===-2?end:key===-3?hold.t:clamp(key/Q,0,end);
   const a=d.sampleFootprint?d.sampleFootprint(u):d.sample?d.sample(u):d.pose(u);
   p={x:a.x??a.p.x,z:a.z??a.p.z,c:Math.cos(a.yaw),s:Math.sin(a.yaw)};
   if(e.cache.size>24000)e.cache.clear();e.cache.set(key,p);
 }
 return p;
}
function sat(p,q,padA=0,padB=0){
 const dx=q.x-p.x,dz=q.z-p.z,c=Math.abs(p.c*q.c+p.s*q.s),s=Math.abs(p.s*q.c-p.c*q.s),aw=W+padA,al=L+padA,bw=W+padB,bl=L+padB;
 return Math.max(Math.abs(dx*p.c-dz*p.s)-aw-bw*c-bl*s,Math.abs(dx*p.s+dz*p.c)-al-bw*s-bl*c,Math.abs(dx*q.c-dz*q.s)-bw-aw*c-al*s,Math.abs(dx*q.s+dz*q.c)-bl-aw*s-al*c);
}
const stops=new WeakMap();
const stop=(p,start,end)=>{let box=stops.get(p);if(!box)stops.set(p,box=occupiedStop(p));return {p,box,start,end,V:0,omega:0};};
function moving(d,start,end){const e=envelope(d);if(e.sweep===undefined)e.sweep=occupiedDrive(d);return {d,sweep:e.sweep,start,end,V:e.linear,omega:e.angular};}
const sample=(s,t)=>s.p??poseAt(s.d,t-s.start);
function hit(a,b,lo,hi,canReject,margin=0,provenAfter=Infinity){
 if(hi<lo-1e-8)return null;
 const sumV=a.V+b.V,sumO=a.omega+b.omega;
 const both=!!a.d&&!!b.d,pad=both?.022:0;
 if(sumV+sumO===0)return sat(sample(a,lo),sample(b,lo),pad,pad)>EPS+margin?null:lo;
 const D=sumV+sumO*R,leafBand=2*(EPS+D*(Math.max((hi-lo)/16384,.00012)*.5+2/Q));
 function interval(x,y,depth){
   if(x>=provenAfter||((a.sweep||b.sweep)&&y-x>.07&&sweptClear(a,b,x,y,leafBand+margin)))return null;
   const t=(x+y)/2,half=(y-x)/2+1/(2*Q);
   const p=sample(a,t),q=sample(b,t);const dx=p.x-q.x,dz=p.z-q.z,dist2=dx*dx+dz*dz;
   const radius=2*R+sumV*half+EPS+margin;if(dist2>radius*radius)return null;
   const gap=sat(p,q,pad,pad);if(gap>EPS+margin+D*half)return null;
   if(gap>.008&&(a.d?.speedUpper||b.d?.speedUpper)){
    // A settled staging hold has exactly zero speed and yaw rate. Its speed
    // envelope on the two easing shoulders is bounded by the larger endpoint
    // derivative because the derivative is monotone on each shoulder.
    const extra=1/Q,ka=a.d?.speedUpper?.(x-a.start-extra,y-a.start+extra)??1,
     kb=b.d?.speedUpper?.(x-b.start-extra,y-b.start+extra)??1;
    const local=(a.V+a.omega*R)*ka+(b.V+b.omega*R)*kb;
    if(gap>leafBand+margin+local*half)return null;
   }
   if(gap<=EPS+margin||depth>=14||y-x<.00012)return t;
   const l=interval(x,t,depth+1);return l??interval(t,y,depth+1);
 }
 return interval(lo,Math.max(lo,hi),0);
}
function jobTimeline(jobs,id,now,releaseAt){
 const groups=new Map();let born=now, latest=now;
 for(const j of jobs){
   if(j.id===id){born=Math.max(born,j.end);continue}
   let a=groups.get(j.id);if(!a)groups.set(j.id,a=[]);a.push(j);latest=Math.max(latest,j.end);
 }
 const seg=[];
 for(const a of groups.values()){
   a.sort((x,y)=>x.start-y.start);const j0=a[0];
   if(j0.start>now)seg.push(stop(poseAt(j0.drive,0),now,j0.start));
   for(let i=0;i<a.length;i++){
     const j=a[i],next=a[i+1];if(j.end>=now){
       // Crane transfer holds the road exclusively. While fully suspended
       // above the chassis-height envelope, it can pass over a parked car;
       // keep its vertical lift/landing footprint and the usual parked tails.
       if(j.drive.tow&&j.drive.groundSegments){for(const [lo,hi] of j.drive.groundSegments)if(j.start+hi>=now)seg.push(stop(poseAt(j.drive,lo),j.start+lo,j.start+hi));}
       else seg.push(moving(j.drive,j.start,j.end));
     }
     const release=releaseAt?.(j);const expires=Math.min(next?.start??Infinity,Number.isFinite(release)?release:Infinity);
     if(expires>Math.max(j.end,now))seg.push(stop(poseAt(j.drive,duration(j.drive)),Math.max(j.end,now),expires));
   }
 }
 return {born,seg,latest};
}
// A staged path rejoins the anchor at the same clock instant after its stop.
// Reuse that suffix only when the two wall times align and an EXTRA clearance
// certificate covers every contact test in it, including old rounding/leaves.
function alignedSuffix(tl,a,b,lo,hi){
 const anchor=tl.staging,m=a.d;if(!anchor||!m?.tailLocal||Math.abs(a.start+m.tailShift-anchor.start)>1e-8)return Infinity;
 const gate=a.start+m.tailLocal+2/Q+.0000001;
 const start=Math.max(lo,gate);if(hi-start<.16)return Infinity;
 let r=anchor.checks.get(b);if(!r)anchor.checks.set(b,r={from:Infinity,failedAt:-Infinity});
 if(start>=r.from)return gate;
 if(start<=r.failedAt-1e-7)return r.from; // robust proof failed; no presumption of a collision
 const cap=Math.min(r.from,Math.min(anchor.end,b.end));if(cap<=start)return r.from;
 const D=anchor.seg.V+b.V+(anchor.seg.omega+b.omega)*R,band=.010+3*(EPS+D*(Math.max((hi-lo)/16384,.00012)*.5+3/Q));
 if(hit(anchor.seg,b,start,cap,false,band)===null){r.from=start;return gate;}
 r.failedAt=Math.max(r.failedAt,start);return r.from;
}
function conflict(tl,d,start,now,canReject){
 const end=start+duration(d),horizon=Math.max(end,tl.latest);
 const segments=[moving(d,start,end)];
 if(start>tl.born)segments.push(stop(poseAt(d,0),tl.born,start));
 if(horizon>end)segments.push(stop(poseAt(d,duration(d)),end,horizon));
 // The first (unshifted) booking needs the original witness time to construct
 // rolling yields. The remaining probes consume ONLY a yes/no conflict. On
 // these, recheck the last blocking pair first. Its stored witness is only a
 // hint, never a rejection: a newly measured, strictly penetrating pair of
 // boxes after both quantisation margins must establish the collision.
 const old=canReject&&tl.blocker;
 function against(i,b,hint){
   const a=segments[i];if(!a)return null;
   const lo=Math.max(now,a.start,b.start),hi=Math.min(horizon,a.end,b.end);if(hi<lo)return null;
   let bad=null;
   if(hint){
     const pad=a.d&&b.d?.022:0,round=(a.V+b.V+(a.omega+b.omega)*R)/Q;
     const solid=t=>{t=clamp(t,lo,hi);return sat(sample(a,t),sample(b,t),pad,pad)<-2*round-EPS?t:null};
     bad=solid(hint.time)??solid(a.start+hint.local);
   }
   if(bad===null){const after=canReject&&a.d?.tailLocal?alignedSuffix(tl,a,b,lo,hi):Infinity;bad=hit(a,b,lo,hi,canReject,0,after);}if(bad===null)return null;
   tl.blocker={i,b,time:bad,local:bad-a.start};return {time:bad,lo,hi,active:!!a.d};
 }
 if(old){const v=against(old.i,old.b,old);if(v)return v;}
 for(let i=0;i<segments.length;i++)for(const b of tl.seg){
   if(old&&old.i===i&&old.b===b)continue;const v=against(i,b);if(v)return v;
 }
 return null;
}
function rollingYield(base,delay,through){
 const T=duration(base),finish=clamp(through-.08,.30,T);const span=Math.min(finish,Math.max(.85,1.35*delay)),offset=finish-span;
 if(span<.3||delay/span>1.3)return null;
 const wallAt=u=>u+delay*ease(clamp((u-offset)/span,0,1));
 const inverse=(t,timeOnly=false)=>{
   if(t<=offset)return timeOnly?Math.max(0,t):[Math.max(0,t),1,0];if(t>=finish+delay)return timeOnly?Math.min(T,t-delay):[Math.min(T,t-delay),1,0];
   let lo=offset,hi=finish,u=clamp(t-delay*.5,lo,hi),q=0,g=0,r=0;
   for(let i=0;i<8;i++){
     q=clamp((u-offset)/span,0,1);g=1+delay/span*30*q*q*(1-q)*(1-q);
     r=u+delay*ease(q)-t;if(Math.abs(r)<1e-7)break;if(r>0)hi=u;else lo=u;
     const n=u-r/g;u=n>lo&&n<hi?n:(lo+hi)/2;
   }
   if(timeOnly)return u;
   q=clamp((u-offset)/span,0,1);g=1+delay/span*30*q*q*(1-q)*(1-q);
   const h=delay/(span*span)*60*q*(1-q)*(1-2*q);return [u,1/g,-h/(g*g*g)];
 };
 return warped(base,delay,wallAt,inverse,{yieldDelay:delay});
}
function warped(base,delay,wallAt,inverse,meta){
 const foot=base.sampleFootprint??base.sample??base.pose;
 const T=duration(base),get=(t,fast)=>{
   const [u,k,k2]=inverse(t),o=fast&&base.sample?base.sample(u):base.pose(u);
   const acceleration=(o.acceleration??0)*k*k+(o.speed??0)*k2;
   return {...o,turn:(o.turn??0)*k,speed:(o.speed??0)*k,acceleration,acc:o.acceleration!=null?clamp(acceleration/ACC,-1,1):(o.acc??0)*k*k};
 };
 return {...base,T:T+delay,duration:T+delay,wallAt,rampEntryTime:Number.isFinite(base.rampEntryTime)?wallAt(base.rampEntryTime):undefined,
 distanceAtTime:base.distanceAtTime?(t=>base.distanceAtTime(inverse(t,true))):undefined,timeAtDistance:base.timeAtDistance?(s=>wallAt(base.timeAtDistance(s))):undefined,
 spatialBase:base.spatialBase??base,
 sampleFootprint:t=>foot.call(base,inverse(t,true)),
 sample:t=>get(t,true),pose:t=>get(t,false),...meta};
}
const approachBases=new WeakMap();
function makeApproachBasis(base,gate){
 const n=Math.max(6,Math.ceil(gate/.028)),step=gate/n,edge=Math.min(.26,gate/3);
 const speed=Array.from({length:n+1},(_,i)=>base.sample(i*step).speed);if(speed.some(v=>!Number.isFinite(v)))return null;
 const gain=Array.from({length:n+1},(_,i)=>{
   const u=i*step,v=Math.min(speed[i],speed[Math.max(0,i-1)],speed[Math.min(n,i+1)]);
   const surplus=Math.max(0,(v-0.78)/0.78);return ease(clamp(u/edge,0,1))*ease(clamp((gate-u)/edge,0,1))*surplus*surplus/(surplus+.11);
 });
 const norm=gain.reduce((sum,y,i)=>i?sum+(gain[i-1]+y)*step*.5:sum,0);
 return {n,step,gain,norm};
}
function approachCoast(base,gate,maxDelay){
 if(!base.sample||gate<.25||maxDelay<.10)return null;
 let gates=approachBases.get(base);if(!gates)approachBases.set(base,gates=new Map());
 let basis=gates.get(gate);if(basis===undefined){basis=makeApproachBasis(base,gate);if(gates.size>24)gates.clear();gates.set(gate,basis);}if(!basis)return null;
 const {n,step,gain,norm}=basis;
 const delay=Math.min(8.0,maxDelay,norm);if(delay<.10)return null;
 const factor=delay/norm,sum=[0],wall=[0];
 for(let i=0;i<n;i++){sum.push(sum[i]+factor*step*(gain[i]+gain[i+1])*.5);wall.push((i+1)*step+sum[i+1]);}
 const f=(i,q)=>{const a=gain[i],dv=gain[i+1]-a;return sum[i]+factor*step*(a*q+dv*q*q*q*(1-q*.5));};
 const wallAt=u=>{if(u<=0)return 0;if(u>=gate)return u+delay;const i=Math.min(n-1,Math.floor(u/step));return u+f(i,u/step-i);};
 const inverse=(t,timeOnly=false)=>{
   if(t<=0)return timeOnly?0:[0,1,0];if(t>=gate+delay)return timeOnly?Math.min(duration(base),t-delay):[Math.min(duration(base),t-delay),1,0];
   let l=0,h=n;while(h-l>1){let m=(l+h)>>>1;if(wall[m]<=t)l=m;else h=m;}
   let q=clamp((t-wall[l])/(wall[l+1]-wall[l]),0,1),k;
   const a=gain[l],b=gain[l+1]-a;
   for(let j=0;j<4;j++){k=1+factor*(a+b*q*q*(3-2*q));const residual=(l+q)*step+f(l,q)-t;if(Math.abs(residual)<1e-10)break;q=clamp(q-residual/(step*k),0,1);}
   if(timeOnly)return (l+q)*step;
   k=1+factor*(a+b*q*q*(3-2*q));return [(l+q)*step,1/k,-factor*b*6*q*(1-q)/(step*k*k*k)];
 };
 return warped(base,delay,wallAt,inverse,{approachDelay:delay});
}
// Physical staging: real deceleration to a full stop before
// an occupied ramp/crossing. The resulting drive goes through the full SAT scheduler.
// A stopped car is stationary in idle stats; no trickle or cosmetic motion.
function stageBeforeGate(drive, anchor, slowdown, delay){
 const b=slowdown, T=duration(drive), start=anchor-b/2;
 if(start<.08||anchor+b/2>T-.06||delay<b+.12)return null;
 const hold=delay-b;const q0=start+b,q1=q0+hold,last=q1+b;
 const sm=x=>x*x*(3-2*x),I=x=>x*x*x*(1-x*.5), inv=(t,timeOnly=false)=>{
   if(t<=start) return timeOnly?Math.max(0,t):[Math.max(0,t),1,0];
   if(t<q0){const x=(t-start)/b;return timeOnly?start+b*(x-I(x)):[start+b*(x-I(x)),1-sm(x),-6*x*(1-x)/b]}
   if(t<=q1)return timeOnly?anchor:[anchor,0,0];
   if(t<last){const x=(t-q1)/b;return timeOnly?anchor+b*I(x):[anchor+b*I(x),sm(x),6*x*(1-x)/b]}
   return timeOnly?Math.min(T,t-delay):[Math.min(T,t-delay),1,0];
 };
 const wallAt=u=>{if(u<=start)return u;if(u>=anchor+b/2)return u+delay;let lo=start,hi=last;for(let i=0;i<32;i++){const m=(lo+hi)/2;if(inv(m,true)>=u)hi=m;else lo=m}return hi;};
 const speedUpper=(x,y)=>{if(x<=start||y>=last)return 1;if(x>=q0&&y<=q1)return 0;
  let k=0;if(x<q0)k=1-sm((x-start)/b);if(y>q1)k=Math.max(k,sm((y-q1)/b));return k;
 };
 return warped(drive,delay,wallAt,inv,{staged:true,stageWait:hold,stageLocal:anchor,speedUpper,tailLocal:last,tailShift:delay,stillDuring:{lo:Math.ceil(q0*Q),hi:Math.floor(q1*Q),t:(q0+q1)/2},wallAtEnd:u=>Math.abs(u-anchor)<1e-8?q1:wallAt(u)});
}


export function reserveDrive044({jobs=[],id,drive,now=0,earliest=now,minEnd=-Infinity,gateTime=-Infinity,gateOffset=duration(drive),releaseAt,blocked,extraUntil=now,allowYield=true}){
 const tl=jobTimeline(jobs,id,now,releaseAt),T=duration(drive);if(!Number.isFinite(T)||T<=0||!Number.isFinite(now)||!Number.isFinite(earliest))return null;
 const born=Math.max(tl.born,earliest);
 const floor=d=>{const low=Math.max(born,minEnd-duration(d));return gateTime===-Infinity?low:Math.max(low,gateTime-(d.wallAt?d.wallAt(gateOffset):gateOffset));};
 const first=floor(drive);if(!Number.isFinite(first))return null;let best=null;
 const test=(d,s,canReject=true)=>{
   const v=blocked?.(d,s)||conflict(tl,d,s,now,canReject);
   if(!v){const result={start:s,end:s+duration(d),drive:d};if(!best||result.end+.45*result.start<best.end+.45*best.start)best=result;}
   return v;
 };
 const tryApproach=(anchor)=>{
   if(!allowYield||drive.tow||!anchor)return;
   const budget=Math.min(8,anchor.start-Math.max(earliest,tl.born));
   if(budget<.10)return;
   // If the bottleneck is another reserved vehicle rather than the berth,
   // allow the whole first leg to carry a real approach at walking speed.
   const bound=Number.isFinite(gateTime)&&gateTime>earliest?clamp(gateOffset,0,T):T;
   const pts=[bound,.66*bound,.39*bound];
   for(const to of pts)for(const scale of [1,.60,.32]){
     const d=approachCoast(drive,to,budget*scale);if(!d)continue;
     const s=Math.max(floor(d),anchor.end-duration(d));if(s>=best.start-.06||s+duration(d)>anchor.end+.001)continue;
     if(best.start>=earliest+.05&&(s+duration(d))+.45*s>=best.end+.45*best.start)continue;
     if(!test(d,s)&&best.start<earliest+.05)return;
   }
 };
 const tryStage=()=>{
   if(!allowYield||drive.tow||!best||!drive.sample)return;
   const anchor=best,safe=best.start,firstBorn=Math.max(earliest,tl.born);
   if(safe-firstBorn<1.10)return;
   const bg=anchor.drive,rg=Number.isFinite(gateTime)&&bg.wallAt?bg.wallAt(gateOffset):gateOffset;const total=duration(bg),lo=bg.pose(0),upper=Math.max(.35,Math.min(total-.38,Number.isFinite(gateTime)?rg-.22:total-.38));
   tl.staging={start:anchor.start,end:anchor.end,seg:moving(bg,anchor.start,anchor.end),checks:new Map()};
   const span=Math.min(safe-firstBorn,14);
   const attempts=[1,.90,.76,.64,.51,.40,.30,.21];
   for(const a of [.70,.45,.88,.29,.56,.78,.36,.95,.20]){
     const at=upper*a,p=bg.pose(at);
     if(Math.hypot((p.x??p.p.x)-(lo.x??lo.p.x),(p.z??p.p.z)-(lo.z??lo.p.z))<.62)continue;
     const b=Math.min(.62,at-.08,(upper-at)*1.8);
     if(b<.25)continue;
     for(const z of attempts){const delay=span*z;if(Math.max(firstBorn,anchor.end-(total+delay),minEnd-(total+delay))>=best.start-.24)break;const stage=stageBeforeGate(bg,at,b,delay);if(!stage)continue;if(bg.wallAt){const local=stage.wallAt,localEnd=stage.wallAtEnd;stage.wallAt=u=>local(bg.wallAt(u));stage.wallAtEnd=u=>localEnd(bg.wallAtEnd?.(u)??bg.wallAt(u));}
       const t=Math.max(floor(stage),anchor.end-duration(stage));if(t>=best.start-.24||t+duration(stage)>anchor.end+.001)continue;
       if(t>=firstBorn+.05&&(t+duration(stage))+.45*t>=best.end+.45*best.start)continue;
       if(!test(stage,t)&&t<firstBorn+.05)return;
     }
   }
 };


 const initial=test(drive,first,false);if(!initial){tryApproach(best);tryStage();return best;}
 let serial=Math.max(first,tl.latest+.025,extraUntil+.025);for(const seg of tl.seg)if(Number.isFinite(seg.end))serial=Math.max(serial,seg.end+.005);
 let unavailableUntil=initial.until??-Infinity;
 for(let i=1;i<=200;i++){const s=Math.min(serial,first+i*.095);if(s<unavailableUntil-1e-9){if(s>=serial)break;continue;}const obstruction=test(drive,s);if(!obstruction||s>=serial)break;unavailableUntil=obstruction.until??-Infinity;}if(!best&&serial>first+200*.095)test(drive,serial);
 if(allowYield&&initial.active&&!drive.tow){
   const advance=Math.max(0,(best?.start??first+1.6)-first);
   if(advance>.07)for(const delta of [0,Math.min(.24,advance*.3),Math.min(.48,advance*.6)])for(const dly of [.30,.60,1.0,1.5]){
     const variant=rollingYield(drive,dly,initial.time-first);if(!variant)continue;
     const s=Math.max(first+delta,floor(variant));if(best&&(s+duration(variant)+.45*s)>=best.end+.45*best.start)continue;test(variant,s);
   }
 }
 tryApproach(best);tryStage();return best;
}
