// Pre-baked forward-only graph, independent alternative to the hybrid A*.
#include <bits/stdc++.h>
using namespace std;
using Mask=uint64_t;
struct P {double x,z,y;};struct O {P p;double c,s;Mask bit;};struct E{int end;Mask mask;float cost; unsigned char live,type;};
#ifndef ROAD_EPS
#define ROAD_EPS .023
#endif
constexpr double pi=3.141592653589793, W=.247, L=.531, eps=ROAD_EPS; vector<double>X,Z;
struct V{int ix,iz,h; P pose; vector<E> edges;}; vector<V> verts;vector<O> obs;
int nx,nz;int ids(int x,int z,int h){return ((x*nz+z)*4+h);}
int idx(const vector<double>&v,double s){return int(min_element(v.begin(),v.end(),[&](double a,double b){return abs(a-s)<abs(b-s);})-v.begin());}
int id(P a){return ids(idx(X,a.x),idx(Z,a.z),((int(lround(a.y/(pi/2)))%4)+4)%4);}
const int FX[]={0,-1,0,1},FZ[]={-1,0,1,0};
double edge,stern,D[2],boatZ;
double wrap(double a){return remainder(a,2*pi);}
int support(P p){ double c=cos(p.y),s=sin(p.y),sl=L+eps,sw=W+eps,ex=sw*abs(c)+sl*abs(s),ez=sl*abs(c)+sw*abs(s);
 if(p.x < -2.91||p.x>2.91||p.z>4.34)return 0;
 if(p.z-ez>edge)return 7;int ok=0;
 pair<double,double> poly[4];int n=0;for(auto [i,j]:{pair{-1,-1},pair{1,-1},pair{1,1},pair{-1,1}})poly[n++]={p.x+i*sw*c+j*sl*s,p.z-i*sw*s+j*sl*c};
 for(int d=0;d<2;d++){double dx=D[d],rail=boatZ+stern;if(abs(p.x-dx)>1.30||p.z-ez<boatZ-.745)continue;bool safe=true;
 for(auto [x,z]:poly)if(z<=edge&&abs(x-dx)>(z<rail?.71:.69))safe=false;
 for(double z:{edge,rail})for(int i=0;i<4;i++){auto[a,b]=poly[i];auto[g,h]=poly[(i+1)%4];if((b<z)!=(h<z)&&abs(a+(g-a)*(z-b)/(h-b)-dx)>.69)safe=false;}if(safe)ok|=2<<d;
 }return ok;}
Mask hit(P p){double c=cos(p.y),s=sin(p.y);Mask m=0;
 for(auto &o:obs){double dx=o.p.x-p.x,dz=o.p.z-p.z;if(abs(dx)>1.21||abs(dz)>1.21)continue;double a=abs(c*o.c+s*o.s),u=abs(s*o.c-c*o.s);
 if(abs(dx*c-dz*s)>W+W*a+L*u+eps||abs(dx*s+dz*c)>L+W*u+L*a+eps||abs(dx*o.c-dz*o.s)>W+W*a+L*u+eps||abs(dx*o.s+dz*o.c)>L+W*u+L*a+eps)continue;m|=o.bit;}return m;}
P pose(int i,int j,int type,double u){const auto&a=verts[i],&b=verts[j];if(type==0)return {a.pose.x+(b.pose.x-a.pose.x)*u,a.pose.z+(b.pose.z-a.pose.z)*u,a.pose.y};
 double dx=b.pose.x-a.pose.x,dz=b.pose.z-a.pose.z,si=sin(u*pi/2),co=cos(u*pi/2);double x,z,vx,vz;
 if(FX[a.h]){x=a.pose.x+dx*si;z=a.pose.z+dz*(1-co);vx=dx*co;vz=dz*si;}else{z=a.pose.z+dz*si;x=a.pose.x+dx*(1-co);vz=dz*co;vx=dx*si;vz=dz*co;}
 return {x,z,atan2(-vx,-vz)};}
void addEdge(int i,int j,int t){auto&a=verts[i];const auto b=verts[j].pose;double dx=abs(a.pose.x-b.x),dz=abs(a.pose.z-b.z),len=t?(pi/4*(dx+dz)):hypot(dx,dz);int n=int(ceil(len/.034)); if(t){if(min(dx,dz)<.063||max(dx,dz)>2.0*min(dx,dz))return;n=max(n,32);}
 // Mask construction is a search accelerator, not a certificate. Output
 // candidates must pass the independent adaptive continuous certificate.
 unsigned char live=7;Mask m=0;
 for(int k=0;k<=n;k++){auto p=pose(i,j,t,double(k)/n);live&=support(p);if(!live)return;m|=hit(p);}
 a.edges.push_back({j,m,float(len+(t?.16:0)),live,(unsigned char)t});}
void axis(vector<double>&a,double lo,double hi,double delta,vector<double>special){a=special;for(double x=lo;x<=hi;x+=delta)if(all_of(special.begin(),special.end(),[&](double v){return abs(x-v)>.045;}))a.push_back(x);sort(a.begin(),a.end());a.erase(unique(a.begin(),a.end(),[](double x,double y){return abs(x-y)<1e-6;}),a.end());}
int offset(const vector<double>&v,int ix,int sign,double delta){double t=v[ix]+sign*delta;if(t<v.front()-.052||t>v.back()+.052)return -1;int j=idx(v,t);return j!=ix?j:-1;}
int main(){ios::sync_with_stdio(false);cin.tie(nullptr);int no;cin>>edge>>stern>>D[0]>>D[1]>>boatZ>>no;vector<double>sx,sz;
 for(int i=0;i<no;i++){double x,z,a;cin>>x>>z>>a;obs.push_back({{x,z,a},cos(a),sin(a),Mask(1)<<i});sx.push_back(x);sz.push_back(z);}
 for(double k:{edge+.30,edge+.36,edge+.43,edge+.51,edge+.56,edge+.60})sz.push_back(k);
 for(double x:{-2.85,-2.62,2.50,2.73,2.86})sx.push_back(x);
 axis(X,-2.87,2.89,.155,sx);axis(Z,-4.24,4.32,.155,sz);nx=X.size();nz=Z.size();
 for(int x=0;x<nx;x++)for(int z=0;z<nz;z++)for(int h=0;h<4;h++)verts.push_back({x,z,h,{X[x],Z[z],wrap(h*pi/2)},{}});
 for(int i=0;i<int(verts.size());i++){const auto a=verts[i];int x=a.ix+FX[a.h],z=a.iz+FZ[a.h];if(x>=0&&z>=0&&x<nx&&z<nz)addEdge(i,ids(x,z,a.h),0);
 for(int sign:{1,-1}){int b=(a.h+sign+4)%4;set<int> prev;
 for(double len:{.075,.135,.21,.30,.42,.61,.83,1.10})for(double ratio:{.82,1.,1.24}){int x1=offset(X,a.ix,FX[a.h]+FX[b],len*(FX[a.h]?1:ratio)),z1=offset(Z,a.iz,FZ[a.h]+FZ[b],len*(FZ[a.h]?1:ratio));if(x1<0||z1<0)continue;int j=ids(x1,z1,b);if(prev.insert(j).second)addEdge(i,j,1);}}
 }
 int nQuery;cin>>nQuery;const int N=verts.size();vector<double> g(N);vector<int>parent(N);vector<unsigned char>tt(N);vector<int>seen(N);int stamp=0;
 for(int nq=0;nq<nQuery;nq++){++stamp;int from,dest,h,d,idxquery;Mask m;cin>>idxquery>>from>>h>>dest>>d>>m;P p=obs[from].p;p.y=h*pi/2;int S=id(p),G=id(obs[dest].p),live=d<0?1:2<<d;
 priority_queue<pair<double,int>,vector<pair<double,int>>,greater<pair<double,int>>> q;q.push({0,S});g[S]=0;seen[S]=stamp; bool solved=false;
 while(!q.empty()){auto [dist,i]=q.top();q.pop();if(i==G){solved=true;break;}double vx=verts[G].pose.x-verts[i].pose.x,vz=verts[G].pose.z-verts[i].pose.z;if(dist>g[i]+hypot(vx,vz)+.001)continue;
 for(const auto&e:verts[i].edges){if(!(e.live&live)||m&e.mask)continue;double cost=g[i]+e.cost;int j=e.end;if(seen[j]==stamp&&g[j]<=cost)continue;seen[j]=stamp;g[j]=cost;parent[j]=i;tt[j]=e.type;double dx=verts[G].pose.x-verts[j].pose.x,dz=verts[G].pose.z-verts[j].pose.z;q.push({cost+hypot(dx,dz),j});}}
 cout<<idxquery;if(!solved){cout<<" 0\n";continue;}vector<int> nodes;for(int i=G;i!=S;i=parent[i])nodes.push_back(i);reverse(nodes.begin(),nodes.end());vector<P>steps={verts[S].pose};int i=S;for(int j:nodes){int t=tt[j];const auto a=verts[i].pose,b=verts[j].pose;int n=max(t?24:1,(int)ceil(hypot(a.x-b.x,a.z-b.z)/.04));for(int k=1;k<=n;k++)steps.push_back(pose(i,j,t,double(k)/n));i=j;}
 cout<<" "<<steps.size()<<setprecision(10);for(P a:steps)cout<<" "<<a.x<<" "<<a.z<<" "<<a.y;cout<<"\n";
 }
}
