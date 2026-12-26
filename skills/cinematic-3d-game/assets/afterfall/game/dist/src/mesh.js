// Static scene builder. One 32-byte vertex format for architecture, street furniture and vehicles.
import * as T from '../vendor/three.module.js';

export function random(seed) {
  let s=seed|0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)|0; return (s>>>0)/4294967296;};
}
export const PI=Math.PI, DEG=PI/180, TAU=2*PI;
export const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(x,h));
export const mix=(x,y,t)=>x+(y-x)*t;
export const color=c=>typeof c==='number'?new T.Color(c).toArray():c;
export const mul=(c,b)=>color(c).map(x=>x*b);
export const M={
  plain:0,brick:1,stone:2,metal:3,glass:4,shop:5,ad:6,sign:7,office:8,tower:9,ornament:10,
  props:11,curb:12,asphalt:13,fan:14,shutter:15,awning:16,grille:17,light:18,police:19,roadSign:20,rooftop:21,poster:22,bridgePane:23
};
const packed=(c,f)=>Math.round(255*Math.sqrt(clamp(c/f)));
export function material(c=0x808080,rough=.68,metal=0,kind=0,emission=[0,0,0]){
  const b=color(c),e=color(emission);
  return [kind,packed(b[0],1),packed(b[1],1),packed(b[2],1),clamp(rough)*255,
    packed(e[0],16),packed(e[1],16),packed(e[2],16),clamp(metal)*255];
}
export function lit(c,k=1,kind=M.light){return material(0x191d20,.3,.05,kind,mul(c,k))}
export const rectUV=(i,nx,ny,pad=.008)=>[(i%nx+pad)/nx,1-(Math.floor(i/nx)+1-pad)/ny,(i%nx+1-pad)/nx,1-(Math.floor(i/nx)+pad)/ny];
export const ONE=[0,0,1,1];

function grow(arr,n) {
  let a=new arr.constructor(Math.max(n,(arr.length*1.6)|0));
  a.set(arr);return a;
}
class Bucket {
  constructor(key,range,mirror) {
    this.key=key; this.range=range; this.mirror=mirror; this.i=0; this.v=0;
    this.data=new Float32Array(5*256); this.params=new Uint8Array(12*256); this.indices=new Uint32Array(384);
  }
  prepare(n,i){
    if(this.data.length<(this.v+n)*5){
      this.data=grow(this.data,(this.v+n)*5);this.params=grow(this.params,(this.v+n)*12);
    }
    if(this.indices.length<this.i+i)this.indices=grow(this.indices,this.i+i);
  }
  vert(x,y,z,nx,ny,nz,u,v,m) {
    let j=this.v++,k=5*j,p=this.data;
    p[k]=x;p[k+1]=y;p[k+2]=z;p[k+3]=u;p[k+4]=v;
    k=j*12;p=this.params;
    p[k]=(nx+1)*127.49+.5;p[k+1]=(ny+1)*127.49+.5;p[k+2]=(nz+1)*127.49+.5;
    for(let l=0;l<9;l++)p[k+3+l]=m[l];
  }
  quadIndex(){
    let a=this.indices,i=this.i,n=this.v;
    a[i]=n;a[i+1]=n+1;a[i+2]=n+2;a[i+3]=n;a[i+4]=n+2;a[i+5]=n+3;this.i+=6;
  }
  mesh(mat) {
    let g=new T.BufferGeometry();
    let floats=new T.InterleavedBuffer(this.data.slice(0,this.v*5),5), bytes=new T.InterleavedBuffer(this.params.slice(0,this.v*12),12);
    g.setAttribute('position',new T.InterleavedBufferAttribute(floats,3,0));
    g.setAttribute('uv',new T.InterleavedBufferAttribute(floats,2,3));
    for(let [a,i] of [['aN',0],['aC',4],['aE',8]])g.setAttribute(a,new T.InterleavedBufferAttribute(bytes,4,i,true));
    const ind=this.indices.subarray(0,this.i);
    g.setIndex(this.v<65536?new T.Uint16BufferAttribute(ind,1):new T.Uint32BufferAttribute(ind,1));
    g.computeBoundingBox();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,mat);mesh.name=this.key;mesh.userData.limit=this.range;
    if(!this.mirror)mesh.layers.set(1);
    return mesh;
  }
}
const N0=[0,0,1], N1=[1,0,0], N2=[0,0,-1], N3=[-1,0,0], N4=[0,1,0], N5=[0,-1,0];

export class Builder {
  constructor(baking=false){
    this.baking=baking; this.groups=new Map(); this.rects=[];this.obstacles=[]; this.lamps=[];this.beams=[];this.halos=[];this.vapor=[];this.signUV={};
    this.group('city');
  }
  group(name,range=0,mirror=true){
    let b=this.groups.get(name);
    if(!b){b=new Bucket(name,range,mirror);this.groups.set(name,b);}
    this.current=b;
    return b;
  }
  frame(x=0,y=0,z=0,dy=0){ return new Frame(this,x,y,z,dy); }
  rect(x,z,w,d,building=false,dy=0){
    const ob={x,z,w,d,dy,c:Math.cos(dy),s:Math.sin(dy)};
    (building?this.rects:this.obstacles).push(ob);return ob;
  }
  finish(scene,mat) {
    let meshes=[], vertices=0,triangles=0;
    for(let b of this.groups.values())if(b.i>0){
      const mesh=b.mesh(mat);scene.add(mesh);meshes.push(mesh);
      vertices+=b.v;triangles+=b.i/3;
    }
    this.groups.clear();return {meshes,vertices,triangles};
  }
}
export class Frame {
  constructor(b,x,y,z,dy) {this.b=b;this.x=x;this.y=y;this.z=z;this.r=dy;this.c=Math.cos(dy);this.s=Math.sin(dy)}
  point(x,y,z){return [this.x+this.c*x+this.s*z,this.y+y,this.z-this.s*x+this.c*z];}
  sub(x,y,z,r=0){return new Frame(this.b,...this.point(x,y,z),this.r+r)}
  rect(x,z,w,d,building=false){const p=this.point(x,0,z);return this.b.rect(p[0],p[2],w,d,building,this.r)}
  light(x,y,z,c,power,r=1,fall=0){this.b.lamps.push([...this.point(x,y,z),...mul(c,power),r,fall]);}
  halo(x,y,z,c,power,size,axis=0){this.b.halos.push([...this.point(x,y,z),...mul(c,power),size,axis]);}
  beam(x,y,z,c,power,length,radius,direction=[0,-1,0],tip=.2){
    const [a,b,d]=direction;
    this.b.beams.push([...this.point(x,y,z),...mul(c,power),length,radius,this.c*a+this.s*d,b,-this.s*a+this.c*d,tip]);
  }
  quad(a,b,c,d,n,m,uv=ONE){
    const bucket=this.b.current, cs=this.c,sn=this.s,nx=cs*n[0]+sn*n[2],ny=n[1],nz=-sn*n[0]+cs*n[2];
    bucket.prepare(4,6);bucket.quadIndex();
    for(let i=0;i<4;i++){
      const p=i===0?a:i===1?b:i===2?c:d;
      bucket.vert(this.x+cs*p[0]+sn*p[2],this.y+p[1],this.z-sn*p[0]+cs*p[2],nx,ny,nz,uv[i===0||i===3?0:2],uv[i<2?1:3],m);
    }
  }
  face(x,y,z,w,h,m,uv=ONE){
    let a=x-w*.5,b=x+w*.5,c=y-h*.5,d=y+h*.5;
    this.quad([a,c,z],[b,c,z],[b,d,z],[a,d,z],N0,m,uv);
  }
  top(x,y,z,w,d,m,uv=ONE){
    let a=x-w*.5,b=x+w*.5,c=z-d*.5,f=z+d*.5;
    this.quad([a,y,f],[b,y,f],[b,y,c],[a,y,c],N4,m,uv);
  }
  box(x,y,z,w,h,d,m,sides=63){
    const l=x-w*.5,r=x+w*.5,a=y-h*.5,b=y+h*.5,f=z+d*.5,k=z-d*.5;
    const p=[l,a,f],q=[r,a,f],u=[r,b,f],v=[l,b,f],P=[l,a,k],Q=[r,a,k],U=[r,b,k],V=[l,b,k];
    if(sides&1)this.quad(p,q,u,v,N0,m);
    if(sides&2)this.quad(q,Q,U,u,N1,m);
    if(sides&4)this.quad(Q,P,V,U,N2,m);
    if(sides&8)this.quad(P,p,v,V,N3,m);
    if(sides&16)this.quad(v,u,U,V,N4,m);
    if(sides&32)this.quad(P,Q,q,p,N5,m);
  }
  rod(a,b,r,m,segments=7,r2=r,caps=false) {
    const v1=new T.Vector3(...a),v2=new T.Vector3(...b),ax=v2.clone().sub(v1).normalize();
    let right=(Math.abs(ax.y)>.99?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).cross(ax).normalize();
    const up=ax.clone().cross(right),p=(v,x,k)=>v.clone().addScaledVector(x,k).toArray();
    const norm=i=>right.clone().multiplyScalar(Math.cos(TAU*i/segments)).addScaledVector(up,Math.sin(TAU*i/segments));
    let n=norm(0);
    for(let i=0;i<segments;i++){
      const s=norm(i+1),l=p(v1,n,r),q=p(v1,s,r),u=p(v2,s,r2),v=p(v2,n,r2);
      this.quad(l,q,u,v,n.clone().add(s).normalize().toArray(),m);
      if(caps){this.quad(l,a,a,q,ax.clone().negate().toArray(),m);this.quad(v,u,b,b,ax.toArray(),m);}
      n=s;
    }
  }
  // Flatten a reusable model into the packed stream. No GPU allocations per part.
  add(object,extraKind=0) {
    const basis=new T.Matrix4().makeRotationY(this.r).setPosition(this.x,this.y,this.z);
    object.updateMatrixWorld(true);
    const bucket=this.b.current, p=new T.Vector3(),n=new T.Vector3();
    object.traverse(obj=>{
      if(!obj.isMesh||!obj.visible)return;
      const g=obj.geometry,t=basis.clone().multiply(obj.matrixWorld),normal=new T.Matrix3().getNormalMatrix(t);
      const {position,normal:ns,uv,color:co}=g.attributes,ind=g.index?.array, flip=t.determinant()<0;
      const materials=Array.isArray(obj.material)?obj.material:[obj.material];
      const sections=materials.length>1?g.groups:[{start:0,count:ind?.length||position.count,materialIndex:0}];
      for(const sec of sections){
        const mat=materials[sec.materialIndex]||materials[0]; if(!mat?.visible)continue;
        const c=mat.color?.toArray()||[1,1,1],e=mat.emissive?mul(mat.emissive.toArray(),mat.emissiveIntensity):mat.isMeshBasicMaterial?c:[0,0,0];
        if(mat.map)this.b.propAtlas=mat.map;
        const kind=mat.map?M.props:(mat.name==='Beacon red'||mat.name==='Beacon blue')?M.police:extraKind||((mat.metalness||0)>.35?M.glass:0);
        const m=material(c,mat.roughness??.5,mat.metalness??0,kind,e),base=bucket.v;
        const repeat=sections.length>1, count=repeat?sec.count:position.count;
        bucket.prepare(count,sec.count);
        for(let k=0;k<count;k++){
          const i=repeat?(ind?ind[sec.start+k]:sec.start+k):k;
          p.fromBufferAttribute(position,i).applyMatrix4(t);
          if(ns)n.fromBufferAttribute(ns,i).applyMatrix3(normal).normalize();else n.set(0,1,0);
          if(co&&mat.vertexColors){
            m[1]=packed(c[0]*co.getX(i),1);m[2]=packed(c[1]*co.getY(i),1);m[3]=packed(c[2]*co.getZ(i),1);
          }
          bucket.vert(p.x,p.y,p.z,n.x,n.y,n.z,uv?uv.getX(i):0,uv?uv.getY(i):0,m);
        }
        for(let k=0;k<sec.count;k++){
          const j=flip?(k%3===0?k:k%3===1?k+1:k-1):k;
          bucket.indices[bucket.i++]=base+(repeat||!ind?j:ind[j]);
        }
      }
    });
  }
}

