"""From postcard/: python3 tests/campaign047/gallery-package.py /path/to/private-delivery."""
import hashlib, json, sys, zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
in_dir=Path('evidence/campaign047/gallery')
dest=Path(sys.argv[1]);dest.mkdir(exist_ok=True,parents=True)
def digest(b):return hashlib.sha256(b).hexdigest()
labels=['0.4.5','0.4.6','0.4.7']; ids=['045','046','047']
runs={v:json.loads((in_dir/v/'capture.json').read_text()) for v in ids}
for v in ids:
 run=runs[v]
 assert run['pass'] and not run['errors'] and not run['external']
 assert run['version']==labels[ids.index(v)]
 for row in run['rows']:
  src=in_dir/v/row['name']
  assert digest(src.read_bytes())==row['sha256']
  with Image.open(src) as im:assert im.size==(row['width'],row['height']);im.verify()
  assert f"Level {row['level']}" in row['hud']
  if not row.get('detail'): assert not row['moves'] and row['coins']==0
  else: assert len(row['moves'])==6 and row['moves'][4]=={'kind':'bay'} and row['coins']==31
# Use the deterministic frame set when available; verify the scene above the quay, including moving water.
prefix='matched-' if all((in_dir/('matched-'+v)/'capture.json').exists() for v in ids) else ''
portrait='L80-540x960.png';width=540;height=960;gutter=8;header=47
panels=Image.new('RGB',(3*width+2*gutter,height+header),(14,30,39));d=ImageDraw.Draw(panels)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
for i,(v,label) in enumerate(zip(ids,labels)):
 x=i*(width+gutter); d.text((x+width/2,header/2+1),label,font=font,fill=(245,244,237),anchor='mm')
 with Image.open(in_dir/(prefix+v)/portrait) as im:panels.paste(im,(x,header))
proof={'versions':{},'control':'All native RGB pixels of water, ferry superstructures and HUD within rectangle x=0:540, y=0:240 are identical across the three matched frames.','dpr':1}
for v in ids:
 with Image.open(in_dir/(prefix+v)/portrait) as im: proof['versions'][v]=digest(im.crop((0,0,width,240)).tobytes())
assert len(set(proof['versions'].values()))==1,proof
(in_dir/'panel-match.json').write_text(json.dumps(proof,indent=2)+'\n')
comp=dest/'Dockside-Jam-0.4.5-0.4.6-0.4.7.png';panels.save(comp,optimize=True)
with Image.open(comp) as im:
 for i,v in enumerate(ids):
  with Image.open(in_dir/(prefix+v)/portrait) as orig: assert im.crop((i*(width+gutter),header,i*(width+gutter)+width,header+height)).tobytes()==orig.tobytes()
screens=[row for row in runs['047']['rows'] if row['name']!=portrait]
assert {(r['level'],r['width'],r['height'])for r in screens}=={(l,w,h)for l in (1,10,80)for w,h in ((390,844),(375,667),(1280,720))}
archive=dest/'Dockside-Jam-0.4.7-snimky.zip'
intro='''Dockside Jam 2 · 0.4.7
Pořídil jsem devět základních snímků skutečného vykreslení hry bez změn v obrazu. Složky jsou podle rozměru prohlížeče v pixelech. L01, L10 a L80 jsou začátky příslušných úrovní před prvním tahem; kontrolovaný uložený postup dovolil otevřít každou úroveň ve stejném stavu. Anglické rozhraní odpovídá referenci, zůstatek peněženky je nula.

Bonus L80-390x844-P1-P5: Po obnovení legální šestikrokové posloupnosti s koupeným prostředním stáním stojí dvě auta současně na obou krajích. Snímek není součástí srovnání verzí.

Test: skutečné produkční soubory spuštěné přes místní HTTP v Chromium; WebGL prostřednictvím SwiftShaderu. Rozměry jsou CSS px při DPR 1. Mobilní velikosti jsou emulované, ne fotografie ani měření fyzického iPhonu. Soubor overeni.json obsahuje verzi prohlížeče, SHA-256 použitého JavaScriptu a podkladu, rozměry a kontrolní součet každého PNG.
'''
manifest={k:v for k,v in runs['047'].items() if k!='rows'};manifest['rows']=screens
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
 z.writestr('Cti-me.txt',intro)
 z.writestr('overeni.json',json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 for row in screens:z.write(in_dir/'047'/row['name'],f"{row['width']}x{row['height']}/{row['name']}")
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for row in screens:assert digest(z.read(f"{row['width']}x{row['height']}/{row['name']}"))==row['sha256']
for f in [comp,archive]:print(f, f.stat().st_size, digest(f.read_bytes()))
