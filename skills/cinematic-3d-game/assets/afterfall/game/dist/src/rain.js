import * as T from '../vendor/three.module.js';
import {common,field,U} from './illumination.js';
import {lots} from './avenue.js';

const vertex=`
varying vec3 vWorld;
varying vec4 vReflection;
uniform mat4 uMirrorVP;
void main(){
 vWorld=position;
 vReflection=uMirrorVP*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
const fragment=common+field+`
varying vec3 vWorld;
varying vec4 vReflection;
uniform sampler2D uMirrorTex,uRoad,uRoadN,uPavement,uPavementN,uNoise,uGround;
uniform vec2 uMirrorSize;
uniform vec4 uHazards[14],uWarning[14];
float band(float d,float span,float aa){return 1.-smoothstep(span-aa,span+aa,abs(d));}
float period(float d,float s){return abs(fract(d/s+.5)-.5)*s;}
vec3 reflection(vec2 st,vec2 shake,float rough,float puddle){
 vec2 edge=min(st,1.-st);
 float fade=smoothstep(0.,.045,min(edge.x,edge.y));
 float blur=clamp(rough*2.67+log2(max(.39,uMirrorSize.x/930.))*.65,.0,3.76);
 st+=shake;
 vec2 dv=vec2(.0012,rough*rough*.095);
 vec3 ref=textureLod(uMirrorTex,st,blur).rgb;
 if(uTier>0){
   vec3 gathered=textureLod(uMirrorTex,st+dv,blur+.39).rgb+textureLod(uMirrorTex,st-dv,blur+.39).rgb;
   ref=.467*ref+.2665*gathered;
   if(uTier>1){
     gathered=textureLod(uMirrorTex,st+dv*2.04,blur+.76).rgb+textureLod(uMirrorTex,st-dv*2.04,blur+.76).rgb;
     ref=.783*ref+.1085*gathered;
   }
 }
 return ref*fade;
}
void main(){
 vec3 p=vWorld;
 if((abs(p.x-14.04)<1.2&&abs(p.z-26.6)<2.15)||(abs(p.x-57.96)<1.2&&abs(p.z+28.)<2.15))discard;
 vec2 uv=p.xz;
 vec3 V=normalize(cameraPosition-p);
 float d=length(cameraPosition-p),vf=sat(V.y);
 bool slab=p.y>.05;
 vec2 local=uv-vec2(72.*clamp(floor(p.x/72.+.5),0.,1.),72.*clamp(floor(p.z/72.+.5),-1.,1.));
 vec2 ad=abs(local);
 vec2 aa=min(fwidth(uv)*.56,vec2(.585));
 vec3 a=texture2D(uNoise,uv*.039+vec2(.49,.261)).rgb;
 vec3 b=texture2D(uNoise,uv*mat2(.057,.024,-.024,.057)+.76).rgb;
 vec3 c=texture2D(uNoise,uv*.173).rgb;
 vec2 qq=uv*.27;
 vec3 albedo,n;
 if(slab){albedo=texture2D(uPavement,qq).rgb;n=texture2D(uPavementN,qq).rgb;}
 else{albedo=texture2D(uRoad,qq).rgb;n=texture2D(uRoadN,qq).rgb;}
 vec2 normal=n.rg-.50196;
 float aggregate=albedo.x;
 float cracks=smoothstep(.182,.452,albedo.y);
 float storm=a.x*.38+b.y*.209+a.y*.16+c.x*.133+albedo.y*.273+b.z*.038;
 float puddle=(1.-smoothstep(.568,.61,storm))*smoothstep(.136,.288,albedo.y);
 float waterEdge=4.*puddle*(1.-puddle);
 float wet=smoothstep(.48,.764,.994-storm*.725);
 float rough=mix(.387,.212,wet)+.162*(albedo.z-.662)+.064*(b.x-.5);
 float ao=1.;
 vec3 color;
 if(!slab){
   float x=ad.x,z=ad.y;
   float fx=aa.x+.004,fz=aa.y+.004;
   float stripesZ=band(z-6.947,1.741,fz)*band(period(uv.x+.26,1.147),.319,fx)*band(x,10.77,fx);
   float stripesX=band(x-8.841,1.739,fx)*band(period(uv.y-.042,1.147),.319,fz)*band(z,8.771,fz);
   float zebra=max(stripesZ,stripesX);
   float limitZ=band(z-10.62,.162,fz)*band(x,10.36,fx);
   float limitX=band(x-12.68,.162,fx)*band(z,8.16,fz);
   float dashZ=band(x-3.96,.079,fx)*band(period(uv.y+.896,7.43),1.86,fz)*step(12.21,z);
   float dashX=band(z-3.62,.076,fz)*band(period(uv.x+.242,7.43),1.86,fx)*step(14.,x);
   float parkZ=band(x-8.278,.066,fx)*step(12.1,z);
   float parkX=band(z-6.514,.065,fz)*step(14.028,x);
   float line=sat(max(zebra,max(limitZ,limitX))+dashZ+dashX+parkZ+parkX);
   float yellow=sat(band(x-.151,.074,fx)*step(12.12,z)+band(z-.157,.071,fz)*step(14.09,x));
   float sand=smoothstep(.438,.611,albedo.y*.32+c.z*.32+b.y*.242+a.z*.118);
   float paint=max(line,yellow)*sand*cracks;
   vec2 roadDir=z-9.5>x-11.5?uv:uv.yx;
   float rut=period(roadDir.x+.321,3.927);
   float dark=1.-smoothstep(.21,.81,abs(rut-.916));
   float seam=smoothstep(.016,.064,period(roadDir.x+.43,.0+3.928)+.045*(c.y-.5));
   float tar=max(.079,aggregate*1.08-.11);
   color=vec3(.51,.583,.626)*tar*tar*(.804+.46*(a.x-.5)-dark*.092)*(.56+.44*seam)*(.334+.666*cracks);
   color=mix(color,(yellow>.5?vec3(.619,.319,.035):vec3(.625,.636,.627))*(.108+aggregate*1.126),paint);
   rough+=paint*.054;
   puddle*=1.-paint*.384;
   float gutter=abs(max(11.5-x,9.5-z));
   puddle=max(puddle,(1.-smoothstep(.127,.423,gutter))*smoothstep(.321,.58,b.x));
   ao*=.61+.39*smoothstep(.03,.37,gutter);
   normal*=.79+.37*dark;
 }else{
   vec2 f=abs(fract(uv/1.51+vec2(.34,.11))-.5)*1.51;
   float joint=min(f.x,f.y);
   float gap=smoothstep(.004,.022+min(.06,length(aa)),joint+.009*(c.g-.53));
   float tone=hash(floor(uv/1.51+vec2(.34,.11)))*.35+.786;
   color=vec3(.885,.85,.797)*aggregate*aggregate*(.94+.35*b.r)*tone;
   color*=.34+.66*gap;
   float border=min(ad.x-11.5,ad.y-9.5);
   if(border<.241)color*=1.356;
   if(abs(border-.236)<.013)color*=.42;
   normal=normal*2.+vec2(.023,-.018)*(1.-gap);
   rough=.276+.17*a.g+.093*n.b;
   puddle=(1.-smoothstep(.511,.58,storm))*.716;
   wet*=.78;
 }
 rough=clamp(mix(rough,.028,puddle),.019,.812);
 vec2 fine=normal+vec2(c.y-.5,c.z-.5)*.121;
 vec2 slope=(vec2(a.y,b.y)-.5)*.069+vec2(c.x-.5,c.y-.5)*.034;
 vec2 sig=mix(fine*1.162+slope,slope*.107+normal*.019,puddle);
 sig+=waterEdge*vec2(c.y-.5,c.x-.5)*.156;
 // Subtle radial ripples only on patches of standing water.
 if(puddle>.05&&uTier>0){
   vec2 cell=uv*1.513;
   float seed=hash(floor(cell));
   float age=fract(.738*uTime+seed);
   vec2 diff=fract(cell)-.5;
   float radius=length(diff);
   float ds=radius-age*.376;
   float ring=sin(ds*161.)*exp(-1098.*ds*ds)*(1.-age);
   sig+=diff*(.052*ring*puddle*step(.738,seed)*(1.-smoothstep(6.,29.,d)));
 }
 vec3 N=normalize(vec3(sig.x,1.,sig.y));
 vec2 st=vReflection.xy/vReflection.w*.5+.5;
 vec3 localN=mat3(viewMatrix)*vec3(sig.x,0.,sig.y);
 vec2 shake=vec2(localN.x*.066,(dot(V.xz,sig)+localN.y)*.167)*(1.-.62*smoothstep(14.,78.,d));
 float distHit=length(uv-uStrike.xz);
 float ring=1.-smoothstep(.03,1.494,abs(distHit-uStrike.y));
 float wave=sin((distHit-uStrike.y)*7.56)*ring*uStrike.w;
 shake+=wave*vec2((uv.x-uStrike.x)*.019,.087)*(1.+c.r)*.479;
 vec3 reflected=reflection(st,shake,rough,puddle);
 vec2 lut=lightUV(p);
 vec3 baked=texture2D(uGround,lut).rgb;
 baked=3.*baked*baked;
 float drawn=smoothstep(.0,.029,min(min(lut.x,lut.y),min(1.-lut.x,1.-lut.y)));
 baked=mix(vec3(.059,.078,.108),baked,drawn);
 vec3 lit=baked*.323;
 float wetF=sat(.58*wet+.783*puddle);
 float strength=mix(.078,.35,wetF)+.656*fifth(1.-vf);
 strength*=mix(.447,1.,wetF);
 vec3 result=color*lit*(1.-.48*wetF);
 result+=mobile(p,N,V,color*(1.-.44*puddle),vec3(.038),rough);
 result+=reflected*strength*(.322+.678*cracks);
 // A stretched specular lobe covers the rough aggregate between puddles. The
 // planar pass alone would only reflect the source at one grazing angle.
 if(!slab&&uTier>0){
   vec2 rv=normalize(-V.xz+.000001);
   float mottled=clamp(.71+1.514*(b.y-.5)+.773*(c.y-.5)+.625*(n.g-.5),.048,1.6);
   float surface=(.51+.49*cracks)*(1.-.32*puddle)*mottled;
   for(int i=0;i<6;i++){
     vec3 light=uEmitter[i].xyz-p;
     float side=dot(light.xz,vec2(-rv.y,rv.x));
     float forward=dot(light.xz,rv);
     float size=uEmitter[i].w;
     float width=(.389+abs(forward)*.055+.165*size)*(.86+.51*rough);
     float plasma=exp(-.992*sq((side+dot(rv,sig)*8.)/width));
     float elevation=sat(light.y/(abs(forward)+2.));
     float intensity=uRadiance[i].a*size*size/(56.+dot(light,light));
     float streakMask=plasma*smoothstep(-.5,5.,forward)*smoothstep(2.1,12.,d);
     result+=uRadiance[i].rgb*intensity*streakMask*surface*(.647+.89*(1.-elevation));
   }
 }
 if(uTier>0){
   vec3 E,L,I;probe(p,vec3(0,1,0),E,L,I);
   vec3 D=normalize(L+.0003);
   result+=min(baked,E)*.026*ggx(N,V,D,rough+.109)*length(L);
 }
 float dg=length(p.xz-uGel.xz);
 result*=.254+.746*smoothstep(2.713,5.463,dg);
 for(int i=0;i<14;i++){
    vec4 h=uHazards[i];
    if(h.z<.01)break;
    vec2 delta=abs(uv-h.xy)-h.z;
    float sd=max(delta.x,delta.y);
    float satMask=1.-smoothstep(-.22,.83,sd);
    vec4 warn=uWarning[i];
    float fraction=h.w;
    float pulse=.57+.43*sin(uTime*(8.+7.*fraction)+uv.x*.41+uv.y*.051);
    float border=1.-smoothstep(.051,.227+length(aa),abs(sd));
    float diag=step(.52,fract((uv.x-uv.y)*.719));
    result*=1.-satMask*.84*warn.w;
    result+=warn.rgb*(border*(.7+diag*.48)*(.21+.64*fraction)+.097*satMask*pulse)*fraction;
    result*=1.-(.76*warn.w)*exp(-max(.0,sd)*5.6);
 }

 result+=vec3(.55,.773,.848)*uStrike.w*ring*.345;
 result=fogAt(result*ao,p,cameraPosition);
 gl_FragColor=vec4(max(vec3(0.),result),1.);
}
`;
export function createGround(scene,uniforms){
 const positions=[],indices=[];
 function add(x,z,w,d,y){
   const i=positions.length/3;
   positions.push(x-w/2,y,z+d/2,x+w/2,y,z+d/2,x+w/2,y,z-d/2,x-w/2,y,z-d/2);
   indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 add(36,0,540,540,0);
 for(const {x,z,w,d} of lots)add(x,z,w+9,d+9,.15);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,name:'After rain'});
 const ground=new T.Mesh(g,material);ground.layers.set(1);ground.renderOrder=1;scene.add(ground);return ground;
}

