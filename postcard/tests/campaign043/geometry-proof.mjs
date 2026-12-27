// Sweep exactly the interpolation replayed on screen (including unsnapped world
// coordinates at the two endpoints). The separating-axis test is conservative:
// the Hausdorff displacement of the body over half an interval is no greater
// than translation + circumradius * angular travel. Unresolved intervals fail.
import {spec,w} from './geometry-masks.mjs';
import {carSeparation,atlasGeometry,carCorners} from '../../three-paths.mjs';
const catalog=atlasGeometry(w).list,R=Math.hypot(.247,.531),pad=.0015,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function lower(poly,z,up){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ina=up?a.z>=z:a.z<=z,inb=up?b.z>=z:b.z<=z;if(ina)out.push(a);if(ina!==inb)out.push({x:a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z),z});}return out;}
function supported(p,d,rad){
  const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw)),zmin=p.z-c*(.531+rad)-s*(.247+rad);
  if(zmin>w.EDGE)return true;
  if(!d)return false;
  const corners=carCorners(p,rad);
  // Landing, 1.38-wide ramp, then the actual hull deck. No cutting the
  // corner into the water, nor driving forward into the enclosed cabin.
  const rail=d.z+w.STERN,water=lower(corners,w.EDGE,false),ramp=lower(water,rail,true),deck=lower(water,rail,false);
  return ramp.every(a=>Math.abs(a.x-d.x)<.69)&&deck.every(a=>Math.abs(a.x-d.x)<.71&&a.z>d.z-.745);
}
function visit(a,b,obj,d,depth=0){const dx=(b.x-a.x)/2,dz=(b.z-a.z)/2,dy=wrap(b.yaw-a.yaw)/2,m={x:a.x+dx,z:a.z+dz,yaw:a.yaw+dy},half=Math.hypot(dx,dz)+R*Math.abs(dy);
 if(obj){if(Math.abs(m.x-obj.x)>2*R+half+pad||Math.abs(m.z-obj.z)>2*R+half+pad)return true;const sep=carSeparation(m,obj);if(sep>half+pad)return true;if(sep<=pad)return false;}
 else{if(supported(m,d,half+pad))return true;if(!supported(m,d,pad))return false;}
 return depth<14&&visit(a,m,obj,d,depth+1)&&visit(m,b,obj,d,depth+1);
}
export function geometryCertificate(k,data){
 const b=Buffer.from(data,'base64'),n=b.length/7,{from,end,dest}=spec(k,0n),d=dest.type==='boat'?[w.A,w.B][dest.dock]:null;
 if(n<2||!Number.isInteger(n))return {valid:false};let a=from,min=1,mask=0n;for(let j=1;j<n;j++){
  const i=j*7,p=j===n-1?{...end,yaw:0}:{x:b.readInt16BE(i)/2000,z:b.readInt16BE(i+2)/2000,yaw:b.readInt16BE(i+4)/4000};
  if(b.readInt8(i+6)!==1)return {valid:false};const dx=p.x-a.x,dz=p.z-a.z,ds=Math.hypot(dx,dz),da=wrap(p.yaw-a.yaw);
  if(ds<.00005){if(Math.abs(da)>.004)return {valid:false};}else{
   const h=Math.atan2(-dx,-dz),err=Math.max(Math.abs(wrap(h-a.yaw)),Math.abs(wrap(h-p.yaw)));if(err>=Math.PI*.499||Math.abs(da)>.9)return {valid:false};min=Math.min(min,Math.cos(err));
  }
  if(!visit(a,p,null,d))return {valid:false};
  for(const obs of catalog)if(!(mask&obs.bit)&&!visit(a,p,obs,d))mask|=obs.bit;
  a=p;
 }return {valid:true,mask,min,n};
}

export {visit as geometrySweep};
