// Disabled rescue targets are a build-time table of exceptional tight parking
// layouts. Keys include the public schedule and waiting order, not personal data.
// Normal traffic is NEVER gated by this table. No charge for an unavailable lift.
import unsafe from './three-tow-policy.json' with {type:'json'};
export function permitKey(s){let g=0;for(const c of s.cars)g|=1<<(4*c.y+c.x);return g.toString(36)+';'+s.waiting.map(c=>c.id).join(',')+';'+s.boats.map(b=>b?b.index+'.'+b.loaded:'_').join(',')}
export function canLift(s,id){const c=s.cars.find(c=>c.id===id);if(!c)return false;const l=unsafe[s.levelId];return !l||!((l[permitKey(s)]||0)&(1<<(4*c.y+c.x)))}
