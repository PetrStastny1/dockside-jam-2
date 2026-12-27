import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const path=new URL('./Dockside-Jam-gameplay.mp4',import.meta.url),report=JSON.parse(fs.readFileSync(new URL('./capture-report.json',import.meta.url)));
const bytes=fs.readFileSync(path),record=report.outputs?.['Dockside-Jam-gameplay.mp4'];
assert(record&&!report.failure);assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);
const opts={encoding:'utf8'},p=spawnSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',path.pathname],opts);
assert.equal(p.status,0,p.stderr);const m=JSON.parse(p.stdout),s=m.streams[0],d=Number(m.format.duration);
assert.equal(m.streams.length,1);assert.equal(s.codec_name,'h264');assert.equal(s.width,720);assert.equal(s.height,1280);assert.equal(s.color_range,'tv');
assert.equal(s.avg_frame_rate,'30/1');assert.equal(s.pix_fmt,'yuv420p');assert(d>=18&&d<=35);assert(bytes.length<=3000000);
const b=spawnSync('ffmpeg',['-hide_banner','-nostats','-xerror','-i',path.pathname,'-vf','blackdetect=d=0.15:pic_th=0.98:pix_th=0.035','-an','-f','null','-'],opts);
assert.equal(b.status,0,b.stderr);assert(!b.stderr.includes('black_start:'),'black interval in film');
assert.equal(report.hasCuts,false);assert.equal(report.finalCarsDelivered,report.beginCars);
if(report.greenDeckComparison){
  const g=report.greenDeckComparison; assert.deepEqual([g.delivered,g.loaded,g.capacity,g.parked],[8,1,5,4]);
  assert.equal(report.actions.at(-2).delivered,8);assert.equal(report.actions.at(-1).trail.length,4);
  assert(g.atMs>=report.actions.at(-2).commitMs&&g.atMs<=report.actions.at(-1).wallMsFromStart+100);
}
assert.equal(report.actions.at(-1).status,'won');assert(!report.errors.length&&!report.external.length);
assert(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'));
console.log(JSON.stringify({duration:d,bytes:bytes.length,fullDecode:'pass',blackIntervals:0,sha256:record.sha256,score:report.endProfile.records[1]?.score}));
