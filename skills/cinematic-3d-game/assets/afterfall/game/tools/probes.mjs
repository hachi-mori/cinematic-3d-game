import {chromium} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
const dist=path.resolve(fileURLToPath(new URL('../dist/assets/',import.meta.url))),out=path.resolve(fileURLToPath(new URL('../../bake/',import.meta.url)));
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const page=await browser.newPage({viewport:{width:768,height:432}});
 page.on('pageerror',m=>console.log('error',m.message));page.on('console',m=>{if(m.type()==='error')console.log('error',m.text().slice(0,1250))});
 await page.goto('http://127.0.0.1:4186/__proof.html?q=3');await page.waitForFunction(()=>window.done);
 const W=672,H=336,positions=[];
 for(let i=0;i<2;i++)for(let j=-6;j<=6;j++)positions.push([i*72,j*18]);
 for(let i=-1;i<=1;i++)for(let j of [-2,-1,1,2,3,5,6])positions.push([j*18,i*72]);
 positions.push([-6.3,-19.771]);
 await page.evaluate(async([W,H])=>{
   let T=await import('./vendor/three.module.js'),g=window.game,r=g.r,scene=g.scene;
   g.u.uCoreColor.value.set(0,0,0);g.u.uOtherColor.value.set(0,0,0);
   g.u.uOtherBounds.value.w=g.u.uCoreBounds.value.w=0;
   for(let a of ['uRadiance','uEmitter','uHazards','uCore'])g.u[a].value.forEach(v=>v.set(0,0,0,0));
   g.u.uGel.value.set(800,800,800);
   g.u.uTier.value=0;
   if(g.u.uUseProbes)g.u.uUseProbes.value=0;
   for(let m of g.meshes)m.visible=!m.name.startsWith('vehicle')&&!m.name.startsWith('lod')&&!m.name.startsWith('litter');
   for(let b of g.director.list)b.dispose();g.gel.root.visible=false;
   const cube=new T.WebGLCubeRenderTarget(288,{type:T.HalfFloatType,generateMipmaps:false});
   const camera=new T.CubeCamera(.09,480,cube);camera.layers.enable(1);
   const off=new T.WebGLRenderTarget(W,H,{depthBuffer:false});
   const copy=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{radiance:{value:cube.texture}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform samplerCube radiance;varying vec2 v;void main(){float theta=(v.x-.5)*6.2831853;float phi=(.5-v.y)*3.14159265;vec3 d=vec3(cos(theta)*cos(phi),sin(phi),sin(theta)*cos(phi));vec3 c=textureCube(radiance,d).rgb;gl_FragColor=vec4(sqrt(max(c,vec3(0.))*.225),1.);}'
   }));copy.frustumCulled=false;
   const cam=new T.OrthographicCamera(-1,1,1,-1,.1,10);
   const empty=new T.WebGLRenderTarget(16,16);r.setRenderTarget(empty);r.clear();
   g.u.uMirrorTex.value=empty.texture;
   const data=new Uint8Array(W*H*4);
   window.probe=(x,z)=>{
    camera.position.set(x,2.321,z);
    camera.update(r,scene);
    r.setRenderTarget(off);r.render(copy,cam);
    r.readRenderTargetPixels(off,0,0,W,H,data);
    let a='';for(let i=0;i<data.length;i+=16384)a+=String.fromCharCode(...data.subarray(i,i+16384));
    return btoa(a);
   };
 },[W,H]);
 const tiles=[];
 for(const [i,[x,z]] of positions.entries()){
   const rgba=Buffer.from(await page.evaluate(([x,z])=>window.probe(x,z),[x,z]),'base64');
   const raw={width:W,height:H,channels:4};
   const input=await sharp(rgba,{raw}).removeAlpha().png().toBuffer();
   tiles.push({input,top:Math.floor(i/8)*H,left:i%8*W});
   if(i===47||i===5||i===6){
      fs.writeFileSync(path.join(out,'probe'+i+'.png'),input);
      if(i===5)await sharp(input).linear(1.877).webp({quality:94}).toFile(path.join(dist,'env.webp'));
   }
   if(i%12===0)console.log('Probe',i);
 }
 const atlas=await sharp({create:{width:W*8,height:H*6,channels:3,background:'#02080e'}}).composite(tiles).webp({quality:88,effort:5,smartSubsample:true}).toFile(path.join(dist,'probes.webp'));
 console.log(atlas);
}finally{await browser.close();}
