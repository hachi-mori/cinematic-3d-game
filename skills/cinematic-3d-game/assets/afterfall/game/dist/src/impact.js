import * as T from '../vendor/three.module.js';
import {U} from './illumination.js';
import {random} from './mesh.js';

// A short jet of water around each exposed contact edge and a rolling bank of
// vapor. The GPU integrates ballistic flight and drag from the impact clock.
function batch(count,seed){
  const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1);
  g.index=plane.index;
  g.setAttribute('position',plane.getAttribute('position'));
  g.setAttribute('uv',plane.getAttribute('uv'));
  const a=new Float32Array(count*4),b=new Float32Array(count*4);
  const rng=random(seed);
  for(let i=0;i<a.length;i++){a[i]=rng();b[i]=rng();}
  g.setAttribute('aSeed',new T.InstancedBufferAttribute(a,4));
  g.setAttribute('aJet',new T.InstancedBufferAttribute(b,4));
  g.instanceCount=count;
  return g;
}
const cloud=batch(29,712),droplets=batch(476,99433);
const vs=`
uniform float age,radius,uSeed;
uniform vec3 tint;
attribute vec4 aSeed,aJet;
varying vec4 vFoam;
varying vec2 q,seed;
varying float y;
void main(){
  vec4 a=fract(aSeed+vec4(.319,.731,.916,.586)*uSeed);
  float side=floor(a.x*4.)*1.570796327;
  vec2 dir=vec2(sin(side),cos(side)),across=vec2(dir.y,-dir.x);
  vec2 src=(dir+across*(2.*a.y-1.))*radius;
  vec2 jet=normalize(dir+across*(aJet.x-.5)*1.63);
  float u=age-.131*a.z*a.z;
  float t=max(0.,u);
  vec3 p;
  vec2 sz;
  float opacity;
  vec3 rgb;
  q=uv*2.-1.;
  seed=a.xy;
  #ifdef VAPOR
    vec2 xz=src+jet*(.167+(1.-exp(-t*2.7))*(1.63+4.51*a.w));
    p=vec3(xz.x,.267+(1.52+2.6*aJet.z)*t/(1.+t*1.227),xz.y);
    float ds=(.736+aJet.y*.564)*(.71+6.918*t/(.39+t));
    sz=vec2(ds,ds*(.334+.53*aJet.w));
    opacity=smoothstep(-.017,.078,u)*(1.-smoothstep(.12,1.422+.539*aJet.y,t));
    rgb=mix(vec3(.14,.187,.22),.305*tint,.526)+tint*(1.7*exp(-6.54*t)+.21*aJet.w);
  #else
    float pulse=7.1+24.3*a.w;
    vec2 xz=src+jet*((1.-exp(-t*2.213))*.452*pulse);
    float up=1.26+6.282*aJet.y*aJet.y;
    float height=.037+up*t-4.902*t*t;
    p=vec3(xz.x,height,xz.y);
    sz=vec2(.014+.059*aJet.z*aJet.z,.071+.116*aJet.z+.16*aSeed.y);
    opacity=step(0.,u)*step(.002,height)*(1.-smoothstep(.39,1.34,t));
    rgb=mix(tint,vec3(1.),.076+.47*aJet.w)*(.621+4.743*pow(aSeed.x,4.)+.198*exp(-6.*t));
  #endif
  vec4 point=modelMatrix*vec4(p,1.);
  vec4 v=viewMatrix*point;
  #ifdef VAPOR
    v.xy+=position.xy*sz;
    y=point.y+position.y*sz.y;
  #else
    vec3 velocity=vec3(jet.x*pulse*exp(-t*2.213),up-9.804*t,jet.y*pulse*exp(-t*2.213));
    vec3 delta=mat3(modelViewMatrix)*velocity;
    vec2 dv=normalize(delta.xy+v.xy*delta.z/max(.1,-v.z)+.001);
    v.xy+=dv*position.y*sz.y+vec2(dv.y,-dv.x)*position.x*sz.x;
    y=point.y;
  #endif
  vFoam=vec4(rgb,opacity*smoothstep(.58,2.51,-v.z)*exp(-length(v.xyz)*.01));
  gl_Position=projectionMatrix*v;
}`;
const fs=`
uniform sampler2D uNoise;
uniform float age;
varying vec4 vFoam;
varying vec2 q,seed;
varying float y;
void main(){
  if(y<.002||vFoam.a<.001)discard;
  float r=dot(q,q);
  #ifdef VAPOR
   vec2 uv=q*.109+seed-vec2(0.,age*.057);
   vec3 n=texture2D(uNoise,uv).rgb;
   vec3 k=texture2D(uNoise,uv*1.911+n.xy*.088).rgb;
   float f=dot(n,vec3(.328,.223,.129))+dot(k,vec3(.152,.087,.081));
   float m=(1.-smoothstep(.0,.97,r))*smoothstep(.273,.71,f)*smoothstep(.0,.369,y);
   gl_FragColor=vec4(vFoam.rgb*(.611+f*.61),vFoam.a*m*.46);
  #else
   float m=(1.-smoothstep(.003,.94,r));
   gl_FragColor=vec4(vFoam.rgb*vFoam.a*m*.87,1.);
  #endif
}`;
export class Spray {
  constructor(scene,shared,source){
    this.group=new T.Group();
    this.group.position.set(source.x,0,source.z);
    this.group.rotation.y=source.yaw;
    this.age=U(source.age);
    this.materials=[];
    for(const [x,row] of source.row)if(!row){
      const uniforms={uNoise:shared.uNoise,tint:source.effects.tint,age:this.age,
        radius:U(source.size*.482),uSeed:U(source.id*.171+x*2.48)};
      for(const fog of [true,false]){
        const m=new T.ShaderMaterial({
          uniforms,vertexShader:vs,fragmentShader:fs,defines:fog?{VAPOR:1}:{},
          depthWrite:false,transparent:true,blending:fog?T.NormalBlending:T.AdditiveBlending,
          name:fog?'Impact vapor':'Water spray'
        });
        this.materials.push(m);
        const mesh=new T.Mesh(fog?cloud:droplets,m);
        mesh.position.x=x*source.size;
        mesh.frustumCulled=false;mesh.renderOrder=fog?14:15;
        this.group.add(mesh);
      }
    }
    scene.add(this.group);
  }
  update(t){
    this.group.visible=t>-.001&&t<2.;
    this.age.value=t;
  }
  dispose(){
    this.group.removeFromParent();
    for(let item of this.materials)item.dispose();
  }
}

