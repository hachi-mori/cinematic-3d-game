import * as T from '../vendor/three.module.js';
// Packed Poly Haven scans. Use with bundled r180 and UV-mapped geometry.
// Load once per surface recipe, reuse the returned material across meshes.
export async function scan(name,{repeat=[1,1],normal=.9,roughness=1,color=0xffffff,anisotropy=4,...params}={}){
  if(!['stone','brick','road','pavement'].includes(name))throw Error('Unsupported scan '+name);
  const packed=name==='road'||name==='pavement';
  const loader=new T.TextureLoader();
  const [map,n]=await Promise.all(['.webp','N.jpg'].map(s=>loader.loadAsync(new URL('../assets/'+name+s,import.meta.url).href)));
  for(const tex of [map,n]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.repeat.set(...repeat);tex.anisotropy=anisotropy;
  }
  // RGB photos are sRGB. Packed RGB = diffuse luma, height, roughness. N = tangent X, Y, roughness.
  map.colorSpace=packed?T.NoColorSpace:T.SRGBColorSpace;
  n.colorSpace=T.NoColorSpace;
  const m=new T.MeshStandardMaterial({...params,color,map,normalMap:n,roughnessMap:n,roughness,normalScale:new T.Vector2(normal,normal)});
  m.customProgramCacheKey=()=>packed?'packed-luma-r180':'packed-rgb-r180';
  m.onBeforeCompile=shader=>{
    const chunks=T.ShaderChunk;
    const normals=chunks.normal_fragment_maps.replace('mapN.xy *= normalScale;',
      'mapN.z = sqrt(max(.001,1.0-dot(mapN.xy,mapN.xy))); mapN.xy *= normalScale;');
    const rough=chunks.roughnessmap_fragment.replace('texelRoughness.g','texelRoughness.b');
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',normals)
      .replace('#include <roughnessmap_fragment>',rough);
    if(packed)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'float lumaScan = texture2D(map,vMapUv).r; diffuseColor.rgb *= sRGBTransferEOTF(vec4(vec3(lumaScan),1.0)).rgb;');
  };
  return m;
}
