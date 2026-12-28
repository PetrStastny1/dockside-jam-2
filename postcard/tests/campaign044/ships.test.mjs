import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HarborScene} from '../../photo-scene.mjs';
import {FERRY_LEG_044,FERRY_RAMP_044,FERRY_LEG_045,FERRY_HEADWAY_045,ferryPose044,apronIntervals044} from '../../voyage044.mjs';
import {w} from '../campaign043/geometry-masks.mjs';
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' != '+y);
function fixture(){
 const s=Object.create(HarborScene.prototype);
 Object.assign(s,{world:{OUT:[[null,3.7,0],[null,3.7,0]],forward043:true},clock:0,state:{number:1},lanes:[0,0],apronUse:[0,0],seaTail:0,events:[],boatJobs:[],arrivals:new Map(),berthReady:new Map(),lastUse:new Map(),ferries:new Map(),visualRelays:new Set(),unlockAt:new Map()});
 for(const key of ['0:0','0:1','1:0','1:1'])s.ferries.set(key,{userData:{spec:{index:0}}});
 return s;
}
test('both legs are symmetric, continuously moving in the original sea corridor; ramps animate in motion',()=>{
 const T=FERRY_LEG_044,S=FERRY_RAMP_044;let old=-1;
 for(let i=0;i<=224;i++){const t=T*i/224,a=ferryPose044(t,true),b=ferryPose044(T-t,false);near(a.fraction,b.fraction);near(a.fold,b.fold);assert(a.fraction>old&&a.fraction<=1);old=a.fraction}
 near(ferryPose044(0,true).fraction,0);near(ferryPose044(T,true).fraction,1);near(ferryPose044(T,false).fold,0);
 const d=ferryPose044(S/2,true),r=ferryPose044(T-S/2,false);for(const p of [d,r]){near(p.fold,.5);assert(p.fraction>0&&p.fraction<1)}
});
test('physical boarding gates only its own dock; berth opens after docking; replacement starts before prior sailing finishes',()=>{
 const s=fixture();s.lastUse.set('0:0',2);s.apronUse[1]=.9;
 s.voyage('0:0',0,true,.05,{hasReplacement:false});s.voyage('1:0',1,true,.05,{hasReplacement:true});s.voyage('1:1',1,false,.05);const [l,o,i]=s.boatJobs;
 near(l.start,2);near(o.start,.9);near(i.start,o.start+FERRY_HEADWAY_045);assert(i.start<o.end);near(i.end-o.start,FERRY_LEG_045+FERRY_HEADWAY_045);near(s.berthReady.get('1:1'),i.end+.02);assert(l.start<o.end&&o.start<l.end);
});
test('a relay stays locked during approach until physical pilot delivery and its normal opening',()=>{
 const s=fixture(),f={userData:{spec:{releaseBy:'key-car'}}},T=FERRY_LEG_044;
 const fold=(t,elapsed)=>Math.max(s.rampFloor(f,t),ferryPose044(elapsed,false).fold);
 near(fold(3,T),1);near(fold(3,T-.18),1);s.visualRelays.add('key-car');s.unlockAt.set('key-car',3);
 near(fold(3,T),1);assert(fold(3.2,T)<1&&fold(3.2,T)>0);near(fold(5,T),0);
});
test('apron guard encloses a non-target boat crossing, only for the touched dock',()=>{
 const y=w.EDGE+.43,a=w.A.x,b=w.B.x,span=1.07;
 // This parallel dry-side pass places its front bumper inside the left
 // apron briefly. Its center stays on the quay.
 const drive={duration:2,maxLinear:span,maxAngular:0,sample(t){return{x:a+(t-1)*span,z:y,yaw:0}}};
 const [l,r]=apronIntervals044(w,drive);assert(l&&l.first<=1&&l.last>=1);assert.equal(r,null);
 const far={duration:2,maxLinear:0,maxAngular:0,sample(){return{x:b,z:w.EDGE+2,yaw:0}}};
 assert.deepEqual(apronIntervals044(w,far),[null,null]);assert.strictEqual(apronIntervals044(w,drive)[0],l);
});
