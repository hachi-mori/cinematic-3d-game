import * as T from '../vendor/three.module.js';
import {U} from './illumination.js';
import {target} from './finish.js';

// Screen-space contact shading and a depth-tested temporal resolve.
// Floating point history stores linear depth in alpha for disocclusion.
const vertex=`varying vec2 vUv;
void main(){gl_Position=vec4(position.xy,0.,1.);vUv=position.xy*.5+.5;}`;
const decode=`
uniform highp sampler2D uDepth;
uniform vec2 uNearFar,uPix,uLens,uOffset;
uniform float uFrame;
varying vec2 vUv;
float distanceAt(float t){return uNearFar.x*uNearFar.y/max(.00001,uNearFar.y-t*(uNearFar.y-uNearFar.x));}
vec3 viewPos(vec2 st){
  // Match the coordinate used for unprojection to the depth sample's texel center.
  st=(floor(st/uPix)+.5)*uPix;
  float d=distanceAt(textureLod(uDepth,st,0.).r);
  return vec3((st*2.-1.+uOffset)*uLens,-1.)*d;
}
`;
const occlusion=decode+`
float noise(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711056,.00583715))));}
void main(){
  vec2 uv=min(1.-.5*uPix,(2.*floor(gl_FragCoord.xy)+.5)*uPix);
  vec3 C=viewPos(uv);
  float Z=-C.z;
  if(Z>65.){gl_FragColor=vec4(1.,Z,0.,1.);return;}
  vec3 east=viewPos(uv+vec2(uPix.x,0.))-C;
  vec3 west=C-viewPos(uv-vec2(uPix.x,0.));
  vec3 north=viewPos(uv+vec2(0.,uPix.y))-C;
  vec3 south=C-viewPos(uv-vec2(0.,uPix.y));
  vec3 dx=abs(east.z)<abs(west.z)?east:west;
  vec3 dy=abs(north.z)<abs(south.z)?north:south;
  vec3 n=cross(dx,dy);
  n*=inversesqrt(max(dot(n,n),1e-12));
  float s=noise(gl_FragCoord.xy+mod(uFrame,8.)*.9573);
  float angle=s*6.2831853;
  vec2 dir=vec2(cos(angle),sin(angle));
  mat2 spiral=mat2(-.737369,.67549,-.67549,-.737369);
  float radius=clamp(.52+.052*Z,.49,2.13);
  vec2 stepUV=min(vec2(.158),radius/(2.*uLens*Z));
  float shade=0.;
  for(int i=0;i<14;i++){
    float t=(float(i)+.44+s*.56)/14.;
    vec2 st=uv+dir*max(uPix*1.8,stepUV*(.09*t+.91*t*t));
    vec3 dv=viewPos(st)-C;
    float d2=dot(dv,dv)+.00001;
    float omega=max(0.,(dot(dv,n)-(.0045+Z*.00091))*inversesqrt(d2)-.034);
    shade+=omega*max(0.,1.-d2/(radius*radius));
    dir=spiral*dir;
  }
  float ao=exp(-shade*.296);
  gl_FragColor=vec4(mix(ao,1.,smoothstep(28.,65.,Z)),Z,0.,1.);
}
`;

const resolve=decode+`
uniform sampler2D uCurrent,uLast,uContact;
uniform mat4 uReproject;
uniform float uMix,uAO;
float lum(vec3 c){return dot(c,vec3(.23,.654,.116));}
vec3 film(vec3 c){return c/(.41+lum(c));}
vec3 unf(vec3 c){return c*.41/max(.026,1.-lum(c));}
void main(){
  vec2 p=vUv;
  float d=texture2D(uDepth,p).r,z=distanceAt(d);
  vec3 c=texture2D(uCurrent,p).rgb;
  float ao=1.;
  if(z<65.&&uAO>.01){
    float w=0.,sum=0.;
    for(int i=0;i<4;i++){
       vec2 offset=vec2(i%2,i/2)-.5;
       vec2 value=textureLod(uContact,p+offset*uPix*2.,0.).rg;
       float k=1./(.091+abs(value.y-z)*6./(.7+.076*z));
       w+=k;sum+=value.x*k;
    }
    ao=mix(1.,clamp(sum/max(.001,w),.36,1.),uAO*(1.-smoothstep(.33,1.48,lum(c))));
  }
  c*=ao;
  vec4 prev=uReproject*vec4(p*2.-1.,d*2.-1.,1.);
  vec2 st=prev.xy/prev.w*.5+.5;
  float coeff=uMix;
  if(prev.w<=0.||any(lessThan(st,vec2(.001)))||any(greaterThan(st,vec2(.999))))coeff=0.;
  float oldZ=distanceAt(prev.z/prev.w*.5+.5);
  vec4 old=texture2D(uLast,st);
  float delta=abs(oldZ-old.a);
  coeff*=1.-.899*smoothstep(.116,.67,delta/(.521+.066*z));
  vec3 fc=film(c),history=film(old.rgb);
  vec3 a=film(texture2D(uCurrent,p+vec2(uPix.x,0.)).rgb*ao);
  vec3 b=film(texture2D(uCurrent,p-vec2(uPix.x,0.)).rgb*ao);
  vec3 e=film(texture2D(uCurrent,p+vec2(0.,uPix.y)).rgb*ao);
  vec3 f=film(texture2D(uCurrent,p-vec2(0.,uPix.y)).rgb*ao);
  vec3 low=min(fc,min(min(a,b),min(e,f))), high=max(fc,max(max(a,b),max(e,f)));
  vec3 ext=vec3(.016)+.069*(high-low);
  history=clamp(history,low-ext,high+ext);
  float m=length((p-st)/uPix);
  float reactive=smoothstep(.076,.46,abs(lum(history)-lum(fc)));
  coeff*=1.-(.165*reactive+.321*smoothstep(1.,41.,m));
  vec3 corrected=unf(mix(fc,history,coeff));
  gl_FragColor=vec4(clamp(corrected,0.,32.),min(z,580.));
}
`;

const shift=[[.11,-.16667],[-.25,.16667],[.25,-.38889],[-.375,-.05556],[.125,.27778],[-.125,-.27778],[.375,.05556],[-.4375,.38889]];
export class Temporal {
  constructor(engine){
    this.g=engine;
    let depth=new T.DepthTexture(2,2,T.UnsignedIntType);depth.magFilter=depth.minFilter=T.NearestFilter;
    engine.color.depthTexture=depth;
    this.a=target(2,2,engine.format);this.b=target(2,2,engine.format);this.oc=target(2,2,engine.format);
    this.oc.texture.minFilter=this.oc.texture.magFilter=T.NearestFilter;
    const u=this.u={uDepth:U(depth),uNearFar:U(new T.Vector2()),uPix:U(new T.Vector2()),uLens:U(new T.Vector2()),uOffset:U(new T.Vector2()),
        uReproject:U(new T.Matrix4()),uCurrent:U(engine.color.texture),uLast:U(this.a.texture),uContact:U(this.oc.texture),
        uFrame:engine.u.uFrame,uMix:U(0),uAO:U(.894)};
    const pass=fragmentShader=>new T.ShaderMaterial({vertexShader:vertex,uniforms:u,fragmentShader,depthTest:false,depthWrite:false});
    this.read=pass(occlusion);this.merge=pass(resolve);
    this.current=new T.Matrix4();this.previous=new T.Matrix4();this.inv=new T.Matrix4();
    this.initial=true;this.enabled=true;
  }
  resize(w,h,tier){
    this.initial=true;this.used=this.g.hdr&&tier>=2;
    this.a.setSize(this.used?w:2,this.used?h:2);this.b.setSize(this.used?w:2,this.used?h:2);
    this.oc.setSize(this.used?Math.ceil(w/2):2,this.used?Math.ceil(h/2):2);
    this.u.uPix.value.set(1/w,1/h);
  }
  begin(c){
    if(!this.used||!this.enabled)return;
    const {width:w,height:h,frames}=this.g;
    const s=shift[frames%8];
    const pr=c.projectionMatrix,v=pr.elements;
    v[8]=s[0]*1.822/w;v[9]=s[1]*1.822/h;
    c.projectionMatrixInverse.copy(pr).invert();
    this.current.multiplyMatrices(pr,c.matrixWorldInverse);
    this.inv.copy(this.current).invert();
    this.u.uReproject.value.multiplyMatrices(this.previous,this.inv);
    this.u.uNearFar.value.set(c.near,c.far);
    this.u.uLens.value.set(1/v[0],1/v[5]);this.u.uOffset.value.set(v[8],v[9]);
    this.u.uMix.value=this.initial?0:.684;
  }
  filter(){
    const {color,post,r,camera}=this.g;
    if(!this.used||!this.enabled)return color;
    this.u.uLast.value=this.a.texture;
    const run=(m,t)=>{post.full.material=m;r.setRenderTarget(t);r.render(post.full,post.camera);};
    run(this.read,this.oc);run(this.merge,this.b);
    let swap=this.a;this.a=this.b;this.b=swap;
    this.previous.copy(this.current);this.initial=false;
    camera.updateProjectionMatrix();
    return this.a;
  }
}

