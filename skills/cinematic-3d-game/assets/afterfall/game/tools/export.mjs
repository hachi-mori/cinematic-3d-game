// Run with Node before baking the city. Geometry is the same stream the GPU uses.
import fs from 'node:fs';
import path from 'node:path';
import {Builder} from '../dist/src/mesh.js';
import {buildCity} from '../dist/src/blockplan.js';
const city=new Builder(true);
await buildCity(city);
const base=process.argv[2]||'../bake';
fs.mkdirSync(base,{recursive:true});
const fd=fs.openSync(path.join(base,'tri.bin'),'w');
const out=array=>fs.writeSync(fd,new Uint8Array(array.buffer,array.byteOffset,array.byteLength));
const groups=Array.from(city.groups.values()).filter(g=>g.i&&!g.key.startsWith('lod')&&!g.key.startsWith('horizon')&&!g.key.startsWith('litter'));
const lights=city.lamps.filter(([x,y,z])=>x>-72&&x<144&&Math.abs(z)<140);
out(new Uint32Array([groups.length,lights.length]));
out(new Float32Array(lights.flat()));
let n=0;
for(let g of groups){
  out(new Uint32Array([g.v,g.i]));
  out(g.data.subarray(0,g.v*5));out(g.params.subarray(0,g.v*12));
  out(g.indices.subarray(0,g.i));n+=g.i/3;
}
fs.closeSync(fd);
fs.writeFileSync(path.join(base,'plan.json'),JSON.stringify({rects:city.rects,props:city.obstacles,lights}));
console.log(groups.length,'sections,',n,'triangles,',lights.length,'emitters');

