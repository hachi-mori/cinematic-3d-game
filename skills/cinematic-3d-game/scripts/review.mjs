// Local browser review. Run from a tooling directory that supplies Playwright.
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
const [url,out,planFile]=process.argv.slice(2);
const usage='node review.mjs http://127.0.0.1:4186/ <new-output-folder> [plan.json]';
if(url==='--help'){console.log(usage);process.exit(0);}
if(!url||!out)throw Error(usage);
const local=new URL(url);
if(local.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(local.hostname)||local.username||local.password)throw Error(usage);
const plan=planFile?JSON.parse((await readFile(planFile,'utf8')).replace(/^\uFEFF/,'')):{};
const {width=1440,height=810,steps=[{wait:1200,shot:'view',sample:1200}],channel}=plan;
const req=createRequire(path.resolve('package.json'));
let chromium,channelDefault;
for(const pkg of ['playwright','playwright-core']){
  try{chromium=req(pkg).chromium;channelDefault=pkg==='playwright'?'':'chrome';break;}catch{}
}
if(!chromium)throw Error('Run from the folder with playwright or playwright-core. '+usage);
const channels=channel!=null?[channel]:[...new Set([channelDefault,'chrome','msedge',''])];
let browser,reason;
for(const choice of channels){
  try{
    browser=await chromium.launch({headless:true,channel:choice||undefined,args:['--enable-gpu','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
    break;
  }catch(e){reason=e;}
}
if(!browser)throw reason;
const errors=[],shots=[],measurements=[];
const report={viewport:{width,height},errors,shots,measurements};
try{
  await mkdir(path.dirname(path.resolve(out)),{recursive:true});
  await mkdir(path.resolve(out));
  const save=()=>writeFile(path.join(out,'review.json'),JSON.stringify(report,null,2));
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    page.setDefaultTimeout(30000);
    const error=x=>{if(errors.length<16)errors.push(x.slice(0,1500))};
    page.on('pageerror',e=>error(e.message));
    page.on('console',m=>{if(m.type()==='error')error(m.text())});
    page.on('response',r=>{if(r.status()>=400)error(r.status()+' '+new URL(r.url()).pathname)});
    page.on('requestfailed',r=>error((r.failure()?.errorText||'Request failed')+' '+new URL(r.url()).pathname));
    await page.goto(local.href,{waitUntil:'domcontentloaded'});
    if(plan.ready)await page.locator(plan.ready).first().waitFor({state:'visible'});
    const selector=plan.canvas||'canvas';
    for(const [index,step] of steps.entries()){
      if(step.click)await page.locator(step.click).first().click();
      if(step.tap)await page.keyboard.press(step.tap);
      if(step.drag){
        const [x,y,x2,y2]=step.drag;
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(x2,y2,{steps:16});await page.mouse.up();
      }
      const keys=step.keys||[];
      for(const k of keys)await page.keyboard.down(k);
      try{
        if(step.wait)await page.waitForTimeout(step.wait);
        if(step.sample){
          const sample=await page.evaluate(async({selector,ms})=>{
            const canvas=document.querySelector(selector);
            const t=[],counts=[];
            await new Promise((done,reject)=>{
              const timer=setTimeout(()=>reject(Error('No animation frames during sample')),ms+10000);
              const frame=now=>{
                t.push(now);counts.push(canvas?.__filmDraws);
                if(t.length<2||now-t[0]<ms)requestAnimationFrame(frame);
                else{clearTimeout(timer);done();}
              };
              requestAnimationFrame(frame);
            });
            const d=t.slice(1).map((x,i)=>x-t[i]).sort((a,b)=>a-b);
            const duration=t.at(-1)-t[0],draws=counts.at(-1)-counts[0];
            const round=x=>Math.round(x*100)/100;
            return {ms:round(duration),rafHz:round(d.length*1000/duration),rafP95Ms:round(d[Math.ceil(.95*d.length)-1]),rafWorstMs:round(d.at(-1)),
              filmDrawsPerSec:Number.isFinite(draws)&&draws>=0?round(draws*1000/duration):null};
          },{selector,ms:step.sample});
          measurements.push({step:index+1,...sample});
        }
        if(step.shot){
          if(!/^[\p{L}\p{N}_-]+$/u.test(step.shot))throw Error('Use a simple shot name');
          const name=String(index+1).padStart(2,'0')+'-'+step.shot+'.png';
          await page.screenshot({path:path.join(out,name),timeout:20000});
          const info=await page.evaluate(selector=>{
            const canvas=document.querySelector(selector);
            if(!canvas)return null;
            const gl=canvas.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
            return {width:canvas.width,height:canvas.height,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
          },selector);
          shots.push({name,canvas:info});
        }
      }finally{
        for(const k of keys.reverse())await page.keyboard.up(k);
      }
    }
    if(errors.length)process.exitCode=1;
  }catch(e){errors.push(e.message.slice(0,1500));throw e;}
  finally{await save();console.log(JSON.stringify(report,null,2));}
}finally{await browser.close();}
