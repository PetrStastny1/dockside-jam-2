"""Contact sheets for design inspection: actual QA screens adjacent to unchanged reference.
Only resize to fit; no inpainting/reconstruction/crops. Makes BOTH requested aspect ratios explicit.
"""
from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont
base=Path(__file__).resolve().parents[1]; out=base/'evidence'/'qa'; ref=Image.open(base/'docs'/'reference'/'pristav-uroven.png').convert('RGB');
for w,h,k in [(390,844,'390x844'),(1280,720,'1280x720')]:
 sc=Image.open(out/f'play-{k}.png').convert('RGB'); assert sc.size==(w,h),(k,sc.size)
 leftw=round(ref.width*h/ref.height); right=20+leftw+24
 im=Image.new('RGB',(right+w+16,h+63),'#13282d');im.paste(ref.resize((leftw,h),Image.Resampling.LANCZOS),(16,44));im.paste(sc,(right,44));d=ImageDraw.Draw(im)
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18)
 d.text((16,12),'PŘEDLOHA / REFERENCE',font=font,fill='white');d.text((right,12),f'HRA / GAME • {w}×{h}',font=font,fill='white');im.save(out/f'comparison-{k}.png',optimize=True)
