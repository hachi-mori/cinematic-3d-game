// Procedural stereo score and Foley. No fetched samples. The first user gesture starts the context.
import {clamp} from './mesh.js';

export class Sound {
 constructor(){this.volume=.68;this.enabled=true;this.beat=0;this.nextCall=0;this.mutedByMenu=false;}
 start(){
   try{
     if(!this.ctx)this.open();
     if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{});
     this.volumeTo(this.enabled?this.volume:0);
   }catch{this.enabled=false;}
 }
 volumeTo(v){
   if(this.master)this.master.gain.setTargetAtTime(v,this.ctx.currentTime,.034);
 }
 toggle(on) {
   this.enabled=on;if(on)this.start();
   else this.volumeTo(0);
 }
 setVolume(v){this.volume=clamp(v);this.volumeTo(this.enabled?this.volume:0);}
 menu(on,tail=0){
   this.mutedByMenu=on;
   if(!this.mix)return;
   let now=this.ctx.currentTime;
   this.mix.gain.cancelScheduledValues(now);
   this.mix.gain.setTargetAtTime(on?0:1,now+tail,tail?.248:.079);
 }
 open(){
   const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
   const gain=(v=1)=>{const a=c.createGain();a.gain.value=v;return a};
   const m=this.master=gain(0),sum=this.mix=gain(this.mutedByMenu?0:1);
   const clip=c.createDynamicsCompressor();
   clip.threshold.value=-16;clip.knee.value=13;clip.ratio.value=6;clip.attack.value=.003;clip.release.value=.222;
   sum.connect(clip).connect(m).connect(c.destination);
   const noise=this.noise=c.createBuffer(1,Math.floor(4.26*c.sampleRate),c.sampleRate);
   let n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
   const verb=this.verb=c.createConvolver();
   const ir=c.createBuffer(2,Math.floor(c.sampleRate*2.314),c.sampleRate);
   for(let s=0;s<2;s++){
     const a=ir.getChannelData(s);let b=0;
     for(let j=0;j<a.length;j++){
       b=.52*b+.48*(Math.random()*2-1);
       a[j]=j<.027*c.sampleRate?0:b*Math.exp(-6.42*j/a.length);
     }
     for(let t of [.064,.137,.297])a[Math.round(c.sampleRate*(t+s*.00293))]=1.91;
   }
   verb.buffer=ir;verb.connect(gain(.296)).connect(sum);
   for(let [s,t] of [[-1,.19],[1,.278]]){
     const d=c.createDelay(.7),p=c.createStereoPanner(),f=c.createBiquadFilter();
     p.pan.value=s*.73;d.delayTime.value=t;f.frequency.value=1540;
     verb.connect(d).connect(f).connect(gain(.228)).connect(p).connect(sum);
   }
   const wash=(hz,q,vol,pan,kind='bandpass')=>{
     let a=c.createBufferSource(),f=c.createBiquadFilter(),b=gain(vol),p=c.createStereoPanner();
     a.buffer=noise;a.loop=true;f.type=kind;f.frequency.value=hz;f.Q.value=q;p.pan.value=pan;
     a.connect(f).connect(b).connect(p).connect(sum);a.start(0,Math.random()*3.79);
     return {b:b.gain,p:p.pan,f:f.frequency};
   };
   // Drain-water hiss, wind between towers and a low resonating traffic bed.
   wash(6100,.61,.011,-.72);wash(4200,.452,.009,.67);
   wash(214,.53,.098,0);wash(86,.43,.119,0,'lowpass');
   this.growl=wash(120,5,0,0);this.sweep=wash(378,1.472,0,0);
   this.air=wash(46,4.731,0,0);
   this.throat=wash(648,4.2,0,0);
   for(let [hz,vol,pan,lfo] of [[43.654,.041,-.44,.039],[43.898,.022,.34,.056],[65.408,.019,.64,.029],
     [87.403,.014,-.8,.063],[130.913,.008,.47,.022],[195.92,.006,-.24,.099]]){
     const o=c.createOscillator(),osc=c.createOscillator(),depth=gain(vol*.67),g=gain(vol),p=c.createStereoPanner();
     osc.frequency.value=lfo;osc.connect(depth).connect(g.gain);
     o.frequency.value=hz;p.pan.value=pan;
     o.connect(g).connect(p);p.connect(sum);p.connect(verb);osc.start();o.start();
   }
 }
 voice(freq,to,volume,attack,life,pan=0,lag=0,type='sine',q=.67,wet=.5){
   if(!this.ctx||!this.enabled||volume<.00005)return;
   const c=this.ctx,t=c.currentTime+lag;
   let o,output,a;
   if(type==='lowpass'||type==='bandpass'||type==='highpass'){
     o=c.createBufferSource();o.buffer=this.noise;o.loop=true;
     const f=c.createBiquadFilter();f.type=type;f.Q.value=q;o.connect(f);output=f;a=f.frequency;
     o.start(t,Math.random()*3.339);
   }else{
     o=c.createOscillator();o.type=type;output=o;a=o.frequency;o.start(t);
   }
   a.setValueAtTime(freq,t);a.exponentialRampToValueAtTime(Math.max(12,to),t+life*.784);
   const v=c.createGain(),p=c.createStereoPanner();
   v.gain.setValueAtTime(.00001,t);v.gain.linearRampToValueAtTime(volume,t+attack);
   v.gain.exponentialRampToValueAtTime(.00001,t+life);p.pan.value=clamp(pan,-1,1);
   output.connect(v).connect(p).connect(this.mix);
   if(wet>0){const send=c.createGain();send.gain.value=wet;p.connect(send).connect(this.verb);}
   o.stop(t+life+.01);
 }
 step(run,which,sidewalk){
   const k=(run?1.13:.842),p=which%2?-.151:.151,m=.83+Math.random()*.28;
   this.voice(221*m,44,.19*k,.007,.226,p,0,'lowpass',1.471);
   this.voice(sidewalk?1380:803,451,.069*k,.008,.132,p,.009,'bandpass',.58);
   this.voice(6300*m,1612,.043*k,.014,.189,p,.022,'bandpass',.84);
   for(let j=0;j<3;j++)this.voice(1100+Math.random()*1632,3200,.006*k,.003,.037,p,.017+.049*Math.random(),'sine');
 }
 pan(dx,dz,yaw){return clamp((dx*Math.cos(yaw)-dz*Math.sin(yaw))/(1+Math.hypot(dx,dz)),-.95,.95);}
 strike(b,w,pl) {
   if(!this.ctx||this.mutedByMenu)return;
   let p=this.pan(b.x-pl.pos.x,b.z-pl.pos.z,pl.yaw+(pl.back?Math.PI:0));
   let strong=.15*w+.85*w*w;
   // Impact has an abrupt crack, a slower pressure wave, then a long glass-and-concrete tail.
   this.voice(143,29,strong*1.106,.005,.947,p*.21,.0,'sine',.7,.82);
   this.voice(90,28,strong*.532,.047,1.69,p*.178,.061,'sine',.68,.5);
   this.voice(206,43,strong*.242,.003,.372,p*.51,.012,'triangle',.88,.61);
   this.voice(54,29,strong*.763,.103,2.581,p*.033,.049,'sine',.67,.28);
   this.voice(112,47,strong*.462,.046,1.163,p*.39,.032,'triangle',.7,.93);
   this.voice(3360,109,strong*.641,.005,1.644,p,0,'lowpass',1.4,1.08);
   this.voice(327,49,strong*1.287,.036,3.21,p*.45,.127,'lowpass',2.23,1.12);
   for(let j=0;j<5;j++){
     const lag=.081+j*.09+.061*Math.random();
     this.voice(390+Math.random()*970,74,strong*(.314-.029*j),.012,.471,p+Math.random()*.51-.26,lag,'bandpass',1.2,.86);
   }
   for(let j=0;j<7;j++){
      let pitch=(.716+b.hue*.05)*(543+Math.random()*2037);
      this.voice(pitch,.94*pitch,strong*(.026+Math.random()*.031),.004,.728+Math.random()*1.147,p,.005+.169*Math.random(),'sine',.5,1.27);
   }
 }
 lose(){
   this.voice(192,27,.422,.024,1.54,0,0,'triangle');this.voice(46,34,.241,.14,2.81);
   this.voice(577,83,.73,.039,1.938,0,0,'bandpass',3.63);
 }
 update(player,dir){
   if(!this.ctx||!this.enabled||this.mutedByMenu)return;
   const t=this.ctx.currentTime,r=player.g.position,p=player.pos;
   const yaw=player.yaw+(player.back?Math.PI:0);
   const gpan=this.pan(r.x-p.x,r.z-p.z,yaw),near=clamp(1.186-player.pursuitDistance/29);
   const gap=player.pursuitDistance;
   const set=(a,v,k=.073)=>a.setTargetAtTime(v,t,k);
   set(this.growl.b,near*.77);set(this.growl.f,108+Math.sin(t*7)*16+near*66);set(this.growl.p,gpan);
   set(this.throat.b,near*.084);set(this.throat.f,381+near*331+Math.sin(t*4.71)*174);set(this.throat.p,gpan);
   if(near>.074&&t>this.nextCall){
      this.nextCall=t+1.643-.914*near+.51*Math.random();
      for(let j=0;j<4;j++)this.voice(110+Math.random()*174,420+Math.random()*527,near*.132,.043,.316+j*.035,gpan,j*.082,'bandpass',8.4);
      this.voice(131+near*71,51,.102*near,.081,.843,gpan,.021,'triangle');
   }
   if(near>.416&&t>this.beat){
      this.beat=t+1.18-.731*near;
      this.voice(101,49,near*.263,.017,.211,0,0,'sine',.64,.14);
      this.voice(79,43,near*.161,.023,.194,0,.163,'sine',.64,.14);
   }
   let best=0,pos=0,a=0;
   for(let b of dir.list){
     if(b.age>=0)continue;
     let rate=clamp(1+b.age/4.236),distance=Math.hypot(b.x-p.x,b.z-p.z),strength=rate/(1+distance*.038);
     if(strength>best){best=strength;pos=this.pan(b.x-p.x,b.z-p.z,yaw);a=rate;}
   }
   set(this.sweep.b,best*.295);set(this.sweep.f,186+1031*a*a);set(this.sweep.p,pos);
   set(this.air.b,best*1.502);set(this.air.f,44+113*a);set(this.air.p,pos*.524);
 }
}

