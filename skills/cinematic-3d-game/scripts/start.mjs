// Create an independent working copy. Never write in the skill or a nonempty destination.
import {fileURLToPath} from 'node:url';
import {cp, mkdir, stat, realpath, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
const {values:opt,positionals}=parseArgs({allowPositionals:true, options:{
  afterfall:{type:'boolean'},scans:{type:'string'},planar:{type:'boolean'},help:{type:'boolean'}
}});
const usage='node start.mjs <empty-or-new-folder> [--scans stone,brick,pavement,road] [--planar] (or --afterfall alone)';
if(opt.help){console.log(usage);process.exit(0)}
if(positionals.length!==1||!positionals[0].trim()||(opt.afterfall&&(opt.scans!==undefined||opt.planar)))throw Error(usage);
const source={stone:'concrete_wall_007',brick:'red_brick',pavement:'concrete_floor_02',road:'asphalt_02'};
const scans=[...new Set(opt.scans===undefined?[]:opt.scans.split(',').map(x=>x.trim()))];
if(scans.some(x=>!Object.hasOwn(source,x)))throw Error('Unknown scan. '+usage);
const root=await realpath(fileURLToPath(new URL('..',import.meta.url)));
const dest=path.resolve(positionals[0]);
const exists=async p=>{try{return await stat(p)}catch(e){if(e.code!=='ENOENT')throw e;}};
let base=dest;
while(!await exists(base)){
  if(base===path.dirname(base))throw Error('No existing parent');
  base=path.dirname(base);
}
const to=path.resolve(await realpath(base),path.relative(base,dest));
const rel=path.relative(root,to);
if(!rel||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep)))throw Error('Choose a project outside the skill');
if(base===dest&&(await readdir(dest)).length)throw Error('Refusing nonempty destination: '+dest);
await mkdir(dest,{recursive:true});
const copy=(src,to)=>cp(path.join(root,'assets',src),path.join(dest,to),{recursive:true,force:false,errorOnExist:true});
const write=(file,s)=>writeFile(path.join(dest,file),s,{flag:'wx'});
if(opt.afterfall){
  await copy('afterfall/game','game');
  await copy('afterfall/qa-tools','qa-tools');
  await mkdir(path.join(dest,'qa'));
}else{
  await copy('kit','.');
  const old='afterfall/game/dist/';
  await copy(old+'vendor','dist/vendor');
  if(opt.planar)await copy('planar.js','dist/src/planar.js');
  for(const name of ['finish.js','temporal.js'])await copy(old+'src/'+name,'dist/src/'+name);
  await write('dist/src/illumination.js','export const U=value=>({value});\n');
  const credits=['Three.js r180, RoundedBoxGeometry — MIT, see vendor/three-license.txt'];
  if(scans.length){
    await mkdir(path.join(dest,'dist/assets'),{recursive:true});
    await copy('scans.js','dist/src/scans.js');
    credits.push('Material scans by Poly Haven, CC0 1.0 — https://polyhaven.com/license');
    for(const name of scans){
      for(const suffix of ['.webp','N.jpg'])await copy(old+'assets/'+name+suffix,'dist/assets/'+name+suffix);
      credits.push(name+' — https://polyhaven.com/a/'+source[name]);
    }
  }
  await write('dist/credits.txt',credits.join('\n')+'\n');
}
console.log('Created',dest,'\nWorking directory:',opt.afterfall?path.join(dest,'game'):dest,'\nRun: node tools/serve.mjs 4186');
