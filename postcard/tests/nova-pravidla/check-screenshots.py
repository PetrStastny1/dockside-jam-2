"""Cross-check full native Chromium screenshots against same-frame WebGL readbacks.
Usage: python tests/nova-pravidla/check-screenshots.py <QA_OUT used with QA_RAW=1>
This QA tool requires Pillow. It does not create, repair or composite any screenshot.
"""
import json, statistics, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

d=Path(sys.argv[1])
meta=json.loads((d/'captures.json').read_text())
result=[]
for r in meta['rows']:
    x,y,w,h,_=r['bounds'][0]
    width,height=r['size']
    name=r['name']; full=Image.open(d/name).convert('RGB')
    assert full.size==(width,height)
    gl=Image.open(d/f"L{r['n']}-{width}-frame.png").convert('RGB').resize((w,h),Image.Resampling.BILINEAR)
    # Restrict to actual harbour and board, away from logo, wallet, tool row and OS.
    # Slight fractional Canvas CSS positioning and JPEG subsampling are expected.
    a,b,c,e=round(.11*w),round(.32*h),round(.89*w),round(.81*h)
    a=max(a,-x);b=max(b,-y);c=min(c,width-x);e=min(e,height-y)
    src=gl.crop((a,b,c,e));ui=full.crop((x+a,y+b,x+c,y+e))
    assert src.size==ui.size and min(src.size)>50
    # Compare low-passed originals (max 1 CSS px shift, bounded screenshot compression).
    size=(max(50,src.width//4),max(50,src.height//4))
    src=src.resize(size,Image.Resampling.BOX);ui=ui.resize(size,Image.Resampling.BOX)
    diff=ImageChops.difference(src,ui)
    err=round(sum(ImageStat.Stat(diff).mean)/3,3)
    detail=round(sum(ImageStat.Stat(src).stddev)/3,3)
    item={'file':name,'sameFrameMeanRGBError':err,'sourceSpatialDeviation':detail}
    print(json.dumps(item),flush=True);assert detail>15 and err<14,f'blank or stale rendering: {name}'
    result.append(item)
(d/'frame-check.json').write_text(json.dumps(result,indent=2)+'\n')
