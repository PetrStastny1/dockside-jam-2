"""The houses, cafés and flowers at both edges of a wide window: cut out of the edges of the portrait paintings.
Usage: python3 tools/harbours/frames.py <path to src/content/ports> [id ...]
Writes postcard/public/harbours/<id>-left.webp and -right.webp (transparent, 900 px = the height of the window)."""
import sys, os, numpy as np, cv2
from PIL import Image
SRC=sys.argv[1]; HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'../../postcard/public/harbours')
def load(n):
    if n=='home': # the first quay: its own house; the painting is taller, so it is brought to the size of the others
        im=Image.open(os.path.join(OUT,'../scene3d/plate.webp')).convert('RGB').resize((1024,1820)); im=im.crop((0,60,1024,1596))
    else: im=Image.open(f'{SRC}/{n}/bg-portrait.webp').convert('RGB')
    return cv2.cvtColor(np.asarray(im),cv2.COLOR_RGB2BGR)
def cut(im,side,roof,w=300):
    h,W=im.shape[:2]; im=im if side==0 else im[:,::-1]; lab=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),1.2),cv2.COLOR_BGR2LAB).astype(np.float32)
    mid=lab[:,330:700]; med=np.median(mid,axis=1); dev=np.percentile(np.abs(mid-med[:,None]).max(axis=2),88,axis=1); a=im[:,:w].copy(); L=lab[:,:w]
    d=np.abs(L-med[:,None]).max(axis=2)/(dev[:,None]+7); m=np.full((h,w),cv2.GC_PR_BGD,np.uint8); x=np.arange(w)[None]; y=np.arange(h)[:,None]
    m[(d>1.5)&(x<200)]=cv2.GC_PR_FGD; m[(d>2.6)&(x<120)]=cv2.GC_FGD; m[d<.8]=cv2.GC_BGD; m[:,215:]=cv2.GC_BGD
    if roof:
        t,xe,ye,xw=[round(v/.7) for v in roof]; P=np.zeros((h,w),np.uint8); cv2.fillPoly(P,[np.array([(0,t),(xe,ye-6),(xe,ye+4),(xw,ye+12),(xw,600),(0,600)])],1); core=cv2.erode(np.pad(P,((0,0),(9,0)),mode='edge'),np.ones((7,7),np.uint8))[:,9:]; m[P==1]=cv2.GC_PR_FGD; m[core==1]=cv2.GC_FGD
    cv2.setRNGSeed(3); cv2.grabCut(a,m,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); f=((m==1)|(m==3)).astype(np.uint8); f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    parts=lambda f,test: np.isin((q:=cv2.connectedComponentsWithStats(f))[1],[i for i in range(1,q[0]) if test(q[2][i])]).astype(np.uint8)
    if roof: f|=core
    keep=parts(f,lambda s:s[0]<=6 and s[4]>260); keep|=parts(1-keep,lambda s:s[4]<500 and s[0]+s[2]<w)
    # the wall itself: where its colour is close to paving or sky it is filled from the edge inwards
    b=np.where(keep.any(axis=1),w-np.argmax(keep[:,::-1]>0,axis=1),0); rows=np.arange(h); body=(rows>120)&(rows<1120)&(b>8); wall=np.zeros(h,int)
    if body.any():
        y0=int(np.argmax(np.convolve(body,np.ones(40),'same')>22)); ys=np.where(body)[0]; y1=int(ys[ys<1060].max()) if (ys<1060).any() else y0
        if roof: y0=max(y0,ye+20)
        for r in range(max(y0-10,0),min(y1,900)):
            q=b[max(y0,r-130):r+131]; q=q[q>8]
            if len(q)>30: wall[r]=int(min(np.percentile(q,45),78)); keep[r,:wall[r]]=1
    for r in range(121,1120):
        z=np.where(keep[r])[0]
        if len(z):
            for i in np.where(np.diff(z)>1)[0]:
                if z[i+1]-z[i]<14: keep[r,z[i]:z[i+1]]=1
            if z[0]<14: keep[r,:z[0]]=1
    # sea, seen between a lamp and its wall or behind a palm, goes out again
    B,G,R=[c.astype(int) for c in cv2.split(a)]; sea=(B-R>38)&(d<2.2)&(x>=wall[:,None])&(y>100)&(y<760); keep[sea]=0
    # pots at the bottom: whole barrels, no holes
    pot=keep[1190:].copy(); pot=cv2.morphologyEx(pot,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); pot=cv2.morphologyEx(np.pad(pot,40),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,61)))[40:-40,40:-40]; pot|=parts(1-pot,lambda s:s[0]+s[2]<w and s[1]+s[3]<pot.shape[0]); pot=parts(pot,lambda s:s[4]>3000)
    # thin curbs along the paving are left out; leaves at the top stay, clouds and hills go
    low=keep[840:1190].copy(); keep[840:1190]=cv2.morphologyEx(low,cv2.MORPH_OPEN,np.ones((11,11),np.uint8)); keep[1010:]=0
    green=G>B+8; q=cv2.connectedComponentsWithStats(keep[:128]); top=np.zeros_like(keep[:128])
    for i in range(1,q[0]):
        z=q[1]==i
        if green[:128][z].mean()>.55 and q[2][i][4]>500: top[z]=1
    keep[:128]=0; keep=parts(keep,lambda s:s[4]>700)
    def rgba(k,r0): k=cv2.GaussianBlur(cv2.erode(np.pad(k,((0,0),(2,0)),mode='edge'),np.ones((2,2),np.uint8)).astype(np.float32),(0,0),.9)[:,2:]; return np.dstack([a[r0:r0+k.shape[0]].astype(np.float32),k*255])
    return rgba(keep,0),rgba(top,0),rgba(pot,1190)
def place(C,P,sx,sy,x,y):
    P=P.copy(); P[...,:3]*=P[...,3:]/255; P=cv2.resize(P,None,fx=sx,fy=sy,interpolation=cv2.INTER_CUBIC); P=np.clip(P,0,255); h,w=P.shape[:2]; y0=max(0,y); y1=min(C.shape[0],y+h); w=min(w,C.shape[1]-x); Q=P[y0-y:y1-y,:w]; al=Q[...,3:]/255; D=C[y0:y1,x:x+w]; C[y0:y1,x:x+w]=D*(1-al)+Q
H,WW=1500,640   # the visible height of the quay in a wide window, in pixels of the painting
# Roofs, read off the paintings (top at the edge, tip of the eave x y, width of the wall; in 0.7 of a pixel): left, right.
ROOF=dict(amsterdam=((62,45,95,35),(68,45,95,28)),barcelona=((60,35,85,45),(62,55,92,45)),copenhagen=((92,30,95,40),(0,42,25,32)),dover=((88,45,140,33),(88,38,125,25)),dublin=((52,45,88,32),(52,45,85,33)),gdansk=((120,40,150,30),(90,45,135,33)),helsinki=((90,45,125,30),(90,38,118,28)),istanbul=((120,45,150,40),(100,62,140,40)),kotor=((95,35,115,33),(90,65,125,35)),lisbon=((65,50,98,30),(65,68,105,45)),marseille=((65,50,105,42),(88,50,120,35)),naples=((70,50,115,35),(80,55,110,37)),porto=((60,50,100,38),(55,58,90,40)),stockholm=((125,45,190,35),(125,52,190,35)),tallinn=((70,45,120,35),(65,45,125,32)),valletta=((60,45,110,40),(60,38,66,38)))
ORDER=['home']+sorted(os.listdir(SRC))
for n in sys.argv[2:] or ORDER:
    for side,name in ((0,'left'),(1,'right')):
        src='rovinj' if n=='home' and side else n; house,top,pot=cut(load(src),side,ROOF.get(src,(None,None))[side]); C=np.zeros((H,WW,4),np.float32)
        ys=np.where(house[...,3].max(axis=1)>60)[0]; r0=max(100,int(ys[0])-4) if len(ys) else 130; S=1.86
        place(C,house[r0:1130],S*1.22,S,0,int(max(40,(r0-120)*S*.8))); place(C,top,2.1,1.9,0,0); place(C,pot,1.75,1.6,0,H-int(346*1.6)+10)
        rgb=np.where(C[...,3:]>0,C[...,:3]/np.maximum(C[...,3:],1)*255,0); im=np.dstack([rgb,C[...,3:]]).clip(0,255).astype(np.uint8); im=im if side==0 else im[:,::-1]
        Image.fromarray(cv2.cvtColor(cv2.resize(im,(WW*900//H,900),interpolation=cv2.INTER_AREA),cv2.COLOR_BGRA2RGBA)).save(f'{OUT}/{n}-{name}.webp',quality=80,method=6)
    print(n)
