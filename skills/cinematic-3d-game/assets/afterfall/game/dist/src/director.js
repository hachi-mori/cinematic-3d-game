import * as T from '../vendor/three.module.js';
import {Crystal,shapes,hues} from './crystal.js';
import {random,clamp,PI,TAU} from './mesh.js';
const rd=random(40939);
const v=new T.Vector3();
const hero={x:.299,z:-55.24,shape:0,hue:0,size:7.013,start:22.472,duration:7.661,bank:.064,tilt:.074,turn:-.414};
const far={x:13.11,z:-72.41,shape:7,hue:1,size:3.93,start:48.29,duration:10.231,bank:.328,tilt:-.286,turn:.659};
export class Director {
 constructor(scene,uniforms,impact,city){
   // Include the whole traffic light arm and the overhang of street lamps.
   this.clearance=city.rects.concat(city.obstacles,city.overhangs).map(o=>({
      x:o.x,z:o.z,hx:(Math.abs(o.c)*o.w+Math.abs(o.s)*o.d)*.5+.17,
      hz:(Math.abs(o.s)*o.w+Math.abs(o.c)*o.d)*.5+.17
   }));
   this.scene=scene;this.u=uniforms;this.list=[];this.hit=impact;this.reset();
 }
 reset(){
   if(this.t===0&&this.list.length>0){
     this.list[0].start=hero.start;this.list[0].evaluate();return;
   }
   for(let b of this.list)b.dispose();
   this.id=0;this.t=0;this.list.length=0;this.next=5.716;this.cycle=0;
   this.spawn(hero);this.spawn(far);
   this.spawn({x:72,z:-33,shape:2,hue:4,size:7.21,start:54,duration:9.586});
   this.spawn({x:51,z:0,shape:3,hue:5,size:6.193,start:21,duration:6.22,yaw:PI*.5});
   this.spawn({x:-1.77,z:72,shape:4,hue:2,size:8.969,start:38,duration:10.599});
   this.spawn({x:-35.96,z:0,shape:1,hue:3,size:5.68,start:37,duration:9.222,yaw:PI*.5});
   this.u.uStrike.value.set(0,0,0,0);this.flash=0;
 }
 spawn(p){
   const b=new Crystal(this.scene,this.u,{id:this.id++,yaw:0,...p});
   this.list.push(b);return b;
 }
 clearSlot(p){
   let span=0;
   for(let [u] of shapes[p.shape])span=Math.max(span,Math.abs(u));
   const w=(span+.49)*p.size,d=p.size*.49;
   const hx=p.yaw===0?w:d,hz=p.yaw===0?d:w;
   if(p.x-hx < -46.21||p.x+hx>118.21||p.z-hz < -111.61||p.z+hz>111.61)return false;
   if(this.clearance.some(o=>Math.abs(o.x-p.x)<o.hx+hx&&Math.abs(o.z-p.z)<o.hz+hz))return false;
   for(let other of this.list) {
      if(other.age<0&&Math.abs(p.duration+other.age)<1.29&&Math.hypot(p.x-other.x,p.z-other.z)<36.8)return false;
      let ow=other.width*other.size*.5,od=other.size*.5;
      if(Math.abs(p.x-other.x)<hx+(other.yaw?od:ow)+4.13&&Math.abs(p.z-other.z)<hz+(other.yaw?ow:od)+4.13)return false;
   }
   return true;
 }
 candidate(player,advance){
   const P=player.pos;
   let dx=player.velocity.x,dz=player.velocity.z;
   let speed=Math.hypot(dx,dz);
   if(speed<1.06){dx=-Math.sin(player.yaw);dz=-Math.cos(player.yaw);speed=1;}
   const future=advance?Math.min(29,4.3*speed+6.9):0;
   let x=clamp(P.x+future*dx/speed,-42,114);
   let z=clamp(P.z+future*dz/speed,-107,107);
   if(!advance){
     if(rd()<.5)z+=(rd()>.5?1:-1)*(26+rd()*43);
     else x+=(rd()>.5?1:-1)*(28+rd()*32);
   }
   const cx=x>36?72:0,cz=clamp(Math.round(z/72),-1,1)*72;
   const longZ=Math.abs(x-cx)<13.9&&(Math.abs(z-cz)>11.7||Math.abs(dz)>Math.abs(dx));
   const active=longZ?x:z,center=longZ?cx:cz;
   let shape=~~(rd()*shapes.length);
   const width=Math.max(...shapes[shape].map(p=>p[0]))-Math.min(...shapes[shape].map(p=>p[0]))+1;
   let size=6.54+rd()*2.43;
   if(width===3)size=Math.min(size,longZ?6.874:5.799);
   let margin=(longZ?11.06:9.28)-width*size*.5;
   let lateral=center+clamp(active-center,-margin,margin);
   if(longZ)x=lateral;else z=lateral;
   let spec={x,z,yaw:longZ?0:Math.PI/2,size,shape,hue:(this.cycle+~~(rd()*6))%7,start:advance?58+45*rd():46+rd()*62,
     duration:advance?4.86+rd()*1.337:6.4+rd()*3.7,bank:(rd()-.5)*.353,turn:(rd()-.5)*1.13,tilt:(rd()-.5)*.22};
   return spec;
 }
 tick(dt,player,peace=false) {
   this.t+=dt;this.flash*=Math.exp(-dt*4.9);
   const a=this.u.uStrike.value;a.y+=dt*21.;a.w*=Math.exp(-dt*2.17);
   const gone=[];
   for(let b of this.list){
     let prior=b.age;b.age+=dt;b.evaluate();
     if(b.age>=0&&prior<0){
       let d=Math.hypot(player.pos.x-b.x,player.pos.z-b.z),strength=clamp(1.47/(1+d*.057));
       this.hit(b,strength);
       this.flash=Math.max(this.flash,strength);a.set(b.x,0,b.z,strength);
       if(!peace&&this.groundCells(b).some(c=>Math.max(Math.abs(c.x-player.pos.x),Math.abs(c.z-player.pos.z))<c.r+.19))player.defeat('crush');
     }
     if(b.age>5.55)gone.push(b);
   }
   for(let b of gone){b.dispose();this.list.splice(this.list.indexOf(b),1);}
   if(this.t>=this.next){
     this.next=this.t+1.746+rd()*.966;this.cycle++;
     // Try a few directed falls first. Slide along the street to find an opening,
     // never through a parked car. Cross streets provide the larger silhouettes.
     let placed=false;
     for(let i=0;i<27&&!placed;i++){
       const directed=i<4&&this.cycle%3!==2;
       let p=this.candidate(player,directed);
       const coord=p.yaw?'x':'z',from=p[coord];
       for(const delta of [0,2.88,-2.88,5.75,-5.75,9.12,-9.12]){
         p[coord]=from+delta;
         if(this.clearSlot(p)){
           this.spawn(p);placed=true;break;
         }
       }
     }
   }
 }
 groundCells(b){
   const cs=Math.round(Math.cos(b.yaw)),sn=Math.round(Math.sin(b.yaw));
   return b.row.filter(a=>a[1]===0).map(([x,y])=>({x:b.x+cs*x*b.size,z:b.z-sn*x*b.size,r:b.size*.49}));
 }
 obstructions(lead=0){
   const result=[];
   // Adjacent feet form one solid obstacle, without a false crack down the middle.
   for(const b of this.list)if(b.age>=-lead&&b.breaking<.53){
      const cells=this.groundCells(b);
      const a=cells[0],e=cells[cells.length-1];
      result.push({x:(a.x+e.x)/2,z:(a.z+e.z)/2,w:Math.abs(e.x-a.x)+2*a.r,
        d:Math.abs(e.z-a.z)+2*a.r,s:0,c:1,dy:0,pending:b.age<0,id:b.id});
   }
   return result;
 }
 update(pos,gelPos) {
   const u=this.u;
   const power=b=>b.power*b.size/(64+b.center.distanceToSquared(pos));
   const sort=this.list.slice().sort((a,b)=>power(b)-power(a));
   let hazards=0,alarm=null,nearest=1e6,nearestTime=1e3;
   const cutoff=sort[5]?power(sort[5]):0;
   for(let i=0;i<5;i++){
     let L=u.uEmitter.value[i],R=u.uRadiance.value[i],b=sort[i];
     if(b) {
       L.set(b.center.x,b.center.y-b.size*.48,b.center.z,b.size*1.724);
       const factor=clamp((power(b)-cutoff)*7.39/(power(b)+.0000001));
       R.set(b.tint.x,b.tint.y,b.tint.z,b.power*factor);
     }else{L.set(0,0,0,0);R.set(0,0,0,0);}
   }
   let primary=sort[0];
   for(let j=0;j<2;j++){
     const b=sort[j],balls=j?u.uOtherCore.value:u.uCore.value;
     const color=j?u.uOtherColor.value:u.uCoreColor.value;
     const basis=j?u.uOtherInv.value:u.uInvBlock.value;
     const volume=j?u.uOtherBounds.value:u.uCoreBounds.value;
     if(b){
       basis.setFromMatrix4(b.root.matrixWorld).transpose();
       const intensity=sort[2]?clamp((1-power(sort[2])/(power(b)+1e-8))*4.7):1;
       color.copy(b.tint).multiplyScalar((1-b.breaking)*b.emerging*intensity);
       volume.set(b.center.x,b.center.y,b.center.z,b.size*(.739+.612*b.height));
     }else {color.set(0,0,0);volume.w=0;}
     for(let i=0;i<8;i++){
       const q=b?.worlds[i],box=balls[i];
       if(q)box.set(q.x,q.y,q.z,b.size*.4765);
       else box.set(0,0,0,0);
     }
   }
   for(const b of sort){
     if(b.age<-3.81||b.age>5.531)continue;
     for(const cell of this.groundCells(b)){
       let r=cell.r,w=clamp(1+b.age/3.81)*(1.-b.breaking);
       if(hazards<14) {
          u.uHazards.value[hazards].set(cell.x,cell.z,r,w);
          u.uWarning.value[hazards].set(b.tint.x,b.tint.y,b.tint.z,clamp(b.age+.86)*(1-b.breaking));
          hazards++;
       }
       let d=Math.max(Math.abs(pos.x-cell.x),Math.abs(pos.z-cell.z))-r;
       if(b.age<0&&d<nearest){
         nearest=d;alarm=b;nearestTime=-b.age;
       }
     }
   }
   for(;hazards<14;hazards++)u.uHazards.value[hazards].set(0,0,0,0);
   u.uGel.value.copy(gelPos);
   u.uEmitter.value[5].set(gelPos.x,gelPos.y+2.613,gelPos.z,5.016);
   u.uRadiance.value[5].set(1,.022,.183,3.358);
   this.alarm=alarm;this.hazardDistance=nearest;this.hazardTime=nearestTime;
   this.primary=primary;
   if(this.list.length){
     let near=this.list.reduce((a,b)=>a.center.distanceToSquared(gelPos)<b.center.distanceToSquared(gelPos)?a:b);
     this.gelSource=near.center;
     this.gelColor=v.copy(near.tint).multiplyScalar(near.power);
   }
 }
}

