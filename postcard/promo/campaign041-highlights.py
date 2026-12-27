"""Make a compact native-time portrait cut of the three *real recorded* levels. 
Usage: python promo/campaign041-highlights.py /path/to/campaign041-capture-output
No titles, sound replacement, normalization, interpolation, or animation speed changes.
"""
from pathlib import Path
import json,sys,tempfile,subprocess,hashlib
out=Path(sys.argv[1]).resolve(); work=Path(tempfile.mkdtemp(prefix='dock-041-highlights-')); report=json.loads((out/'capture-report.json').read_text()); assert not report.get('failure')
assert [c['n'] for c in report['clips']]==[3,6,10], 'Public highlights must contain levels 3, 6, 10 in order'
def run(*a):return subprocess.run([str(x) for x in a],capture_output=True,check=True)
def ff(*a):return run('ffmpeg','-hide_banner','-y','-loglevel','error',*a)
def probe(f):return json.loads(run('ffprobe','-v','error','-show_format','-show_streams','-of','json',f).stdout)
def r128(f):
 txt=run('ffmpeg','-hide_banner','-nostats','-i',f,'-vn','-af','loudnorm=print_format=json','-f','null','-').stderr.decode();return json.loads(txt[txt.index('{\n\t"input_i"'):txt.index('}',txt.index('{\n\t"input_i"'))+1])
def h(f):return hashlib.sha256(f.read_bytes()).hexdigest()
segments=[]; frameScreens=[]
for c in report['clips']:
 n=c['n'];dur=c['seconds']; taps=c['actions'];bs=[b['wallMs']/1000 for b in c['bell'] if b['v']==739];first=taps[0]['t']/1000
 ranges=[(max(.05,first-.35), min(dur,first+3.1))]
 if bs:
  # Weather/volume is original. Keep both approaches + the *physical* key event for L3 in particular.
  ranges.append((max(0,bs[0]-(4.8 if n==3 else 2.8)),min(dur,bs[0]+(3.2 if n==3 else 2.4))))
 else:
  turn=taps[min(len(taps)-1,3)]['t']/1000;ranges.append((max(0,turn-.7),min(dur,turn+3.2)))
 ranges.append((max(0,dur-(4.0 if n!=10 else 5.2)),dur))
 merged=[]
 for s,e in sorted(ranges):
  if merged and s-merged[-1][1]<.5:merged[-1]=(merged[-1][0],max(e,merged[-1][1]))
  else:merged.append((s,e))
 for i,(s,e) in enumerate(merged):
  if e-s<=.25:continue
  name=work/f'part-{len(segments):02}.mp4'
  ff('-ss',f'{s:.4f}','-i',out/c['destination'],'-t',f'{e-s:.4f}','-c:v','libx264','-threads','2','-crf','20','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','112k','-movflags','+faststart',name)
  segments.append({'level':n,'start':s,'end':e,'part':name.name,'containsBellAtSourceSeconds':[t for t in bs if s<=t<=e]})
 (work/'concat.txt').write_text(''.join(f"file '{work/item['part']}'\n" for item in segments))
dest=out/'Dockside-Jam-041-levels-3-6-10.mp4';ff('-f','concat','-safe','0','-i',work/'concat.txt','-c','copy','-movflags','+faststart',dest);ff('-xerror','-i',dest,'-f','null','-')
m=probe(dest);v,=filter(lambda x: x['codec_type']=='video',m['streams']);a,=filter(lambda x: x['codec_type']=='audio',m['streams']);assert (v['codec_name'],a['codec_name'],v['width'],v['height'])==('h264','aac',360,640)
for i,s in enumerate(segments):
 d=float(probe(work/s['part'])['format']['duration'])
 for j,t in enumerate([min(d/4,.29),d/2,max(.02,d-.30)]):
  f=work/f'frame-{3*i+j:02}.jpg';ff('-ss',f'{t:.4f}','-i',work/s['part'],'-frames:v','1','-vf','scale=144:256',f);frameScreens.append(f)
ff('-framerate','1','-i',work/'frame-%02d.jpg','-vf',f'tile=6x{(len(frameScreens)+5)//6}','-frames:v','1',out/'contact-3-6-10.jpg')
e={'method':'Real production frames and native game sound. Edited only by chronological hard cuts, preserving speed, with no audio level changes. CFR frame holds do not constitute newly rendered game frames. Native software renderer, not a physical iPhone.','productionTreeSha256':report['build']['digest'],'source':report['source'],'fullTakes':[{'level':c['n'],'sha256':c['sha256'],'sourceFramesPerSecond':c['presentedFramesPerSecond'],'maxGapMs':c['longestGapMs'],'physicalBellCount':len([b for b in c['bell'] if b['v']==739])} for c in report['clips']],'segments':segments,'file':dest.name,'sha256':h(dest),'seconds':float(m['format']['duration']),'bytes':dest.stat().st_size,'size':[v['width'],v['height']],'audio':a['codec_name'],'channels':a['channels'],'hz':a['sample_rate'],'loudness':r128(dest)}
(out/'highlights.json').write_text(json.dumps(e,indent=2)+'\n');print(json.dumps({k:e[k] for k in ('file','sha256','seconds','bytes','loudness')}))
