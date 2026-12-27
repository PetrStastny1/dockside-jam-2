"""Trim the real takes without changing their speed, sound level, UI, or timing.
Usage: python promo/campaign-highlights.py /path/to/campaign-capture-output
Requires the actual camera takes and input timestamps from campaign-capture.mjs.
Creates compact portrait gameplay clip and contact sheet from decoded MP4 frames.
"""
import json,sys,subprocess,pathlib,tempfile,hashlib
p=pathlib.Path(sys.argv[1]).resolve();r=json.loads((p/'capture-report.json').read_text());segments=[]
for c in r['clips']:
 n=c['entry'];d=c['duration'];a=c['actions'];clips=([(max(.1,a[0]['t']/1000-.16),min(5.5,d-1)),(max(0,d-4.25),d)] if n=='1' else [(max(0,a[-2]['t']/1000-.30),d)] if n=='shop' else [(max(.1,min(a[0]['t']/1000-.12,d-3)),min(d,max(5.2,a[2]['t']/1000+1.5))),(max(min(d-2.0,a[-1]['t']/1000+.12),min(d,max(5.2,a[2]['t']/1000+1.5))),d)])
 for start,end in clips:
  if end-start>.32:segments.append((n,max(start,0),min(end,d)))
tmp=pathlib.Path(tempfile.mkdtemp(prefix='dock-04-highlights-'));defargs=['ffmpeg','-hide_banner','-y','-loglevel','error'];
def ff(*args):subprocess.run(defargs+list(map(str,args)),check=True)
def meta(f):return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',f]));
for i,(n,s,e) in enumerate(segments):
 ff('-ss',s,'-i',p/f'take-{n}.mp4','-t',e-s,'-c:v','libx264','-threads','2','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','112k','-movflags','+faststart',tmp/f'{i}.mp4')
(tmp/'clips.txt').write_text(''.join(f"file '{tmp}/{i}.mp4'\n" for i in range(len(segments))));dest=p/'Dockside-Jam-04-highlights.mp4';ff('-f','concat','-safe','0','-i',tmp/'clips.txt','-c','copy','-movflags','+faststart',dest);ff('-xerror','-i',dest,'-f','null','-');m=meta(dest);assert any(a['codec_name']=='aac' for a in m['streams']);assert any(a['codec_name']=='h264' for a in m['streams']);dur=float(m['format']['duration']);log=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',dest,'-vn','-af','loudnorm=print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr;mix=json.loads(log[log.index('{\n\t"input_i"'):log.index('}',log.index('{\n\t"input_i"'))+1]);evidence={'method':'Real game footage: only time cuts. No speed changes, synthetic frames, composited gameplay or gain processing. Compositor may repeat frames on software renderer. No physical iPhone test.','segments':segments,'file':dest.name,'seconds':dur,'bytes':dest.stat().st_size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'integratedLUFS':float(mix['input_i']),'truePeakDbTP':float(mix['input_tp']),'nativeFPS':{c['entry']:c['observedSourceFPS'] for c in r['clips']}};(p/'highlights.json').write_text(json.dumps(evidence,indent=2));print(json.dumps(evidence));
# Preview the first, central and last frames of every segment by decoding from the delivered clip.
starts=0;ss=[]
for i,(_n,_s,_e) in enumerate(segments):
 clipDur=float(meta(tmp/f'{i}.mp4')['format']['duration']);ss += [min(dur-.15,starts+min(.26,clipDur/3)),min(dur-.15,starts+clipDur/2),min(dur-.15,starts+max(.2,clipDur-.3))];starts+=clipDur
for i,t in enumerate(ss):ff('-ss',t,'-i',dest,'-frames:v','1','-vf','scale=144:256',tmp/f's{i:02d}.jpg');
ff('-framerate','1','-i',tmp/'s%02d.jpg','-vf',f'tile=6x{(len(ss)+5)//6}','-frames:v','1',p/'gameplay-contact.jpg')
