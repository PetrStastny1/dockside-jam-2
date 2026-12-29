import fs from 'node:fs'
const R='/home/claude/dockside-crazygames/postcard/',{levels}=await import(R+'rework-levels.mjs'),{dailyLevels}=await import(R+'daily-levels.mjs'),{certify}=await import(R+'tests/campaign050/certify.mjs')
const subsets=k=>[...Array(32).keys()].map(m=>[0,1,2,3,4].filter(i=>m>>i&1)).filter(a=>a.length===k)
const rank=a=>(a.includes(2)?4:0)+Math.abs(a.filter(i=>i<2).length-a.filter(i=>i>2).length) // keep the middle lane free, spread over both quays
const out={},bad=[];for(const l of [...levels,...dailyLevels]){const cap=l.waitingCapacity;let best=null;const t=Date.now()
 for(const open of subsets(cap).sort((a,b)=>rank(a)-rank(b))){const c0=certify(l,{helpers:false,open});if(!c0.ok||c0.over)continue
  for(const spare of cap<5?[2,0,1,3,4].filter(i=>!open.includes(i)):[null]){const c=certify(l,{open,spare});if(!c.ok||c.over)continue;if(!best||c.denied<best.denied)best={open,spare,denied:c.denied,overrides:c.overrides,deny:c.deny,n:c.states};if(!c.denied)break}
  if(best&&!best.denied)break}
 if(best)out[l.id]=best;console.log(l.number,cap,best?best.open.join('')+' +'+best.spare+' odepřeno '+best.denied+' výjimek '+Object.keys(best.overrides).length:'NENÍ',Date.now()-t,'ms')}
fs.writeFileSync('/tmp/w050/fixed.json',JSON.stringify(out))
