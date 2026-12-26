import * as T from '../vendor/three.module.js';
import {common,field} from './illumination.js';

const vertex=`
attribute vec4 aN,aC,aE;
varying vec3 vWorld,vN;
varying vec4 vBase,vEmit;
varying vec2 vUv;
flat varying int vK;
void main(){
 vWorld=position;
 vUv=uv;vN=normalize((aN.xyz*255.-128.)/127.);
 vK=int(aN.w*255.+.5);
 vBase=vec4(aC.rgb*aC.rgb,aC.a);
 vEmit=vec4(aE.rgb*aE.rgb*16.,aE.a);
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`;
const fragment=common+field+`
varying vec3 vWorld,vN;
varying vec4 vBase,vEmit;
varying vec2 vUv;
flat varying int vK;
uniform sampler2D uBrick,uBrickN,uStone,uStoneN,uSigns,uAds,uShops,uWindows,uOrnament,uProps,uNoise,uEnv;
uniform sampler2D uProbes;
uniform float uUseProbes;
vec3 roomEnv(float id,vec3 direction,float lod){
  vec2 cell=vec2(mod(id,8.),5.-floor(id/8.));
  vec2 uv=sphereUv(normalize(direction));
  vec2 inset=exp2(lod)*vec2(.0008929,.0017857);
  vec3 E=textureLod(uProbes,(cell+clamp(uv,inset,1.-inset))/vec2(8.,6.),lod).rgb;
  return E*E*4.445;
}
vec3 streetEnv(vec3 p,vec3 N,vec3 R,float rough){
  // Locate the two closest street probes, including shared corners. Correct the lookup
  // direction to the opposite building or road surface so highlights move with the eye.
  vec2 street=vec2(step(36.,p.x),clamp(floor(p.z/72.+.5),-1.,1.));
  vec2 rel=p.xz-street*72.;
  float dX=abs(rel.x),dZ=abs(rel.y);
  bool avenue=dX<16.49&&(dZ>13.6||dX<dZ+1.5||abs(N.x)>.93);
  vec2 a,b;float i,j,t;
  if(avenue){
    float q=clamp(p.z/18.,-6.,5.999);
    t=fract(q);i=floor(q)+6.+street.x*13.;j=i+1.;
    a=vec2(street.x*72.,floor(q)*18.);b=a+vec2(0.,18.);
  }else{
    float q=clamp(p.x/18.,-2.,5.999),c=floor(q);
    float l=26.+7.*(street.y+1.);
    i=c==0.?6.+street.y*4.:c==4.?19.+street.y*4.:l+c+2.-step(.5,c)-step(4.5,c);
    c+=1.;j=c==0.?6.+street.y*4.:c==4.?19.+street.y*4.:l+c+2.-step(.5,c)-step(4.5,c);
    t=fract(q);a=vec2(floor(q)*18.,street.y*72.);b=a+vec2(18.,0.);
  }
  float farPlane=avenue?(sign(R.x)*16.-rel.x)/(R.x+.00001):(sign(R.z)*14.-rel.y)/(R.z+.00001);
  float groundT=R.y<-.02?-p.y/R.y:999.;
  float rayT=clamp(min(groundT,farPlane>.213?farPlane:38.),.45,50.);
  vec3 target=p+R*rayT;
  float lod=clamp(rough*rough*8.36+.05,0.,4.99);
  vec3 c1=roomEnv(i,target-vec3(a.x,2.321,a.y),lod);
  vec3 c2=roomEnv(j,target-vec3(b.x,2.321,b.y),lod);
  vec3 e=mix(c1,c2,smoothstep(.0,1.,t));
  if(p.x<-.5&&p.z> -31.&&p.z< -9.&&p.y<8.) {
     vec3 local=vec3(-6.3,2.321,-19.77);
     float w=(1.-smoothstep(1.75,10.3,length(p-local)))*.786;
     e=mix(e,roomEnv(47.,target-local,lod),w);
  }
  return e;
}
vec3 TBN(vec3 n,vec2 g){
 vec3 side=normalize(abs(n.y)>.872?vec3(1,0,0):vec3(n.z,0.,-n.x));
 return normalize(n+side*g.x+cross(n,side)*g.y);
}
void main(){
 vec3 p=vWorld;
 if(uMirror>.5&&p.y<-.045)discard;
 vec3 V=normalize(cameraPosition-p),N=normalize(vN);
 float dist=length(p-cameraPosition);
 vec3 base=vBase.rgb,emit=vEmit.rgb;
 float rough=vBase.a,metal=vEmit.a;
 int k=vK;
 vec2 uv=vUv;
 vec2 flatUv=mix(vec2(p.x*sign(N.z+.0001),p.y),vec2(-p.z*sign(N.x+.0001),p.y),step(.6,abs(N.x)));
 if(abs(N.y)>.664)flatUv=p.xz;
 vec2 grain=texture2D(uNoise,flatUv*.093+.01*p.zx).rb;
 float ao=1.,glazing=0.,directGain=1.;
 if(k==1||k==2||k==12){
    vec2 texuv=flatUv*(k==1?.531:.299);
    vec3 a,b;
    if(k==1){
      a=texture2D(uBrick,texuv).rgb;b=texture2D(uBrickN,texuv).rgb;
    }else{
      a=texture2D(uStone,texuv).rgb;b=texture2D(uStoneN,texuv).rgb;
    }
    vec2 vertical=texture2D(uNoise,flatUv*vec2(.129,.0075)).rg;
    float streak=vertical.y*smoothstep(.11,.92,vertical.x);
    base*=a*(1.28+.49*grain.x-.681*streak);
    rough=clamp(rough*.44+.54*b.z-streak*.234,.18,.94);
    N=TBN(N,(b.xy-.5)*(k==1?1.893:3.714));
    if(k==12)base*=.72;
    ao*=.62+.38*smoothstep(.09,1.47,p.y);
 }else if(k==23){
    glazing=1.; N=TBN(N,(grain-.5)*.018);
 }else if(k==3||k==4||k==0){
    base*=.855+.27*grain.x;
    rough*=.927+.142*grain.y;
    if(k==3)N=TBN(N,(grain-.5)*.044);
    if(k==4&&rough<.32)glazing=.68;
 }else if(k==5){
    // Thin shop glazing over the recessed displays. Restrict the offset to one atlas cell.
    vec2 t=uv*vec2(2.,4.);
    vec2 lt=fract(t);
    vec2 dv=vec2(dot(V,vec3(N.z,0.,-N.x)),V.y);
    vec2 inner=clamp(lt-dv*vec2(.041,.078),vec2(.014),vec2(.986));
    vec3 a=texture2D(uShops,(floor(t)+inner)/vec2(2.,4.)).rgb;
    float shadow=mix(.71,1.,smoothstep(0.,.15,min(min(lt.x,1.-lt.x),min(lt.y,1.-lt.y))));
    emit*=a*shadow*(1.16-.81*fifth(1.-sat(dot(V,N))));
    rough=.137+grain.x*.079;glazing=1.;
    N=TBN(N,(grain-.5)*.0039);
 }else if(k==6||k==7||k==11||k==22){
    vec3 label;
    if(k==6)label=texture2D(uAds,vec2(uv.x,.6+.4*uv.y)).rgb;
    else if(k==22)label=texture2D(uAds,vec2(uv.x,.6*uv.y)).rgb;
    else if(k==7)label=texture2D(uSigns,uv).rgb;
    else label=texture2D(uProps,uv).rgb;
    if(k==6){
      float d=1.-smoothstep(3.,15.,dist);
      vec2 screen=fract(flatUv*32.);
      label*=1.-d*.172*(step(.921,screen.x)+step(.937,screen.y));
    }
    base*=label;emit*=label*(.979+.036*grain.x);
    if(k==7)emit*=.984+.016*sin(6.1*uTime+p.x*1.8);
 }else if(k==8){
    vec3 a=texture2D(uWindows,uv).rgb;
    emit*=a*1.361;glazing=1.;
    rough+=grain.x*.077;
    N=TBN(N,(grain-.5)*.0074);
 }else if(k==9){
    vec2 id=floor(uv),q=fract(uv);
    float block=hash(floor(id*vec2(.207,1.)));
    float room=hash(floor(id*vec2(.499,1.))+vN.xz*12.485);
    float pane=hash(id+vN.zx*3.8);
    float floorLevel=hash(vec2(id.y+N.x,24.192));
    float lit=step(.513,room*.418+block*.285+pane*.211+floorLevel*.086);
    float full=step(.92,block)*step(.784,floorLevel);
    vec2 cell=vec2(mod(id.x+floor(31.*floorLevel),12.),floor(hash(vec2(11.,id.y))*6.));
    vec2 atlasUv=(cell+q)/vec2(12.,6.);
    vec2 dx=dFdx(uv)/vec2(12.,6.),dy=dFdy(uv)/vec2(12.,6.);
    vec3 interior=textureGrad(uWindows,atlasUv,dx,dy).rgb;
    vec2 edge=min(q,1.-q);
    vec2 df=clamp(fwidth(uv),vec2(.002),vec2(.4));
    float spandrel=mix(.041,.168,smoothstep(.28,.46,rough));
    float paneMask=smoothstep(.036-df.x,.039+df.x,edge.x)*smoothstep(spandrel-df.y,spandrel+df.y,edge.y);
    float ceilingLine=(1.-smoothstep(.021,.07+df.y,abs(.791-q.y)))*step(.119,q.x)*step(q.x,.889);
    float glimmer=smoothstep(.88,.95,pane)*step(.52,room);
    float inRange=smoothstep(29.,148.,dist);
    float contrast=mix(.966,1.871,inRange);
    vec3 tint=mix(vec3(.59,.83,1.),vec3(1.,.763,.51),smoothstep(.41,.598,block));
    float office=max(lit,full)*(.21+.56*room+.29*pane)+.008;
    emit*=paneMask*tint*contrast*(office*(interior+.116*ceilingLine)+glimmer*(.099+.27*ceilingLine));
    emit+=paneMask*vec3(.001,.0045,.007)*(1.-office);
    base*=mix(vec3(.86),vec3(.115,.197,.241),paneMask);
    rough=mix(.476,.097+.052*grain.y,paneMask);metal=mix(.48,.38,paneMask);
    glazing=paneMask;
    N=TBN(N,vec2((pane-.5)*.014,(room-.5)*.023));
 }else if(k==10){
    vec3 a=texture2D(uOrnament,uv).rgb;
    base*=a*1.52;
    float l=lum(a);
    N=TBN(N,clamp(vec2(dFdx(l),dFdy(l))*1.64,-.42,.42));
    ao*=.52+.48*smoothstep(.0,.31,l);
 }else if(k==19){
    float sweep=sin(7.692*uTime+step(emit.b,emit.r)*PI);
    emit*=.09+1.98*smoothstep(.014,.974,sweep);
 }else if(k==15){
    float f=fract(uv.y*12.);
    N=TBN(N,vec2(0.,sin(f*6.283)*.47));
    base*=.511+.711*step(.094,f);
    rough=.449;
 }
 // Evaluate the static irradiance volumes, a directional GGX lobe, and moving area lights.
 vec3 E,L,ambient;probe(p,N,E,L,ambient);
 float anis=min(1.,length(L));
 vec3 D=normalize(L+vec3(.0001,.002,.0001));
 float cosine=mix(.31,max(dot(N,D),0.),anis);
 float NV=sat(dot(N,V));vec3 F0=mix(vec3(.037),base,metal);
 vec3 F=fresnel(F0,NV);
 vec3 diffuse=base*(1.-metal);
 vec3 sky=vec3(.015,.037,.057)*(.52+.48*N.y);
 vec3 irradiance=E*(cosine*.387+.009)+ambient*.457*uBounce+sky;
 vec3 c=diffuse*irradiance*ao;
 c+=E*F0*ggx(N,V,D,rough+.139)*anis*.24;
 vec3 R=reflect(-V,N);
 vec3 env=textureLod(uEnv,sphereUv(R),clamp(rough*rough*7.1,0.,6.)).rgb;
 if(uUseProbes>.5&&dist<147.&&rough<.635&&uMirror<.5&&p.y<61.){
   vec3 e=streetEnv(p,N,R,rough);
   env=mix(env,e*1.96,(1.-smoothstep(31.,61.,p.y))*(1.-smoothstep(103.,147.,dist)));
 }
 env*=mix(.92,1.78,glazing)*(.54+.46*min(1.,.3+lum(irradiance)));
 float fres=1.-rough*.673;
 c+=(min(vec3(.87),F)+glazing*.057)*env*fres*ao;
 if(rough<.468&&uTier>0&&uMirror<.5&&dist<134.) {
    vec3 mir=blockSpec(p,R,rough);
    c+=mir*(F+.059+glazing*.31)*fres;
 }
 c+=mobile(p,N,V,diffuse,F0,rough)*ao*(1.09+glazing*.38);
 c+=emit;
 c=fogAt(c,p,cameraPosition);
 gl_FragColor=vec4(max(c,vec3(0.)),k==23?.26+.66*fifth(1.-NV):1.);
}
`;
export function cityMaterial(uniforms) {
 return new T.ShaderMaterial({name:'Masonry, glass and street furniture',uniforms,vertexShader:vertex,fragmentShader:fragment});
}

const skyFrag=common+`
varying vec3 vDir;
uniform sampler2D uClouds;
void main(){
 vec3 d=normalize(vDir);
 vec2 q=d.xz/(.48+max(.0,d.y));
 vec3 cloud=texture2D(uClouds,.46+.492*q).rgb;
 float lumC=lum(cloud);
 float horizon=pow(1.-max(0.,d.y),5.);
 vec3 mist=mix(vec3(.003,.008,.015),vec3(.047,.09,.141),horizon);
 vec3 c=mist+vec3(.053,.17,.309)*pow(max(lumC,.001),.71);
 c+=vec3(.007,.031,.042)*smoothstep(.4,.87,-d.z);
 for(int i=0;i<5;i++){
   vec3 v=uEmitter[i].xyz-cameraPosition;
   float cone=sat(dot(d,normalize(v)));
   c+=uRadiance[i].rgb*uRadiance[i].a*pow(cone,19.)*(.037+.059*lumC);
 }
 gl_FragColor=vec4(c,1.);
}
`;
export function sky(scene,uniforms){
 const mat=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,depthTest:true,
  vertexShader:`varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,fragmentShader:skyFrag});
 let m=new T.Mesh(new T.BoxGeometry(2,2,2),mat);m.frustumCulled=false;m.renderOrder=8;scene.add(m);
}

