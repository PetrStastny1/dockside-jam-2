// Retiming and C1 fillets for the certified, forward-only first chapter.
// The old bank remains the source of geometry. Every OBB corner moves by
// at most EASE relative to the old interpolation at the same path coordinate.
const R=Math.hypot(.247,.531),EASE=.00052;
/** How much faster than the first releases every car drives. Speed grows with it, acceleration with its square; the steering limit
 * stays, so no car spins on the spot. The road is the same and reservations are always computed from the drive itself. */
export const TEMPO=1.3;
const MAX_V=4.5*TEMPO,MAX_W=319.99994*Math.PI/180;export const ACC=17*TEMPO*TEMPO;const BRAKE=ACC;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function locate(grid,x){let a=0,b=grid.length-1;while(b-a>1){let m=(a+b)>>1;if(grid[m]<=x)a=m;else b=m;}return a;}
export function forwardMotion044(w,input,dock=null){
 const pts=[],S=[0],seg=[];let minNose=1;
 for(const p of input){
  if(!pts.length){pts.push({...p});continue;}
  const a=pts.at(-1),dx=p.x-a.x,dz=p.z-a.z,L=Math.hypot(dx,dz),da=wrap(p.yaw-a.yaw);
  if(p.dir<0)throw Error('Reverse path supplied to forward motion');
  if(L<1e-10){if(Math.abs(da)>1e-6)throw Error('Stationary steering in forward atlas');continue;}
  const yaw=a.yaw+da,h=Math.atan2(-dx,-dz),dot=Math.cos(Math.max(Math.abs(wrap(h-a.yaw)),Math.abs(wrap(h-yaw))));
  seg.push({dx:dx/L,dz:dz/L,k:da/L,L,dot});S.push(S.at(-1)+L);pts.push({x:p.x,z:p.z,yaw});minNose=Math.min(minNose,dot);
 }
 if(!seg.length)throw Error('Empty forward path');
 const len=S.at(-1),H=pts.map(()=>0);let maxDeviation=0;
 for(let i=1;i<seg.length;i++){
  const p=seg[i-1],q=seg[i],delta=Math.hypot(q.dx-p.dx,q.dz-p.dz)+R*Math.abs(q.k-p.k);
  // Convex blends of both tangents stay ahead of the nose throughout the
  // fillet: the nose can rotate by at most h * max(|k0|,|k1|).
  const a=Math.max(Math.abs(p.k),Math.abs(q.k)),joint=pts[i].yaw,
  d0=-Math.sin(joint)*p.dx-Math.cos(joint)*p.dz,d1=-Math.sin(joint)*q.dx-Math.cos(joint)*q.dz,
  h=Math.min(.46*p.L,.46*q.L,delta>0?4*EASE/delta:Infinity,a>0?.46*Math.min(d0,d1)/a:Infinity);
  H[i]=Math.max(0,h);maxDeviation=Math.max(maxDeviation,H[i]*delta/4);minNose=Math.min(minNose,Math.min(d0,d1)-H[i]*a);
 }
 function arc(s){
  s=clamp(s,0,len);const i=locate(S,s),a=seg[i],p=pts[i],d=s-S[i],j=d<H[i]?i:(S[i+1]-s<H[i+1]?i+1:0);
  if(j>0){const u=seg[j-1],v=seg[j],q=pts[j],h=H[j],t=s-S[j]+h,f=t/(2*h),b=t*f*.5,k=t-h;
   return {x:q.x+k*u.dx+b*(v.dx-u.dx),z:q.z+k*u.dz+b*(v.dz-u.dz),yaw:q.yaw+k*u.k+b*(v.k-u.k),
    dx:u.dx+f*(v.dx-u.dx),dz:u.dz+f*(v.dz-u.dz),k:u.k+f*(v.k-u.k)};}
  return {x:p.x+a.dx*d,z:p.z+a.dz*d,yaw:p.yaw+a.k*d,dx:a.dx,dz:a.dz,k:a.k};
 }
 const D=[0],caps=[];
 for(let i=0;i<seg.length;i++){
  const g=seg[i],n=Math.max(seg.length===1?2:1,Math.ceil(g.L/.105));
  for(let j=1;j<=n;j++){
   const a=D.at(-1),b=j===n?S[i+1]:S[i]+g.L*j/n,K=Math.max(Math.abs(g.k),Math.abs(arc(a).k),Math.abs(arc(b).k));
   // Slow down as steering builds, not merely when heading crosses a threshold.
   const bend=clamp(K/1.35,0,1),v=MAX_V-2*TEMPO*bend*bend*(3-2*bend);
   D.push(b);caps.push(Math.min(v,K?MAX_W/K:MAX_V));
  }
 }
 const V=D.map((_,i)=>!i||i===D.length-1?0:Math.min(caps[i-1],caps[i]));
 for(let i=1;i<V.length;i++)V[i]=Math.min(V[i],Math.sqrt(V[i-1]**2+2*ACC*(D[i]-D[i-1])));
 for(let i=V.length-2;i>=0;i--)V[i]=Math.min(V[i],Math.sqrt(V[i+1]**2+2*BRAKE*(D[i+1]-D[i])));
 const dv=caps.map((_,i)=>V[i+1]-V[i]),width=caps.map((_,i)=>D[i+1]-D[i]),sec=dv.map((q,i)=>q*(V[i]+V[i+1])/(2*width[i]));
 const A=V.map((_,i)=>!i||i===V.length-1||sec[i]*sec[i-1]<=0?0:2/(1/sec[i-1]+1/sec[i]));
 const dt=i=>{const b=(V[i]+V[i+1])*.5,disc=b*b+(A[i]-A[i+1])*width[i]/3;return disc>=0?2*width[i]/(b+Math.sqrt(disc)):Infinity;};
 for(let i=0;i<dv.length;i++){if(!dv[i])continue;
  const maxA=Math.abs(sec[i]);A[i]=clamp(A[i],-maxA,maxA);A[i+1]=clamp(A[i+1],-maxA,maxA);}
 const times=[0],chunks=[];for(let i=0;i<dv.length;i++){
  const dur=dt(i);if(!Number.isFinite(dur)||dur<=0)throw Error('Degenerate speed interval');
  const b=A[i]*dur,c=3*dv[i]-2*b-A[i+1]*dur,e=-2*dv[i]+b+A[i+1]*dur;
  chunks.push({dur,v:V[i],b,c,e});times.push(times[i]+dur);}
 const T=times.at(-1),integ=(c,u)=>c.dur*u*(c.v+u*(c.b/2+u*(c.c/3+u*c.e/4)));
 const distanceAtTime=t=>{t=clamp(t,0,T);const i=locate(times,t),c=chunks[i],u=clamp((t-times[i])/c.dur,0,1);return D[i]+integ(c,u);};
 const timeAtDistance=d=>{d=clamp(d,0,len);if(d===0)return 0;if(d===len)return T;
  const i=locate(D,d),c=chunks[i];let l=0,r=1;for(let n=0;n<32;n++){let m=(l+r)/2;if(D[i]+integ(c,m)<d)l=m;else r=m;}return times[i]+l*c.dur;};
 const sample=t=>{t=clamp(t,0,T);const i=locate(times,t),c=chunks[i],u=clamp((t-times[i])/c.dur,0,1),
  v=Math.max(0,c.v+u*(c.b+u*(c.c+u*c.e))),acceleration=(c.b+u*(2*c.c+3*u*c.e))/c.dur,d=D[i]+integ(c,u),o=arc(d);
  return {x:o.x,z:o.z,yaw:o.yaw,speed:v*Math.hypot(o.dx,o.dz),turn:v*o.k,acc:clamp(acceleration/ACC,-1,1),acceleration,distance:d};};
 const addVec=o=>{const {x,z,yaw}=o,fx=-.29*Math.sin(yaw),fz=-.29*Math.cos(yaw),v=(a,b)=>new w.THREE.Vector3(a,0,b);
  return {...o,p:v(x,z),a:v(x+fx,z+fz),b:v(x-fx,z-fz)};};
 let rampS=len;if(dock)for(let i=1;i<S.length;i++){if(Math.min(pts[i-1].z,pts[i].z)-R-EASE<=(w.RAMP_FOOT??(w.EDGE+.12))){rampS=S[i-1];break;}}
 return {traffic044:true,T,duration:T,len,sampled:input,method:'forward-atlas',verified:true,clearance:.0015-maxDeviation,searched:0,maxLinear:MAX_V,maxAngular:MAX_W,maxDeviation,minNose,
 rampEntryTime:dock?timeAtDistance(rampS):T,distanceAtTime,timeAtDistance,sample,arc,sampleFootprint:t=>arc(distanceAtTime(t)),atDistance:d=>addVec(arc(d)),pose:t=>addVec(sample(t)),
 curve:{getPointAt:u=>{const p=arc(u*len);return new w.THREE.Vector3(p.x,0,p.z);}}};
}
