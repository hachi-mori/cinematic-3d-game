import * as T from '../vendor/three.module.js';

export const MAX_LIGHTS=6, MAX_CELLS=8;
export const U=value=>({value});
export function lightingUniforms() {
  return {
    uTime:U(0),uEye:U(new T.Vector3(0,1.66,0)),uStrike:U(new T.Vector4(0,0,0,0)),
    uEmitter:U(Array.from({length:MAX_LIGHTS},()=>new T.Vector4(0,0,0,0))),
    uRadiance:U(Array.from({length:MAX_LIGHTS},()=>new T.Vector4(0,0,0,0))),
    uCore:U(Array.from({length:MAX_CELLS},()=>new T.Vector4(0,0,0,0))),
    uCoreColor:U(new T.Vector3()),uInvBlock:U(new T.Matrix3()),uCoreBounds:U(new T.Vector4()),
    uOtherCore:U(Array.from({length:MAX_CELLS},()=>new T.Vector4())),uOtherColor:U(new T.Vector3()),uOtherInv:U(new T.Matrix3()),uOtherBounds:U(new T.Vector4()),
    uGel:U(new T.Vector3(0,2,40)),uMirror:U(0),uBounce:U(1),uFx:U(1),
    uTarget:U(new T.Vector4(0,0,0,0)),uTier:U(2),uFrame:U(0)
  };
}
export const common=`
uniform float uTime,uMirror,uBounce,uFx;
uniform int uTier;
uniform vec3 uEye,uGel,uCoreColor;
uniform mat3 uInvBlock,uOtherInv;
uniform vec4 uOtherCore[8],uCoreBounds,uOtherBounds;
uniform vec3 uOtherColor;
uniform vec4 uStrike,uTarget;
uniform vec4 uEmitter[6],uRadiance[6],uCore[8];
const float PI=3.14159265358979;
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float fifth(float x){return x*x*x*x*x;}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1193,.13787));p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float lum(vec3 c){return dot(c,vec3(.24,.66,.1));}
vec2 sphereUv(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5);}
vec3 fresnel(vec3 f,float ndv){return f+(1.-f)*fifth(1.-sat(ndv));}
float ggx(vec3 N,vec3 V,vec3 L,float rough){
 vec3 H=normalize(V+L);
 float NV=max(.035,dot(N,V)),NL=max(.001,dot(N,L)),NH=sat(dot(N,H));
 float a=max(.012,rough*rough),a2=a*a;
 float d=a2/max(.0000002,PI*sq(NH*NH*(a2-1.)+1.));
 float k=a*.5;
 float vis=.25/((NV*(1.-k)+k)*(NL*(1.-k)+k));
 return min(28.,d*vis*NL);
}
// Atmospheric perspective: a low bank of humid air and a clearer layer over the rooftops.
vec3 fogAt(vec3 value,vec3 wp,vec3 eye) {
 vec3 v=wp-eye;
 float d=length(v);
 float low=exp2(-max(0.,wp.y)*.074);
 float depth=max(0.,d-4.)*(.00318+.0096*low);
 depth+=.58*smoothstep(68.,284.,d)*exp(-max(0.,wp.y)*.0188);
 float f=1.-exp(-depth);
 vec3 haze=mix(vec3(.012,.038,.061),vec3(.027,.074,.104),low);
 haze+=vec3(.009,.046,.058)*smoothstep(82.,248.,d);
 haze*=.82+.18*smoothstep(-1.,1.,v.x/(1.+d));
 vec3 scatter=vec3(0.);
 // Project each area source onto the finite line of sight. This avoids light on the
 // other side of a building bleeding across a nearby facade.
 vec3 dir=v/(d+.0001);
 for(int i=0;i<6;i++){
    vec3 a=uEmitter[i].xyz-eye;
    float l=clamp(dot(a,dir),0.,d);
    vec3 delta=a-dir*l;
    float m2=dot(delta,delta);
    float r2=1.+sq(uEmitter[i].w);
    float power=uRadiance[i].a*r2/(m2+r2);
    float pass=.066+.054*smoothstep(0.,24.,d-l);
    scatter+=uRadiance[i].rgb*power*pass;
 }
 
 return value*(1.-f)+haze*f+scatter*(min(1.,f*2.1))*.791;
}
vec3 mobile(vec3 p,vec3 N,vec3 V,vec3 base,vec3 F0,float rough){
 vec3 c=vec3(0.);
 for(int j=0;j<6;j++){
   vec3 to=uEmitter[j].xyz-p;
   float r=uEmitter[j].w,d2=dot(to,to)+.03;
   vec3 L=to*inversesqrt(d2);
   float power=(uRadiance[j].a*r*r)/(d2+r*r);
   float NoL=max(.0,dot(N,L));
   float area=.085+.22*sat(r*inversesqrt(d2));
   float highlight=ggx(N,V,L,min(1.,rough+area));
   c+=uRadiance[j].rgb*power*(base*(NoL+.095)+F0*highlight*.58);
 }
 return c;
}
// Oriented-box ray tests preserve the actual silhouette of both nearby
// polycrystals in vehicle paint and glass, even when the blocks are off-screen.
vec3 blockSpec(vec3 p,vec3 R,float rough){
 vec3 c=vec3(0.);
 float best=800.;
 for(int j=0;j<2;j++){
   vec4 ball=j==0?uCoreBounds:uOtherBounds;
   vec3 w=ball.xyz-p;
   float ll=dot(w,R);
   if(ball.w<=0.||ll< -ball.w||ll>best+ball.w||dot(w,w)-ll*ll>ball.w*ball.w)continue;
   mat3 basis=j==0?uInvBlock:uOtherInv;
   vec3 d=basis*R;
   vec3 inv=1./(d+vec3(.000002));
   for(int i=0;i<8;i++){
     vec4 box=j==0?uCore[i]:uOtherCore[i];
     if(box.w<.001)break;
     vec3 rel=basis*(p-box.xyz);
     vec3 t=-rel*inv,td=abs(inv)*box.w;
     vec3 h=t-td,k=t+td;
     float t0=max(h.x,max(h.y,h.z)),t1=min(k.x,min(k.y,k.z));
     if(t0>0.&&t0<t1&&t0<best){
        best=t0;
        vec3 q=abs((rel+t0*d)/box.w);
        float second=min(max(q.x,q.y),max(min(q.x,q.y),q.z));
        float edge=smoothstep(.82-rough,.994,second);
        c=(j==0?uCoreColor:uOtherColor)*(.444+edge*1.89);
     }
   }
 }
 return c;
}
`;
export const field=`
uniform sampler2D uIndirect,uDirect,uDirection;
vec2 lightUV(vec3 p){
 return (p.xz+vec2(52.,120.))/vec2(176.,240.);
}
float level(float y){
 // Inverse of the (piecewise logarithmic) height grid used by the offline baker.
 if(y<.96)return sat((y-.26)/.7);
 if(y<1.97)return 1.+(y-.96)/1.01;
 if(y<3.53)return 2.+(y-1.97)/1.56;
 if(y<5.66)return 3.+(y-3.53)/2.13;
 if(y<8.6)return 4.+(y-5.66)/2.94;
 if(y<12.5)return 5.+(y-8.6)/3.9;
 if(y<17.9)return 6.+(y-12.5)/5.4;
 if(y<25.7)return 7.+(y-17.9)/7.8;
 if(y<35.)return 8.+(y-25.7)/9.3;
 if(y<50.1)return 9.+(y-35.)/15.1;
 return min(10.9999,10.+(y-50.1)/24.9);
}
vec3 gridRead(sampler2D tex,vec2 st,float f){
 return mix(textureLod(tex,st,0.).rgb,textureLod(tex,st+vec2(0.,1./12.),0.).rgb,f);
}
void probe(vec3 p,vec3 n,out vec3 E,out vec3 L,out vec3 ambient){
 vec2 uv=lightUV(p+n*.49);
 float h=level(p.y+n.y*.23);
 float f=fract(h);
 vec2 st=vec2(clamp(uv.x,.003,.997),(clamp(uv.y,.003,.997)+floor(h))/12.);
 float mask=smoothstep(.0,.026,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)))*(1.-smoothstep(40.,76.,p.y));
 E=gridRead(uDirect,st,f); E=E*E*6.*mask;
 L=gridRead(uDirection,st,f)*2.-1.;
 ambient=gridRead(uIndirect,st,f);
 ambient=mix(vec3(.029,.059,.088),ambient*ambient*.9,mask);
}
`;

