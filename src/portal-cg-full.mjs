import {connect} from './portal-cg-base.mjs';
export default async function createCGFull(options){
 const {sdk,driver}=await connect(options);let lastAd=-Infinity;
 return {...driver,
   canBreak:reward=>!sdk.game.isOfflineMode&&typeof sdk.ad?.requestAd==='function'&&(reward||Date.now()-lastAd>65000),
   ad(reward,started){return new Promise(resolve=>{
     let done=false;
     function finish(ok){if(done)return;done=true;resolve(reward&&ok===true)}
     try{
       const p=sdk.ad.requestAd(reward?'rewarded':'midgame',{
         adStarted:()=>{if(!done){lastAd=Date.now();started()}},
         adFinished:()=>finish(true),adError:()=>finish(false)
       });p?.catch?.(()=>finish(false))
     }catch{finish(false)}
   })}
 }
}
