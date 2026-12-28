// 0.4.7: conserve the source harbour painting. Only extend its original
// asphalt below the two outer P bays, and remove the right post's cast shadow.
// Pixel coordinates refer to the unmodified 1080 x 1920 source, NOT the screen.
// Preserve the renderer/asset binding and the narrower 0.4.6 P frames.
export const QUAY_PAINT_046 = `
vec2 plateUV(vec2 p){return vec2(p.x/1080.,1.-p.y/1920.);}
vec3 swatch(vec2 p){return texture2D(map,plateUV(p)).rgb;}

vec3 paintApron(vec2 uv,vec2 wave,vec3 original) {
  vec2 p=vec2(uv.x*1080.,(1.-uv.y)*1920.);
  if(p.y<786. || p.y>1101. || (p.x>194. && p.x<886.))return original;
  bool left=p.x<540.;
  float x=p.x,y=p.y;
  // Actual stone joint at the quay (left): keep the red harbour cleat on
  // its masonry bed. On the right keep the corresponding cleat, metal base,
  // and its footing; the right hand rope back into the water is untouched.
  float upper=left ? mix(791.,802.,smoothstep(52.,106.,x)) :
    798.+(8.*smoothstep(947.,975.,x))*(1.-smoothstep(1030.,1065.,x));
  float highEdge=upper+.92*sin(x*.13)+.58*sin(x*.47+.4);
  // Lower joins follow the perspective of the painted paving joints, not
  // a screen-horizontal cut. Retain the OLD sidewalls verbatim below them.
  float lowEdge=left ? 1028.+3.*smoothstep(10.,35.,x)+3.*smoothstep(41.,60.,x)
                     : 1066.+5.*smoothstep(1008.,1052.,x);
  float chip=.92*sin(x*.36)+1.2*sin(x*.14+.7)+.62*sin(x*.73);
  lowEdge+=chip;
  float shoulder=left ? 1.-smoothstep(132.,194.,x) : smoothstep(886.,946.,x);
  // Texture donors come from unmarked original asphalt within this same
  // illustration. Vary their location with perspective, keeping every patch
  // at nearly native texel density and the old middle of the lot EXACT.
  float sx=left ? 582.-x*.97+5.*sin(y*.012) : 1317.-x*.96+4.*sin(y*.013);
  float d=y-highEdge;
  // Crossfade *colours*, not displaced coordinates: sampling the original
  // fine grain at constant scale keeps the upper shoulder free of streaks.
  vec3 road=mix(swatch(vec2(sx,798.5+d)),swatch(vec2(sx,y+(left?39.:34.))),
                smoothstep(3.,25.,d));
  float minY=left ? mix(787.,817.,clamp((x-90.)/150.,0.,1.)) :
                    mix(817.,787.,clamp((x-850.)/145.,0.,1.));
  float maxY=1033.+40.*clamp((x-730.)/225.,0.,1.);
  float maskTop=max(minY+.6,(x>=162. && x<=947.)?796.4:0.);
  float envelope=smoothstep(maskTop,maskTop+4.,y)*(1.-smoothstep(maxY-2.,maxY,y));
  // Where the old front stone doesn't start, fade several texels earlier
  // into its original unshadowed asphalt instead of imposing a straight seam.
  float fade=left ? mix(1.6,32.,smoothstep(69.,88.,x)) :
                    mix(32.,1.6,smoothstep(938.,958.,x));
  float band=smoothstep(-4.,2.,d)*(1.-smoothstep(lowEdge-fade,lowEdge+1.6,y))*shoulder*envelope;
  // The right red cleat's rope to the water is above the patch. Its old
  // trailing landward coil is gone; retain a short rounded tip against the
  // cleat, not a length ending abruptly at the new edge of the road.
  if(!left && x>1036. && x<1060. && y>788. && y<817.) {
    float ropeX=1046.8+.41*(y-791.);
    float erase=(1.-smoothstep(5.,9.,abs(x-ropeX)))*smoothstep(794.,800.,y);
    float tip=1.-smoothstep(3.,4.4,length(p-vec2(1048.6,795.2)));
    original=mix(original,swatch(p+vec2(12.,-1.)),erase*(1.-tip));
  }
  vec3 c=mix(original,road,band);
  // Tiny separate repair: the original dark shadow falls OUTSIDE the
  // nominal P row. Preserve adjacent masonry, including its vertical rim.
  // Limit to the post's dark footprint instead of widening all of the row.
  if(!left && x>941. && x<1034. && y>1045. && y<1101.) {
    // Restore the road-side lobe using the immediately adjacent unshadowed
    // road, entering/exiting on an oval rather than a rectangular patch.
    float yy=clamp((y-1053.)/29.,0.,1.);
    vec2 lobe=vec2(mix(994.,981.,yy),clamp(y,1053.,1080.));
    float ell=length((p-lobe)/vec2(39.,21.));
    float t=(1.-smoothstep(.72,1.,ell))*smoothstep(1045.,1059.,y);
    float rim=1003.7+.058*(y-1065.);
    vec3 localRoad=swatch(p-vec2(69.,-7.));
    c=mix(c,localRoad,t*(1.-smoothstep(rim-.6,rim+1.4,x)));
    // A small triangular piece of the very same cast shadow fell on a curb
    // stone too. Recover its sunlit grain along the same horizontal joint,
    // tapering into the original bevel instead of cutting off the mortar.
    float stoneEdge=1028.-.98*(y-1064.);
    float stone=smoothstep(rim-1.,rim+.8,x)*(1.-smoothstep(stoneEdge-2.,stoneEdge+3.,x))*
                smoothstep(1060.,1067.,y)*(1.-smoothstep(1078.,1081.,y));
    float bevel=mix(.14,1.,smoothstep(rim+.3,rim+9.,x));
    vec3 brick=swatch(p+vec2(23.,.4))*bevel;
    c=mix(c,brick,stone*(1.-band));
  }
  return c;
}`;

// Keep the P and both corner/vertical brush strokes at native size. Shorten
// just the two straight top/bottom spans by 12 texture pixels on each side.
export function paintWaitingFrames046(ctx,ink,xs,z) {
  const sources=[300,540,828,1059,1293],w=223,h=301,top=Math.round((z+1.5)*300-h/2);
  for(let i=0;i<5;i++){
    const outer=i===0||i===4,start=Math.round((xs[i]+3)*300-(w-(outer?24:0))/2);
    if(!outer){ctx.drawImage(ink,sources[i],153,w,h,start,top,w,h);continue;}
    const cuts=[0,32,70,153,191,223],widths=[32,26,83,26,32];
    let x=start;
    for(let n=0;n<widths.length;n++){ctx.drawImage(ink,sources[i]+cuts[n],153,cuts[n+1]-cuts[n],h,x,top,widths[n],h);x+=widths[n];}
  }
}
