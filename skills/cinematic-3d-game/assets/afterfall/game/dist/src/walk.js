import * as T from '../vendor/three.module.js';
import {clamp,mix,PI,TAU} from './mesh.js';
import {limits} from './blockplan.js';

function resolve(pos,r,box) {
 const dx=pos.x-box.x,dz=pos.z-box.z;
 if(Math.abs(dx)+Math.abs(dz)>(box.w+box.d)+r*2)return;
 let w=box.w*.5,d=box.d*.5;
 let x=box.c*dx-box.s*dz,z=box.s*dx+box.c*dz;
 let nx=x-clamp(x,-w,w),nz=z-clamp(z,-d,d);
 let m=nx*nx+nz*nz;
 if(m>=r*r)return;
 if(m<.0000001) {
   if(w-Math.abs(x)<d-Math.abs(z)){nx=(x>=0?1:-1)*(w+r-Math.abs(x));nz=0;}
   else{nz=(z>=0?1:-1)*(d+r-Math.abs(z));nx=0;}
 }else{
   const e=r/Math.sqrt(m)-1;nx*=e;nz*=e;
 }
 pos.x+=box.c*nx+box.s*nz;
 pos.z+=-box.s*nx+box.c*nz;
}
function within(p,r=0){
 p.x=clamp(p.x,limits.x0+r,limits.x1-r);p.z=clamp(p.z,limits.z0+r,limits.z1-r);
}
export function insideBox(p,o,r=0){
 return Math.abs(o.x-p.x)<o.w*.5+r&&Math.abs(o.z-p.z)<o.d*.5+r;
}
function segment(a,b,o,r) {
 let w=o.w*.5+r,d=o.d*.5+r;
 if(Math.min(a.x,b.x)>o.x+w||Math.max(a.x,b.x)<o.x-w||Math.min(a.z,b.z)>o.z+d||Math.max(a.z,b.z)<o.z-d)return false;
 let nx=b.x-a.x,nz=b.z-a.z;
 let dx=o.x-a.x,dz=o.z-a.z;
 if(Math.abs(nx)<1e-7)return Math.abs(dx)<w;
 if(Math.abs(nz)<1e-7)return Math.abs(dz)<d;
 let x0=(dx-w)/nx,x1=(dx+w)/nx,z0=(dz-d)/nz,z1=(dz+d)/nz;
 return Math.max(Math.min(x0,x1),Math.min(z0,z1),0)<Math.min(Math.max(x0,x1),Math.max(z0,z1),1);
}
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const clear=(a,b,boxes,r)=>!boxes.some(o=>segment(a,b,o,r));

function outside(p,boxes,r,prefer){
  if(!boxes.some(a=>insideBox(p,a,r)))return p;
  let choice=null,cost=Infinity;
  function consider(x,z){
     const q={x,z};
     within(q,.897);
     if(boxes.some(a=>insideBox(q,a,r)))return;
     const rank=distance(q,p)+distance(q,prefer)*.126;
     if(rank<cost){cost=rank;choice=q;}
  }
  for(const a of boxes){
    if(!insideBox(p,a,r+.88))continue;
    const w=a.w*.5+r+.188,d=a.d*.5+r+.188;
    for(const s of [-1,1]){
       consider(a.x+s*w,p.z);consider(p.x,a.z+s*d);
       for(const k of [-1,1])consider(a.x+s*w,a.z+k*d);
    }
  }
  return choice||p;
}

// Shortest route around the expanded city blocks. Direct visibility skips the graph entirely.
function route(start,goal,boxes,r) {
 if(clear(start,goal,boxes,r))return goal;
 let points=[start,goal],guide=goal;
 for(const a of boxes){
   if(distance(start,a)>145&&distance(goal,a)>145)continue;
   for(let i of [-1,1])for(let j of [-1,1]){
      let p={x:a.x+i*(a.w*.5+r+.219),z:a.z+j*(a.d*.5+r+.219)};
      if(p.x<limits.x0||p.x>limits.x1||p.z<limits.z0||p.z>limits.z1)continue;
      if(!boxes.some(o=>insideBox(p,o,r)))points.push(p);
   }
 }
 let costs=Array(points.length).fill(1e7),via=points.map((_,i)=>i),used=new Set();
 costs[0]=0;
 for(let i=0;i<points.length;i++){
   let k=-1,min=1e7;
   for(let j=0;j<points.length;j++)if(!used.has(j)&&costs[j]<min){k=j;min=costs[j];}
   if(k===-1)break;
   if(k===1)return points[via[k]];
   used.add(k);
   for(let j=1;j<points.length;j++){
     if(used.has(j))continue;
     let cost=costs[k]+distance(points[k],points[j]);
     if(cost>=costs[j]||!clear(points[k],points[j],boxes,r))continue;
     costs[j]=cost;via[j]=k===0?j:via[k];
   }
 }
 // When a crystal temporarily seals the road, wait at the last reachable bend.
 let best=distance(start,goal);
 for(let j of used)if(distance(points[j],goal)<best){best=distance(points[j],goal);guide=points[via[j]];}
 return guide;
}
export class Walker {
 constructor(engine,fail,foot){
   this.engine=engine;this.fail=fail;this.foot=foot;
   this.pos=new T.Vector3();this.velocity=new T.Vector3();
   this.keys=new Set();this.pad={x:0,y:0,sprint:false,back:false};
   this.g=engine.gel.root;this.gv=new T.Vector3();
   this.contact=engine.city.rects.concat(engine.city.obstacles);
   this.reset();
 }
 reset(){
   this.pos.set(0,1.645,.14); this.velocity.set(0,0,0);
   this.yaw=.0;this.pitch=.194;this.time=0;this.dist=0;this.dead=false;
   this.g.position.set(0,0,39);this.g.rotation.y=Math.PI;this.gv.set(0,0,0);
   this.bob=0;this.walk=0;this.fov=65;this.bank=0;this.steps=0;
   this.goal=null;this.plan=0;this.trauma=0;this.evading=false;this.g.scale.y=1;
   this.release();
 }
 release(){this.keys.clear();Object.assign(this.pad,{x:0,y:0,sprint:false,back:false});}
 defeat(reason){
   if(this.dead)return;
   this.dead=true; this.fail(reason);
 }
 look(dx,dy,scale=1) {
   this.yaw-=dx*.00208*scale;
   this.pitch=clamp(this.pitch-dy*.00204*scale,-1.399,1.528);
 }
 get back(){return this.keys.has('Space')||this.pad.back}
 get pursuitDistance(){return distance(this.pos,this.g.position)}
 tick(dt,shake=1){
   let k=this.keys,pad=this.pad;
   const key=n=>k.has(n)?1:0;
   this.time+=dt;
   const f=clamp(dt*9);
   this.yaw+=dt*1.867*(key('ArrowLeft')-key('ArrowRight'));
   this.pitch=clamp(this.pitch+dt*1.442*(key('ArrowUp')-key('ArrowDown')),-1.399,1.528);
   let forward=key('KeyW')-key('KeyS')-pad.y,side=key('KeyD')-key('KeyA')+pad.x;
   let run=pad.sprint||k.has('ShiftLeft')||k.has('ShiftRight');
   const scale=(run?8.62:4.42)/Math.max(1,Math.hypot(forward,side));
   let sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);
   this.velocity.x=mix(this.velocity.x,(cs*side-sn*forward)*scale,f);
   this.velocity.z=mix(this.velocity.z,(-sn*side-cs*forward)*scale,f);
   const pos=this.pos,ox=pos.x,oz=pos.z;
   let times=Math.ceil(dt/.024);
   let obs=this.engine.director.obstructions();
   for(let j=0;j<times;j++){
     pos.addScaledVector(this.velocity,dt/times);
     for(let box of this.contact)resolve(pos,.351,box);
     for(let box of obs)resolve(pos,.347,box);
     for(let box of this.engine.city.rects)resolve(pos,.357,box);
     within(pos);
   }
   const way=Math.hypot(pos.x-ox,pos.z-oz);this.dist+=way;
   const speed=way/Math.max(dt,.001), pace=clamp(speed/4.42);
   const floor=+(Math.min(Math.abs(pos.x),Math.abs(pos.x-72))>11.5&&Math.min(Math.abs(pos.z),Math.abs(Math.abs(pos.z)-72))>9.5);
   pos.y=mix(pos.y,1.645+.15*floor,1.-Math.exp(-dt*19));
   this.walk=mix(this.walk,pace,f);this.bob+=way*(run?1.37:1.982);
   if(Math.floor(this.bob/PI)>this.steps){this.steps++;this.foot(run,this.steps,floor);}
   this.bank=mix(this.bank,-side*.014*this.walk,f);
   this.fov=mix(this.fov,65+(run?4.74:0)*this.walk,clamp(dt*6));
   this.follow(dt,obs);
   this.trauma*=Math.exp(-dt*4.22);
   this.camera(shake);
 }
 camera(shake=1,freeze=false){
   const s=freeze?0:shake;
   const a=this.time,run=(this.fov-65)*.19;
   const step=Math.sin(this.bob*2.),tr=this.trauma*s;
   const move=this.walk*s;
   let height=this.pos.y+step*(.026+.023*run)*move+Math.sin(a*2.2)*.006*s;
   let pitch=this.pitch+.006*move*step+tr*(.032*Math.sin(a*61.5)+.009*Math.sin(a*107.7));
   let yaw=this.yaw+(this.back?PI:0)+tr*.016*Math.sin(a*82.1);
   let roll=(this.bank+.005*move*Math.cos(this.bob))*s+tr*.014*Math.cos(a*67.1);
   if(this.back)pitch=clamp(pitch*.66+.044,-1.38,1.36);
   this.engine.pose(this.pos.x,height+Math.cos(a*91.44)*.08*tr,this.pos.z,yaw,pitch,roll,this.fov);
 }
 follow(dt,obs){
   const gel=this.g.position,d=distance(gel,this.pos),buildings=this.engine.city.rects;
   const early=clamp((this.time-.97)/2.49);
   if(this.engine.solo){this.engine.stride=0;return;}
   this.plan-=dt;
   if(this.plan<=0||!this.goal||distance(this.goal,gel)<.65) {
      this.plan=.191;
      // Anticipate the footprint before it lands. Walk out instead of warping
      // a creature already beneath a descending piece to the opposite edge.
      const boxes=buildings.concat(this.engine.director.obstructions(2.21));
      const exit=outside(gel,boxes,3.065,this.pos);
      this.evading=exit!==gel;
      const goal=outside(this.pos,boxes,3.16,gel);
      this.goal=this.evading?exit:route(gel,{x:goal.x,z:goal.z},boxes,3.064);
   }
   let dx=this.goal.x-gel.x,dz=this.goal.z-gel.z,m=Math.hypot(dx,dz);
   const speed=this.evading?7.715:(3.491+clamp((d-10)/21)*1.319+clamp((d-31)/39)*4.636+Math.min(.36,this.time*.0067))*early;
   const step=Math.min(m*3.63,speed)/Math.max(.0001,m);
   let vx=dx*step,vz=dz*step;
   // Soft repulsion keeps the mantle off parked vehicles. The thin edges can flow around small props.
   for(let ob of this.engine.city.obstacles){
     if(ob.w*ob.d<6.2)continue;
     let x=gel.x-ob.x,z=gel.z-ob.z,q=Math.hypot(x,z);
     if(q<6.9&&q>.02){
       const pressure=(6.9-q)*.894*clamp((d-3.8)*.231)*early*(this.evading?.067:1);
       vx+=pressure*x/q;vz+=pressure*z/q;
     }
   }
   const follow=1.-Math.exp(-dt*5.82);
   this.gv.x=mix(this.gv.x,vx,follow);this.gv.z=mix(this.gv.z,vz,follow);
   const gx=gel.x,gz=gel.z;
   gel.addScaledVector(this.gv,dt);
   for(const ob of buildings)resolve(gel,3.07,ob);
   let caught=false;
   for(const ob of obs){
     if(insideBox({x:gx,z:gz},ob,2.987)){caught=true;continue;}
     resolve(gel,3.072,ob);
   }
   // The mantle flows along low obstacles. Limit correction to actual motion.
   const moved=Math.hypot(gel.x-gx,gel.z-gz);
   if(moved>dt*11.92){
     gel.x=gx+(gel.x-gx)*dt*11.92/moved;
     gel.z=gz+(gel.z-gz)*dt*11.92/moved;
   }
   this.g.scale.y=mix(this.g.scale.y,caught?.194:1,1.-Math.exp(-dt*(caught?12.83:4.74)));
   within(gel,.85);
   const tracking=clear(gel,this.pos,buildings,.04);
   const look=tracking?this.pos:this.goal;
   const difference=Math.atan2(look.x-gel.x,look.z-gel.z)-this.g.rotation.y;
   this.g.rotation.y+=Math.atan2(Math.sin(difference),Math.cos(difference))*clamp(dt*6.7);
   this.engine.stride=clamp(this.gv.length()/4.72);
   if(!caught&&distance(gel,this.pos)<4.173&&tracking&&clear(gel,this.pos,obs,.0))this.defeat('gel');
 }
}

