#!/usr/bin/env python3
"""Independent clearance test against PNG alpha from the actual browser's two composited hull sprites and actual on-screen poses. Run `python tests/boarding-route-masks.py path/to/browser-qa-output`. Ramp intentionally rests on quay; exclude only ramp from shore test. The complete mask is checked against the island. Sampling and coordinate maps are approximations, not a physical-device claim."""
from pathlib import Path
import sys,json,math,ast
import numpy as np
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1]; out=Path(sys.argv[1] if len(sys.argv)>1 else 'evidence/boarding-scale')
# Reuse hand-traced photo obstacles, not the renderer's water/boat geometry.
node=ast.parse((root/'tests/navigation-waterline.py').read_text()); coast=next(ast.literal_eval(n.value) for n in node.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='coast' for t in n.targets)); masks={};bounds={}
for kind in ['open','closed']:
    a=np.asarray(Image.open(out/('actual-ferry-'+kind+'.png')).convert('RGBA').getchannel('A'));y,x=np.where(a>125);masks[kind]=(a>125,y,x);bounds[kind]=a.shape
report=[]; total=0; samples=0;failures=0
for p in sorted(out.glob('poses-*.json')):
    d=json.loads(p.read_text());w,h=d['w'],d['h']; plate,poly=coast['landscape' if w/h>1.18 else 'portrait'];pw,ph=plate; land={}; counts={k:0 for k in poly}; first={};minIsland=None
    for k,points in poly.items():
        a=Image.new('1',plate);ImageDraw.Draw(a).polygon(points,1);land[k]=np.asarray(a)
    for mask,cx,cy,sw,sh,ang in d['poses']:
        _,py,px=masks[mask];mh,mw=bounds[mask];fx=(px+.5)/mw-.5;fy=(py+.5)/mh-.5;ax=(cx+fx*sw*math.cos(ang)-fy*sh*math.sin(ang))/w;ay=(cy+fx*sw*math.sin(ang)+fy*sh*math.cos(ang))/h; vis=(ax>=0)&(ax<1)&(ay>=0)&(ay<1);total+=1;samples+=int(vis.sum());ix=(ax*pw).astype('int32');iy=(ay*ph).astype('int32');body=masks['closed'][0][py,px]
        for k,raster in land.items():
            sel=vis if k=='island' else vis&body
            walked=sel.sum();hits=np.count_nonzero(raster[iy[sel],ix[sel]]);counts[k]+=int(hits)
            if hits and k not in first:first[k]={'pose':[mask,cx,cy,sw,sh,ang],'pixelHits':int(hits)}
    report.append({'viewport':[w,h],'uniqueRenderedPoses':len(d['poses']),'intersections':counts,'first':first});failures+=sum(counts.values());print(w,h,len(d['poses']),counts)
assert report,'No real browser traces present';print('Unique real poses:',total,'on-screen mask points:',samples,'painted overlaps:',failures);(out/'route-report.json').write_text(json.dumps({'poses':total,'onscreenAlphaSamples':samples,'overlappingSamples':failures,'rows':report},indent=2)+'\n');sys.exit(1 if failures else 0)
