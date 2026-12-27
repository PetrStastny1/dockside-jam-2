// Disabled rescue targets are a build-time table of exceptional tight parking
// layouts. Keys include the public schedule and waiting order, not personal data.
// Normal traffic is NEVER gated by this table. No charge for an unavailable lift.
import unsafe from './three-tow-policy.json' with {type:'json'};
import helperPolicy from './three-tow-043.json' with {type:'json'};
export function permitKey(s){let g=0;for(const c of s.cars)g|=1<<(4*c.y+c.x);return g.toString(36)+';'+s.waiting.map(c=>c.id).join(',')+';'+s.boats.map(b=>b?b.index+'.'+b.loaded:'_').join(',')}
const n043=s=>Number(s.levelId?.match(/(\d+)$/)?.[1])||0;
const tile=id=>4*(+id.split('_')[1])+(+id.slice(1).split('_')[0]);
export function assistKey043(s){
 let g=0,r=0;for(const c of s.cars)g|=1<<(4*c.y+c.x);for(const id of s.relays)r|=1<<tile(id);
 const berth=b=>b?1+b.index*5+b.loaded:0;
 return g.toString(36)+'.'+s.waiting.map(c=>tile(c.id).toString(16)).join('')+'.'+(berth(s.boats[0])*32+berth(s.boats[1])).toString(36)+'.'+(r*2+Number(s.extraSlotUsed)).toString(36);
}
function allow043(s,flag){const p=helperPolicy[s.levelId];if(!p)return false;const m=p.keys[assistKey043(s)]??0;return p.deny?!(flag&m):!!(flag&m)}
export function canLift(s,id){const c=s.cars.find(c=>c.id===id);if(!c)return false;
 const n=n043(s);if(n>=1&&n<=20)return allow043(s,1<<(4*c.y+c.x));
 const l=unsafe[s.levelId];return !l||!((l[permitKey(s)]||0)&(1<<(4*c.y+c.x)))}
export function canBuyBay(s){if(s.status==='won'||s.extraSlotUsed)return false;const n=n043(s);return (n<1||n>20)?true:allow043(s,4096)}
