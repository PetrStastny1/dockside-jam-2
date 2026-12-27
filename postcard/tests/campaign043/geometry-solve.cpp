// Offline only: forward motion primitives about a rear axle plus exact Dubins
// connectors. Both end poses fixed; every proposed pose is checked as an OBB
// against the cars and clipped pier/ramp/deck. Runtime uses swept-certified tracks.
#include <bits/stdc++.h>
using namespace std;
constexpr double pi=3.141592653589793, tau=2*pi;
double mod(double a){a=fmod(a,tau);return a<0?a+tau:a;}
double wrap(double a){return remainder(a,tau);}
struct P{double x,z,a;};
struct O{double x,z,c,s;};
vector<O> obs; double edge,stern,Dx,Dz,lo,axle;bool boat;
bool valid(P p){
 if(p.x < -2.91||p.x>2.91||p.z>4.34)return false;
 double s=sin(p.a),c=cos(p.a),sw=.247+lo,sl=.531+lo;
 for(auto o:obs){double dx=p.x-o.x,dz=p.z-o.z;if(abs(dx)>1.21||abs(dz)>1.21)continue;
  double k=abs(c*o.c+s*o.s),u=abs(s*o.c-c*o.s);
  if(abs(dx*c-dz*s)>=sw+.247*k+.531*u||abs(dx*s+dz*c)>=sl+.247*u+.531*k||
     abs(dx*o.c-dz*o.s)>=sw+.247*k+.531*u||abs(dx*o.s+dz*o.c)>=sl+.247*u+.531*k)continue;
  return false;
 }
 double ext=sw*abs(s)+sl*abs(c);if(p.z-ext>edge)return true;
 if(!boat||p.z-ext<Dz-.745)return false;
 pair<double,double> poly[5];int n=0;
 static constexpr pair<int,int> corners[4]={{-1,-1},{1,-1},{1,1},{-1,1}};for(auto [i,j]:corners){double x=p.x+i*sw*c+j*sl*s,z=p.z-i*sw*s+j*sl*c;poly[n++]={x,z};
   if(z<=edge&&abs(x-Dx)>(z<Dz+stern?.71:.69))return false;
 }
 for(double k:{edge,Dz+stern})for(int i=0;i<4;i++){auto [x1,z1]=poly[i];auto [x2,z2]=poly[(i+1)%4];if((z1<k)!=(z2<k)){double x=x1+(x2-x1)*(k-z1)/(z2-z1);if(abs(x-Dx)>.69)return false;}}
 return true;
}
P step(P p,double ds,double cur){const double a=p.a+ds*cur;double x=p.x+axle*sin(p.a),z=p.z+axle*cos(p.a);
 if(abs(cur)<1e-8){x-=ds*sin(p.a);z-=ds*cos(p.a);}else{x+=(cos(a)-cos(p.a))/cur;z-=(sin(a)-sin(p.a))/cur;}
 return {x-axle*sin(a),z-axle*cos(a),wrap(a)};
}
bool seg(P &p,double len,double k,vector<P>*res=nullptr){
 if(len<=1.e-10)return true;
 int n=ceil(len/(res?.063:.043));for(int i=0;i<n;++i){p=step(p,len/n,k);if(!valid(p))return false;if(res)res->push_back(p);}return true;
}
struct Connector{double t,p,q;int s1,mid,s3;double total()const{return t+p+q;}};
bool dub(P st,P target,double r,double maxLen,vector<P>&out){
 // Heading angle in the (-z,-x) plane equals our yaw.
 const double x=-(target.z+axle*cos(target.a)-st.z-axle*cos(st.a)),y=-(target.x+axle*sin(target.a)-st.x-axle*sin(st.a));
 const double d=hypot(x,y)/r,th=atan2(y,x),a=mod(st.a-th),b=mod(target.a-th),sa=sin(a),sb=sin(b),ca=cos(a),cb=cos(b),cab=cos(a-b);
 vector<Connector> opt; double t,p,q,F,tmp;
 F=2+d*d-2*cab+2*d*(sa-sb);if(F>=0){tmp=atan2(cb-ca,d+sa-sb);opt.push_back({mod(-a+tmp),sqrt(F),mod(b-tmp),1,0,1});}
 F=2+d*d-2*cab+2*d*(sb-sa);if(F>=0){tmp=atan2(ca-cb,d-sa+sb);opt.push_back({mod(a-tmp),sqrt(F),mod(-b+tmp),-1,0,-1});}
 F=-2+d*d+2*cab+2*d*(sa+sb);if(F>=0){p=sqrt(F);tmp=atan2(-ca-cb,d+sa+sb)-atan2(-2.,p);opt.push_back({mod(-a+tmp),p,mod(-b+tmp),1,0,-1});}
 F=d*d-2+2*cab-2*d*(sa+sb);if(F>=0){p=sqrt(F);tmp=atan2(ca+cb,d-sa-sb)-atan2(2.,p);opt.push_back({mod(a-tmp),p,mod(b-tmp),-1,0,1});}
 F=(6-d*d+2*cab+2*d*(sa-sb))/8.;if(abs(F)<=1){p=mod(tau-acos(F));t=mod(a-atan2(ca-cb,d-sa+sb)+p/2);q=mod(a-b-t+p);opt.push_back({t,p,q,-1,1,-1});}
 F=(6-d*d+2*cab+2*d*(-sa+sb))/8.;if(abs(F)<=1){p=mod(tau-acos(F));t=mod(-a-atan2(ca-cb,d+sa-sb)+p/2);q=mod(b-a-t+p);opt.push_back({t,p,q,1,-1,1});}
 sort(opt.begin(),opt.end(),[](auto x,auto y){return x.total()<y.total();});
 for(auto h:opt){if(h.total()*r>maxLen)continue;P v=st;out.clear();if(seg(v,h.t*r,h.s1/r,&out)&&seg(v,h.p*r,h.mid/r,&out)&&seg(v,h.q*r,h.s3/r,&out)&&hypot(v.x-target.x,v.z-target.z)<1e-5&&abs(wrap(v.a-target.a))<1e-5){out.back()=target;return true;}}
 out.clear();return false;
}
struct Node{P p;double g,k; int parent;};
vector<P> solve(P from,P goal,bool wait,int effort){
 vector<P> end; double stride=effort>1?.15:.19;double unit=effort>1?.066:.091;
 vector<double> rs={.9,.72,.56,.42,.33,.28};if(effort>=2)rs.insert(rs.end(),{.25,.21});
 for(double r:rs)if(dub(from,goal,r,10.,end)){end.insert(end.begin(),from);return end;}
 // Vehicle launches along the actual marked nose, including waiting cars.
 P start=from;double launch=.075;if(!seg(start,launch,0))return {};
 auto key=[&](P v){return ((long)llround((v.x+3.1)/unit)*180+llround((v.z+6.)/unit))*56+
   ((int)llround(mod(v.a)/tau*56))%56;};
 vector<Node> nodes{{start,0,0,-1}};unordered_map<long,double> seen;seen.reserve(4096);
 using E=pair<double,int>;priority_queue<E,vector<E>,greater<E>> q; q.push({0,0});
 auto h=[&](P p){double d=hypot(p.x-goal.x,p.z-goal.z);double avoid=0;
   for(auto o:obs){const double vx=goal.x-p.x,vz=goal.z-p.z,tx=o.x-p.x,tz=o.z-p.z,m=(tx*vx+tz*vz)/(d*d+.01);if(m>.1&&m<.86&&abs(tx*vz-tz*vx)/max(.01,d)<.47)avoid+=.13;}
   return 1.65*d+min(.9,.35*abs(wrap(goal.a-p.a)))+avoid;};
 int cap=effort==0?10000:effort==1?55000:effort==2?180000:650000;
 for(int k=0;!q.empty()&&k<cap;k++){auto [prior,i]=q.top();q.pop();auto a=nodes[i];auto old=seen.find(key(a.p));if(old!=seen.end()&&a.g>old->second+.001)continue;
   const double d=hypot(a.p.x-goal.x,a.p.z-goal.z);
   if(d<3.8&&(k<40||k%7==0||d<1.6)){
     for(double r:rs)if(dub(a.p,goal,r,min(6.,d+1.6),end)){
       vector<int> idx;for(int j=i;nodes[j].parent>=0;j=nodes[j].parent)idx.push_back(j);reverse(idx.begin(),idx.end());vector<P> out{from,start};P v=start;
       for(int j:idx){if(!seg(v,stride,nodes[j].k,&out))return {};}out.insert(out.end(),end.begin(),end.end());return out;
     }
   }
   for(double curve:{0.,1.0,-1.0,1.7,-1.7,2.4,-2.4,3.2,-3.2,4.2,-4.2}){if(abs(curve)>3.21&&effort<2)continue;
      P p=a.p;if(!seg(p,stride,curve))continue;double g=a.g+stride*(1+.07*abs(curve))+abs(curve-a.k)*.012;auto kk=key(p);auto it=seen.find(kk);if(it!=seen.end()&&it->second<=g)continue;seen[kk]=g;nodes.push_back({p,g,curve,i});q.push({g+h(p),(int)nodes.size()-1});}
 }return {};
}
int main(){ios::sync_with_stdio(false);cin.tie(nullptr);P a,b;int wait,d,n,effort;while(cin>>a.x>>a.z>>a.a>>b.x>>b.z>>b.a>>wait>>d>>Dx>>Dz>>stern>>edge>>n>>effort){obs.clear();for(int i=0;i<n;i++){double x,z,y;cin>>x>>z>>y;obs.push_back({x,z,cos(y),sin(y)});}boat=d;vector<P> sol;
 for(int m=0;m<7;m++){bool back=m%2;axle=m<=1?(back?-.24:.24):(m<=3?(back?-.05:.05):(m==4?.38:m==5?-.38:0));lo=m<=1?.012:.005;
  if(back){P c={b.x,b.z,wrap(b.a+pi)},d={a.x,a.z,wrap(a.a+pi)};sol=solve(c,d,false,effort);reverse(sol.begin(),sol.end());for(P &p:sol)p.a=wrap(p.a+pi);}
  else sol=solve(a,b,wait,effort);
  if(!sol.empty())break;
 }
 // Constrained terminals: approach the pier in the ramp axis rather than
 // searching in a narrow deck corridor with already parked adjacent seats.
 if(sol.empty())for(double L: { .28,.55,.92,1.35,1.8,2.18,2.5,2.95,3.35 }){
   P way{b.x,b.z+L,b.a},q=way;vector<P> tail;axle=.22;lo=.006;
   if(!valid(way)||!seg(q,L,0,&tail))continue;
   for(int m=0;m<3&&sol.empty();m++){
     axle=m==0?.22:m==1?-.22:-.03;lo=.006;
     if(m==0)sol=solve(a,way,wait,min(effort,1));
     else{P c={way.x,way.z,wrap(way.a+pi)},d={a.x,a.z,wrap(a.a+pi)};sol=solve(c,d,false,min(effort,1));reverse(sol.begin(),sol.end());for(P &p:sol)p.a=wrap(p.a+pi);}
   }
   if(!sol.empty()){sol.insert(sol.end(),tail.begin(),tail.end());break;}
 }
 cout<<sol.size();cout<<setprecision(10);for(auto t:sol)cout<<' '<<t.x<<' '<<t.z<<' '<<t.a;cout<<'\n'<<flush;
 }}
