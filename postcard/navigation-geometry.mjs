// Normalized in the coordinates of the authored, full-viewport harbour plates.
// Two separate sailing channels avoid passing through a moored sibling:
// west goes to open sea above the scene, east rounds to starboard below the island.
// Returned rectangle is the unrotated trimmed ferry sprite (rotation about centre).
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => (x=clamp(x,0,1), x*x*(3-2*x));
export function sampleSailing(L,d,progress) {
  const u=clamp(progress,0,1), q=L.ships[d], W=L.w, H=L.h;
  if(u===0) return {x:q.x,y:q.y,w:q.w,h:q.h,angle:0};
  const cx0=q.x+q.w/2, cy0=q.y+q.h/2, wide=L.landscape;
  let s,angle,cx,cy;
  if(d===0){
    // Off the end of the pier, straighten in the deep-water lane.
    const dest=(wide?.691:.431)*W, shift=1-Math.pow(1-u,2.1);
    cx=cx0+(dest-cx0)*shift;
    s=1-.35*u;
    const destY=-q.h*.65*.5-H*.035;
    cy=cy0+(destY-cy0)*u;
    angle=Math.min(.13,Math.atan2((dest-cx0)*2.1,cy0-destY))*
      smooth(u/.15)*Math.pow(1-u,1.1);
  } else {
    // At right berth an upward exit would cross the lighthouse. Turn through
    // the open water to screen right. Reverse along the same channel to dock.
    const bend=smooth(u/.70);
    angle=bend*1.50;
    s=1-.28*(1-Math.pow(1-u,2));
    // While docked the mast sits beside the island. Start at its real
    // moored height and blend to the cross-channel clearance; no size jump
    // when the first nonzero sailing frame begins.
    const lane=(wide?.185:.150)*H;
    const low=Math.min(lane,q.y)+(lane-Math.min(lane,q.y))*smooth(u/.41);
    // Raised mooring bollards extend above the quay at the right screen edge.
    const high0=q.y+q.h, high1=(wide?.493:.367)*H;
    const high=high0+(high1-high0)*smooth(u/.37);
    const vertical=Math.abs(Math.cos(angle))*q.h+Math.abs(Math.sin(angle))*q.w;
    // Constrain the complete rotated sprite, not just its waterline or centre.
    s=Math.min(s,(high-low)/vertical);
    const ext=vertical*s/2;
    const endX=W+q.h*.50+W*.025;
    cx=cx0+(endX-cx0)*u*u*(2.35-1.35*u);
    const desired=cy0-H*(wide?.044:.027)*(1-Math.pow(1-u,2));
    cy=clamp(desired,low+ext,high-ext);
  }
  return {x:cx-q.w*s/2, y:cy-q.h*s/2, w:q.w*s, h:q.h*s, angle};
}

// Water aperture traced just inside each photographic shoreline. Also keeps foam
// off foreground bollards and quay walls. Avoid rectangular cuts through a hull:
// this mask is for the translucent wake only, never for a ferry or its cargo.
export const WATER_APERTURES = Object.freeze({
  portrait:[[.166,0],[.703,0],[.692,.051],[.665,.069],[.603,.087],[.575,.107],[.598,.122],[.700,.134],[.878,.149],[1,.154],[1,.367],[.962,.365],[.929,.373],[.921,.387],[.151,.387],[.146,.372],[.105,.368],[.093,.372],[.112,.30],[.142,.226],[.171,.166],[.130,.149],[.174,.143],[.210,.131],[.189,.109],[.155,.096],[.147,.070],[.135,.038]],
  landscape:[[.200,0],[.894,0],[.891,.065],[.866,.084],[.838,.111],[.827,.137],[.870,.157],[.934,.175],[1,.188],[1,.535],[.972,.536],[.967,.510],[.953,.499],[.936,.505],[.932,.535],[.592,.535],[.589,.514],[.577,.500],[.555,.505],[.547,.136],[.539,.112],[.156,.110],[.174,.082],[.190,.065]]
});
export function clipWakeToWater(ctx,L) {
  const pts=WATER_APERTURES[L.landscape?'landscape':'portrait'];
  ctx.beginPath();
  pts.forEach(([x,y],i)=>i?ctx.lineTo(x*L.w,y*L.h):ctx.moveTo(x*L.w,y*L.h));
  ctx.closePath();ctx.clip();
}
