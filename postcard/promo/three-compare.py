"""Pair real decoded frames, preserving the complete uncropped image on both sides.
Usage: python promo/three-compare.py --reference original-SCENA.mp4 --game made-from-play.mp4
   --times 0.1 3.2 7.3 14.4 --output evidence/three-comparison
Times are actual seconds in the recorded game. Reference times are selected by visual
phase, not equal timeline: the owner's original is a fixed cinematic, the game is not.
The two inputs contribute only the explicitly selected video frames; never import audio.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import argparse,subprocess,io,json,hashlib
a=argparse.ArgumentParser(description=__doc__)
a.add_argument('--reference',type=Path,required=True);a.add_argument('--game',type=Path,required=True)
a.add_argument('--times',type=float,nargs=4,required=True);a.add_argument('--output',type=Path,required=True)
args=a.parse_args();out=args.output;out.mkdir(parents=True,exist_ok=True)
def font(size,bold=False):
    import os
    for face in [os.getenv('DOCK_FONT',''),'/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf','/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf']:
        if face:
            try:return ImageFont.truetype(face,size)
            except OSError:pass
    return ImageFont.load_default()
def decode(src,t):
    b=subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-ss',str(t),'-i',str(src),'-map','0:v:0','-an','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'])
    return Image.open(io.BytesIO(b)).convert('RGB')
rows=[]; records=[]
for key,title,ref,at in zip(('moored','ramp','depart','arrive'),('U mola','Nájezd na rampu','Trajekt odplouvá','Další trajekt připlouvá'),(0,2.7,5.7,13.8),args.times):
    left=decode(args.reference,ref); right=decode(args.game,at);right.save(out/(key+'-game.png'))
    # Same visual scale/uncropped portrait; no filters or alterations to gameplay.
    columns=[left,right];can=Image.new('RGB',(928,902),'#102536');d=ImageDraw.Draw(can)
    d.text((13,9),title,font=font(27,True),fill='#ffd37d')
    for i,(label,source,t) in enumerate(zip(('PŘEDLOHA','HRATELNÁ VERZE'),columns,(ref,at))):
        x=10+i*462; d.text((x,52),f'{label}   {t:.2f} s',font=font(20,True),fill='#f8edd9')
        source.thumbnail((448,800),Image.Resampling.LANCZOS);can.paste(source,(x+(448-source.width)//2,91+(800-source.height)//2))
    can.save(out/(key+'-comparison.jpg'),quality=92,optimize=True)
    records.append({'phase':key,'referenceSeconds':ref,'recordingSeconds':at,'image':key+'-comparison.jpg'})
    can.thumbnail((464,451),Image.Resampling.LANCZOS);rows.append(can)
sheet=Image.new('RGB',(928,902),'#102536')
for i,row in enumerate(rows):sheet.paste(row,((i%2)*464,(i//2)*451))
sheet.save(out/'Dockside-Jam-3D-comparison.jpg',quality=93,optimize=True)
(out/'frames.json').write_text(json.dumps({'method':'Unaltered stills decoded from visual streams at comparable action phases; no common timeline implied.','hash':{'cinematic':hashlib.sha256(args.reference.read_bytes()).hexdigest(),'gameplay':hashlib.sha256(args.game.read_bytes()).hexdigest()},'frames':records},ensure_ascii=False,indent=2)+'\n')
