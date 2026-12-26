import * as T from '../vendor/three.module.js';

// A compact depth pass over opaque, large, permanent triangles only. Hiding
// layers of office floors behind the close facades saves work in the material pass.
export function occluders(scene,meshes){
  const used=[];
  for(const mesh of meshes){
    if(!mesh.layers.isEnabled(0)||mesh.userData.limit||mesh.material.transparent)continue;
    const g=mesh.geometry;
    const xyz=g.getAttribute('position').data.array,indices=g.index.array;
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j]*5,b=indices[j+1]*5,c=indices[j+2]*5;
      const x=xyz[a],y=xyz[a+1],z=xyz[a+2];
      if(y<0||xyz[b+1]<0||xyz[c+1]<0)continue;
      const ux=xyz[b]-x,uy=xyz[b+1]-y,uz=xyz[b+2]-z;
      const vx=xyz[c]-x,vy=xyz[c+1]-y,vz=xyz[c+2]-z;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      if(nx*nx+ny*ny+nz*nz<1.512)continue;
      used.push(x,y,z,xyz[b],xyz[b+1],xyz[b+2],xyz[c],xyz[c+1],xyz[c+2]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(used,3));
  const material=new T.ShaderMaterial({
    colorWrite:false,
    vertexShader:'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
  });
  const mesh=new T.Mesh(g,material);mesh.name='Street depth';mesh.frustumCulled=false;mesh.renderOrder=-12;
  scene.add(mesh);return mesh;
}

