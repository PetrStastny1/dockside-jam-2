"""Conservative, manually traced *positive* classification: only unambiguous original asphalt.
Generated mask is used as input to the actual game's paint shader. A single conditional
blend with an unknown pixel is a failure, even if a human would accept that pixel as road.
"""
from pathlib import Path
import json
from PIL import Image,ImageDraw
E=Path('evidence/campaign046')
# Inspected the original at native scale and worked inward from irregular stone lips, shadows,
# rope, striping, petals and leaves. Between knots the certified region is trapezoidal.
rows=[ # y, safe left x, safe right x inclusive
 (816,139,934),(830,135,938),(870,128,943),(950,118,951),(991,113,954),
 (1008,86,979),(1080,76,967),(1110,73,992),(1200,63,997),
 (1280,52,1011),(1390,42,1024),(1490,30,1034),(1550,23,1045),
 (1590,22,1047),(1610,28,1042),(1620,48,1036),(1635,85,1019),
 (1660,113,993),(1675,140,973),(1687,161,952)]
poly=[(x,y) for y,x,_ in rows]+[(x,y) for y,_,x in rows[::-1]]
im=Image.new('L',(1080,1920));ImageDraw.Draw(im).polygon(poly,fill=255);im.save(E/'sweeps-source-asphalt.png')
(E/'sweeps-source-polygon.json').write_text(json.dumps({'meaning':'Positive manually labeled asphalt-only interior of 0.4.5 source; black means unknown or obstacle, not necessarily hazard. Evidence/campaign046/sweeps-source-asphalt.png. No legal inference from color alone.','rows_y_left_right':rows},indent=2)+'\n')
