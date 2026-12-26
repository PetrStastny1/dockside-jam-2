"""Create local HTML5/static archives, reopen, extract and hash every file."""
from pathlib import Path
import hashlib, json, zipfile, tempfile
R=Path(__file__).resolve().parents[1]
D=R/'delivery';D.mkdir(exist_ok=True)
inputs={'Harbor1-Preview':'dist','Poki-LOCAL-RC':'out/poki','CrazyGames-Basic-LOCAL-RC':'out/crazygames-basic','CrazyGames-Full-LOCAL-RC':'out/crazygames-full'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for label,rel in inputs.items():
 b=R/rel
 if not (b/'index.html').is_file():continue
 items={x.relative_to(b).as_posix():x for x in b.rglob('*') if x.is_file() and not x.is_symlink()}
 assert sum(x.stat().st_size for x in items.values())<=8000000
 target=D/('Dockside-Jam-2-'+label+'.zip')
 with zipfile.ZipFile(target,'w') as z:
  for name,x in sorted(items.items()):
   assert not name.startswith('/') and '..' not in name.split('/')
   zi=zipfile.ZipInfo(name,(2026,1,1,0,0,0));zi.external_attr=0o644<<16
   z.writestr(zi,x.read_bytes(),zipfile.ZIP_DEFLATED,8)
 with zipfile.ZipFile(target) as z,tempfile.TemporaryDirectory() as t:
  assert z.testzip() is None and set(z.namelist())==set(items)
  z.extractall(t)
  for name,x in items.items():assert sha(Path(t)/name)==sha(x)
 print(target.name,target.stat().st_size,len(items),'files; reopened, extracted and SHA-256 verified')
(D/'SHA256SUMS.txt').write_text(''.join(f'{sha(x)}  {x.name}\n' for x in sorted(D.glob('*.zip'))))
