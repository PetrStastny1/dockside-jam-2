// Display clock only. The heading, cubic routes, hulls and game rules are
// unchanged. Replacement intervals allocated by HarborScene remain exclusive
// for the entire length of each lane (two different lanes may run together).
export const FERRY_LEG_044 = 2.24; // depart + .02 lane handoff + arrive = 4.50 s
export const FERRY_RAMP_044 = .64;
const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => { x=clamp(x); return x*x*x*(x*(x*6-15)+10); };

/**
 * Normalized arguments for the EXISTING three-world.sail + lift. sail applies
 * u=k^1.75 internally; undo only that timing map, not the certified corridor.
 * Ramp closes as the hull starts slipping away and lowers during final approach.
 * The caller takes max(fold, relay lock floor) and only allows driving onto a
 * moored, open ramp after berthReady. Already latched cargo travels with hull.
 */
export function ferryPose044(elapsed, outgoing){
  const phase=clamp(elapsed/FERRY_LEG_044), distance=ease(outgoing?phase:1-phase);
  const fraction=Math.pow(distance,1/1.75);
  const fold=ease((outgoing?elapsed:FERRY_LEG_044-elapsed)/FERRY_RAMP_044);
  return {fraction,fold};
}

const apronCache=new WeakMap(),carR=Math.hypot(.247,.531);
function apronGap(w,p,d){
 // The sea routes never move sideways by >.05; .01 covers buoyancy angle.
 // Include the full ramp sweep, the tiny dry-apron overlap, and a 2 mm pad.
 const hx=.69+.06+.002,zmin=d.z+w.STERN-.02,zmax=(w.RAMP_FOOT??(w.EDGE+.12))+.002,hz=(zmax-zmin)/2;
 const dx=(p.x??p.p.x)-d.x,dz=(p.z??p.p.z)-(zmax+zmin)/2,c=Math.cos(p.yaw),s=Math.sin(p.yaw),A=.247,B=.531;
 return Math.max(Math.abs(dx)-hx-A*Math.abs(c)-B*Math.abs(s),Math.abs(dz)-hz-A*Math.abs(s)-B*Math.abs(c),Math.abs(dx*c-dz*s)-A-hx*Math.abs(c)-hz*Math.abs(s),Math.abs(dx*s+dz*c)-B-hx*Math.abs(s)-hz*Math.abs(c));
}
/**
 * [left,right]; each entry is null or {first,last}, times relative to the drive
 * start, conservatively bounding ALL contacts. Use the actual retimed variant.
 * A positive midpoint S.A.T. gap certified greater than the maximum corner
 * travel over half an interval proves that ENTIRE interval disjoint.
 * Narrow undecided intervals are always reserved, never guessed clear.
 */
export function apronIntervals044(w,drive){
 const known=apronCache.get(drive);if(known?.w===w)return known.intervals;
 const T=drive.duration??drive.T;
 if(!Number.isFinite(T)||T<=0)throw Error('Missing duration for ramp reservation');
 const bound=drive.maxLinear+carR*drive.maxAngular,sample=drive.sample??drive.pose;
 const intervals=[w.A,w.B].map(d=>{
  if(!Number.isFinite(bound)||typeof sample!=='function')return {first:0,last:T};
  function edge(lo,hi,first){
   const t=(lo+hi)*.5,p=sample.call(drive,t);
   if(apronGap(w,p,d)>(t-lo)*bound+1e-6)return null;
   if(hi-lo<.012)return first?lo:hi;
   return first?(edge(lo,t,first)??edge(t,hi,first)):(edge(t,hi,first)??edge(lo,t,first));
  }
  const first=edge(0,T,true);
  return first===null?null:{first,last:edge(first,T,false)??T};
 });
 apronCache.set(drive,{w,intervals});return intervals;
}
