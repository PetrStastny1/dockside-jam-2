"""0.4.5 unchanged alpha glyphs projected with the camera's optical transform. Independent of candidate QA CanvasTexture readback."""
import json, math, sys
from pathlib import Path
from PIL import Image
import numpy as np
root=Path(sys.argv[1] if len(sys.argv)>1 else '../../dockside-baseline-v045/postcard')
im=np.asarray(Image.open(root/'public/scene3d/lines.png').convert('RGBA'));t=math.radians(52.1972);rows=[]
for width,canvasWidth in [(390,390),(375,375),(1280,405)]:
 gaps=[]
 for center,sx in [(-2.4,300),(2.4,1293)]:
  yy,xx=np.where(im[153:454,sx:sx+223,3]>32);x=(math.floor((center+3)*300-223/2+.5)+xx+.5)/300-3;z=(math.floor(1.34*300-301/2+.5)+yy+.5)/300-1.5
  zc=math.sin(t)*(-15.97)+math.cos(t)*(z-12.38885);ndcx=x/(-zc*math.tan(math.radians(28.0725/2))*(9/16));gaps.append(float(canvasWidth*(1-np.max(np.abs(ndcx)))/2))
 rows.append(dict(viewportWidth=width,canvasWidth=canvasWidth,inkMarginCSSpx=gaps))
p=Path('evidence/campaign046/visual/original-margin.json');p.write_text(json.dumps({'method':'Projected centres of every texel at source-ink alpha >32; world y=0, referenced to actual game canvas, excluding blurred side wings. Conservative filtering antialias fringe can affect the visually perceived edge by up to a pixel.', 'rows':rows},indent=2));print(rows)
