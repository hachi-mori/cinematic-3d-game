import * as T from '../vendor/three.module.js';
import {common} from './illumination.js';
import {random,PI,TAU} from './mesh.js';

const haloVS=`
uniform float uTime;
attribute vec4 aColor;
attribute vec2 aScale;
varying vec3 tint;
varying vec2 v;
varying float aspect;
void main(){
 vec4 eye=viewMatrix*vec4(position,1.);
 float d=length(eye.xyz);
 vec2 corner=uv*2.-1.;
 vec2 wh=aScale.x*vec2(1.,aScale.y);
 aspect=aScale.y;
 vec2 shift=corner*wh*.5;
 eye.xy+=shift;
 eye.z+=min(.27,d*.026);
 v=corner;tint=aColor.rgb*aColor.a*exp(-d*.0071)*smoothstep(.17,1.4,d);
 if(abs(aScale.x-5.11)<.001&&position.y<2.)tint*=.071+2.34*smoothstep(.014,.974,sin(7.692*uTime+step(tint.b,tint.r)*3.14159));
 gl_Position=projectionMatrix*eye;
}`;
const haloFS=`
varying vec3 tint;
varying vec2 v;
varying float aspect;
void main(){
 float r=length(v);
 if(r>1.)discard;
 float l=exp(-r*5.372)*.316+exp(-r*13.5)*.624+.38*exp(-r*35.);
 l+=exp(-abs(v.y)*146.)*.081*exp(-abs(v.x)*2.431);
 l*=1.-smoothstep(.39,1.,r);
 gl_FragColor=vec4(tint*l,1.);
}`;
const beamVS=`
attribute vec3 aColor;
attribute vec4 aBase;
attribute vec4 aDir;
varying vec3 color,world;
varying vec4 base,axis;
void main(){
 color=aColor;world=position;base=aBase;axis=aDir;
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
const beamFS=`
varying vec3 color,world;
varying vec4 base,axis;
void main(){
 // Closest approach between eye ray and a finite beam, attenuated by distance along its axis.
 vec3 ray=normalize(world-cameraPosition);
 vec3 off=cameraPosition-base.xyz;float cd=dot(ray,axis.xyz);
 float t=dot(off,axis.xyz),u=dot(off,ray);
 float v=clamp((t-u*cd)/max(.0001,1.-cd*cd),0.,axis.w);
 vec3 m=off+ray*max(0.,v*cd-u)-axis.xyz*v;
 float h=v/axis.w;
 float w=length(m)/max(.074,h*base.w+.13);
 float glow=exp(-2.63*w*w)*(1.-smoothstep(.42,.997,h))*(1.-.64*h);
 glow*=.36+.67*pow(abs(cd),2.);
 gl_FragColor=vec4(color*glow*exp(-.0134*length(off)),1.);
}`;
const vaporVS=`
attribute vec4 aParams;
varying vec2 tex;
varying vec2 seed;
varying vec3 world;
varying float fade;
void main(){
 vec3 center=position, right=normalize(vec3(viewMatrix[0].x,.00001,viewMatrix[2].x));
 vec3 p=center+right*(uv.x-.5)*aParams.x+vec3(0.,(uv.y-.028)*aParams.y,0.);
 world=p;tex=uv;seed=aParams.zw;
 fade=smoothstep(1.,6.,length(cameraPosition-center));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const vaporFS=common+`
uniform sampler2D uNoise;
varying vec2 tex,seed;
varying vec3 world;
varying float fade;
void main(){
 vec2 q=tex;
 vec3 cloud=texture2D(uNoise,q*vec2(.186,.167)+seed+vec2(.004,-.009)*uTime).rgb;
 vec2 n=texture2D(uNoise,q*vec2(.277,.25)+.027*cloud.xy+seed+vec2(-.011,-.018)*uTime).gb;
 float s=cloud.x*.48+cloud.y*.242+cloud.z*.071+n.x*.154+n.y*.053;
 float w=abs(q.x-.5-.159*q.y-.143*(n.x-.5)-.079*(cloud.x-.5));
 float alpha=smoothstep(.352,.663,s)*smoothstep(.021,.094,q.y)*(1.-smoothstep(.176,.91,q.y));
 alpha*=1.-smoothstep(.0,.411,w+q.y*.081);
 vec3 tint=vec3(.146,.201,.25);
 for(int i=0;i<6;i++){
  vec3 dp=uEmitter[i].xyz-world;
  tint+=uRadiance[i].rgb*uRadiance[i].w*72./(dot(dp,dp)+124.);
 }
 gl_FragColor=vec4(tint,.546*alpha*fade);
}
`;

function batch(scene,uniforms,items,type){
 let vertexShader=type===0?haloVS:type===1?beamVS:vaporVS,fragmentShader=type===0?haloFS:type===1?beamFS:vaporFS;
 const mat=new T.ShaderMaterial({uniforms,depthTest:true,depthWrite:false,transparent:true,
   blending:type===2?T.NormalBlending:T.AdditiveBlending,side:type===1?T.DoubleSide:T.FrontSide,vertexShader,fragmentShader});
 mat.forceSinglePass=true;
 const g=new T.BufferGeometry(),pos=[],uv=[],par=[],ind=[],colors=[],scale=[],base=[],dir=[];
 for(let entry of items){
   let [x,y,z,r,b,c,w,h,dx,dy,dz,t]=entry,j=pos.length/3;
   if(type===1){
     const D=new T.Vector3(dx,dy,dz).normalize(),A=Math.abs(D.y)>.99?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
     const B=A.clone().cross(D).normalize();A.crossVectors(D,B).normalize();
     let sides=9;
     for(let k=0;k<=sides;k++)for(let p=0;p<2;p++){
       const angle=TAU*k/sides;
       const v=new T.Vector3(x,y,z).addScaledVector(D,p*w);
       v.addScaledVector(A,Math.cos(angle)*(p?h:t)).addScaledVector(B,Math.sin(angle)*(p?h:t));
       pos.push(v.x,v.y,v.z);colors.push(r,b,c);base.push(x,y,z,h);dir.push(D.x,D.y,D.z,w);
       if(k>0&&p===1){
         const i=j+2*k;ind.push(i-2,i,i-1,i,i+1,i-1);
       }
     }
   }else{
     for(let k=0;k<4;k++){
       pos.push(x,y,z);uv.push(k===0||k===3?0:1,k<2?0:1);
       if(type===0){colors.push(r,b,c,1);scale.push(w,h===1?.61:1);}
       else par.push(r,b,c,w);
     }
     ind.push(j,j+1,j+2,j,j+2,j+3);
   }
 }
 const put=(key,a,n)=>g.setAttribute(key,new T.Float32BufferAttribute(a,n));
 put('position',pos,3);g.setIndex(ind);
 if(uv.length)put('uv',uv,2);
 if(type===0){put('aColor',colors,4);put('aScale',scale,2);}
 if(type===1){put('aColor',colors,3);put('aBase',base,4);put('aDir',dir,4);}
 if(type===2)put('aParams',par,4);
 let mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=type===0?19:type===1?16:13;
 scene.add(mesh);return mesh;
}
export function air(scene,uniforms,b) {
 const random01=random(574), steam=[];
 for(let [x,y,z,s] of b.vapor)for(let j=0;j<3;j++){
    if(y>1.6)steam.push([x+j*.115,y,z-j*.089,s*(j===0?.29:j===1?.639:1.08),s*(j===0?.52:j===1?.621:.972),random01(),random01()]);
    else steam.push([x+j*.72,y,z-j*1.39,s*(j===2?2.973:j?1.762:1.35),s*(j===2?.273:j?.553:.791),random01(),random01()]);
 }
 const halos=batch(scene,uniforms,b.halos,0),shafts=batch(scene,uniforms,b.beams,1),vapor=batch(scene,uniforms,steam,2);
 return {halos,shafts,vapor};
}

