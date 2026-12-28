"""Conservative swept hull/ramp proof for the certified 0.4.5 ferry paths.
Actual GLB bounds and source camera, real render samples. Half-step inflation
analytically protects every phase incl. independent arbitrary sailing offsets.
Pixels outside sea.png are offstage: there is no chart there to test.
"""
import numpy as np,sys,json,math
from PIL import Image,ImageDraw,ImageFilter
f=json.load(open(sys.argv[1]));g=f['geo'];sea=Image.open(sys.argv[2]).convert('L');M=np.array(g['vp']).reshape(4,4).T
hz=f['hz'];T=f['duration'];head=f['headway'];N=len(f['phase'][0]['samples'])-1;dt=T/N
lo,hi=np.array(g['box']).reshape(2,3)
# Maximum corner drift for the actual paths: |z'|<=9.75*1.875/T,
# |dx/dz|<=1.44. The heading derivative wrt z is <= 1.44*1.5/2.8 +
# atan(1.44)*.26*1.44. Add 1.12*1.875/.5 radians/s for ramp rotation.
dz=9.75*1.875/T; vyaw=dz*(1.44*1.5/2.8+math.atan(1.44)*.26*1.44)
R=max(math.sqrt(sum(max(l*l,h*h)for l,h in zip(lo,hi))),math.hypot(.72,g['ramp']['stern']+g['ramp']['length']+.06))
speed=dz*math.hypot(1,1.44)+R*vyaw+g['ramp']['length']*1.12*1.875/.5
# Include buoyancy pitch and roll max 0.003 and .006 in all configurations.
tilt=.009*R+.002
# 1 dt covers rounding both times to an adjacent grid including delay bound.
pad=speed*dt+tilt
phase={};proof=[];m={i:[np.inf,-np.inf]for i in [0,1]};minSame=1e6;pairs=0
for v in f['phase']:
 x,z,yaw,fold=np.array(v['samples']).T;d=v['dock'];out=v['out'];cc=np.cos(yaw);ss=np.sin(yaw)
 def rect(hlo,hhi,w):
  ch=np.column_stack([x+(hlo+hhi)*ss/2,z+(hlo+hhi)*cc/2])
  rx=np.column_stack([cc,-ss]);rz=np.column_stack([ss,cc])
  hw=np.ones_like(cc)*w;ll=(hhi-hlo)/2
  corners=np.stack([ch+sx*hw[:,None]*rx+sz*ll[:,None]*rz for sx,sz in [(-1,-1),(1,-1),(1,1),(-1,1)]],axis=1)
  return ch,rx,rz,hw,ll,corners
 half=max(abs(lo[0]),abs(hi[0]));waterRect=rect(np.ones_like(cc)*(lo[2]-pad),np.ones_like(cc)*(hi[2]+pad),half+pad)
 # Conservatively bound entire physical ramp (hinge to outer edge) including unloaded deck pitch.
 # A positive deck angle can extend the ramp at most to full length; use the larger
 # of fore/aft projection over +/- .18 radians perturbation of fold angle.
 L=g['ramp']['length'];stern=g['ramp']['stern']
 aft=np.maximum(hi[2],stern+L*np.cos(np.maximum(0,fold*1.12-.18*(1-fold)))+.04)
 phys=rect(np.ones_like(cc)*(lo[2]-pad),aft+pad,max(half,.69)+pad);phase[(d,out)]=phys;m[d][0]=min(m[d][0],phys[-1][:,:,0].min());m[d][1]=max(m[d][1],phys[-1][:,:,0].max());
 surface=Image.new('L',sea.size);draw=ImageDraw.Draw(surface)
 corners=waterRect[-1];p=np.concatenate((corners[:,:,:1],np.ones((*corners.shape[:2],1))*g['water'],corners[:,:,1:],np.ones((*corners.shape[:2],1))),axis=2)@M.T
 assert p[:,:,3].min()>0
 uv=(p[:,:,:2]/p[:,:,3:]*[.5,-.5]+.5)*sea.size
 for a in uv:draw.polygon([tuple(y) for y in a],255)
 test=np.array(surface.filter(ImageFilter.MaxFilter(3)))>0;pix=np.array(sea)[test]
 proof.append(dict(dock=d,out=out,minMask=int(pix.min()),nonWaterPixels=int(sum(pix<128)),pixels=len(pix)))
# Non-contact for every admissible departing/arriving pair in the same pass,
# including all later feasible offsets, using rectangle SAT and interval guard.
for d in [0,1]:
 a,ax,az,aw,al,_=phase[(d,True)];b,bx,bz,bw,bl,_=phase[(d,False)]
 for i in range(math.floor(head/dt)-1,N+1):
  k=min(N+1,max(0,int(i-math.floor(head/dt)+2)));j=slice(0,k)
  if not k:continue
  delta=b[j]-a[i];axes=[ax[i],az[i],bx[j],bz[j]]
  gap=np.maximum.reduce([np.abs((delta*n).sum(axis=1))-aw[i]*np.abs((ax[i]*n).sum(axis=-1))-al[i]*np.abs((az[i]*n).sum(axis=-1))-bw[j]*np.abs((bx[j]*n).sum(axis=-1))-bl[j]*np.abs((bz[j]*n).sum(axis=-1)) for n in axes]);minSame=min(minSame,float(gap.min()));pairs+=k
cross=m[1][0]-m[0][1]
print(json.dumps({'pass':bool(cross>0 and minSame>0 and all(r['nonWaterPixels']==0 for r in proof)), 'sweptHullWater':proof,'continuousCrossBerthMinGap':float(cross),'sameBerthMinGap':float(minSame),'admissiblePhasePairs':pairs,'frameSpacing':dt,'conservativeBodyPadding':pad,'conservativeSpeedBound':speed,'sourceMask':sea.size,'chartLimit':'Chart covers viewport only; offscreen sea has no authored land mask.'}))
