"""Audit captured 3D geometry, not authored path points, against the production sea.png.
Dependencies: numpy, scipy, Pillow. Actual per-frame buoyancy and camera transforms.
The convex envelope over-approximates concavities (conservative). Rasterize the
entire visible contact envelope including its interior; GUI never counts as water.
"""
import base64, json, os, sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.spatial import ConvexHull
directory, mask_path=sys.argv[1:3]
gf=json.load(open(os.path.join(directory,'geometry.json')))
vs=np.frombuffer(base64.b64decode(gf['vertices']),dtype='<f4').reshape(-1,3)
ix=np.frombuffer(base64.b64decode(gf['indices']),dtype='<u4').reshape(-1,3)
tri=vs[ix]; lookup={}
mask=np.asarray(Image.open(mask_path).convert('L')); H,W=mask.shape
vp=np.array(gf['vp']).reshape(4,4).T
samples=json.load(open(os.path.join(directory,'poses.json')))
Y=gf['water']
ex,sep={},{}; tested=sailing=pixels=0; rawMin=255; maxOverlap=0; offscreen=0; closest=None
def sat(a,b):
    e=np.vstack((np.roll(a,-1,axis=0)-a,np.roll(b,-1,axis=0)-b))
    ax=e[:,[1,0]]*np.array([-1,1]);ax=ax/np.maximum(np.linalg.norm(ax,axis=1)[:,None],1.e-13)
    pa,pb=a@ax.T,b@ax.T
    return np.maximum(pa.min(0)-pb.max(0),pb.min(0)-pa.max(0)).max()
for pose in samples:
    hulls=[]
    for f in pose['f']:
        fid, raw, docked = f[:3]; M=np.array(raw).reshape(4,4).T
        # The global water plane in the actual bobbing+listing hull's space.
        line=np.round(np.r_[M[1,:3],M[1,3]-Y],7);key=tuple(line)
        if key in lookup: local=lookup[key]
        else:
            d=vs@line[:3]+line[3]; ds=d[ix]; relevant=np.where((ds.min(1)<=0)&(ds.max(1)>=0))[0]; s=tri[relevant]; p=ds[relevant]; pts=[]
            for a,b in [(0,1),(1,2),(2,0)]:
                active=(p[:,a]<0)!=(p[:,b]<0)
                den=p[active,a]-p[active,b]; k=p[active,a]/den
                pts.append(s[active,a]+(s[active,b]-s[active,a])*k[:,None])
            pts=np.concatenate(pts); assert len(pts)>=3,('submerged hull?',fid)
            local=pts[ConvexHull(pts[:,[0,2]]).vertices];lookup[key]=local if len(lookup)<4096 else local
        world=local@M[:3,:3].T+M[:3,3];foot=world[:,[0,2]];hulls.append((fid,foot))
        # Include stationary hull waterline as well as sailing.
        tested+=1
        clip=world@vp[:,:3].T+vp[:,3];ndc=clip[:,:2]/clip[:,3:4];uv=(ndc*[.5,-.5]+.5)*[W,H]
        x0,y0=np.maximum(np.floor(uv.min(0)).astype(int),[0,0]);x1,y1=np.minimum(np.ceil(uv.max(0)).astype(int)+1,[W,H])
        if x1<=x0 or y1<=y0:offscreen+=1;continue
        region=Image.new('1',(x1-x0,y1-y0))
        ImageDraw.Draw(region).polygon([tuple(x) for x in uv-[x0,y0]], fill=1)
        selection=np.asarray(region); water=mask[y0:y1,x0:x1][selection];sailing+=1;pixels+=len(water)
        if not len(water):continue
        mm=int(water.min());rawMin=min(mm,rawMin); nw=int(np.count_nonzero(water<128)); maxOverlap=max(maxOverlap,nw)
        if nw and (pose['c'],fid) not in ex:ex[pose['c'],fid]=dict(case=pose['c'],t=pose['t'],darkPixels=nw,minMask=mm,boatCenter=M[:3,3].tolist())
    for i,(aid,a) in enumerate(hulls):
        for bid,b in hulls[:i]:
            gap=float(sat(a,b))
            if closest is None or gap<closest['gap']:closest=dict(t=pose['t'],gap=gap,boats=[aid,bid])
            if gap<0 and (aid,bid) not in sep:sep[(aid,bid)]=dict(t=pose['t'],gap=gap,boats=[aid,bid])
# Entire swept area on the water plane: any position on either cubic lies within
# its control-point bounding box. The runtime has zero yaw in both lanes. Bob
# and load translate only Y. Roll/pitch are bounded by .006/.003 rad, hence the
# 3D displacement of any vertex from rest is <=(.006+.003)*max vertex radius.
# The same displacement bound covers edge interiors (norm is convex).
# Inflate by 1 native mask pixel to include subpixel polygon rasterisation.
ctrl=gf['lanes'];continuous=[];tilt=.009*float(np.max(np.linalg.norm(vs.astype(float),axis=1)))
for i,lane in enumerate(ctrl):
    assert lane['turn']==0, 'analytic envelope expects straight, non-yawing hull'
    c=np.array(lane['control'])
    lo=c[:,[0,2]].min(0)+vs[:,[0,2]].min(0)-tilt
    hi=c[:,[0,2]].max(0)+vs[:,[0,2]].max(0)+tilt
    corners=np.array([[x,Y,z,1] for x,z in [(lo[0],lo[1]),(lo[0],hi[1]),(hi[0],hi[1]),(hi[0],lo[1])]])
    clip=corners@vp.T
    assert (clip[:,3]>0).all(), 'clipped camera plane not supported'
    px=(clip[:,:2]/clip[:,3:4]*[.5,-.5]+.5)*[W,H]
    full=Image.new('L',(W,H));ImageDraw.Draw(full).polygon([tuple(x) for x in px],255)
    val=mask[np.asarray(full.filter(ImageFilter.MaxFilter(3)))>0];dark=int(np.count_nonzero(val<128))
    continuous.append(dict(dock=i,x=[lo[0],hi[0]],z=[lo[1],hi[1]],expandedTiltBound=tilt,allTimesMaskPixels=len(val),minMask=int(val.min()),darkPixels=dark))
out=dict(continuous=continuous,continuousCrossLaneGap=continuous[1]['x'][0]-continuous[0]['x'][1],method='GLB waterline triangle plane intersection in real transform, conservative convex envelope, every in-image pixel from the original mask; dark <128 of 255; separation uses world XZ SAT',frames=len(samples),hullSamplesIncludingMoored=tested,inFrameSamples=sailing,entirelyOffscreenSamples=offscreen,pixelsTested=pixels,lowestSeaPixel=rawMin,maxDarkPixels=maxOverlap,land=list(ex.values()),minimumShipGap=closest,shipContact=list(sep.values()))
print(json.dumps(out,indent=2));json.dump(out,open(os.path.join(directory,'hull-report.json'),'w'),indent=2)
