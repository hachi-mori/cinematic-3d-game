import {Engine,tiers} from './renderer.js';
import {Walker} from './walk.js';
import {Sound} from './sound.js';
import {clamp,PI} from './mesh.js';

const el=id=>document.getElementById(id);
const body=document.body,scene=el('scene');
const touch=matchMedia('(pointer:coarse)').matches;
const lowMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const hasFull=!!document.documentElement.requestFullscreen&&document.fullscreenEnabled;
const settings={tier:touch?0:2,volume:65,audio:true,sens:100,motion:lowMotion?0:80,stats:false};
try{let data=JSON.parse(localStorage.getItem('afterfall_display_1'));if(data&&typeof data==='object')for(let key in settings)if(typeof data[key]===typeof settings[key])settings[key]=data[key];}catch{}
settings.tier=clamp(Math.floor(settings.tier),0,3);
const save=()=>{try{localStorage.setItem('afterfall_display_1',JSON.stringify(settings));}catch{}};
const sound=new Sound();sound.volume=settings.volume/100;sound.enabled=settings.audio;
let engine,player,ready=false,mode='loading',before='title';
let drift=0,frameAt=0,lastDraw=0,lookPointer=-1,drag=false,lookX=0,lookY=0,stickId=-1;
let lastSample=0,frames=0,lockRequested=false,fallback=false;
let prevHint='',photograph=null,pausedAt=0;
function drawPhoto(samples=1){
 if(!photograph)return;
 const {x,y,z,yaw,pitch,fov}=photograph;
 engine.pose(x,y,z,yaw,pitch,0,fov);
 for(let i=0;i<samples;i++)engine.render();
}
function zoomPhoto(step){
 if(mode!=='photo')return;
 photograph.fov=clamp(photograph.fov+step,28,84);drawPhoto(2);
}
scene.addEventListener('wheel',e=>{
 if(mode==='photo'){e.preventDefault();zoomPhoto(Math.sign(e.deltaY)*3);}
},{passive:false});
function showError(text){
  ready=false;body.dataset.state='error';el('errMsg').textContent=text;el('error').hidden=false;
}
el('refresh').onclick=()=>location.reload();
function sizes(){
 if(!engine)return;
 engine.resize();el('res').textContent=engine.width+' × '+engine.height;
 for(const [i,node] of [...el('tiers').children].entries())node.setAttribute('aria-pressed',String(i===settings.tier));
 if(ready)engine.render();
}
window.addEventListener('resize',sizes);
function setIcon(button,id,text){
 const t=el(button);
 t.setAttribute('aria-label',text);t.title=text;
 t.querySelector('use').setAttribute('href','#'+id);
}
function volumeUI(){
 const on=settings.audio&&settings.volume>0;
 setIcon('audioBtn',on?'audio':'mute',on?'音を消す':'音を出す');
 el('volume').value=on?settings.volume:0;el('volVal').value=on?settings.volume:0;
}
function initControls(){
 if(!hasFull)el('fullBtn').hidden=true;
 volumeUI();
 tiers.forEach((t,i)=>{
    let btn=document.createElement('button');btn.textContent=t.name;btn.type='button';
    btn.onclick=()=>{settings.tier=i;engine.tier=i;sizes();save();};
    el('tiers').appendChild(btn);
 });
 el('stats').checked=settings.stats;
 el('stats').onchange=()=>{settings.stats=el('stats').checked;el('fps').hidden=!settings.stats||mode!=='playing';save();};
 el('fps').hidden=!settings.stats;
 for(let k of ['sens','motion']){
   el(k).value=settings[k];el(k+'Val').textContent=settings[k];
   el(k).oninput=()=>{settings[k]=+el(k).value;el(k+'Val').textContent=el(k).value;save();};
 }
 el('volume').oninput=()=>{
    settings.volume=+el('volume').value;settings.audio=settings.volume>0;
    sound.setVolume(settings.volume/100);sound.toggle(settings.audio);
    volumeUI();save();
 };
 el('audioBtn').onclick=()=>{
    if(settings.volume<1){settings.volume=55;sound.setVolume(.55);settings.audio=false;}
    settings.audio=!settings.audio;sound.toggle(settings.audio);volumeUI();save();
 };
 el('fullBtn').onclick=full;
 document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;setIcon('fullBtn',on?'small':'full',on?'全画面を終了':'全画面');sizes();});
 el('play').onclick=()=>run(true);el('again').onclick=()=>run(true);el('resume').onclick=()=>run(false);
 el('configBtn').onclick=el('personalize').onclick=()=>{before=mode;change('settings');};
 el('closeBtn').onclick=el('save').onclick=()=>change(before);
 el('pauseBtn').onclick=el('endPhoto').onclick=()=>change('pause');
 el('home').onclick=el('leave').onclick=home;
 el('cameraBtn').onclick=()=>change('photo');
 el('capture').onclick=capture;
}
async function full(){
   if(!hasFull)return;
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}
}
function home(){
 player.reset();engine.director.reset();engine.time=0;engine.post.uniforms.uEdge.value=0;drift=0;
 change('title');titleView(0);engine.render();
}
function change(next){
 mode=next;lastSample=0;frames=0;body.dataset.state=mode;
 if(next==='pause')pausedAt=performance.now();
 body.classList.remove('noUI');
 document.activeElement?.blur?.();
 if(next!=='playing'){
    player?.release();drag=false;lookPointer=-1;stickId=-1;
    el('joystick').firstElementChild.style.transform='';el('sprint').classList.remove('active');
    if(document.pointerLockElement===scene)document.exitPointerLock();
 }
 if(next==='photo'){
   engine.post.uniforms.uEdge.value=0;
   const c=engine.camera;
   photograph={x:c.position.x,y:c.position.y,z:c.position.z,yaw:c.rotation.y,pitch:c.rotation.x,fov:c.fov};
   drawPhoto(3);
 }
 sound.menu(next!=='playing',next==='defeat'?1.36:0);
 el('fps').hidden=!settings.stats||next!=='playing';
 if(next==='title'||next==='playing')frameAt=performance.now();
 if(next==='settings')sizes();
 if(next==='pause'||next==='defeat')el('warning').textContent='';
}
function failed(reason){
 if(mode!=='playing')return;
 sound.lose();change('defeat');
 el('reason').textContent=reason==='gel'?'怪物に飲み込まれた':'結晶の下敷きになった';
 el('record').textContent=Math.floor(player.dist)+' m　／　'+Math.floor(player.time/60)+'分'+String(Math.floor(player.time%60)).padStart(2,'0')+'秒';
}
function pointer(){
 if(touch||document.pointerLockElement===scene||mode!=='playing')return;
 if(!scene.requestPointerLock){fallback=true;return;}
 try{
   lockRequested=true;
   const lock=scene.requestPointerLock();
   if(lock?.catch)lock.catch(()=>{fallback=true;lockRequested=false;});
 }catch{lockRequested=false;fallback=true;}
}
function run(reset){
 if(!ready)return;
 if(reset){
   player.reset();engine.director.reset();engine.time=0;engine.post.uniforms.uEdge.value=0;
   prevHint='';el('reason').textContent='';el('warning').textContent='';
 }
 change('playing');sound.start();scene.focus({preventScroll:true});pointer();
}
function capture(){
 if(!ready||mode!=='photo')return;
 drawPhoto(engine.temporal.used?8:1);
 scene.toBlob(blob=>{
   if(!blob)return;
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.download='AFTERFALL-'+new Date().toISOString().replace(/[-:TZ.]/g,'').slice(0,14)+'.png';
   a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
 },'image/png');
}
function clearInput(){
 if(mode==='playing')change('pause');
 else player?.release();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();frameAt=performance.now();});
window.addEventListener('blur',clearInput);
document.addEventListener('pointerlockchange',()=>{
 body.classList.toggle('locked',document.pointerLockElement===scene);
 if(document.pointerLockElement===scene){fallback=false;lockRequested=false;if(mode!=='playing')document.exitPointerLock();}
 else if(mode==='playing'&&!lockRequested)change('pause');
});
document.addEventListener('pointerlockerror',()=>{fallback=true;lockRequested=false;});
window.addEventListener('keydown',event=>{
 if(!ready||event.ctrlKey||event.metaKey||event.altKey)return;
 const k=event.code;
 if(k==='Escape'){
    if(event.repeat)return;
    if(mode==='settings')change(before);
    else if(mode==='photo'||mode==='playing')change('pause');
    else if(mode==='pause'&&!document.pointerLockElement&&performance.now()-pausedAt>255)run(false);
    return;
 }
 if(mode==='settings')return;
 if(event.target instanceof HTMLButtonElement&&(k==='Enter'||k==='Space'))return;
 if(k==='Enter'&&!event.repeat){
    if(mode==='title'||mode==='defeat')run(true);else if(mode==='pause')run(false);
    return;
 }
 if(k==='KeyP'&&!event.repeat){
   if(mode==='playing'||mode==='pause')change('photo');else if(mode==='photo')run(false);
   return;
 }
 if(mode==='photo'&&k==='KeyH'){body.classList.toggle('noUI');return;}
 if(mode==='photo'&&(k==='Equal'||k==='Minus')){zoomPhoto(k==='Equal'?-3:3);return;}
 if(k==='KeyF'&&!event.repeat){full();return;}
 if(k==='KeyM'&&!event.repeat){el('audioBtn').click();return;}
 if(mode!=='playing')return;
 if(['Space','ArrowRight','ArrowUp','ArrowDown','ArrowLeft','ShiftLeft','ShiftRight'].includes(k))event.preventDefault();
 player.keys.add(k);
});
window.addEventListener('keyup',e=>player?.keys.delete(e.code));
document.addEventListener('mousemove',e=>{
 if(mode==='playing'&&document.pointerLockElement===scene)player.look(e.movementX,e.movementY,settings.sens/100);
});
scene.oncontextmenu=e=>e.preventDefault();
function movePad(e){
 let btn=el('joystick'),box=btn.getBoundingClientRect(),dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2;
 let mag=Math.max(41,Math.hypot(dx,dy));
 player.pad.x=dx/mag;player.pad.y=dy/mag;
 btn.firstElementChild.style.transform='translate('+player.pad.x*37+'px,'+player.pad.y*37+'px)';
}
const js=el('joystick');
js.onpointerdown=e=>{
 if(mode!=='playing'||stickId!==-1)return;
 e.preventDefault();stickId=e.pointerId;js.setPointerCapture(e.pointerId);movePad(e);
};
js.onpointermove=e=>{if(stickId===e.pointerId)movePad(e);};
js.onpointercancel=js.onpointerup=js.onlostpointercapture=e=>{
 if(e.pointerId!==stickId)return;stickId=-1;js.firstElementChild.style.transform='';player.pad.x=player.pad.y=0;
};
el('sprint').onpointerdown=e=>{e.preventDefault();player.pad.sprint=!player.pad.sprint;el('sprint').classList.toggle('active',player.pad.sprint);};
el('lookback').onpointerdown=e=>{e.preventDefault();el('lookback').setPointerCapture(e.pointerId);player.pad.back=true;};
el('lookback').onpointercancel=el('lookback').onpointerup=el('lookback').onlostpointercapture=()=>{player.pad.back=false;};
scene.onpointerdown=e=>{
  if(!ready||(mode!=='playing'&&mode!=='photo')||lookPointer!==-1||document.pointerLockElement===scene)return;
  lookPointer=e.pointerId;drag=true;lookX=e.clientX;lookY=e.clientY;
  scene.setPointerCapture(e.pointerId);
  if(!touch&&!fallback&&mode==='playing')pointer();
};
scene.onpointermove=e=>{
 if(!drag||lookPointer!==e.pointerId||document.pointerLockElement===scene)return;
 let speed=(e.pointerType==='touch'?2.183:1.319)*settings.sens/100;
 const dx=e.clientX-lookX,dy=e.clientY-lookY;
 lookX=e.clientX;lookY=e.clientY;
 if(mode==='photo'){
    const s=speed*photograph.fov/65;
    photograph.yaw-=dx*.00208*s;
    photograph.pitch=clamp(photograph.pitch-dy*.00204*s,-1.46,1.537);
    drawPhoto();
 }else player.look(dx,dy,speed);
};
scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{if(e.pointerId===lookPointer){drag=false;lookPointer=-1;}};
function titleView(dt){
  drift+=dt;engine.time+=dt;
  let shift=lowMotion?0:Math.sin(drift*.169);
  let portrait=innerWidth/innerHeight<.92;
  engine.pose(.423+shift*.312,1.415,1.376,.026+shift*.012,portrait?.183:.212+shift*.006,0,portrait?78:65);
  engine.stride=.12;
  const h=engine.director.list[0];
  h.start=22.472+shift*.391;h.evaluate();
}
function guidance(){
   const dir=engine.director;
   const distance=player.pursuitDistance,sec=player.time;
   let message='';
   if(fallback&&sec<5.6&&!touch)message='ドラッグで視点を動かせます';
   else if(sec<4.6)message=touch?'光る路面を避けて、背後の怪物から逃げよう':'路面の光を避けて進もう。背後に怪物が迫っている。';
   if(message!==prevHint){
      el('hint').textContent=prevHint=message;
   }
   let warn=dir.hazardTime<3.16&&dir.hazardDistance<.38?'落下地点から離れろ':distance<8.7?'怪物が迫っている':'';
   if(el('warning').textContent!==warn)el('warning').textContent=warn;
   engine.post.uniforms.uEdge.value=clamp((12.-distance)/7)*.49+
       (dir.hazardDistance<.32&&dir.hazardTime<2.94?.26+.18*Math.sin(engine.time*16.):0);
}
function tick(now){
 if(!ready)return;
 requestAnimationFrame(tick);
 if(document.hidden||!['title','playing'].includes(mode))return;
 if(mode==='title'&&now-lastDraw<(lowMotion?166:49))return;
 const dt=clamp((now-frameAt)/1000,0,.081);
 lastDraw=frameAt=now;
 if(mode==='title')titleView(dt);
 else{
   engine.time+=dt;
   engine.director.tick(dt,player);
   if(!player.dead)player.tick(dt,settings.motion/100);
   if(!player.dead){sound.update(player,engine.director);guidance();}
 }
 engine.flashScale=.36+.64*(settings.motion/100);engine.render();
 frames++;
 if(!lastSample)lastSample=now;
 if(now-lastSample>=612){
    const r=Math.round(frames*1000/(now-lastSample));
    el('fps').value=r+' FPS   '+engine.width+' × '+engine.height;
    lastSample=now;frames=0;
 }
}
async function boot(){
  initControls();
  scene.addEventListener('webglcontextlost',event=>{event.preventDefault();showError('グラフィックの描画が中断されました。再読み込みで再開できます。');});
  engine=new Engine(scene,settings.tier);
  await engine.init(n=>{
    el('bar').style.width=Math.round(100*n)+'%';
    el('loadingText').textContent=n<.57?'夜の街を読み込み中':n<.8?'街路と照明を準備中':'反射と陰影を描画中';
  },(b,w)=>{
    player.trauma=Math.max(player.trauma,w*w*.95);sound.strike(b,w,player);
    if(touch&&settings.motion>0&&w>.682&&navigator.vibrate)navigator.vibrate([49,23,75]);
  });
  player=new Walker(engine,failed,(run,step,walk)=>sound.step(run,step,walk));
  ready=true;sizes();change('title');titleView(0);engine.render();
  if(location.hostname==='127.0.0.1'||location.hostname==='localhost')window.AF={engine,player,sound,settings,get mode(){return mode},ready};
  requestAnimationFrame(tick);
}
boot().catch(e=>{console.error(e);showError('WebGL 2 が使えるブラウザで、ハードウェア アクセラレーションを有効にしてお試しください。');});

