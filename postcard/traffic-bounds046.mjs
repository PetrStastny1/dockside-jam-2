// Occupied-geometry broad phase, not a second route planner. Subject only to
// monotone base travel; never picks a path, speed, winner, or launch time.
// Each spatial bin contains ALL painted chassis poses between adjacent atlas
// vertices, including heading changes, certified fillets and 044 moving pad.
const W=.247+.022,L=.531+.022,R=Math.hypot(W,L),A=Math.SQRT1_2;
const axes=[[1,0],[0,1],[A,A],[A,-A]],dGrid=.12;
const cached=new WeakMap(); // forward drive identity => immutable sparse range extrema, weakly retained
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function build(root){
 const pts=root.sampled,len=root.len,count=1+Math.floor(len/dGrid);
 if(!pts||!Number.isFinite(len)||count>3000||!root.distanceAtTime||!Number.isFinite(root.maxDeviation))return null;
 const tab=new Float64Array(count*8);tab.fill(-Infinity);
 let s=0;for(let i=1;i<pts.length;i++){
  const p=pts[i-1],q=pts[i],ds=Math.hypot(q.x-p.x,q.z-p.z);if(ds<1e-10)continue;
  const en=s+ds,lo=clamp(Math.floor(s/dGrid),0,count-1),hi=clamp(Math.floor(en/dGrid),lo,count-1);
  const ang=Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw)),yaw=p.yaw+ang*.5,c=Math.cos(yaw),n=Math.sin(yaw);
  // Vertex support is Lipschitz in rotation with radius R. The original C1
  // fillet bounds were proved for a slightly smaller chassis; double them.
  const pad=R*Math.abs(ang)*.5+2*root.maxDeviation+1e-7;
  for(let k=0;k<4;k++){const [x,z]=axes[k],a=p.x*x+p.z*z,b=q.x*x+q.z*z;
   const h=W*Math.abs(x*c-z*n)+L*Math.abs(x*n+z*c)+pad;
   for(let j=lo;j<=hi;j++){const v1=clamp((j*dGrid-s)/ds,0,1),v2=clamp(((j+1)*dGrid-s)/ds,0,1),x1=a+(b-a)*v1,x2=a+(b-a)*v2,idx=j*8+2*k;
    tab[idx]=Math.max(tab[idx],h-Math.min(x1,x2));tab[idx+1]=Math.max(tab[idx+1],h+Math.max(x1,x2));
   }
  }s=en;
 }
 const tables=[tab];for(let size=2;size<=count;size*=2){const n=count-size+1,a=new Float64Array(n*8),prev=tables.at(-1),delta=4*size;
  for(let i=0;i<a.length;i++)a[i]=Math.max(prev[i],prev[i+delta]);tables.push(a);
 }
 return {tables,count};
}
function sweep(drive){const root=drive.spatialBase??drive;if(!root.sampled||!root.maxDeviation&&root.maxDeviation!==0)return null;let ind=cached.get(root);if(ind===undefined){ind=build(root);cached.set(root,ind)}return ind;}
export function occupiedDrive(drive){const index=sweep(drive);return index?{index,dist:drive.distanceAtTime,T:drive.duration??drive.T,cache:[]}:null;}
export function occupiedStop(p){
 const tab=new Float64Array(8);for(let i=0;i<4;i++){const [x,z]=axes[i],d=p.x*x+p.z*z,h=W*Math.abs(x*p.c-z*p.s)+L*Math.abs(x*p.s+z*p.c);tab[2*i]=h-d;tab[2*i+1]=h+d;}
 return {tab,i:0,j:0};
}
// Expanding the range OUT to bracketing time bins only enlarges the box.
function cell(k,t,high){t=clamp(t,0,k.T);const j=high?Math.ceil(t*128):Math.floor(t*128);let c=k.cache[j];if(c===undefined){c=clamp(Math.floor(k.dist(Math.min(j/128,k.T))/dGrid),0,k.index.count-1);k.cache[j]=c;}return c;}
function box(a,t0,t1){if(!a.d)return a.box;const k=a.sweep;if(!k)return null;const p=cell(k,t0-a.start-1/16384,false),q=cell(k,t1-a.start+1/16384,true);const n=31-Math.clz32(q-p+1);return {tab:k.index.tables[n],i:8*p,j:8*(q+1-(1<<n))};}
// Positive projections provide a conservative separation proof. A fat margin
// avoids culling any 0.4.5 UNCERTAIN leaf (not just actual intersections).
export function sweptClear(a,b,t0,t1,leafBand){
 const p=box(a,t0,t1),q=box(b,t0,t1);if(!p||!q)return false;
 const guard=.001+leafBand;
 for(let k=0;k<8;k++){if(Math.max(p.tab[p.i+k],p.tab[p.j+k])+Math.max(q.tab[q.i+(k^1)],q.tab[q.j+(k^1)]) < -guard)return true;}
 return false;
}
