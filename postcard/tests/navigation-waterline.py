#!/usr/bin/env python3
"""Sample the true ferry cutout against independently traced photograph obstacles.
Run python tests/navigation-waterline.py from the source directory (Pillow, NumPy, Node).
Viewport emulation/math, not a physical-device test or a substitute for browser QA.
"""
import json, math, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
# Pixel vertices in the actual background plates at the designated inspection sizes,
# not the renderer wake mask. Some extra water is intentionally reserved around rock.
# Quay: test whole visible hull; the loading flap, unlike hull, can meet the dock.
coast={
 'portrait':((400,710),{
  'island':[(233,74),(244,67),(257,62),(267,47),(276,46),(277,27),(282,24),(282,9),(288,1),(296,0),(302,8),(302,28),(316,33),(334,36),(338,47),(350,49),(358,45),(366,28),(375,39),(382,32),(389,53),(400,55),(400,102),(376,102),(335,96),(310,92),(286,89),(263,84),(243,82)],
  'left coast':[(0,0),(37,0),(51,31),(53,60),(70,75),(82,89),(76,100),(52,110),(67,124),(45,267),(41,281),(0,281)],
  'quay':[(0,279),(34,279),(36,270),(45,263),(54,266),(58,276),(368,276),(372,266),(385,262),(394,265),(397,276),(400,276),(400,710),(0,710)]
 }),
 'landscape':((800,450),{
  'island':[(674,60),(684,52),(693,48),(699,40),(713,37),(716,27),(721,27),(721,8),(727,0),(732,2),(735,11),(734,24),(744,26),(760,30),(767,43),(776,39),(786,22),(789,30),(792,44),(800,41),(800,79),(779,78),(746,72),(719,70),(695,65)],
  'left coast':[(0,0),(132,0),(146,19),(136,26),(123,35),(112,52),(427,52),(435,63),(445,245),(445,450),(0,450)],
  'quay':[(437,246),(446,246),(447,232),(451,227),(460,227),(466,231),(468,245),(751,245),(752,232),(757,227),(765,227),(770,231),(771,244),(800,244),(800,450),(437,450)]
 })
}
js=r"""
import {HarborScene as Harbor} from './photo-scene.mjs';
import {sampleSailing} from './navigation-geometry.mjs';
globalThis.window={devicePixelRatio:1};
let data=[];const reference=process.argv.includes('--regress-old');
for(let [w,h] of [[320,568],[360,640],[390,844],[430,932],[768,1024],[820,1180],[900,800],[945,800],[946,800],[640,360],[836,470],[844,390],[1280,720],[1920,1080]]){
 const z={canvas:{getBoundingClientRect:()=>({width:w,height:h})},ctx:{setTransform(){}},compileBg(){}};
 Harbor.prototype.resize.call(z,true);
 for(let d=0;d<2;d++){
 let out=[];
 for(let i=0;i<=200;i++){const u=i/200;
 if(!reference)out.push({...sampleSailing(z.layout,d,u),u});
 else { // Previous release: full-height boxes, opposite straight nudge at departure.
  const wide=z.layout.landscape, sw=wide?Math.min(w*.180,h*.300):Math.min(w*.350,h*.186);
  const sh=wide?Math.min(h*.469,sw*1.83):Math.min(h*.314,sw*2);
  const bottom=h*(wide?.550:.401),x=w*(wide?(d?.875:.671):(d?.725:.325))-sw/2;
  out.push({u,x:x+(d?1:-1)*sw*.28*u,y:bottom-sh-(bottom+sh*.02)*u,w:sw*(1-.12*u),h:sh*(1-.12*u),angle:0});
 }
}
 data.push([w,h,d,z.layout.landscape,out]);
 }}
console.log(JSON.stringify(data));
"""
poses=json.loads(subprocess.check_output(['node','--input-type=module','-e',js,'--',*sys.argv[1:]],cwd=ROOT))
im=Image.open(ROOT/'public/photo/ferry.webp').convert('RGBA')
alpha=im.getchannel('A'); raw=alpha.point(lambda x:255 if x>12 else 0).getbbox()
# Match renderer extract() threshold and surrounding pad (inclusive max coordinate).
l,t,r,b=raw; x=max(0,l-2);y=max(0,t-2);r=min(im.width,r+max(0,2-l));b=min(im.height,b+max(0,2-t));l,t=x,y
cut=alpha.crop((l,t,r,b)).resize((100,160),Image.Resampling.BOX)
# Independently model the vehicle-ferry refit of the photographed plate;
# old (negative-control) launches deliberately use their original aspect and deck.
legacy='--regress-old' in sys.argv
sections=[(0,.047),(.20,.134),(.406,.235),(.768,.867),(1,1)] if not legacy else [(0,0),(1,1)]
def hull_y(y):
    for (a,b),(c,d) in zip(sections,sections[1:]):
        if y<=c:return b+(y-a)/(c-a)*(d-b)
    return 1.
if not legacy:
    photo=cut;cut=Image.new('L',photo.size)
    for (a,b),(c,d) in zip(sections,sections[1:]):
        aa,bb,cc,dd=[round(z*photo.height) for z in [a,b,c,d]]
        cut.paste(photo.crop((0,aa,photo.width,cc)).resize((photo.width,dd-bb),Image.Resampling.BOX),(0,bb))
ys,xs=np.where(np.asarray(cut)>12);fx=(xs+.5)/cut.width-.5;fy=(ys+.5)/cut.height-.5
flap=Image.new('1',cut.size); ImageDraw.Draw(flap).polygon([(round(x*cut.width),round(hull_y(y)*cut.height)) for x,y in [( .246,.767),(.753,.767),(.789,.856),(.858,.899),(.87,1),(.125,1),(.14,.899),(.209,.858)]],1)
body=(~np.asarray(flap)[ys,xs])&(fy<hull_y(.914)-.5)
masks={}
for key,(dims,prims) in coast.items():
    by=[]
    for name,poly in prims.items():
        a=Image.new('1',dims);ImageDraw.Draw(a).polygon(poly,1);by.append((name,np.asarray(a)))
    masks[key]=by

total=0; violations=[]; bykind={}; trims=[(-.70,0),(.70,1)]
for W,H,d,wide,frames in poses:
    key='landscape' if wide else 'portrait';(pw,ph),_=coast[key]; obs=masks[key]
    base=min(H/680,W/1000) if wide else W/390
    for f in frames:
        total+=1; angle=f['angle'];cs=math.cos(angle);sn=math.sin(angle)
        xx=(f['x']+f['w']*.5+fx*f['w']*cs-fy*f['h']*sn)/W
        yy=(f['y']+f['h']*.5+fx*f['w']*sn+fy*f['h']*cs)/H
        for bob,load in trims:
            # Envelope of a fully loaded five-car ferry, bob and landing spring.
            dy=(bob+load*(5*max(.7,base*.85)+f['h']*.009))*(1-f['u'])/H
            sx=(xx*pw).astype('int32');sy=((yy+dy)*ph).astype('int32')
            vis=(xx>=0)&(xx<1)&(yy+dy>=0)&(yy+dy<1)
            for name,mm in obs:
                # The fold-down ramp is the terminal 23.2% of the photograph;
                # the body must stay on the water even during a loading bounce.
                use=vis if name=='island' else vis&body
                if np.any(mm[sy[use],sx[use]]):
                    k=(W,H,d,name);bykind[k]=bykind.get(k,0)+1
                    if k not in [v[:4] for v in violations]:violations.append((*k,f['u']))
print(f'{total} vessel poses ({len(poses)//2} viewports × 2 berths × 201); {total*2} attitude/load envelopes; {len(violations)} failing (viewport,berth,obstacle) sets.')
if violations:
    print('First contact per failing set:',violations)
    # The archived-path option is a negative control: assert the bug is detected.
    if '--regress-old' in sys.argv and any(v[3]=='island' for v in violations):print('Negative control reproduced lighthouse collision.');raise SystemExit(0)
    raise SystemExit(1)
if '--regress-old' in sys.argv:raise SystemExit('Negative control failed to detect archived defect.')
print('No sampled ferry/rock, tower or hull/quay overlaps. Arrival retraces the same geometry.')

# Also check the second vessel rather than treating her berth as empty. This
# is a conservative full-ramp silhouette, rasterized at 400 vertical pixels.
if '--sibling' in sys.argv and not legacy:
    from PIL import ImageChops
    compared=0
    for i in range(0,len(poses),2):
        W,H,_,_,west=poses[i]
        east=poses[i+1][-1]
        scale=400/H
        frame=(max(200,round(400*W/H)),400)
        def hull(f):
            x,y,w,h,ang=(f[k] for k in ('x','y','w','h','angle'))
            m=cut.resize((max(2,round(w*scale)),max(2,round(h*scale))),Image.Resampling.BOX)
            m=m.rotate(-math.degrees(ang),resample=Image.Resampling.BILINEAR,expand=True).point(lambda v:255 if v>16 else 0)
            canvas=Image.new('L',frame)
            canvas.paste(m,(round((x+w/2)*scale-m.width/2),round((y+h/2)*scale-m.height/2)))
            return canvas
        for direction,moving,moored in [(0,west,east),(1,east,west)]:
            stationary=hull(moored[0])
            for f in moving:
                contact=ImageChops.multiply(hull(f),stationary).getbbox()
                if contact: raise SystemExit(f'Sibling collision at {W}×{H}, dock {direction}, u={f["u"]}, region={contact}')
                compared+=1
    print(f'{compared} moving vs moored sister-vessel poses: no sampled overlap.')
