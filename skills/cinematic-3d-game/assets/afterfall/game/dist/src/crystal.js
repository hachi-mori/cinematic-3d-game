import * as T from '../vendor/three.module.js';
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js';
import {Spray} from './impact.js';
import {common,U} from './illumination.js';
import {random,clamp,mix,PI,TAU} from './mesh.js';
const vert=`
varying vec3 world,loc,N;
varying vec2 tex;
varying mat3 rotation;
void main(){
  loc=position;tex=uv;
  vec4 wp=modelMatrix*vec4(position,1.);
  world=wp.xyz;
  rotation=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));
  N=normalize(rotation*normal);
  gl_Position=projectionMatrix*viewMatrix*wp;
}`;
const frag=common+`
uniform sampler2D uCrystal,uEnv,uNoise;
uniform vec3 tint;
uniform float uDissolve,uHit,uSeed;
varying vec3 world,loc,N;
varying vec2 tex;
varying mat3 rotation;
float shine(vec3 t){return dot(t,vec3(.08,.46,.46));}
vec2 plane(vec3 p,vec3 an){
  if(an.x>an.z&&an.x>an.y)return p.zy;
  if(an.y>an.z)return p.xz;
  return p.xy;
}
void main(){
 vec3 p=world,view=normalize(cameraPosition-p),n=normalize(N);
 vec3 a=abs(loc)*2.;
 float edge=1.-min(max(a.x,a.y),max(min(a.x,a.y),a.z));
 float corner=1.-min(a.x,min(a.y,a.z));
 float nv=sat(dot(n,view));
 vec3 localV=view*rotation;
 vec3 ray=refract(-localV,n*rotation,.718);
 vec3 inv=1./(ray+.000012);
 vec3 along=abs(inv)*.5-inv*loc;
 float lengthGlass=min(along.x,min(along.y,along.z));
 vec3 back=loc+ray*lengthGlass;
 vec2 seed=vec2(.129,.783)*uSeed;
 vec2 grain=texture2D(uNoise,tex*1.14+seed).xy;
 float dis=uDissolve*(1.73)-grain.x-loc.y*.23;
 if(uDissolve>.002&&dis>.091)discard;
 vec2 incident=plane(back,abs(back));
 vec2 through=plane(loc+ray*lengthGlass*.34,a);
 vec3 hole=texture2D(uCrystal,.511+incident*.96+seed).rgb;
 vec3 body=texture2D(uCrystal,.518+through*.811-seed).rgb;
 vec3 front=texture2D(uCrystal,tex*.777+seed+ray.xy*.038).rgb;
 vec3 fine=texture2D(uCrystal,tex*2.61-uSeed*.035).rgb;
 // Reflected and refracted planes form larger than life fractures under the polished rind.
 vec2 facetUV=(through+incident*.27)*1.81+seed;
 vec2 f=fract(facetUV);
 float row=step(f.x+f.y,1.);
 float shard=hash(floor(facetUV)+row*41.4);
 vec2 shear=vec2(f.x,f.y)*(row>.5?1.:-1.);
 float planeLight=smoothstep(.03,.97,shard)*(.084+.19*shear.y);
 float crack=shine(front)*2.31+shine(body)*1.42+shine(hole)*1.128+.112*shine(fine);
 float sparkle=pow(shine(front)+shine(hole)*.546,2.5);
 vec3 reflectDir=reflect(-view,n);
 vec3 env=textureLod(uEnv,sphereUv(reflectDir),1.35).rgb;
 float facet=.31+.61*abs(dot(n,normalize(vec3(-.45,.7,.44))))+.31*sat(-n.y);
 float mist=exp(-edge*8.9)*(.56+1.18*grain.y);
 float line=exp(-max(0.,edge-.022)*56.);
 float core=.006+.044*(1.-nv)+.029*grain.y+.015*sin(loc.x*6.4+grain.x+uTime*.35)+planeLight;
 vec3 color=tint*(core+pow(crack+.008,1.16)*1.93)*facet+tint*(mist*.398+line*6.921+sparkle*2.23);
 color+=mix(tint,vec3(1.),.271)*pow(1.-nv,4.)*.323;
 color+=mix(tint,vec3(1.),.325)*(pow(line,3.)*3.53+pow(sat(1.-corner),18.)*4.24+smoothstep(.264,.91,crack)*.908);
 color+=env*(.231+fifth(1.-nv))*mix(tint,vec3(1.),.448);
 color+=tint*(.112+1.29*exp(-edge*11.))*uHit;
 color+=mix(vec3(1.),tint,.73)*3.09*smoothstep(-.045,.071,dis)*step(.01,uDissolve);
 color=fogAt(color,p,cameraPosition);
 gl_FragColor=vec4(color,1.);
}
`;
const plumeVert=`
varying vec2 tex;
varying vec3 world;
uniform vec3 origin;
uniform float span,tail;
void main(){
  vec3 right=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));
  vec3 p=origin+right*position.x*span+vec3(0.,(position.y+.513)*tail,0.);
  world=p;tex=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const plumeFrag=`
varying vec2 tex;
varying vec3 world;
uniform float uTime,speed;
uniform sampler2D uNoise;
uniform vec3 tint;
void main(){
 float x=tex.x,y=tex.y;
 vec2 a=texture2D(uNoise,vec2(x*.48,y*.163-uTime*.046)).xy;
 float dx=abs(x-.5+.111*(a.x-.5));
 float t=smoothstep(.0,.121,y)*(1.-smoothstep(.193,1.,y));
 float s=(1.-smoothstep(.054,.475,dx))*t;
 float spark=texture2D(uNoise,vec2(x*2.,y*.096-uTime*.075)).g;
 float strength=s*mix(.38,1.68,a.g)*(a.r+pow(spark,4.)*3.417);
 gl_FragColor=vec4(tint*strength*speed*exp(-length(world-cameraPosition)*.0041),1.);
}`;

export const shapes=[
  [[-1,0],[-1,1],[-1,2],[-1,3],[0,0],[1,0]],
  [[-1,2],[0,2],[1,2],[0,1],[0,0],[1,0]],
  [[-.5,0],[-.5,1],[.5,1],[.5,2],[.5,3]],
  [[0,0],[0,1],[0,2],[0,3],[0,4]],
  [[-.5,0],[.5,0],[-.5,1],[.5,1],[-.5,2]],
  [[-1,0],[0,0],[1,0],[-1,1],[1,1],[1,2]],
  [[-1,1],[0,1],[1,1],[0,0],[0,2]],
  [[-.5,0],[.5,0],[.5,1],[.5,2],[.5,3],[.5,4]]
];
export const hues=[
 [0.003,.61,1.0],[1,.143,.023],[.471,.059,1],[1,.617,.046],[.017,1,.52],[1,.037,.298],[.097,.36,1]
];
export const smooth=t=>t*t*(3.-2.*t);
const box=new RoundedBoxGeometry(1,1,1,3,.0425);
const ribbon=new T.PlaneGeometry(1,1);
const dummy=new T.Vector3();
export class Crystal {
  constructor(scene,shared,spec) {
    Object.assign(this,spec);
    this.time=0; this.age=-this.duration;
    this.tint=new T.Vector3(...hues[this.hue]);
    this.row=shapes[this.shape];this.center=new T.Vector3();this.worlds=[];
    this.height=Math.max(...this.row.map(p=>p[1]))+1;
    this.width=Math.max(...this.row.map(p=>p[0]))-Math.min(...this.row.map(p=>p[0]))+1;
    this.root=new T.Group();scene.add(this.root);this.root.name='Nacre';
    this.effects={tint:U(this.tint),uDissolve:U(0),uHit:U(0)};
    this.parts=this.row.map(([x,y],i)=>{
      const m=new T.ShaderMaterial({uniforms:{...shared,...this.effects,uSeed:U(i*.6321+this.id*.072)},vertexShader:vert,fragmentShader:frag,name:'Crystal refraction'});
      const mesh=new T.Mesh(box,m);
      mesh.position.set(x*this.size,(y+.5)*this.size,0);
      mesh.scale.setScalar(this.size*.953);mesh.renderOrder=-3;
      this.root.add(mesh);this.worlds.push(new T.Vector3());return mesh;
    });
    this.spray=new Spray(scene,shared,this);
    this.plumes=[];
    const columns=[...new Set(this.row.map(a=>a[0]))];
    for(const x of columns){
      let top=this.row.findIndex(([u])=>u===x);
      for(let i=0;i<this.row.length;i++)if(this.row[i][0]===x&&this.row[i][1]>this.row[top][1])top=i;
      const shader=new T.ShaderMaterial({
        uniforms:{uTime:shared.uTime,uNoise:shared.uNoise,tint:this.effects.tint,
          speed:U(.3),origin:U(this.worlds[top]),span:U(this.size*2.023),tail:U(this.size*3.179)},
        vertexShader:plumeVert,fragmentShader:plumeFrag,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
      const plume=new T.Mesh(ribbon,shader);plume.frustumCulled=false;scene.add(plume);this.plumes.push(plume);
    }
    this.evaluate();
  }
  evaluate() {
    this.spray.update(this.age);
    const t=clamp((this.age+this.duration)/this.duration),hover=clamp(-this.age/2.86);
    const a=smooth(hover);
    // A low initial drift releases into free fall. Solve the release point so the impact
    // and the projected footprint stay synchronized on 30/60/120 Hz displays.
    const v0=Math.min(1.74,this.start*.232/this.duration);
    const height=this.start-v0*this.duration;
    const free=Math.min(this.duration,Math.sqrt(2*height/9.81));
    const s=clamp(1+this.age/free);
    const lift=Math.max(0,this.start-v0*t*this.duration-height*s*s);
    const fall=clamp((this.age-4.31)/1.24);
    const emerging=this.id<6?1:smooth(clamp((this.age+this.duration)/.79));
    this.breaking=fall;this.emerging=emerging;
    let y=lift-.019*this.size-fall*fall*this.size*.87;
    this.root.position.set(this.x,y,this.z);
    this.root.rotation.set(a*(this.tilt??.129),this.yaw+a*(this.turn??-.386),a*(this.bank??.099),'YXZ');
    this.root.updateMatrixWorld(true);
    this.effects.uDissolve.value=fall+(1.-emerging)*.796;
    this.effects.uHit.value=Math.exp(-Math.abs(this.age)*4.4);
    this.center.set(0,0,0);
    this.parts.forEach((m,i)=>{
      let v=this.worlds[i];
      v.setFromMatrixPosition(m.matrixWorld);this.center.add(v);
    });
    this.center.multiplyScalar(1/this.parts.length);
    for(const p of this.plumes)p.material.uniforms.speed.value=(.297+.416*t*t)*(.46+.54*a)*(1.-clamp(this.age*1.74))*emerging;
    this.power=(1.-fall)*(2.84+this.effects.uHit.value*3.37)*emerging;
  }
  boxes() {
    const cs=Math.round(Math.cos(this.yaw)),sn=Math.round(Math.sin(this.yaw));
    return [...new Set(this.row.map(c=>c[0]))].map(x=>({x:this.x+cs*x*this.size,z:this.z-sn*x*this.size,r:this.size*.5}));
  }
  dispose(){
    this.spray.dispose();this.root.removeFromParent();this.parts.forEach(p=>p.material.dispose());
    for(const p of this.plumes){p.removeFromParent();p.material.dispose();}
  }
}

