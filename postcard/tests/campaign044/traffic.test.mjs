import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reserveDrive044 as reserve} from '../../traffic044.mjs';

const clip=(x,l,h)=>Math.max(l,Math.min(h,x));
function line(x,z,X,Z,T=2) {
 const dx=X-x,dz=Z-z,V=Math.hypot(dx,dz)/T,yaw=Math.atan2(dx,dz);
 const sample=t=>{t=clip(t,0,T);return {x:x+dx*t/T,z:z+dz*t/T,yaw,speed:V,acceleration:0,turn:0};};
 return {T,duration:T,maxLinear:V,maxAngular:0,pose:sample,sample,timeAtDistance:s=>s/V,distanceAtTime:t=>V*t};
}
function job(id,drive,start=0){return {id,start,end:start+drive.T,drive};}
function place(j,t){return j.drive.pose(t-j.start);}
function rect({x,z,yaw}){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return [[-.247,-.531],[.247,-.531],[.247,.531],[-.247,.531]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);
}
// Independent polygon projection, including edges between frames, with production bounds.
function sep(p,q){
 const A=rect(p),B=rect(q);let best=-Infinity;
 for(const poly of [A,B])for(let i=0;i<2;i++){
  const a=poly[i],b=poly[i+1];let ux=a[1]-b[1],uz=b[0]-a[0],n=Math.hypot(ux,uz);ux/=n;uz/=n;
  const aa=A.map(([x,z])=>x*ux+z*uz),bb=B.map(([x,z])=>x*ux+z*uz);
  best=Math.max(best,Math.min(...aa)-Math.max(...bb),Math.min(...bb)-Math.max(...aa));
 }
 return best;
}
function audit(a,b,{hz=240,from=0,to=Math.max(a.end,b.end)}={}){
 let min=Infinity,at=-1;const N=Math.ceil((to-from)*hz);
 for(let i=0;i<=N;i++){const t=from+(to-from)*i/(N||1),d=sep(place(a,t),place(b,t));if(d<min){min=d;at=t;}}
 assert.ok(min>0,'overlap: '+JSON.stringify({min,at,a:a.id,b:b.id}));return {min,frames:N+1};
}
test('independent piers depart immediately',()=>{
 const a=job('a',line(-2,-3,-2,3)),d=line(2,-3,2,3),b=reserve({id:'b',drive:d,jobs:[a],now:.4});assert.ok(b);assert.equal(b.start,.4);audit(a,b);
});
test('later car yields at intersection; if it rolls, it never reverses/stops',()=>{
 const a=job('a',line(-3,0,3,0)),d=line(0,-3,0,3),b=reserve({id:'b',drive:d,jobs:[a]});assert.ok(b);audit(a,b);
 assert.ok(b.start>0||b.drive.yieldDelay>0);
 let prev=-Infinity;for(let i=0;i<=900;i++){const t=b.drive.T*i/900,p=b.drive.sample(t);assert.ok(p.z>=prev&&p.speed>0);prev=p.z;}
});
test('a later job reserves its parked origin before its movement',()=>{
 const a=job('a',line(0,0,0,4),2),d=line(-3,0,3,0),b=reserve({id:'b',drive:d,jobs:[a]});assert.ok(b);assert.ok(b.end>3);audit(a,b);
});
test('future movement across candidate destination is considered',()=>{
 const a=job('a',line(0,-3,0,3),2),d=line(-3,0,0,0,1.3),b=reserve({id:'b',drive:d,jobs:[a]});assert.ok(b);assert.ok(b.end>3);audit(a,b);
});
test('same id may resume from own previous destination, but never before arrival',()=>{
 const a=job('a',line(0,0,0,3,2),1),d=line(0,3,0,6),b=reserve({id:'a',drive:d,jobs:[a]});assert.ok(b);assert.equal(b.start,3);
});
test('closed/departed deck releases only after explicit release instant',()=>{
 const old=job('a',line(0,-3,0,0,1),-2),d=line(-3,0,3,0);
 assert.equal(reserve({id:'b',drive:d,jobs:[old]}),null);
 const b=reserve({id:'b',drive:d,jobs:[old],releaseAt:()=>3});assert.ok(b);audit(old,b,{to:3,hz:480});
});
test('continuous collision certificate catches subframe impact between very fast cars',()=>{
 const a=job('a',line(-20,0,20,0,.032)),d=line(0,-20,0,20,.032),b=reserve({id:'b',drive:d,jobs:[a]});assert.ok(b);audit(a,b,{hz:24000});assert.ok(b.start>0);
});
test('approach coasting moves before ferry readiness without early ramp occupation',()=>{
 const d=line(0,0,0,12,3);
 const b=reserve({id:'b',drive:d,gateTime:3.2,gateOffset:2});assert.ok(b);assert.ok(b.start<1.15);assert.ok(b.drive.approachDelay>=.1);
 assert.ok(Math.abs((b.start+b.drive.wallAt(2))-3.2)<1e-8);
 let prev=-Infinity;for(let i=0;i<=1000;i++){let p=b.drive.sample(b.drive.T*i/1000);assert.ok(p.z>=prev&&p.speed>=1.55-1e-8);prev=p.z;}
 assert.ok(Math.abs(b.drive.timeAtDistance(8)-b.drive.wallAt(2))<1e-8);
});
test('invalid duration and earliest refuse rather than emit non-finite job',()=>{
 assert.equal(reserve({id:'b',drive:line(0,0,0,3,0)}),null);
 assert.equal(reserve({id:'b',drive:line(0,0,0,3),earliest:NaN}),null);
});

test('apron window blocks coincident movement but permits earlier safe traversal',()=>{
 const d=line(0,0,0,3,1),blockage=(drive,start)=>{
  const a=start+(drive.wallAt?.(.25)??.25),b=start+(drive.wallAt?.(.75)??.75);
  return a<3&&b>2?{time:Math.max(a,2),lo:Math.max(a,2),hi:Math.min(b,3),active:true}:null;
 };
 const early=reserve({id:'c',drive:d,blocked:blockage,extraUntil:3});assert.equal(early.start,0);
 const late=reserve({id:'c',drive:d,now:2,blocked:blockage,extraUntil:3});assert(late);assert.equal(blockage(late.drive,late.start),null);
});

test('a ground car remains parked under an exclusively reserved airborne crane, then drives after landing',()=>{
 const T=6,pose=t=>({x:t<=.5?-3:t>=5.5?3:-3+(t-.5)*6/5,z:0,yaw:-Math.PI/2});
 const lifted={T,duration:T,tow:true,groundSegments:[[0,.5],[5.5,6]],maxLinear:1.2,maxAngular:0,pose,sample:pose};
 const c=job('crane',lifted),d=line(0,0,0,3,1),b=reserve({id:'c',drive:d,jobs:[c],now:.1,earliest:6.1});
 assert.ok(b,'the grounded origin must not conflict with a fully airborne transfer');assert.equal(b.start,6.1);
});
