import {bounded} from './portal.mjs';
function load(root){
 if(root.PokiSDK)return Promise.resolve(root.PokiSDK);
 return new Promise((resolve,reject)=>{
  const s=root.document.createElement('script');s.src='https://game-cdn.poki.com/scripts/v2/poki-sdk.js';s.async=true;
  s.onload=()=>resolve(root.PokiSDK);s.onerror=()=>reject(Error('Poki SDK unavailable'));root.document.head.appendChild(s)
 });
}
export default async function createPoki({root}){
 const sdk=await bounded(load(root),2400);if(!sdk)throw Error('Missing SDK');await bounded(sdk.init(),2600);
 return {
   loaded:()=>sdk.gameLoadingFinished(), play:v=>sdk[v?'gameplayStart':'gameplayStop'](),
   canBreak:reward=>typeof sdk[reward?'rewardedBreak':'commercialBreak']==='function',
   ad:async(reward,started)=>{if(reward)return (await sdk.rewardedBreak(started))===true;
      await sdk.commercialBreak(started);return false}
 };
}
