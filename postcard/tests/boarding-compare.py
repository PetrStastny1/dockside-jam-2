#!/usr/bin/env python3
"""Compare unedited UI screenshots at matching states and verify paint pixels,
not just sprite draw dimensions. Two arguments: baseline and final browser output.
Writes only an evidentiary side-by-side contact sheet and a JSON measurement file.
"""
import json,sys
from pathlib import Path
from statistics import median
from PIL import Image,ImageDraw,ImageFont
import numpy as np
old,new=map(Path,sys.argv[1:3]); data=[json.loads((d/'report.json').read_text()) for d in (old,new)]; rows=[]
def paint(im,car):
 c=np.asarray(im);x,y,w,h=[car[k] for k in ('x','y','w','h')];left=max(0,int(np.floor(x-.505*w)));right=min(im.width,int(np.ceil(x+.505*w)));top=max(0,int(np.floor(y-.505*h)));bottom=min(im.height,int(np.ceil(y+.505*h)));rgb=c[top:bottom,left:right,:3].astype(float);r,g,b=[rgb[:,:,i] for i in range(3)];mask=(g>r*1.14)&(g>b*1.37)&(g>=78);ys,xs=np.where(mask);assert xs.size>5,'no visible green paint in referenced car';return {'height':int(ys.max()-ys.min()+1),'width':int(xs.max()-xs.min()+1),'greenPixels':int(xs.size)}
for before in data[0]['rows']:
 w,h=before['w'],before['h'];after=next((r for r in data[1]['rows'] if (r['w'],r['h'])==(w,h)),None)
 if not after:continue
 result={'viewport':[w,h]}
 for name,folder,row in [('before',old,before),('after',new,after)]:
  im=Image.open(folder/f'boarding-{w}x{h}-8of12.jpg').convert('RGB');assert im.size==(w,h);o=row['owner'];deck=paint(im,o['deck']);road=[paint(im,c) for c in o['parked'] if c['dir']=='N'];result[name]={'deck':deck,'road':road,'visiblePaintHeightRatio':round(deck['height']/median(i['height'] for i in road),3)}
 assert result['before']['visiblePaintHeightRatio']<.4 and result['after']['visiblePaintHeightRatio']>=.5,'pixel-level scale regression';rows.append(result)
 if (w,h)==(393,664):
  sheet=Image.new('RGB',(w*2+9,h+48),'#103d45');d=ImageDraw.Draw(sheet);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22);d.text((12,10),'Před opravou',font=font,fill='white');d.text((w+21,10),'Po opravě',font=font,fill='white');
  for x,folder in [(0,old),(w+9,new)]:sheet.paste(Image.open(folder/f'boarding-{w}x{h}-8of12.jpg').convert('RGB'),(x,48))
  sheet.save(new/'mobile-before-after.jpg',quality=92,optimize=True)
assert rows;print(json.dumps(rows,ensure_ascii=False,indent=2));(new/'screenshot-pixels.json').write_text(json.dumps(rows,indent=2)+'\n')
