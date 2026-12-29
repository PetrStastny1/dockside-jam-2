import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';import {forwardMotion044,TEMPO} from '../../motion044.mjs';
const world={THREE,EDGE:-1.42},p=(x,z,yaw=0)=>({x,z,yaw,dir:1}),near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
test('straight road: speed builds and settles smoothly; crossing time is invertible',()=>{
 const q=forwardMotion044(world,[p(0,8),p(0,-1)],null);near(q.sample(0).speed,0);near(q.sample(q.T).speed,0);near(q.sample(q.T/2).speed,4.5*TEMPO);
 for(let i=0;i<=500;i++){let t=q.T*i/500;near(q.timeAtDistance(q.distanceAtTime(t)),t,1e-6);near(q.pose(t).a.z,q.sample(t).z-.29);}
 near(q.rampEntryTime,q.T);
});
test('C1 corner fit stays in 0.4.3 certificate margin; yaw and speed never jump',()=>{
 const ps=[p(0,2),p(0,1.3,0),p(.18,.95,-.61),p(.51,.68,-.95)],q=forwardMotion044(world,ps);
 let d=0;for(let i=1;i<ps.length;i++){let a=ps[i-1],b=ps[i],ds=Math.hypot(b.x-a.x,b.z-a.z);
 for(let j=0;j<=400;j++){let u=j/400,g=q.arc(d+ds*u),linear={x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,yaw:a.yaw+(b.yaw-a.yaw)*u};
 assert.ok(Math.hypot(g.x-linear.x,g.z-linear.z)+Math.hypot(.247,.531)*Math.abs(g.yaw-linear.yaw)<.000521);assert.ok(-Math.sin(g.yaw)*g.dx-Math.cos(g.yaw)*g.dz>0);}
 d+=ds;if(i<ps.length-1){const l=q.arc(d-1e-9),r=q.arc(d+1e-9);near(l.dx,r.dx,1e-5);near(l.k,r.k,1e-5);}
 }
 for(let i=0;i<=300;i++){let o=q.sample(i*q.T/300);assert.ok(Math.abs(o.turn)<=320*Math.PI/180);assert.ok(o.speed<=4.5*TEMPO+1e-5);}
});
test('front bumper never arrives before earliest permissible ramp time',()=>{
 const ps=Array.from({length:61},(_,i)=>p(0,2-i*.1));const q=forwardMotion044(world,ps,{});
 assert(q.rampEntryTime>0&&q.rampEntryTime<q.T);
 for(let t=0;t<q.rampEntryTime;t+=.001)assert.ok(q.sample(t).z-.531>world.EDGE+.12);
});
test('rejects reverse and stationary orientation change',()=>{
 assert.throws(()=>forwardMotion044(world,[p(0,0),{...p(0,1),dir:-1}]));
 assert.throws(()=>forwardMotion044(world,[p(0,0),p(0,0,.4),p(0,-1)]));
});
