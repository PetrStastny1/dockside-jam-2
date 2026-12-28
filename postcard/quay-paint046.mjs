// Retouch only the pavement of the owner's 1080×1920 harbour painting.
// Fixed camera; all coordinates below are SOURCE pixels, not viewport pixels.
// No generated picture, repeated pavement tile, new GL texture or fetch.
// The authentic worn stone/asphalt boundaries come from the SAME photograph.
export const QUAY_PAINT_046 = `
vec2 plateUV(vec2 p){return vec2(p.x/1080.,1.-p.y/1920.);}
vec3 swatch(vec2 p){return texture2D(map,plateUV(p)).rgb;}

// The parking shoulders, in source pixels. The three samples have the same
// perspective, native texel density, colour and illumination. Their short
// joins are entirely in identical asphalt (never over a bollard or a flower).
vec3 apronSwatch(vec2 p) {
  float lower=smoothstep(1555.,1650.,p.y);
  float lw=mix(mix(166.,63.,smoothstep(830.,1490.,p.y)),186.,lower);
  float rw=mix(mix(162.,69.,smoothstep(1090.,1490.,p.y)),178.,lower);
  float left=1.-smoothstep(lw-12.,lw+25.,p.x);
  float right=smoothstep(1080.-rw-25.,1080.-rw+12.,p.x);
  vec3 c=swatch(p);
  if(left>0.) c=mix(c,mix(swatch(p+vec2(268.,0.)),swatch(p+vec2(440.,0.)),lower),left);
  if(right>0.) c=mix(c,mix(swatch(p-vec2(281.,0.)),swatch(p-vec2(411.,0.)),lower),right);
  return c;
}
vec3 paintApron(vec2 uv,vec2 wave,vec3 original) {
  vec2 p=vec2(uv.x*1080.,(1.-uv.y)*1920.);
  if(p.y<565.)return original;

  // Remove the two obsolete moorings entirely, including the little stretch
  // of rope in the water; no severed line above the widened apron. Never
  // sample a new sea texture: clone two immediately neighbouring sea swatches.
  float leftBank=clamp((p.y-611.)/131.,0.,1.);
  float lx=mix(208.,139.,leftBank)+max(0.,611.-p.y)*.86;
  float lwidth=mix(14.,42.,smoothstep(698.,718.,p.y));
  float left=(1.-smoothstep(lwidth,lwidth+10.,abs(p.x-lx)))*smoothstep(565.,580.,p.y);
  float rightBank=clamp((p.y-625.)/117.,0.,1.);
  float rx=mix(954.,1028.,rightBank);
  float rwidth=mix(12.,38.,smoothstep(702.,720.,p.y));
  float right=(1.-smoothstep(rwidth,rwidth+10.,abs(p.x-rx)))*smoothstep(611.,624.,p.y);
  vec3 c=original;
  if(p.y<785.) {
    if(left>0.)c=mix(c,texture2D(map,plateUV(p+vec2(108.,0.))+wave).rgb,left);
    if(right>0.)c=mix(c,texture2D(map,plateUV(p-vec2(112.,0.))+wave).rgb,right);
  }

  // At the café corner the original raised pavement survives in a small
  // wedge outside the swept envelope. Everywhere else the lip ends just on
  // the seaward side of the unchanged physical ramp/ground join at y=755.64.
  float shoulder=max(0.,19.-p.x),top=745.9+.20*shoulder,inside=751.5+.22*shoulder;
  // Keep the café's small red post intact but move its base upstream of the
  // new curb, retaining the original painted cast shadow.
  if(p.x<85. && p.y>664. && p.y<760.) {
    float a=(1.-smoothstep(62.,85.,p.x))*smoothstep(664.,685.,p.y);
    c=mix(c,swatch(p+vec2(0.,10.)),a);
  }
  if(p.y<top) return c;
  if(p.y<852.) {
    float qy=p.y<inside ? mix(777.,824.,clamp((p.y-top)/(inside-top),0.,1.)) : 824.+(p.y-inside);
    vec3 fill=apronSwatch(vec2(p.x,qy));
    if(p.y>821.)fill=mix(fill,apronSwatch(p),smoothstep(821.,852.,p.y));
    return mix(c,fill,smoothstep(top,top+1.5,p.y));
  }

  // Keep the old centre of the lot exactly as painted until its front masonry.
  // Some certified outer turns also use the former foreground curb. Translate
  // that same stone lip, iron rings and a little of the foliage out of the
  // traffic envelope. Do not stretch it or scale the road/vehicles.
  float edges=max(1.-smoothstep(116.,210.,p.x),smoothstep(874.,979.,p.x));
  float front=mix(1689.,1610.,edges);
  if(p.y<front-19.) return apronSwatch(p);
  float inset=176.;
  vec3 nearSide=apronSwatch(vec2(p.x,p.y-inset));
  c=mix(apronSwatch(p),nearSide,smoothstep(front-19.,front-3.,p.y));
  if(p.y>1855. && (p.x<119. || p.x>960.)) {
    // Save the two characteristic flower/olive silhouettes on the only dry
    // foreground ledge that no car traverses. Their original leaves/petals
    // are keyed against the original neutral asphalt and paler limestone.
    bool west=p.x<119.;
    float xx=west?p.x/.61:1080.-(1080.-p.x)/.61;
    vec3 plant=swatch(vec2(xx,1620.+(p.y-1855.)/.61));
    vec3 v=sqrt(max(plant,vec3(0.)));
    float violet=smoothstep(.011,.078,min(v.r-v.g,v.b-.97*v.g));
    float green=smoothstep(.035,.105,v.g-v.b)*smoothstep(-.023,.020,v.g-.87*v.r);
    green*=1.-smoothstep(.48,.75,max(v.r,v.g));
    float a=max(violet,green)*smoothstep(1855.,1859.,p.y);
    c=mix(c,plant,a);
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
