"""Diagnostic pixel-space comparison only. No project artwork is changed by this script.
Inputs: unmodified 0.4.5 source plate, current decoded plate. Run from postcard/.
Baseline annotations deliberately lie INSIDE objects, not guessed boundary segmentation.
Do not infer that RGB differences alone classify any new painted pixels as drivable.
"""
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import math,sys,hashlib,json,numpy as np
E=Path('evidence/campaign046'); src=Path(sys.argv[1]);dst=Path(sys.argv[2]) if len(sys.argv)>2 else Path('public/scene3d/plate.webp')
renderedSource=Path(sys.argv[3]) if len(sys.argv)>3 else src
a=Image.open(renderedSource).convert('RGB'); b=Image.open(dst).convert('RGB'); assert a.size==b.size==(1080,1920)
M=np.asarray(Image.open(E/'sweeps-mask.png').convert('L'))>0
S=np.asarray(Image.open(E/'sweeps-selected-mask.png').convert('L'))>0
assert np.all(~S|M)
sha=lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
labels={
'left bollard (P row)': [(29,808),(45,810),(51,900),(25,903),(21,891),(20,829)],
'right mooring coil': [(996,876),(1013,865),(1057,864),(1078,879),(1078,907),(1054,924),(1017,923),(990,907),(982,890)],
'right striped bollard': [(1035,967),(1057,967),(1059,1047),(1029,1048),(1027,1037),(1027,977)],
'left side stone':[(64,1042),(71,1037),(36,1352),(15,1350)],
'right side stone':[(1036,1080),(1069,1084),(1077,1440),(1062,1435)],
'bottom stone face':[(260,1805),(731,1807),(728,1863),(262,1861)],
'left flower petals':[(35,1684),(49,1679),(60,1692),(69,1685),(81,1695),(67,1712),(50,1710),(44,1698),(35,1699)],
'right shrub leaves':[(1032,1692),(1020,1674),(1039,1685),(1054,1704),(1052,1684),(1060,1674),(1064,1719),(1038,1716)],
'right waterline bollard':[(1018,755),(1040,755),(1045,769),(1011,766)],
'left waterline bollard':[(111,755),(142,756),(136,773),(108,770)]
}
assert sha(src)=='5f1b57275f351898cbbf3ee363d0ff03a5936b9a2e773d1c96e502f4935d5b71'
A=np.asarray(a);B=np.asarray(b);changed=np.any(A!=B,axis=2); stats={};annot=Image.new('L',a.size);ann=ImageDraw.Draw(annot)
for k,vs in labels.items():
 x=Image.new('L',a.size);ImageDraw.Draw(x).polygon(vs,fill=255);mask=np.asarray(x)>0;via=M&mask
 stats[k]=dict(labeledOriginalPixels=int(mask.sum()),fullEnvelopePixels=int(via.sum()),selectedEnvelopePixels=int((S&mask).sum()),originalRgbUnchangedAtFullEnvelopePixels=int((via&~changed).sum()))
 ann.polygon(vs,fill=255)
w,h=a.size; pitch=math.radians(52.1972);ca=math.cos(pitch);sa=math.sin(pitch);f=1/math.tan(math.radians(28.0725)/2)
def project(x,z):
 dx=x;dz=z-12.38885;vz=sa*(-15.97)+ca*dz;vy=ca*(-15.97)-sa*dz
 return 540 +960*f*x/-vz,960-960*f*vy/-vz
ink=np.asarray(Image.open('public/scene3d/lines.png'));bays=[]
for i,x0 in enumerate([300,540,828,1059,1293]):
 iy,ix=np.where(ink[153:454,x0:x0+223,3]>0);tx=math.floor(((-2.4+i*1.2)+3)*300-223/2+.5);ty=math.floor((-.16+1.5)*300-301/2+.5);uv=[project((tx+ix+du)/300-3,(ty+iy+dv)/300-1.5) for du,dv in ((0,0),(1,0),(0,1),(1,1))]
 px=np.concatenate([q[0] for q in uv]);py=np.concatenate([q[1] for q in uv]);bays.append(dict(bay=i+1,visibleTexturePixels=len(iy),xmin=float(px.min()),xmax=float(px.max()),ymin=float(py.min()),ymax=float(py.max()),marginLeft=float(px.min()),marginRight=float(w-px.max())))
def overlay(im,shade=0):
 t=im.copy(); d=ImageDraw.Draw(t); cols=[(255,73,28),(104,254,255)]
 if shade:
  m=Image.fromarray(np.uint8(M)*255);border=np.array(m.filter(ImageFilter.MaxFilter(5)))!=np.array(m.filter(ImageFilter.MinFilter(5)));t.paste((50,255,255),(0,0,w,h),Image.fromarray(np.uint8(border)*255));d=ImageDraw.Draw(t)
 for vs in labels.values():d.line(vs+vs[:1],fill=cols[0],width=3)
 return t
im1=overlay(a,1);im2=overlay(b,1)
im1.crop((0,720,1080,1880)).resize((560,602)).save(E/'sweeps-baseline-labels.webp',quality=90)
im2.crop((0,720,1080,1880)).resize((560,602)).save(E/'sweeps-final-check.webp',quality=90)
j=dict(sourcePlate=sha(src),baselineRenderedOrSource=sha(renderedSource),finalRenderedPlate=sha(dst),method='Camera-projected GLB ground sweep × hand-marked object interiors in the native 1080×1920 photograph. Pixel change identifies whether original material is still visible, not the semantic category of new material. See independent final-surface inspection.',baselineLabels=stats,unchangedOriginalBays=bays,changedRgbPixels=int(changed.sum()),boundsOfChangedPixels=[int(x) for x in Image.fromarray(np.uint8(changed)*255).getbbox()] if changed.any() else [],actualSelectedPixels=int(S.sum()),allBankPixels=int(M.sum()))
(E/'sweeps-art-check.json').write_text(json.dumps(j,indent=2)+'\n')
print(json.dumps(j,indent=2))
