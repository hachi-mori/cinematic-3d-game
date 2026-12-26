import {chromium} from 'playwright-core';
import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';
const out=path.resolve(fileURLToPath(new URL('../qa',import.meta.url)));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--no-first-run']});
const id=process.argv[2]||'longrun';
const log={browser:browser.version(),time:new Date(),errors:[],samples:[],passes:[]};
const seconds=+(process.env.DURATION||46);
try{
 const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1});
 page.on('pageerror',e=>log.errors.push(e.stack));
 page.on('console',m=>{if(m.type()==='error')log.errors.push(m.text().slice(0,900));});
 await page.addInitScript(()=>localStorage.setItem('afterfall_display_1',JSON.stringify({tier:3,audio:true,volume:65,stats:false})));
 await page.goto('http://127.0.0.1:4186/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.AF?.ready,null,{timeout:38000});
 let start=await page.evaluate(()=>{
   const g=AF.engine,gl=g.r.getContext(),a=gl.getExtension('WEBGL_debug_renderer_info');
   const stats=window.lap={data:[],prev:0,total:0,hits:0};
   const render=g.render.bind(g);
   const hit=g.director.hit;
   g.director.hit=(...args)=>{stats.hits++;return hit(...args)};
   g.render=()=>{
     if(AF.mode==='playing'&&AF.player.time>.35){
       const now=performance.now();
       if(stats.prev){
         stats.data.push(now-stats.prev);stats.total+=(now-stats.prev)*.001;
       }
       stats.prev=now;
     }else stats.prev=0;
     render();
   };
   return {gpu:a&&gl.getParameter(a.UNMASKED_RENDERER_WEBGL),size:[g.width,g.height]};
 });
 log.hardware=start;
 let pressed=new Set(),leg=0,route=0,lastT=0,track=0,prev=null,stuck=0;
 const get=()=>page.evaluate(()=>{
   const a=AF,p=a.player,g=a.engine,d=g.director;
   return {m:a.mode,t:p.time,x:p.pos.x,z:p.pos.z,walk:p.dist,y:p.yaw,back:p.back,gap:p.pursuitDistance,hz:d.hazardDistance,eta:d.hazardTime,hu:d.alarm&&[d.alarm.x,d.alarm.z],n:d.list.length,hit:lap.hits,total:lap.total,s:a.sound.ctx?.state,reason:document.getElementById('reason').textContent};
 });
 const push=async keys=>{
   const a=new Set(keys);
   for(let k of pressed)if(!a.has(k))await page.keyboard.up(k);
   for(let k of a)if(!pressed.has(k))await page.keyboard.down(k);
   pressed=a;
 };
 const next=async()=>{
   await push([]);
   const r=await get();log.passes.push(r);
   if(r.total>=seconds)return false;
   route++;leg=0;lastT=0;prev=null;stuck=0;track=0;
   await page.click('#again');return true;
 };
 const along=[ [0,-37.7], [13.176,-37.7], [13.176,-72], [72,-72], [72,72], [0,72], [0,0] ];
 const across=[ [37.6,0], [37.6,-5.66], [72,-5.66], [72,72],[0,72],[0,-72],[72,-72] ];
 const runStart=Date.now();
 await page.click('#play');
 while(Date.now()-runStart<(seconds+46)*1000){
   const p=await get();
   if(p.total>=seconds){log.passes.push(p);break;}
   if(p.m==='defeat'){if(!await next())break;continue;}
   if(p.m!=='playing')throw Error('Unexpected '+p.m);
   const delta=p.t-lastT;lastT=p.t;
   if(prev&&Math.hypot(p.x-prev.x,p.z-prev.z)<delta*.395)stuck+=delta;else stuck=0;
   if(p.t>track){log.samples.push({leg,route,...p});track+=1;}
   const points=route%2?across:along;
   const [tx,tz]=points[leg];
   let dx=tx-p.x,dz=tz-p.z,aim=Math.hypot(dx,dz);
   const list=['Shift'];
   // Walk to a crossing, watch the impact, keep clear of the police car,
   // then follow the opposite avenue through the clock passage.
   const watch=leg===0&&aim<1.29&&p.t<(route%2?7.16:8.33);
   const blocked=p.hz<.28&&p.eta<1.39&&p.hu;
   if(!watch&&aim<1.27){leg=(leg+1)%points.length;stuck=0;}
   else if(!watch){
     if(blocked){
       const vx=p.x-p.hu[0],vz=p.z-p.hu[1];
       if(Math.abs(vx)>Math.abs(vz))dx=vx>0?12:-12;else dz=vz>0?12:-12;
     }
     if(stuck>.6){
        if(Math.abs(dx)>Math.abs(dz))dz=(p.z<tz?1:-1)*Math.max(13,Math.abs(dx));else dx=(p.x<tx?1:-1)*Math.max(13,Math.abs(dz));
     }
     const limit=Math.max(.49,Math.min(2.67,aim*.063));
     if(Math.abs(dx)>limit)list.push(dx<0?'a':'d');
     if(Math.abs(dz)>limit)list.push(dz<0?'w':'s');
     if((dz>3&&Math.abs(dz)>Math.abs(dx))||p.t>2.4&&p.t<3.17||p.t>16&&p.t<17.52)list.push('Space');
   }
   await push(list);
   prev=p;await page.waitForTimeout(87);
 }
 await push([]);
 const result=await page.evaluate(()=>{
    const t=lap.data.slice().sort((a,b)=>a-b);
    const r=x=>+x.toFixed(2),p=x=>r(t[Math.floor(x*t.length)]);
    return {frames:t.length,seconds:r(lap.total),mean:r(t.length/lap.total),p50:p(.5),p95:p(.95),p99:p(.99),worst:p(.99999),over40:t.filter(x=>x>40).length,impacts:lap.hits};
 });
 log.result=result;console.log(result,log.passes.map(p=>[+p.t.toFixed(2),p.m,p.reason,Math.floor(p.walk)]));
 console.log(log.samples.filter((s,i)=>i%5===0).map(s=>[s.leg,s.x.toFixed(1),s.z.toFixed(1),s.gap.toFixed(1)]));
}finally{
 fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(log,null,2));console.log('Errors',log.errors);await browser.close();
}
