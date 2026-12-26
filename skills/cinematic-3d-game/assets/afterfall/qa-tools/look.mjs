import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
const dir=path.resolve(fileURLToPath(new URL('../qa',import.meta.url)));
const w=+(process.env.W??1440),h=+(process.env.H??810),quality=+(process.env.Q??3);
const profile=process.env.PAGE??'__proof.html';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--no-first-run']});
const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
const errors=[];let cc=0;
page.on('pageerror',e=>{console.error('ERROR',e.message,e.stack);errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));if(cc++<12)console.log(m.type(),m.text().slice(0,3100));});
page.on('requestfailed',r=>console.log('failed',r.url(),r.failure()?.errorText));
try{
 let t=Date.now();
 await page.goto('http://127.0.0.1:4186/'+profile+'?q='+quality,{waitUntil:'domcontentloaded',timeout:18000});
 await page.waitForFunction(()=>window.done||window.AF?.ready,null,{timeout:36000});
 console.log('Time to boot',Date.now()-t,await page.evaluate(()=>{let c=document.querySelector('canvas'),g=c.getContext('webgl2'),ext=g.getExtension('WEBGL_debug_renderer_info');return [c.width,c.height,ext&&g.getParameter(ext.UNMASKED_RENDERER_WEBGL)]}));
 const shots={
    intro:[0,1.587,.14,0,.231],low:[.61,1.122,-.338,-.024,.136],street:[.21,1.65,-2.7,.03,.041],lane:[-4.614,1.65,-7,.172,.147],
    taxi:[-6.71,1.65,-9.443,.617,-.019],theater:[-9,1.65,-13,.916,.547],shop:[11.94,1.65,-26,-1.13,.114],
    up:[2.53,1.65,-35.46,.173,.847],wet:[-.783,1.65,-1.73,.115,-.473],monster:[-.159,1.65,22.7,Math.PI,.157],
    west:[31.9,1.65,-.281,1.45,.169],east:[38.5,1.65,1.213,-1.456,.129],second:[72.9,1.65,1.35,.09,.31],
    sub:[13.623,1.69,22.1,-3.287,-.27],away:[3,1.65,40,Math.PI,.211],end:[-.51,1.65,-96,-.74,.154],
    hotel:[66,1.65,-8,.67,.33],reverse:[67,1.65,-62,Math.PI+.04,.17],down:[65,1.65,-32,-1.341,-.334],park:[-2,1.65,-31,-.59,.097],
    skyline:[0,1.65,-4,-.04,1.311],look:[.21,1.65,-33,3.11,.211]
 };
 if(process.env.EXTRA)Object.assign(shots,JSON.parse(process.env.EXTRA));
 const list=process.argv.slice(2);
 for(let name of list.length?list:['intro']){
   if(name!=='app'){
     const res=await page.evaluate(async ([args,program])=>{
      let g=window.game||window.AF.engine;
      if(program)Function('g',program)(g);
      g.pose(...args);for(let i=0;i<10;i++)g.render();
      return [g.debug,g.camera.position.toArray()];
     },[shots[name],process.env.EDIT||'']);
     console.log(name,JSON.stringify(res));
   }
   if(name==='app')await page.waitForTimeout(500);
   const filename=path.join(dir,(process.env.PREFIX||'')+name);
   const data=await page.screenshot({type:'png',timeout:15000});
   if(process.env.PNG)fs.writeFileSync(filename+'.png',data);
   await sharp(data).resize({width:Math.min(w,+(process.env.LIMIT??1600))}).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toFile(filename+'.jpg');
 }
 if(process.env.RUN)console.log(JSON.stringify(await page.evaluate(process.env.RUN)));
 if(errors.length)process.exitCode=1;
} catch(e){console.error(e.message);process.exitCode=1;}finally{await browser.close()}
