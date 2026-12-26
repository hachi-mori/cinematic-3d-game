import {chromium} from 'playwright-core';
import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';
const out=path.resolve(fileURLToPath(new URL('../qa',import.meta.url)));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--no-first-run']});
const id=process.argv[2]||'gameperf';
const log={browser:browser.version(),time:new Date(),note:'game, sound enabled, performance.now before full render, settled after 0.6 s',errors:[],passes:[]};
try{
 for(const q of (process.env.TIERS||'3210').split('').map(Number)){
    const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1});
    page.on('pageerror',e=>log.errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')log.errors.push(m.text().slice(0,1222));});
    await page.addInitScript(q=>localStorage.setItem('afterfall_display_1',JSON.stringify({tier:q,volume:65,audio:true,stats:false})),q);
    let clock=Date.now();
    await page.goto('http://127.0.0.1:4186/',{waitUntil:'domcontentloaded',timeout:25000});
    await page.waitForFunction(()=>window.AF?.ready,null,{timeout:35000});
    let boot=Date.now()-clock;
    const hardware=await page.evaluate(()=>{
      const e=AF.engine,g=e.r.getContext(),ext=g.getExtension('EXT_disjoint_timer_query_webgl2');
      const a=g.getExtension('WEBGL_debug_renderer_info');
      window.metric={ext,queries:[],times:[],prior:0,calls:[],tris:[],cpu:[],record:true,trace:[],last:0};
      const render=e.render.bind(e),rec=window.metric;
      e.render=()=>{
         const t=performance.now();
         const p=AF.player;
         const active=AF.mode==='playing'&&rec.record&&p.time>=.6;
         let Q=active&&!!ext&&rec.times.length%4===0;
         if(Q){
           const item=g.createQuery();g.beginQuery(ext.TIME_ELAPSED_EXT,item);rec.queries.push(item);
         }
         render();
         if(Q)g.endQuery(ext.TIME_ELAPSED_EXT);
         if(!active)return;
         let end=performance.now();
         if(rec.prior)rec.times.push(t-rec.prior);
         rec.prior=t;rec.cpu.push(end-t);rec.calls.push(e.debug.calls);rec.tris.push(e.debug.tris);
         if(p.time-rec.last>.46){
           rec.trace.push({t:p.time,x:p.pos.x,z:p.pos.z,back:p.back,gap:p.pursuitDistance,n:e.director.list.length,h:e.director.flash});
           rec.last=p.time;
         }
      };
      return {gpu:a&&g.getParameter(a.UNMASKED_RENDERER_WEBGL),gl:g.getParameter(g.VERSION),hdr:e.hdr,timer:!!ext,size:[e.width,e.height],mirror:[e.reflect.width,e.reflect.height],...e.info};
    });
    await page.locator('#play').click();
    const until=t=>page.waitForFunction(t=>AF.player.time>=t||AF.mode!=='playing',t,{timeout:18400});
    await until(.36);await page.keyboard.down('w');
    await until(1.27);await page.keyboard.down('Shift');
    await until(+process.env.TURN||2.67);await page.keyboard.down('Space');
    await until(3.45);await page.keyboard.up('Space');
    await until(4.56);await page.keyboard.up('Shift');await page.keyboard.up('w');
    await until(5.36);await page.keyboard.down('ArrowUp');
    await until(5.67);await page.keyboard.up('ArrowUp');
    await until(6.19);await page.keyboard.down('ArrowDown');
    await until(6.55);await page.keyboard.up('ArrowDown');
    await until(8.81);await page.keyboard.down('a');await page.keyboard.down('Shift');
    await until(9.64);await page.keyboard.up('a');await page.keyboard.up('Shift');
    await until(10.65);
    const state=await page.evaluate(()=>{
      metric.record=false;
      const a=AF,p=a.player;
      return {gameTime:p.time,walked:p.dist,gap:p.pursuitDistance,mode:a.mode,sound:a.sound.ctx?.state,locked:!!document.pointerLockElement,rendererInfo:a.engine.r.info.memory};
    });
    await page.waitForTimeout(290);
    const sampled=await page.evaluate(()=>{
      const {ext,queries,times,cpu,calls,tris,trace}=metric,gl=AF.engine.r.getContext(),gpu=[];
      if(ext){
        const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT);
        for(let q of queries){
          if(!disjoint&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6);
          gl.deleteQuery(q);
        }
      }
      const f=v=>Math.round(v*100)/100,mean=a=>a.reduce((t,u)=>t+u,0)/Math.max(1,a.length);
      const p=(a,t)=>f(a.slice().sort((x,y)=>x-y)[Math.floor(a.length*t)]||0);
      const out={frames:times.length,fps:f(1000/mean(times)),p50ms:p(times,.5),p95ms:p(times,.95),p99ms:p(times,.99),worst:f(Math.max(...times)),hitches:times.filter(x=>x>40).length,gpuSamples:gpu.length,gpu50:p(gpu,.5),gpu95:p(gpu,.95),cpu50:p(cpu,.5),draws:Math.round(mean(calls)),tris:Math.round(mean(tris))};
      return {out,trace,frameMs:times.map(f),gpuMs:gpu.map(f)};
    });
    console.log(JSON.stringify({q,boot,hw:hardware.size,state,...sampled.out}));
    log.passes.push({q,boot,hardware,state,...sampled});await page.close();
    fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(log,null,2));
 }
}finally{console.log('errors',log.errors);await browser.close()}
