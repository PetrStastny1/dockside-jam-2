/** Render the real 1080×1920 harbour. Capture both the normal world and the
 * isolated production photo material. Original is the unchanged source with
 * only the 0.4.6 treatment bypassed (same renderer/time/native assets). */
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {mkdir, writeFile, realpath} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.env.QA_ROOT||'.'),out=resolve(process.env.QA_OUT||'evidence/campaign046/art');
const port=0,shots=process.env.QA_DOWNLOAD==='1';await mkdir(out,{recursive:true});
const srv=await createServer({root,configFile:false,base:'/',cacheDir:'/tmp/dj046-art-vite',server:{fs:{allow:[root,await realpath(join(root,'node_modules'))]},host:'127.0.0.1',port,watch:null,hmr:false}});
await srv.listen();const base='http://127.0.0.1:'+srv.httpServer.address().port;let br;
try {
  br=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
  const page=await br.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await page.route(base+'/art-probe',r=>r.fulfill({contentType:'text/html',body:'<meta charset=utf-8><title>Quay paint check</title><link rel="icon" href="data:,"><style>*{margin:0}canvas{width:1080px;height:1920px}</style><canvas></canvas>'}));
  await page.goto(base+'/art-probe');
  const data=await page.evaluate(async({shots})=>{
    const sc=new (await import('/photo-scene.mjs')).HarborScene(document.querySelector('canvas'));await sc.ready;
    const {initial}=await import('/rework-core.mjs'),{levels}=await import('/rework-levels.mjs');
    sc.setState(initial(levels[0]),levels[0]);sc.advance(0,true);
    const w=sc.world,plate=w.scene.children.find(o=>o.renderOrder===-10&&o.material?.uniforms?.map);
    const cvs=w.renderer.domElement;w.resize(1080,1920,1);
    // Render immediately before reading, so preserveDrawingBuffer remains off.
    const save=()=>{w.render(.5);return cvs.toDataURL('image/png').split(',')[1]};
    const scene=shots?save():null;
    const origFS=plate.material.fragmentShader;
    for(const o of w.scene.children)if(o!==plate)o.visible=false;
    const after=save();plate.material.fragmentShader=origFS.replace('paintApron(u, wave, texture2D(map, u + wave).rgb)','texture2D(map, u + wave).rgb');plate.material.needsUpdate=true;
    const before=save();plate.material.fragmentShader=origFS;
    const label=await new w.THREE.TextureLoader().loadAsync('/evidence/campaign046/sweeps-source-asphalt.png');
    label.colorSpace=w.THREE.SRGBColorSpace;label.anisotropy=8;
    plate.material.uniforms.map.value=label;plate.material.needsUpdate=true;
    const asphalt=save();return {before,after,scene,asphalt};
  },{shots});
  for(const [name,bytes] of Object.entries(data))if(bytes)await writeFile(join(out,name+'.png'),Buffer.from(bytes,'base64'));
  if(errors.length)throw Error(errors.join('\n'));
  console.log('Verified real shader compiles and renders at source resolution in '+br.version());
} finally{await br?.close();await srv.close()}
