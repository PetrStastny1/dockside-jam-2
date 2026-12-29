"""After frames.py: takes the painted sea and loose scraps out of Split's right edge, where the house stands against water of its own colour.
Usage: python3 tools/harbours/tidy.py"""
import os, numpy as np, cv2
from PIL import Image
f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../postcard/public/harbours/split-right.webp')
a=np.array(Image.open(f).convert('RGBA')); r,g,b,al=[a[...,i].astype(int) for i in range(4)]; h,w=al.shape; x=np.arange(w)[None]; y=np.arange(h)[:,None]
sea=(b-r>26)&(g-r>4)&(y<600)&((x<316)|(y>480)); sea|=(y<460)&(x<302)&(np.minimum(np.minimum(r,g),b)>150)   # water, and the white crests on it
sea|=(y>655)&(y<705)&(x<306)                                                                                   # a scrap of paving
k=((al>0)&~cv2.dilate(sea.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(k); edge=set(np.unique(lab[:,-1]))|set(np.unique(lab[-1])); k=np.isin(lab,[i for i in edge if i and st[i,4]>300]).astype(np.float32)
a[...,3]=(al*np.clip(cv2.GaussianBlur(k,(0,0),.7)*1.6-.3,0,1)).astype(np.uint8); Image.fromarray(a).save(f,quality=88,method=6)
