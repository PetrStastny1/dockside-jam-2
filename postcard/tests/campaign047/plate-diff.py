"""Independent native-framebuffer oracle. Takes PNGs from plate-native.mjs on three real checkouts.
Reference boundaries from the user/sloped pavement in the ORIGINAL 1080x1920 painting,
not the implementation's mask. Coordinates, including bbox maxima, are inclusive."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
import json, hashlib, sys
indir,outfile=Path(sys.argv[1]),Path(sys.argv[2])
W,H=1080,1920
Y,X=np.ogrid[:H,:W]
def border(vertices):
 return np.interp(X[0],[k[0] for k in vertices],[k[1] for k in vertices])[None,:]
top=border([(0,787),(90,787),(240,817),(850,817),(995,787),(1079,787)])
bottom=border([(0,1033),(730,1033),(955,1073),(1079,1073)])
band=(Y>=top)&(Y<=bottom)
# The original right pole throws a shadow beyond the owner's approximate y=1070.
# The explicit request to remove it covers this small separate footprint.
tip=Image.new('1',(W,H));ImageDraw.Draw(tip).polygon([(942,1064),(962,1052),(1008,1048),(1019,1057),(1019,1092),(1005,1101),(979,1106),(947,1100),(941,1087)],fill=1)
tip=np.asarray(tip)
# Reference red cleat and line over water (NOT the old loose coil/rope under the right cleat).
rois={'sea, harbour skyline and upper coast':(0,0,1079,707),
 'water-facing stone lip, between both cleats':(162,751,946,795),
 'left red mooring hardware and its coiled base':(98,718,159,782),
 'left red hardware outside the P row':(27,692,63,759),
 'right red mooring barrel, cap and base centre':(990,719,1042,784),
 'right mooring line into the water':(938,598,1020,727),
 'left stone flank below P':(0,1045,78,1627),
 'right stone flank below P':(1019,1108,1079,1627),
 'entire foreground incl. rings/flowers/olive':(0,1599,1079,1919)}
def stats(D):
 y,x=np.nonzero(D);return {'pixels':len(x),'bbox':([] if len(x)==0 else [int(x.min()),int(y.min()),int(x.max()),int(y.max())])}
def image(version,t):
 i=np.array(Image.open(indir/f'{version}-{t}.png').convert('RGB'))
 assert i.shape==(H,W,3);return i
def digest(i):return hashlib.sha256(i.tobytes()).hexdigest()
waves=[];good=True
for t in ['0.5','2.25','8.5']:
 a,b,c=[image(v,t) for v in ['045','046','047']]
 dif=(c!=a).any(2);old=(b!=a).any(2);bad=dif&~band&~tip
 protected={name:int(dif[y:y2+1,x:x2+1].sum()) for name,(x,y,x2,y2) in rois.items()}
 # These four pixels lie inside the large dark cast shadow on the pale paving
 # stone below the right post, as distinct from the *natural joint* at x1005-07.
 witnesses=[(1010,1074),(1011,1075),(1012,1072),(1010,1069)]
 cast_old=[a[y,x].tolist() for x,y in witnesses];cast_new=[c[y,x].tolist() for x,y in witnesses]
 waves.append({'waveTimeSeconds':float(t),'RGB_SHA256':list(map(digest,(a,b,c))),'045to046':stats(old),'045to047':stats(dif),
  '047outsideNominalBand':stats(dif&~band),'047extraBollardShadowBelowNominalBand':stats(dif&~band&tip),
  '047outsideBandAndShadow':stats(bad),'047outsideAllowedUnchangedPixels':int((~band&~tip&~dif).sum()),
  '046outsideBandAndShadow':stats(old&~band&~tip),'protectedROIChangedPixels':protected,
  'rightStoneShadowWitness':{'coords':witnesses,'045RGB':cast_old,'047RGB':cast_new}})
 if all(oldRGB==newRGB for oldRGB,newRGB in zip(cast_old,cast_new)):good=False
 if bad.any() or any(protected.values()):good=False
 if t=='0.5':
  # Lossless exact mask, not a rescaled illustration. Index 0=identical, 1=modified
  # within P, 2=required exception for the cast shadow, 3=out-of-scope change.
  idx=np.zeros((H,W),dtype='uint8');idx[dif]=1;idx[dif&~band&tip]=2;idx[bad]=3
  mask=Image.fromarray(idx);mask.putpalette([29,39,47,247,233,193,253,159,61,239,44,55]+[0]*756)
  outfile.parent.mkdir(parents=True,exist_ok=True);mask.save(outfile.parent/'plate-change-mask.png',optimize=True)
 if bad.any():
  im=Image.fromarray(np.uint8(bad)*255);im.save(indir/f'outside-{t}.png')
marks={v:(indir/(v+'-markings.sha256')).read_text().strip() for v in ['045','046','047'] if (indir/(v+'-markings.sha256')).exists()}
if not marks.get('047') or marks.get('046')!=marks['047']:good=False
r={'method':'Real WebGL2 scene background pass, actual checked-out source of each version, visible world meshes hidden, DPR 1 / 1080x1920. Raw decoded RGB and inclusive coordinates. Test isolates background so explicitly preserved 0.4.6 P-frame narrowing is not misclassified as a painting edit. Separately observe generated full ground markings after production createWorld().',
 'acceptanceBand':'Approximate top y787 at outer edges to 817 center; bottom y1033 left/center to 1073 right. Polygon limited to original right cast shadow below that band (required to remove). Defined independently of the 0.4.7 shader. See test code for exact points.',
 'protectedRegions':rois,'groundMarkingsPNG_SHA256':marks,'waveComparisons':waves,'pass':good}
outfile.parent.mkdir(parents=True,exist_ok=True);outfile.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2));sys.exit(not good)
