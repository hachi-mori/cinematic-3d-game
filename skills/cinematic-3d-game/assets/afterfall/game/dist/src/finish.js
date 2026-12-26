import * as T from '../vendor/three.module.js';
import {U} from './illumination.js';

const vf=`varying vec2 vUv;
void main(){gl_Position=vec4(position.xy,0.,1.);vUv=position.xy*.5+.5;}`;
const tap=`
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDx;
uniform float uThreshold;
void main(){
 vec2 p=vUv,d=uDx;
 vec3 a=texture2D(uTex,p).rgb*.25;
 a+=(texture2D(uTex,p+d).rgb+texture2D(uTex,p-d).rgb+texture2D(uTex,p+d*vec2(1,-1)).rgb+texture2D(uTex,p+d*vec2(-1,1)).rgb)*.125;
 a+=(texture2D(uTex,p+vec2(2.,0.)*d).rgb+texture2D(uTex,p-vec2(2.,0.)*d).rgb+texture2D(uTex,p+vec2(0.,2.)*d).rgb+texture2D(uTex,p-vec2(0.,2.)*d).rgb)*.0625;
 float intensity=max(a.x,max(a.y,a.z));
 float gate=clamp((intensity-.113)/.917,0.,1.);
 a*=mix(1.,gate*(.461+.539*gate),uThreshold);
 gl_FragColor=vec4(min(vec3(16.),a),1.);
}
`;
const up=`
varying vec2 vUv;
uniform sampler2D uTex,uBase;
uniform vec2 uDx;
uniform float uAmount;
void main(){
 vec2 p=vUv,d=uDx;
 vec3 v=texture2D(uTex,p).rgb*4.;
 v+=(texture2D(uTex,p+vec2(d.x,0.)).rgb+texture2D(uTex,p-vec2(d.x,0.)).rgb+texture2D(uTex,p+vec2(0.,d.y)).rgb+texture2D(uTex,p-vec2(0.,d.y)).rgb)*2.;
 v+=texture2D(uTex,p+d).rgb+texture2D(uTex,p-d).rgb+texture2D(uTex,p+d*vec2(1,-1)).rgb+texture2D(uTex,p-d*vec2(1,-1)).rgb;
 vec3 c=texture2D(uBase,p).rgb+v*(uAmount/16.);
 gl_FragColor=vec4(c,1.);
}
`;
const finish=`
uniform sampler2D uTex,uGlow;
uniform float uFlash,uFilm,uGain,uFrame,uFringe,uEdge;
uniform vec2 uDx;
uniform int uTier;
varying vec2 vUv;
float lum(vec3 c){return dot(c,vec3(.233,.643,.124));}
float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 grade(vec3 v){
 v=max(vec3(0.),v-.0025);
 float y=lum(v);
 v=mix(vec3(y),v,1.126-.123*smoothstep(.7,3.1,y));
 vec3 numerator=v*(2.51*v+.03);
 vec3 denom=v*(2.43*v+.59)+.14;
 vec3 film=clamp(numerator/denom,0.,1.);
 film*=vec3(.996,1.002,1.01);
 return film;
}
vec3 encode(vec3 a){
 return mix(12.92*a,1.055*pow(max(a,0.),vec3(.416666667))-.055,step(.0031308,a));
}
vec3 antialias(vec2 p,vec2 px,vec3 current){
 vec3 nw=texture2D(uTex,p+px*vec2(-.61,.61)).rgb;
 vec3 ne=texture2D(uTex,p+px*vec2(.61,.61)).rgb;
 vec3 sw=texture2D(uTex,p+px*vec2(-.61,-.61)).rgb;
 vec3 se=texture2D(uTex,p+px*vec2(.61,-.61)).rgb;
 float lumaM=lum(current),a=lum(nw),b=lum(ne),c=lum(sw),d=lum(se);
 float lo=min(lumaM,min(min(a,b),min(c,d)));
 float hi=max(lumaM,max(max(a,b),max(c,d)));
 if(hi-lo<max(.014,hi*.221))return current;
 vec2 dir=vec2(-(a+b-c-d),a+c-b-d);
 float r=1./(min(abs(dir.x),abs(dir.y))+.031*(a+b+c+d)+.0019);
 dir=clamp(dir*r,-5.,5.)*px;
 vec3 v=.5*(texture2D(uTex,p+dir*.167).rgb+texture2D(uTex,p-dir*.167).rgb);
 vec3 w=v*.5+.25*(texture2D(uTex,p+dir*.473).rgb+texture2D(uTex,p-dir*.473).rgb);
 return mix(current,(lum(w)<lo||lum(w)>hi)?v:w,.669);
}
void main(){
 vec2 p=vUv,dc=p-.5;
 float r2=dot(dc,dc);
 vec3 c=texture2D(uTex,p).rgb;
 if(uTier==1)c=antialias(p,uDx,c);
 if(uTier>=2){
    vec2 s=uDx*1.245;
    vec3 ne=texture2D(uTex,p+s).rgb;
    vec3 nw=texture2D(uTex,p+s*vec2(-1.,1.)).rgb;
    vec3 sw=texture2D(uTex,p-s).rgb;
    vec3 se=texture2D(uTex,p+s*vec2(1.,-1.)).rgb;
    vec3 edges=.25*(ne+nw+sw+se);
    vec3 contrast=(c-edges)*.581;
    c+=clamp(contrast,-c*.197,c*.53);
 }
 if(uTier>=1&&uFringe>.001){
   vec2 diff=dc*r2*.0031*uFringe;
   c.r=mix(c.r,texture2D(uTex,p+diff).r,.39);
   c.b=mix(c.b,texture2D(uTex,p-diff).b,.39);
 }
 vec3 bloom=texture2D(uGlow,p).rgb;
 c=(c+bloom*uFilm)*uGain;
 c*=1.-.68*r2;
 c*=1.+uFlash*.32;
 c+=vec3(.025,.031,.039)*uFlash;
 c+=vec3(.463,.008,.028)*uEdge*smoothstep(.109,.48,r2);
 c=encode(grade(c));
 float z=random(gl_FragCoord.xy+mod(uFrame,149.))-.5;
 c+=z*(.009+.014*(1.-lum(c)));
 gl_FragColor=vec4(c,1.);
}
`;

export function target(w,h,type,depthBuffer=false,levels=false){
 return new T.WebGLRenderTarget(w,h,{type,depthBuffer,stencilBuffer:false,minFilter:levels?T.LinearMipmapLinearFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:levels});
}
export class Finish {
 constructor(renderer,u,type){
   this.r=renderer;this.u=u;
   this.down=[];this.up=[];this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
   for(let i=0;i<6;i++){
      this.down.push(target(2,2,type));
      if(i<5)this.up.push(target(2,2,type));
   }
   const shared={...u,uTex:U(null),uGlow:U(null),uBase:U(null),uDx:U(new T.Vector2()),
    uAmount:U(.762),uFilm:U(.122),uThreshold:U(1),uGain:U(.758),uFringe:U(.723),uFlash:U(0),uEdge:U(0)};
   this.uniforms=shared;
   const pass=f=>new T.ShaderMaterial({vertexShader:vf,fragmentShader:f,depthTest:false,depthWrite:false,uniforms:shared});
   this.filter=pass(tap);this.merge=pass(up);this.grade=pass(finish);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
   this.full=new T.Mesh(g,this.filter);this.full.frustumCulled=false;
 }
 resize(w,h,tier){
   this.count=[4,5,6,6][tier];
   this.down.forEach((f,i)=>{
     const scale=(tier===0?3:2)*(2**i);
     f.setSize(Math.max(2,Math.ceil(w/scale)),Math.max(2,Math.ceil(h/scale)));
     this.up[i]?.setSize(f.width,f.height);
   });
 }
 draw(mat,src,dest){
   const u=this.uniforms;u.uTex.value=src.texture;
   u.uDx.value.set(1/src.width,1/src.height);
   this.full.material=mat;this.r.setRenderTarget(dest);this.r.render(this.full,this.camera);
 }
 paint(input,output=null){
   const u=this.uniforms;
   let image=input;
   for(let i=0;i<this.count;i++){
     u.uThreshold.value=i===0?1:0;this.draw(this.filter,image,this.down[i]);image=this.down[i];
   }
   for(let i=this.count-2;i>=0;i--){
     u.uBase.value=this.down[i].texture;this.draw(this.merge,image,this.up[i]);image=this.up[i];
   }
   u.uGlow.value=image.texture;this.draw(this.grade,input,output);
 }
}

