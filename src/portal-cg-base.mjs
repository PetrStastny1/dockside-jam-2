import {bounded} from './portal.mjs';
function load(root){
 if(root.CrazyGames?.SDK)return Promise.resolve(root.CrazyGames.SDK);
 return new Promise((resolve,reject)=>{
  const s=root.document.createElement('script');s.src='https://sdk.crazygames.com/crazygames-sdk-v3.js';s.async=true;
  s.onload=()=>resolve(root.CrazyGames?.SDK);s.onerror=()=>reject(Error('CrazyGames SDK unavailable'));root.document.head.appendChild(s)
 });
}
export async function connect({root,onMute,onLanguage,onAccount}){
 const sdk=await bounded(load(root),2400);if(!sdk)throw Error('Missing SDK');
 await bounded(sdk.init(),2600);
 if(!['local','crazygames'].includes(sdk.environment||'local'))throw Error('SDK not supported');
 onMute(sdk.game.settings?.muteAudio===true);
 sdk.game.addSettingsChangeListener?.(settings=>onMute(settings?.muteAudio===true));
 onLanguage(sdk.user?.systemInfo?.locale);
 sdk.user?.addAuthListener?.(onAccount);
 return {sdk,driver:{
   cloud:true,data:sdk.data,
   loading:()=>sdk.game.loadingStart?.(), loaded:()=>sdk.game.loadingStop?.(),
   play:v=>sdk.game[v?'gameplayStart':'gameplayStop']()
 }};
}
export default async function createCGBasic(options){return (await connect(options)).driver}
