export function box(x,z,a,w=.45,l=1.03){
 const c=Math.cos(a),s=Math.sin(a);
 return [[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);
}
export function gap(a,b){
 let best=-Infinity;
 for (const p of [a,b]) for(let i=0;i<p.length;i++){
  const q=p[(i+1)%p.length],u=p[i][1]-q[1],v=q[0]-p[i][0],len=Math.hypot(u,v);if(len<1e-10)continue;
  const aa=a.map(([x,z])=>(x*u+z*v)/len),bb=b.map(([x,z])=>(x*u+z*v)/len);
  best=Math.max(best,Math.min(...aa)-Math.max(...bb),Math.min(...bb)-Math.max(...aa));
 }return best;
}
export function clipZ(poly,z,sign){const out=[];for(let i=0;i<poly.length;i++){let p=poly[i],q=poly[(i+1)%poly.length],a=sign*(p[1]-z)>=0,b=sign*(q[1]-z)>=0;if(a)out.push(p);if(a!==b){let u=(z-p[1])/(q[1]-p[1]);out.push([p[0]+u*(q[0]-p[0]),z])}}return out;}
