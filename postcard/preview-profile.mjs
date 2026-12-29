// The GitHub Pages playtest and shipping game share an origin, never a ledger.
// The isolation applies before either SDK or local storage gets a key.
export function profileNamespace(pathname='') {
  const preview=String(pathname).split('/').includes('nova-pravidla');
  const current=preview?'dockside.jam.nova-pravidla.v1':'dockside.jam.campaign.v4';
  return {preview,current,old:preview?current+'.legacy.sunny':'dockside.jam.sunny.v1',
    ancient:preview?current+'.legacy.showcase':'dockside.jam.showcase.v1',
    backup040:current+'.pre041',backup043:current+'.pre043'};
}
export function previewStart(search, savedLevel, hasSave, total) {
  const id=new URLSearchParams(search).get('level');
  if(id&&/^[1-9]\d*$/.test(id)&&+id<=total)return +id;
  return hasSave?Math.max(1,Math.min(total,savedLevel||1)):Math.min(total,21);
}
