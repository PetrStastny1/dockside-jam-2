/* Platform lifecycle. The Vite edition selects exactly one driver file.
 * No game state, SDK-specific endpoints or analytics in this layer. */
import makeDriver from './platform-adapter.mjs';
function safe(fn,other){try{return fn()}catch{return other}}
export const edition = typeof __DOCK_EDITION__ === 'string'?__DOCK_EDITION__:'preview';
export function bounded(promise,limit=2500){return new Promise((ok,no)=>{
 const timeout=setTimeout(()=>no(Error('SDK start timeout')),limit);
 Promise.resolve(promise).then(v=>{clearTimeout(timeout);ok(v)},e=>{clearTimeout(timeout);no(e)});
})}
export function createPortal({
 edition:ed=edition, onBlocked=()=>{}, onMute=()=>{}, onLanguage=()=>{}, onAccount=()=>{},
 driverFactory=makeDriver, root=globalThis, startTimeout=3500
}={}){
 let wanted=false,playing=false,loaded=false,reportedLoaded=false,blocked=false,muted=false,initP,driver,closed=false;
 let cloud=ed.startsWith('crazygames-'),degraded=false,locale='',accountGeneration=0;
 const mem=new Map(),reads=new Set(),failedReads=new Set();
 const update=()=>{
   if(!driver||closed)return;
   if(loaded&&!reportedLoaded){reportedLoaded=true;safe(()=>driver.loaded?.())}
   const should=reportedLoaded&&wanted&&!blocked;
   if(should!==playing){playing=should;safe(()=>driver.play?.(should))}
 };
 function masterMute(value){value=!!value;if(value!==muted){muted=value;safe(()=>onMute(value))}}
 function language(value){if(typeof value!=='string')return;locale=value;safe(()=>onLanguage(value))}
 function account(){accountGeneration++;mem.clear();reads.clear();failedReads.clear();degraded=false;safe(()=>onAccount())}
 function setBlocked(value){if(value===blocked)return;blocked=value;update();safe(()=>onBlocked(value))}
 function init(){return initP??=(async()=>{
   try{
    const next=await bounded(driverFactory({root,edition:ed,onMute:masterMute,onLanguage:language,onAccount:account}),startTimeout);
    if(closed)return;
    driver=next||{};cloud=cloud||driver.cloud===true;
    safe(()=>driver.loading?.());update();
   }catch{degraded=true}
 })()}
 function canBreak(rewarded=false){return !!(!blocked&&reportedLoaded&&safe(()=>driver?.canBreak?.(!!rewarded),false))}
 async function runBreak({rewarded=false}={}){
   if(!canBreak(rewarded))return false;
   wanted=false;update();setBlocked(true);
   // No application timeout may release an actually active advertisement.
   try{return (await driver.ad(!!rewarded,()=>{}))===true}
   catch{return false}
   finally{setBlocked(false)}
 }
 /* When the portal's script is blocked (ad blockers), progress stays in this browser instead of nowhere. */
 const online=()=>cloud&&!!driver;
 function store(){return online()?driver.data:safe(()=>root.localStorage,null)}
 function getItem(key){
   if(mem.has(key))return mem.get(key);
   try{const s=store();if(!s)throw 0;const v=s.getItem(key);reads.add(key);if(typeof v==='string')mem.set(key,v);return v??null}
   catch{degraded=true;failedReads.add(key);return null}
 }
 function setItem(key,value){
   value=String(value);if(!online())mem.set(key,value);
   try{const s=store();if(!s||online()&&failedReads.has(key))throw 0;
      if(online()&&!reads.has(key)){const existing=s.getItem(key);if(existing!=null){mem.set(key,String(existing));degraded=true;return false}reads.add(key)}
      if(online()&&new TextEncoder().encode(value).length>=1048576)throw 0;
      s.setItem(key,value);mem.set(key,value);return true
   }catch{degraded=true;mem.set(key,value);return false}
 }
 return {edition:ed,init,loaded(){loaded=true;update()},playing(v){wanted=!!v;update()},
   getItem,setItem, hasData:()=>cloud, accountVersion:()=>accountGeneration, limited:()=>degraded, muted:()=>muted,locale:()=>locale,
   break:runBreak,canBreak,close(){wanted=false;update();closed=true}};
}
