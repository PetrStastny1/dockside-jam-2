"""Pack only actual captured release screenshots, labelled diagnostics, source stills, and provenance."""
from pathlib import Path
import hashlib,zipfile,json,os
root=Path('evidence/campaign046/visual')
shipping=root/'shipping'; native=(shipping/'audit.json').is_file() and os.environ.get('QA_FIRST_GALLERY')!='1'
photodir=shipping if native else root/'after'
shipped=json.loads((photodir/'audit.json').read_text()); assert not shipped['errors']
if native: assert len(shipped['rows'])==9 and shipped['pass']
files={}
def add(p,name): assert p.is_file(); files[name]=p.read_bytes()
games=sorted(p for p in photodir.glob('*-GAME.png') if '900x1600' not in p.name);assert len(games)==9
for p in games:add(p,('01-Hra-release-0.4.6/' if native else '01-Hra-0.4.6-shodna-faze/')+p.name)
if native:
 for p in (root/'after').glob('*-GAME.png'):
  if '900x1600' not in p.name:add(p,'05-Hra-shodna-faze/'+p.name)
if (root/'independent-summary.json').is_file():add(root/'independent-summary.json','04-Metodika/nezavisla-kontrola.json')
staged=sorted((root/'after').glob('*-QA-STAGED.png'));assert len(staged)==6
for p in staged:add(p,'02-Pouze-testovaci-aranzma/'+p.name)
for tag,v in [('before','0.4.5'),('after','0.4.6')]:
 for p in (root/tag).glob('*-900x1600-GAME.png'):add(p,'03-Detail-zdrojove-snimky/'+v+'-'+p.name)
 add(root/tag/'audit.json','04-Metodika/'+v+'-frozen.json')
if native: add(shipping/'audit.json','04-Metodika/0.4.6-shipping.json')
if (root/'native-smoke.json').is_file():
 smoke=json.loads((root/'native-smoke.json').read_text())
 if smoke.get('pass'):add(root/'native-smoke.json','04-Metodika/0.4.6-nativni-pruchod.json')
add(root/'original-margin.json','04-Metodika/predchozi-okraje.json')
add(root/'witnesses.json','04-Metodika/dosazitelne-pozice.json')
if (root/'scope.json').is_file():add(root/'scope.json','04-Metodika/rozsah-testu.json')
add(root/'README.md','CTI-MNE.md')
add(root/'Dockside-Jam-0.4.6-pred-po.png','Dockside-Jam-0.4.6-pred-po.png')
manifest='\n'.join(hashlib.sha256(b).hexdigest()+'  '+n for n,b in sorted(files.items()))+'\n'
files['SHA256SUMS.txt']=manifest.encode()
dest=Path(os.environ.get('QA_VISUAL_ZIP','/tmp/Dockside-Jam-0.4.6-snimky.zip'))
with zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_STORED) as z:
 for k,v in files.items(): z.writestr(k,v)
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None
 for k,v in files.items(): assert z.read(k)==v,k
print(len(files),'checked files in',dest,dest.stat().st_size)
