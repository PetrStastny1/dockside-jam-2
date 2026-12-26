import {defineConfig} from 'vite';
import {resolve} from 'node:path';
const editions = new Set(['preview','poki','crazygames-basic','crazygames-full']);
export default defineConfig(({mode})=>{
 const edition=editions.has(mode)?mode:'preview';
 const adapter={poki:'portal-poki.mjs','crazygames-basic':'portal-cg-base.mjs','crazygames-full':'portal-cg-full.mjs'}[edition]||'platform-adapter.mjs';
 return {
   base:'./',
   resolve:{alias:[{find:/^\.\/platform-adapter\.mjs$/,replacement:resolve('src',adapter)}]},
   define:{__DOCK_EDITION__:JSON.stringify(edition)},
   build:{
     target:'es2020', outDir:edition==='preview'?'dist':resolve('out',edition),
     emptyOutDir:true, assetsInlineLimit:4096, chunkSizeWarningLimit:850,
     sourcemap:false, legalComments:'eof'
   },
   // Dependency code/sprites are bundled into each local edition; no CDN.
   publicDir:'public',
   preview:{host:'127.0.0.1'}
 };
});
