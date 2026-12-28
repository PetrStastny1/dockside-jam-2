/** Capture the native frame of the ACTUAL background pass in each specified checkout.
 * No shader rewriting, substituted textures or synthetic camera. Usage:
 * QA_CHROME=/path/to/chrome node tests/campaign047/plate-native.mjs /tmp/frames 045=/.../base045/postcard 047=/.../candidate/postcard */
import {createServer} from 'vite';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir, writeFile, realpath} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const [output,...editions]=process.argv.slice(2),times=[.5,2.25,8.5]; if(!editions.length)throw Error('Need output and label=checkout paths');
const out=resolve(output);await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.QA_CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
try {
 for(const spec of editions){
  let [label,...parts]=spec.split('='),root=resolve(parts.join('='));if(!/^\w+$/.test(label))throw Error('invalid label');
  const srv=await createServer({root,configFile:false,base:'/',cacheDir:'/tmp/dj047-pixel-vite-'+label,server:{fs:{allow:[root,await realpath(join(root,'node_modules'))]},host:'127.0.0.1',port:0,watch:null,hmr:false}});
  await srv.listen();const base='http://127.0.0.1:'+srv.httpServer.address().port;
  const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  try {const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
   await page.route(base+'/pixel-probe',r=>r.fulfill({contentType:'text/html',body:'<meta charset=utf-8><title>Pixel audit</title><link rel="icon" href="data:,"><style>*{margin:0}canvas{width:1080px;height:1920px}</style><canvas></canvas>'}));
   await page.goto(base+'/pixel-probe');await page.evaluate(async()=>{
    const w=await(await import('/three-world.mjs')).createWorld(document.querySelector('canvas'));const b=w.scene.children.find(c=>c.renderOrder===-10&&c.material?.uniforms?.map);
    if(!b||b.material.uniforms.map.value.image.width!==1080)throw Error('Did not find native plate');
    for(const o of w.scene.children)if(o!==b)o.visible=false;
    w.resize(1080,1920,1);window.auditWorld=w;
   });
   for(const t of times){const result=await page.evaluate(t=>{const w=window.auditWorld;w.render(t);const c=w.renderer.domElement;return c.toDataURL('image/png').split(',')[1]},t);
    await writeFile(join(out,label+'-'+t+'.png'),Buffer.from(result,'base64'));
   }
   const marking=await page.evaluate(()=>{const o=window.auditWorld.scene.children.find(c=>c.renderOrder===1&&c.material?.map?.image?.width===1800);
    if(!o)throw Error('Missing ground-markings canvas');const c=o.material.map.image;
    return c.toDataURL('image/png').split(',')[1]});
   await writeFile(join(out,label+'-markings.sha256'),createHash('sha256').update(Buffer.from(marking,'base64')).digest('hex')+'\n');
   if(errors.length)throw Error(errors.join('\n'));console.log(label,browser.version(),times);
  } finally {await page.close();await srv.close()}
 }
}finally{await browser.close()}
