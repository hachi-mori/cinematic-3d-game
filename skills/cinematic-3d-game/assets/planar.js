import * as T from '../vendor/three.module.js';
import {target} from './finish.js';

// A planar reflection for one flat mesh and its own MeshStandardMaterial.
// normal and point are in world space. If omitted, use horizontal at the mesh pivot.
// Call render() after updating the world and immediately before film.draw().
export function planar(film,mesh,{normal=new T.Vector3(0,1,0),point=null,exclude=[],strength=.16,blur=1,distort=.032,mask=null,clipBias=.003}={}){
  const {scene,r,camera}=film;
  const mat=mesh.material;
  if(!mesh.isMesh||!mat?.isMeshStandardMaterial||normal.lengthSq()<1e-9)
    throw Error('planar requires a single mesh, dedicated standard material and valid normal');
  const n=normal.clone().normalize(),anchor=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3();
  const plane=new T.Plane(),viewPlane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();
  const vp=new T.Matrix4(),frustum=new T.Frustum();
  const buffer=target(2,2,film.format,true,true);
  const reflected=new T.PerspectiveCamera();
  const omitted=[...new Set([mesh,...exclude])],saved=[];
  const u={
    uPlaneMap:{value:buffer.texture},uPlaneMatrix:{value:new T.Matrix4()},
    uPlaneUp:{value:n},uPlaneMix:{value:strength},uPlaneDistort:{value:distort},
    uPlaneBlur:{value:blur},uPlaneVisible:{value:0}
  };
  if(mask){u.uPlaneMask={value:mask};}
  const before=mat.onBeforeCompile,oldKey=mat.customProgramCacheKey,cacheKey=oldKey.call(mat);
  mat.customProgramCacheKey=()=>cacheKey+'-planar-v1-'+(mask?'mask':'solid');
  mat.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    Object.assign(shader.uniforms,u);
    if(mask)shader.vertexShader='varying vec2 vPlaneUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvPlaneUV=uv;');
    const decl=`
      uniform sampler2D uPlaneMap;
      uniform mat4 uPlaneMatrix;
      uniform vec3 uPlaneUp;
      uniform float uPlaneMix, uPlaneVisible, uPlaneDistort, uPlaneBlur;
    `+(mask?'uniform sampler2D uPlaneMask; varying vec2 vPlaneUV;\n':'');
    const shade=`
      vec4 hit=uPlaneMatrix*vec4(-vViewPosition,1.);
      vec2 st=hit.xy/max(.00001,hit.w)*.5+.5;
      vec3 planeN=mat3(viewMatrix)*uPlaneUp;
      st+=(normal.xy-planeN.xy)*uPlaneDistort;
      vec2 margin=min(st,1.-st);
      float visible=uPlaneVisible*step(.00001,hit.w)*smoothstep(.002,.027,min(margin.x,margin.y));
      float angle=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
      float fresnel=mix(uPlaneMix,1.,pow(angle,5.));
      float lod=clamp(roughnessFactor*roughnessFactor*7.*uPlaneBlur,0.,6.);
      vec3 reflection=textureLod(uPlaneMap,clamp(st,.001,.999),lod).rgb;
    `+(mask?'visible*=texture2D(uPlaneMask,vPlaneUV).r;\n':'')+`
      outgoingLight=mix(outgoingLight,reflection,clamp(visible*fresnel,0.,1.));
      #include <opaque_fragment>
    `;
    shader.fragmentShader=decl+shader.fragmentShader.replace('#include <opaque_fragment>',shade);
  };
  mat.needsUpdate=true;
  function render(){
    u.uPlaneVisible.value=0;
    if(!mesh.visible||!mat.visible||!camera.isPerspectiveCamera)return false;
    camera.updateWorldMatrix(true,false);mesh.updateWorldMatrix(true,false);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!frustum.setFromProjectionMatrix(vp).intersectsObject(mesh))return false;
    if(point)anchor.copy(point);else mesh.getWorldPosition(anchor);
    plane.setFromNormalAndCoplanarPoint(n,anchor);
    camera.getWorldPosition(eye);
    const d=plane.distanceToPoint(eye);
    if(d<=.005)return false;
    reflected.position.copy(eye).addScaledVector(n,-2*d);
    reflected.up.set(0,1,0).transformDirection(camera.matrixWorld).reflect(n);
    camera.getWorldDirection(aim).reflect(n).add(reflected.position);
    reflected.lookAt(aim);
    reflected.layers.mask=camera.layers.mask;
    reflected.near=camera.near;reflected.far=camera.far;
    reflected.aspect=camera.aspect;reflected.fov=camera.fov;reflected.zoom=camera.zoom;
    reflected.updateMatrixWorld(true);
    // Replace the reflected near plane with the physical surface, so objects
    // below water (or behind a wall mirror) cannot leak into the image.
    const projection=reflected.projectionMatrix.copy(camera.projectionMatrix);
    const e=projection.elements;
    viewPlane.copy(plane).applyMatrix4(reflected.matrixWorldInverse);
    clip.set(viewPlane.normal.x,viewPlane.normal.y,viewPlane.normal.z,viewPlane.constant+clipBias);
    corner.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
    const scale=clip.dot(corner);
    if(scale<=.00001)return false;
    clip.multiplyScalar(2/scale);
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
    reflected.projectionMatrixInverse.copy(projection).invert();
    u.uPlaneMatrix.value.multiplyMatrices(projection,reflected.matrixWorldInverse).multiply(camera.matrixWorld);
    const ratio=[.31,.43,.55,.72][film.tier];
    buffer.setSize(Math.max(8,Math.round(film.width*ratio)),Math.max(8,Math.round(film.height*ratio)));
    const old=r.getRenderTarget();
    try{
      omitted.forEach((o,i)=>{saved[i]=o.visible;o.visible=false;});
      r.setRenderTarget(buffer);
      r.render(scene,reflected);
      u.uPlaneVisible.value=1;
    }finally{
      omitted.forEach((o,i)=>{o.visible=saved[i];});
      r.setRenderTarget(old);
    }
    return true;
  }
  function dispose(){
    mat.onBeforeCompile=before;mat.customProgramCacheKey=oldKey;
    mat.needsUpdate=true;buffer.dispose();
  }
  return {render,dispose,uniforms:u,texture:buffer.texture};
}
