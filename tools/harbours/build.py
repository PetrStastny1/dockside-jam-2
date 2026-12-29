"""Turns the owner's 24 harbour paintings (repo PetrStastny1/dockside-jam, src/content/ports) into game assets.
Usage: python3 tools/harbours/build.py <path to src/content/ports> [id ...]
Writes postcard/public/harbours/<id>.webp (1080x1920, quay edge on y=913), -sea.png (mask), -side.webp (desktop), -card.webp (postcard).
"""
import json, sys, os
import numpy as np, cv2
from PIL import Image
SRC=sys.argv[1]; ONLY=sys.argv[2:]
OUT=os.path.join(os.path.dirname(__file__),'../../postcard/public/harbours'); os.makedirs(OUT,exist_ok=True)
EDGE=dict(amsterdam=615,athinios=611,barcelona=615,copenhagen=615,dover=616,dublin=617,gdansk=617,geiranger=618,gibraltar=617,hamburg=626,helsinki=616,honfleur=622,istanbul=614,kotor=619,lisbon=615,marseille=616,naples=618,porto=615,rovinj=594,split=615,stockholm=615,tallinn=569,valletta=615,venice=597)
WIDE=dict(rovinj=521,split=517,kotor=522,venice=526,athinios=520,istanbul=506,geiranger=523,hamburg=511,copenhagen=520,stockholm=519,helsinki=506,tallinn=528,gdansk=521,amsterdam=528,dover=505,dublin=506,honfleur=509,porto=521,lisbon=525,gibraltar=523,barcelona=524,marseille=524,naples=506,valletta=522)
# Paving only: (saturation, brightness). Red bricks and yellow stone step back so that cars and paint stay readable.
TONE=dict(amsterdam=(.52,.80),gdansk=(.60,.90),stockholm=(.75,.95),porto=(.72,.95),barcelona=(.58,.84),valletta=(.58,.84),gibraltar=(.70,.88),marseille=(.72,.84),rovinj=(.66,.86),split=(.80,.80),lisbon=(.85,.76),venice=(.78,.90))
Q=913          # row of the quay edge under the game's camera (0.6.0); the paintings were first measured with the edge on 745
OLD=745
# Approximate waterline of the painted town: (game picture 1080x1920, wide original); refined to the exact row below.
SHORE=dict(rovinj=(219,130),split=(120,151),kotor=(140,115),venice=(180,101),athinios=(212,119),istanbul=(173,115),geiranger=(186,115),hamburg=(173,133),copenhagen=(173,112),stockholm=(166,130),helsinki=(153,119),tallinn=(252,122),gdansk=(219,105),amsterdam=(193,108),dover=(166,119),dublin=(186,122),honfleur=(100,105),porto=(193,108),lisbon=(153,122),gibraltar=(120,105),barcelona=(180,137),marseille=(180,126),naples=(126,130),valletta=(199,133))
def read(p): return cv2.cvtColor(np.asarray(Image.open(p).convert('RGB')),cv2.COLOR_RGB2BGR)
def save(img,p,q): Image.fromarray(cv2.cvtColor(img,cv2.COLOR_BGR2RGB)).save(p,quality=q,method=6)
def horizon(img,guess,reach,x0,x1):
    """Waterline of the painted town: the strongest horizontal edge near the measured height."""
    g=cv2.GaussianBlur(cv2.cvtColor(img,cv2.COLOR_BGR2LAB),(0,0),1.2).astype(np.float32)[:,x0:x1]
    d=np.abs(g[4:]-g[:-4]).sum(axis=2); score=np.percentile(d,40,axis=1); lo=max(6,guess-reach)
    return lo+2+int(np.argmax(score[lo:guess+reach]))
def water(img,e,hz):
    """Own mask for every harbour: the connected blue or green field between the horizon and the quay."""
    h,w=img.shape[:2]; b,g,r=[c.astype(np.int16) for c in cv2.split(cv2.GaussianBlur(img,(0,0),2.2))]
    m=((np.maximum(b,g)>r+12)&(b>r-4)).astype(np.uint8); m[:hz+26]=0; m[e-7:]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))
    n,lab,st,_=cv2.connectedComponentsWithStats(m); k=1+int(np.argmax(st[1:,4])); m=(lab==k).astype(np.uint8)
    c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=np.zeros_like(m); cv2.drawContours(m,c,-1,1,-1)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)))
    m=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))
    return cv2.GaussianBlur(cv2.resize(m*255,(540,960),interpolation=cv2.INTER_AREA),(0,0),3)
def tone(img,e,cfg):
    if not cfg: return img
    h,w=img.shape[:2]; lab=cv2.cvtColor(cv2.GaussianBlur(img,(0,0),7),cv2.COLOR_BGR2LAB).astype(np.float32)
    ref=np.median(lab[int(e+(h-e)*.25):int(e+(h-e)*.7),int(w*.25):int(w*.75)].reshape(-1,3),axis=0)
    d=np.sqrt(((lab-ref)*np.array([.45,1,1],np.float32))**2).sum(axis=2)
    m=np.clip((30-d)/12,0,1); m[:e+int(h*.012)]=0
    core=np.zeros((h,w),np.uint8); core[e+int(h*.014):]=1
    m=cv2.GaussianBlur((m*core).astype(np.float32),(0,0),5)[...,None]
    grey=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)[...,None].astype(np.float32); s,b=cfg
    t=(grey+(img.astype(np.float32)-grey)*s)*b
    return np.clip(img*(1-m)+t*m,0,255).astype(np.uint8)
report={}
for n in ONLY or sorted(EDGE):
    e=EDGE[n]; im=read(f'{SRC}/{n}/bg-portrait.webp'); h0,w0=im.shape[:2]
    im=tone(im,e,TONE.get(n)); k0=max(OLD/e,(1920-OLD)/(h0-e),1.25); W,H=round(w0*k0),round(h0*k0)
    big=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4); x=(W-1080)//2; y0=min(max(0,round(e*k0-OLD)),H-1920); old=big[y0:y0+1920,x:x+1080]
    # The whole sky, the town and the sea fill the picture down to the quay (9 % taller than wide); the wall at the bottom keeps its place.
    k=Q/e; W,H=round(w0*k*.915),round(h0*k); big=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4); x=(W-1080)//2; p=big[:1920,x:x+1080].astype(np.float32)
    if p.shape[0]<1920: p=np.vstack([p,np.repeat(p[-1:],1920-p.shape[0],0)])
    t=np.clip((np.arange(1920)-1612)/40,0,1); t=(t*t*(3-2*t))[:,None,None]; p=np.clip(p*(1-t)+old.astype(np.float32)*t,0,255).astype(np.uint8)
    hz=horizon(p,round((SHORE[n][0]+y0)/k0*k),28,330,750); save(p,f'{OUT}/{n}.webp',84); Image.fromarray(water(p,Q,hz)).save(f'{OUT}/{n}-sea.png'); h1=horizon(old,SHORE[n][0],24,330,750)
    # Desktop sides: the same quay height and the same horizon as the game. The spare rows of open water are blended out.
    wide=tone(read(f'{SRC}/{n}/bg-landscape.webp'),WIDE[n],TONE.get(n)); we=WIDE[n]; hs=min(we/(Q/1920),(1024-we)/(1-Q/1920)); hs=int(hs); edge=int(round(hs*Q/1920))
    wh=horizon(wide,SHORE[n][1],16,240,740); rh=max(8,int(hz/1920*hs)); a=wide[:, 150:760].astype(np.float32); rows=np.arange(hs)
    top=np.clip(np.where(rows<rh,rows*wh/rh,rows+(wh-rh)) if rh>wh else rows+(wh-rh),0,1023).round().astype(int); bot=np.clip(rows+(we-edge),0,1023); t=np.clip((rows-(rh+22))/110,0,1); t=(t*t*(3-2*t))[:,None,None]
    s=a[top]*(1-t)+a[bot]*t; save(np.clip(s,0,255).astype(np.uint8),f'{OUT}/{n}-side.webp',78)
    card=old[max(0,h1-285):max(0,h1-285)+440,210:870]; save(cv2.resize(card,(360,240),interpolation=cv2.INTER_AREA),f'{OUT}/{n}-card.webp',80)
    report[n]=dict(scale=round(k,3),cutTop=0,horizon=int(hz),wideHorizon=int(wh),sideRows=hs)
    print(n,report[n])
home=read(os.path.join(OUT,'../scene3d/plate.webp')); save(cv2.resize(home[40:440,0:600],(360,240),interpolation=cv2.INTER_AREA),f'{OUT}/home-card.webp',80)
# The first quay beside the game on wide screens: the same enlargement as `enlarged` and `wall` in three-world.mjs.
Z=1.225; big=cv2.resize(home,None,fx=Z*.9,fy=Z,interpolation=cv2.INTER_LANCZOS4); x=(big.shape[1]-1080)//2; p=big[:1920,x:x+1080].astype(np.float32)
t=np.clip((np.arange(1920)-1612)/40,0,1); t=(t*t*(3-2*t))[:,None,None]; p=np.clip(p*(1-t)+home.astype(np.float32)*t,0,255).astype(np.uint8)
# Mirrored at the edge of the game, so the house and the lighthouse are whole; farther out only sea and quay go on,
# laid from different pieces of the same painting with soft joints (a plain mirror looks like a kaleidoscope).
def beyond(first,pieces,W=1800,J=120):
    row=first.astype(np.float32)
    for x0,x1,flip in pieces:
        n=p[:,x0:x1].astype(np.float32); n=n[:,::-1] if flip else n
        k=np.linspace(0,1,J); k=(k*k*(3-2*k))[None,:,None]; row=np.hstack([row[:,:-J],row[:,-J:]*(1-k)+n[:,:J]*k,n[:,J:]])
        if row.shape[1]>=W: return np.clip(row[:,:W],0,255).astype(np.uint8)
    raise SystemExit('too few pieces')
left=beyond(p[:,0:640],[(300,780,False),(320,770,True),(300,760,False),(310,780,True)])[:,::-1]
right=beyond(p[:,440:1080][:,::-1],[(300,780,True),(330,780,False),(300,750,True),(300,780,False)])
for name,im in (('home-side',left),('home-side2',right)): save(cv2.resize(im,(900,960),interpolation=cv2.INTER_AREA),f'{OUT}/{name}.webp',80)
