import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{target:'es2020',assetsInlineLimit:4096,emptyOutDir:true},define:{__DOCK_EDITION__:JSON.stringify('preview')}});
