import * as T from '../vendor/three.module.js';
import {Finish,target} from './finish.js';
import {Temporal} from './temporal.js';
import {U} from './illumination.js';
export {T};
const sizes=[1280,1600,1920,2560];
const tierOf=t=>Math.max(0,Math.min(3,Math.round(Number(t)||0)));

// Linear scene -> FP16 when supported -> contact shadows + TAA -> bloom -> film curve -> sRGB.
// Use a symmetric perspective camera with standard depth. One world unit is a metre.
export class Film {
  constructor(canvas,{tier=2,fov=62,near=.065,far=550,gain=.81,bloom=.078,fringe=0,ao=.82}={}){
    const r=this.r=new T.WebGLRenderer({canvas,alpha:false,antialias:false,stencil:false,powerPreference:'high-performance'});
    r.setPixelRatio(1);
    r.outputColorSpace=T.SRGBColorSpace;
    r.toneMapping=T.NoToneMapping;
    r.info.autoReset=false;
    r.shadowMap.enabled=true;
    r.shadowMap.type=T.PCFSoftShadowMap;
    this.hdr=r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float');
    this.format=this.hdr?T.HalfFloatType:T.UnsignedByteType;
    this.tier=tierOf(tier);
    this.frames=0;
    this.scene=new T.Scene();
    this.camera=new T.PerspectiveCamera(fov,1,near,far);
    this.camera.rotation.order='YXZ';
    this.color=target(2,2,this.format,true);
    this.u={uTier:U(1),uFrame:U(0)};
    this.post=new Finish(r,this.u,this.format);
    this.fx=this.post.uniforms;
    this.fx.uGain.value=gain;
    this.fx.uFilm.value=bloom;
    this.fx.uFringe.value=fringe;
    this.temporal=new Temporal(this);
    this.temporal.u.uAO.value=ao;
    this.resize();
  }
  resize(w=this.r.domElement.clientWidth||innerWidth,h=this.r.domElement.clientHeight||innerHeight,dpr=devicePixelRatio||1){
    w=Math.max(w,1);h=Math.max(h,1);
    const tier=this.tier;
    const max=Math.min(this.r.capabilities.maxTextureSize,3840);
    const density=tier===3?2:Math.min(dpr,2)*[.75,.91,1][tier];
    const scale=Math.min(density,sizes[tier]*.75/Math.sqrt(w*h),max/Math.max(w,h));
    const width=this.width=Math.max(1,Math.round(w*scale)),height=this.height=Math.max(1,Math.round(h*scale));
    this.r.setSize(width,height,false);
    this.camera.aspect=w/h;
    this.camera.updateProjectionMatrix();
    this.color.setSize(width,height);
    this.post.resize(width,height,tier);
    this.temporal.resize(width,height,tier);
    this.cut();
  }
  quality(tier){this.tier=tierOf(tier);this.resize();}
  cut(){this.temporal.initial=true;}
  // Capture one local static environment for PBR. Hide transient objects and mirrors.
  // Rebuild after large changes of scenery. This is not a per-pixel GI solution.
  capture(point,{exclude=[],size=128,near=.12,far=this.camera.far,intensity=.6}={}){
    const {r,scene}=this;
    const cube=new T.WebGLCubeRenderTarget(size,{type:this.format});
    const eye=new T.CubeCamera(near,far,cube);
    eye.position.copy(point);
    const gen=new T.PMREMGenerator(r);
    const visible=exclude.map(o=>o.visible);
    const savedEnv=scene.environment, savedTarget=r.getRenderTarget();
    const oldTarget=this.env;
    let next;
    try{
      exclude.forEach(o=>{o.visible=false});
      if(oldTarget&&savedEnv===oldTarget.texture)scene.environment=null;
      eye.update(r,scene);
      next=gen.fromCubemap(cube.texture);
    }finally{
      scene.environment=savedEnv;
      exclude.forEach((o,i)=>{o.visible=visible[i]});
      r.setRenderTarget(savedTarget);
      cube.dispose();gen.dispose();
    }
    this.env=next;
    scene.environment=next.texture;
    scene.environmentIntensity=intensity;
    oldTarget?.dispose();
    this.cut();
    return next.texture;
  }
  draw(){
    const {r,scene,camera,temporal}=this;
    const supported=!camera.view?.enabled&&!camera.filmOffset&&camera.isPerspectiveCamera;
    const useTemporal=temporal.used&&temporal.enabled&&supported;
    this.u.uTier.value=useTemporal?this.tier:Math.min(1,this.tier);
    this.u.uFrame.value=this.frames++;
    r.info.reset();
    camera.updateWorldMatrix(true,false);
    if(useTemporal)temporal.begin(camera);
    r.setRenderTarget(this.color);
    r.render(scene,camera);
    if(!useTemporal)this.cut();
    this.post.paint(useTemporal?temporal.filter():this.color);
    r.domElement.__filmDraws=this.frames;
  }
  // Caller owns the scene's meshes, materials, textures and event handlers.
  dispose(){
    const {post:p,temporal:t}=this;
    this.r.setAnimationLoop(null);
    if(this.env?.texture===this.scene.environment)this.scene.environment=null;
    this.env?.dispose();
    for(const x of [this.color,...p.up,...p.down,p.full.geometry,p.filter,p.merge,p.grade,t.a,t.b,t.oc,t.read,t.merge])x.dispose();
    this.r.dispose();
  }
}
