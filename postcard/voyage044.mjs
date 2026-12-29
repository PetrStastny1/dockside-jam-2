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
function apronGeometry(w,d){
 // The same original conservative swept ramp envelope; computed once per berth.
 const hx=.69+.06+.002,zmin=d.z+w.STERN-.02,zmax=(w.RAMP_FOOT??(w.EDGE+.12))+.002,hz=(zmax-zmin)/2;
 return {x:d.x,z:(zmax+zmin)/2,hx,hz};
}
function apronGap(p,d){
 const dx=p.x-d.x,dz=p.z-d.z,c=p.c,s=p.s,A=.247,B=.531,hx=d.hx,hz=d.hz;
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
 const bound=drive.maxLinear+carR*drive.maxAngular,sample=drive.sampleFootprint??drive.sample??drive.pose;
 // Both berth sweeps request identical midpoint times near the root. Reuse
 // the exact pose/trig result, never approximate or quantize the sample time.
 const samples=new Map();const at=t=>{let q=samples.get(t);if(q===undefined){const p=sample.call(drive,t);q={x:p.x??p.p.x,z:p.z??p.p.z,c:Math.cos(p.yaw),s:Math.sin(p.yaw)};samples.set(t,q)}return q};
 const intervals=[w.A,w.B].map(d=>{
  if(!Number.isFinite(bound)||typeof sample!=='function')return {first:0,last:T};
  const envelope=apronGeometry(w,d);
  function edge(lo,hi,first){
   const t=(lo+hi)*.5,p=at(t);
   if(apronGap(p,envelope)>(t-lo)*bound+1e-6)return null;
   if(hi-lo<.012)return first?lo:hi;
   return first?(edge(lo,t,first)??edge(t,hi,first)):(edge(t,hi,first)??edge(lo,t,first));
  }
  const first=edge(0,T,true);
  return first===null?null:{first,last:edge(first,T,false)??T};
 });
 apronCache.set(drive,{w,intervals});return intervals;
}

// 0.4.5: same unaltered GLB and quay; hull exchanges split behind the mouth of
// the navigable channel. Arrivals stay on the original dock axis. Departures
// peel outward only near the open sea, never toward their sister berth.
// All three were 1/FERRY_TEMPO longer until 0.9.2; the same course, so the hulls keep the same distances.
const FERRY_TEMPO=1.22;
export const FERRY_LEG_045=1.52/FERRY_TEMPO, FERRY_HEADWAY_045=.97/FERRY_TEMPO, FERRY_RAMP_045=.50/FERRY_TEMPO;
const FPAD=.02, SERVICE=FERRY_LEG_045+FERRY_HEADWAY_045;
export function ferryPose045(berth,dock,t,out){
 const u=clamp(t/FERRY_LEG_045),distance=ease(out?u:1-u),z=berth.z-9.75*distance;
 const q=clamp((-z-7.9)/2.8);
 const dx=out?1.44*(2.8*(q*q*q-.5*q*q*q*q)+Math.max(0,-z-10.7)):0;
 const slope=out?1.44*q*q*(3-2*q):0;
 const hand=dock?1:-1; // departure and return never share a head-on offshore approach
 const yaw=-hand*Math.atan(slope)*Math.min(1,dx*.26);
 return {x:berth.x+hand*dx,z,yaw,fold:ease((out?t:FERRY_LEG_045-t)/FERRY_RAMP_045),fraction:distance};
}
/**
 * Where the player sees a hull that sails at `p`. The painted horizon is much nearer than the camera's own, so beyond
 * the harbour mouth a ferry shrinks to a dot under the town and stays inside the picture. The planned course, its times
 * and the lanes do not change; only what is drawn does.
 */
export const HARBOUR_MOUTH=-5.6;
export function seenVoyage(berth,p,far=-12){
 const L=HARBOUR_MOUTH-far,D=HARBOUR_MOUTH-(berth.z-9.75),d=clamp((HARBOUR_MOUTH-p.z)/D);
 if(!d)return {x:p.x,z:p.z,yaw:p.yaw,scale:1};
 const a=D/L,e=.45,h=((a+e-2)*d+(3-2*a-e))*d*d+a*d; // starts at the hull's real speed, slows towards the horizon
 return {x:berth.x+(p.x-berth.x)*(1-.68*ease(Math.min(1,d*1.6))),z:HARBOUR_MOUTH-L*h,yaw:p.yaw*.6,scale:1-.94*d*d*(3-2*d)};
}
export function renderVoyage045(w,j,t){
 const out=j.kind==='depart',berth=j.dock?w.B:w.A,p=ferryPose045(berth,j.dock,t-j.start,out),f=j.b,seen=seenVoyage(berth,p,w.far);
 f.position.set(seen.x,0,seen.z);f.rotation.y=seen.yaw;f.scale?.setScalar(seen.scale);
 const fo=f.foam.material.uniforms;
 fo.wake.value=out?ease(Math.min((t-j.start)/.58,1)):.5*p.fraction;fo.lag.value=out?p.fraction*7:0;
 return p;
}
// A car parked at a real P or booked to stop there, until its booked drive
// out. This is independent of the logical queue which advances at tap time.
function hasQuayQueueDuring(s,lo,hi){
 const stops=new Map(),leaves=new Map();
 for(const [id,c] of s.cars||[])if(c.visible&&c.userData?.status==='waiting')stops.set(id,s.clock);
 for(const j of s.jobs||[]){
   if(j.dest==='wait'&&j.end>=s.clock)stops.set(j.id,j.end);
   if(j.from==='wait')leaves.set(j.id,j.start);
 }
 for(const [id,t] of stops)if(Math.max(t,lo)<Math.min(hi,leaves.get(id)??Infinity)-1e-6)return true;
 return false;
}
// Two active berths stagger replacement gaps. No indefinite terminal standby:
// a final ship may grant an already booked sister exchange at most one service
// interval of clearance, only while a physical queue overlaps the true gap.
export function scheduleVoyage045(s,key,dock,out,cursor,opts={}){
 const w=s.world,hull=s.ferries.get(key),lane=s.lanes??=[0,0],kind=out?'depart':'arrive',idx=Number(key.split(':')[1]);
 const roster=s.state?.ferries,other=1-dock,ownN=roster?.[dock]?.length??0;
 const next=opts.hasReplacement??(ownN?idx+1<ownN:true);
 let exchangeStart,clearanceHold=0;
 let start=Math.max(cursor,s.apronUse?.[dock]||0,s.berthReady.get(key)||0,s.lastUse.get(key)||0);
 if(out){
  start=Math.max(start,lane[dock]);
  // One of the two parallel docks remains attended throughout an exchange.
  // Reserve only the gap between leaving and replacement mooring, not other
  // loading or sailing after docking. No dependence on tap interval.
  {
    const base=start,windows=new Map();
    for(const e of s.boatJobs)if(e.dock===other){
      if(e.kind==='depart'&&e.successor)windows.set(e.start,Math.max(windows.get(e.start)||0,e.start+SERVICE));
      if(e.kind==='arrive'&&Number.isFinite(e.exchangeStart))windows.set(e.exchangeStart,Math.max(windows.get(e.exchangeStart)||0,e.end));
    }
    for(const [lo,hi] of [...windows].sort((a,b)=>a[0]-b[0])){
      if(next){
        if(start<hi+FPAD && start+SERVICE+FPAD>lo)start=hi+FPAD;
      }else if(start<hi && lo<base+SERVICE && hasQuayQueueDuring(s,Math.max(lo,start),Math.min(hi,base+SERVICE))){
        start=Math.max(start,Math.min(hi+FPAD,base+SERVICE));clearanceHold=start-base;
      }
    }
  }

 }else{
  const prev=s.boatJobs.filter(j=>j.dock===dock&&j.kind==='depart'&&j.key===dock+':'+(idx-1)).at(-1);
  exchangeStart=prev?.start;
  start=Math.max(start,prev?prev.start+FERRY_HEADWAY_045:lane[dock]);
 }
 const end=start+FERRY_LEG_045,j={key,b:hull,kind,start,end,route:w.OUT[dock],dock,fast:true,fold:FERRY_RAMP_045,trip:FERRY_LEG_045,successor:out&&next,exchangeStart,clearanceHold};
 s.boatJobs.push(j);
 s.schedule(start,()=>{hull.visible=true;hull.userData.status=out?'departing':'arriving';if(out){s.emit('depart')}else{s.emit('splash')}});
 s.schedule(end,()=>{const h=hull.userData;h.status=out?'offstage':'moored';hull.visible=!out;hull.foam.material.uniforms.wake.value=0;hull.foam.material.uniforms.lag.value=0;
   if(!out){hull.position.copy(dock?w.B:w.A);hull.rotation.y=0;hull.scale?.setScalar(1);h.fold=s.rampFloor(hull,end);w.lift(hull,h.fold);s.visualIndex[dock]=h.spec.index;s.refreshForecast()}else h.fold=1;});
 lane[dock]=end+FPAD;s.seaTail=Math.max(s.seaTail,end+FPAD);
 if(!out){
   s.arrivals.set(key,j);s.berthReady.set(key,end+FPAD);

 }
 return end+FPAD;
}
