import * as T from '../vendor/three.module.js';
import {Builder,random,clamp} from './mesh.js';
import {buildCity} from './blockplan.js';
import {lightingUniforms,U} from './illumination.js';
import {cityMaterial,sky} from './surfaces.js';
import {createGround} from './rain.js';
import {air} from './air.js';
import {Director} from './director.js';
import {createGel} from './gel.js';
import {occluders} from './occluders.js';
import {Temporal} from './temporal.js';
import {Finish,target} from './finish.js';

export const tiers=[
  {name:'軽量',width:1280,ratio:.75,mirror:.31,far:61,msaa:0},
  {name:'標準',width:1600,ratio:.91,mirror:.433,far:81,msaa:0},
  {name:'高画質',width:1920,ratio:1,mirror:.55,far:105,msaa:0},
  {name:'最高画質',width:2560,ratio:1,mirror:.72,far:142,msaa:0}
];
const get4=()=>U(Array.from({length:14},()=>new T.Vector4(0,0,0,0)));
const sizes=new T.Vector2(),camMirror=new T.Matrix4().makeScale(1,-1,1);
const mv=new T.Matrix4(), clip=new T.Frustum(),eye=new T.Vector3();

export class Engine {
 constructor(canvas,tier) {
   this.canvas=canvas;
   const r=this.r=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false,stencil:false});
   r.setPixelRatio(1);r.outputColorSpace=T.SRGBColorSpace;
   r.info.autoReset=false;
   this.hdr=r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float');
   this.format=this.hdr?T.HalfFloatType:T.UnsignedByteType;
   this.scene=new T.Scene();
   this.camera=new T.PerspectiveCamera(65,1,.058,571);
   this.camera.rotation.order='YXZ';this.camera.layers.enable(1);
   this.mirror=new T.PerspectiveCamera(65,1,.055,571);this.mirror.matrixAutoUpdate=false;
   this.color=target(2,2,this.format,true);
   this.reflect=target(2,2,this.format,true,true);
   this.u={...lightingUniforms(),uMirrorSize:U(new T.Vector2()),uMirrorVP:U(new T.Matrix4()),
     uUseProbes:U(1),uMirrorTex:U(this.reflect.texture),uHazards:get4(),uWarning:get4()};
   this.post=new Finish(r,this.u,this.format);this.temporal=new Temporal(this);this.tier=tier;this.time=0;this.frames=0;
   this.resize();
   this.debug={};
 }
 resize(width=innerWidth,height=innerHeight,dpr=window.devicePixelRatio||1){
   const c=tiers[this.tier],limit=c.width*c.width*9/16;
   // On desktop the highest tier can supersample a sub-QHD viewport. Cap the
   // pixel count on HiDPI or ultrawide displays and retain the native aspect.
   const density=this.tier===3?2:Math.max(.55,Math.min(2,dpr)*c.ratio);
   let scale=Math.min(Math.sqrt(limit/(width*height)),density);
   let w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
   if(w>3840||h>3840){const k=3840/Math.max(w,h);w=Math.round(w*k);h=Math.round(h*k);}
   this.r.setSize(w,h,false);
   this.camera.aspect=width/height;this.camera.updateProjectionMatrix();
   this.mirror.aspect=this.camera.aspect;
   this.color.setSize(w,h);
   const mw=Math.max(64,Math.ceil(w*c.mirror)),mh=Math.max(54,Math.ceil(h*c.mirror));
   this.reflect.setSize(mw,mh);
   this.u.uMirrorSize.value.set(mw,mh);
   this.post.resize(w,h,this.tier);this.temporal.resize(w,h,this.tier);
   this.u.uTier.value=this.tier;
   this.width=w;this.height=h;
   this.u.uFx.value=this.tier===0?.5:1;
 }
 async init(progress,impact){
   const b=this.city=new Builder();
   const files={
    Road:'road.webp',RoadN:'roadN.jpg',Pavement:'pavement.webp',PavementN:'pavementN.jpg',
    Brick:'brick.webp',BrickN:'brickN.jpg',Stone:'stone.webp',StoneN:'stoneN.jpg',
    Env:'env.webp',Probes:'probes.webp',Noise:'noise.jpg',Clouds:'clouds.webp',Windows:'windows.webp',Ads:'displays.webp',Shops:'shops.webp',
    Ornament:'ornament.webp',Crystal:'crystal.webp',Ground:'ground.jpg',Direct:'direct.jpg',Direction:'dir.jpg',Indirect:'indirect.jpg'
   };
   const u=this.u;
   const loader=new T.TextureLoader();
   let done=0, n=Object.entries(files).length;
   const jobs=Object.entries(files).map(async([key,file])=>{
      const t=await loader.loadAsync('./assets/'+file);
      if(['Brick','Stone','Shops','Windows','Ads','Ornament','Clouds','Crystal','Env'].includes(key))t.colorSpace=T.SRGBColorSpace;
      if(['Road','RoadN','Pavement','PavementN','Brick','BrickN','Stone','StoneN','Noise','Crystal','Clouds'].includes(key)){
         t.wrapS=t.wrapT=key==='Clouds'?T.MirroredRepeatWrapping:T.RepeatWrapping;
      }
      if(['Direct','Direction','Ground','Indirect'].includes(key)){
         t.flipY=false;
         if(key!=='Ground'){t.generateMipmaps=false;t.minFilter=T.LinearFilter;}
      }
      t.anisotropy=['Ground','Noise','Clouds','Direction','Direct','Indirect'].includes(key)?1:Math.min(4,this.r.capabilities.getMaxAnisotropy());
      if(key==='Env')t.wrapS=T.RepeatWrapping;
      if(key==='Probes')t.anisotropy=1;
      u['u'+key]=U(t); progress(.08+.49*(++done/n));
   });

   await Promise.all(jobs);
   await new Promise(r=>requestAnimationFrame(r));
   u.uSigns=U(await buildCity(b));u.uProps=U(b.propAtlas||u.uSigns.value);
   progress(.73);await new Promise(r=>requestAnimationFrame(r));
   this.material=cityMaterial(u);
   const stat=b.finish(this.scene,this.material);this.meshes=stat.meshes;
   this.info={vertices:stat.vertices,triangles:stat.triangles,lights:b.lamps.length,drawables:this.meshes.length};
   this.vehicles=[];
   this.meshes.forEach(o=>{
     if(o.name==='bridgeGlass'){
       const glass=cityMaterial(u);glass.transparent=true;glass.depthWrite=false;o.material=glass;o.renderOrder=11;
     }
     if(o.name.startsWith('vehicle'))this.vehicles.push({near:o,far:this.meshes.find(f=>f.name==='lod'+o.name.substring(7))});
     o.userData.street=o.name.startsWith('street');
     o.userData.small=o.name.startsWith('detail')||o.name.startsWith('litter');
   });
   this.depthPass=occluders(this.scene,this.meshes);
   sky(this.scene,u);this.ground=createGround(this.scene,u);
   this.air=air(this.scene,u,b);
   this.director=new Director(this.scene,u,impact,b);
   this.gel=createGel(this.scene,u.uEnv.value);
   this.gel.root.position.set(0,0,39);
   this.gel.root.rotation.y=Math.PI;
   this.shift=new T.Vector3();
   progress(.89);
   await new Promise(r=>requestAnimationFrame(r));
   // Prime both approach directions, including the creature, the glass and the
   // first splash. ANGLE often defers pipeline setup until an actual draw.
   const splash=this.director.list[0].spray;
   splash.update(.175);
   this.pose(0,1.645,-16.008,Math.PI,.172);
   this.render();
   progress(.94);await new Promise(resolve=>requestAnimationFrame(resolve));
   this.temporal.initial=true;
   this.pose(0,1.587,.14,0,.231);
   this.render();
   splash.update(-1);
   this.temporal.initial=true;
   progress(1);
 }
 pose(x,y,z,yaw,pitch,roll=0,fov=65){
    const c=this.camera;
    c.position.set(x,y,z);c.rotation.set(pitch,yaw,roll,'YXZ');
    if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix();}
    c.updateMatrixWorld();this.u.uEye.value.copy(c.position);
 }
 mirrorCamera(){
   const c=this.camera,m=this.mirror;
   m.matrix.copy(camMirror).multiply(c.matrixWorld).multiply(camMirror);
   m.matrix.decompose(m.position,m.quaternion,m.scale);m.matrixWorldNeedsUpdate=true;m.updateMatrixWorld(true);
   m.fov=c.fov+6;m.aspect=c.aspect;m.updateProjectionMatrix();
   this.u.uMirrorVP.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);
 }
 cull(){
   const pos=this.camera.position, tier=this.tier;
   for(let m of this.meshes){
     let limit=m.userData.limit;
     if(!limit)continue;
     const bb=m.geometry.boundingBox;
     let d=bb.distanceToPoint(pos);
     m.visible=d<limit*(tier===0?.67:tier===1?.882:1.04);
   }
   for(let {near,far} of this.vehicles){
     let d=near.geometry.boundingBox.distanceToPoint(pos);
     near.visible=d<[19,29,42,54][tier];
     far.layers.mask=near.visible?4:1;
   }
   this.mirror.layers.enable(2);
   this.air.shafts.visible=tier>0;
 }
 render(){
   const r=this.r,s=this.scene,u=this.u,c=this.camera;
   r.info.reset();
   u.uTime.value=this.time;u.uFrame.value=this.frames++;u.uMirror.value=0;
   this.director.update(c.position,this.gel.root.position);
   const dist=this.gel.root.position.distanceTo(c.position);
   this.gel.update(this.time,this.stride??.7,clamp((20-dist)/15.46),this.director.flash,this.director.gelSource,this.director.gelColor);
   this.cull();
   if(c.rotation.x<c.fov*.00872665+.146){
     this.mirrorCamera();u.uMirror.value=1;
     r.setRenderTarget(this.reflect);r.render(s,this.mirror);
   }
   u.uMirror.value=0;
   this.temporal.begin(c);r.setRenderTarget(this.color);r.render(s,c);
   this.post.uniforms.uFlash.value=this.director.flash*(this.flashScale??1);
   this.post.paint(this.temporal.filter());
   this.debug.calls=r.info.render.calls;this.debug.tris=r.info.render.triangles;
 }
}

