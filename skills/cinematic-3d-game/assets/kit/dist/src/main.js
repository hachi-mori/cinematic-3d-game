// Calibration only. Replace this file and the page title with the requested game.
import {Film,T} from './film.js';
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js';
const film=new Film(document.querySelector('canvas'));
const {scene,camera}=film;
scene.background=new T.Color(0x334453);
camera.position.set(2.7,1.42,4.55);
camera.lookAt(0,.6,0);
const add=(geometry,material,x,y,z)=>{
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial(material));
  mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh;
};
add(new RoundedBoxGeometry(7,.25,4,3,.045),{color:0x7b8386,roughness:.65},0,-.125,0);
for(let i=-5;i<6;i++)add(new RoundedBoxGeometry(.6,3.2,.18,3,.03),{color:0x454a51},i*.63,1.6,-1.9);
const tests=[0,1,2].map(i=>add(new T.SphereGeometry(.62,64,32),
  {color:[0xcebfad,0xebbe78,0xa1bac8][i],roughness:[.94,.23,.095][i],metalness:[0,.78,.95][i]},(i-1)*1.54,.62,0));
add(new RoundedBoxGeometry(3.4,.065,.08,2,.02),{emissive:0xffcc77,emissiveIntensity:5},-.7,1.97,-1.75);
scene.add(new T.HemisphereLight(0xb7dfff,0x725a4a,.8));
const key=new T.DirectionalLight(0xffdbac,2.7);
key.position.set(-4,5,2);key.castShadow=true;
key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.4,far:15});
key.shadow.normalBias=.012;scene.add(key);
const rim=new T.PointLight(0xffbb66,10,5);rim.position.set(0,1.93,-1.35);scene.add(rim);
film.capture(new T.Vector3(0,.7,0),{exclude:tests,intensity:.83});
addEventListener('resize',()=>film.resize());
film.r.setAnimationLoop(()=>film.draw());
