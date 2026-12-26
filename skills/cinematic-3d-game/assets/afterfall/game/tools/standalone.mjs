// Optional single-file export. Run from the folder containing dist/.
import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
const dist=path.resolve('dist'),file=src=>path.join(dist,src);
const load=src=>fs.readFileSync(file(src),'utf8');
const mime={'.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'};
const uri=src=>'data:'+mime[path.extname(src)]+';base64,'+fs.readFileSync(file(src)).toString('base64');
const assets={};
for(const f of fs.readdirSync(file('assets'))){
 if(f!=='cover.webp')assets[f]=uri('assets/'+f);
}
const built=await build({
 entryPoints:[file('src/main.js')],write:false,format:'iife',bundle:true,minify:true,legalComments:'inline',target:'es2022',
 plugins:[{name:'inlineAssets',setup(b){
   b.onLoad({filter:/[\\/]src[\\/]renderer\.js$/},a=>{
      const raw=fs.readFileSync(a.path,'utf8'),tag="loader.loadAsync('./assets/'+file)";
      if(!raw.includes(tag))throw Error('Missing texture loader');
      return {contents:raw.replace(tag,'loader.loadAsync(materialFiles[file])'),loader:'js'};
   });
 }}]
});
const style=load('style.css').replaceAll('./assets/cover.webp',uri('assets/cover.webp'));
const js=built.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const inline='<script>\n(()=>{const materialFiles='+JSON.stringify(assets)+';\n'+js+'\n})();\n</script>';
const output=load('index.html')
 .replace(/<link rel="(?:modulepreload|preload)"[^>]*>\s*/g,'')
 .replace(/<meta property="og:image"[^>]*>\s*/g,'')
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+style+'</style>')
 .replaceAll('./afterfall.svg',uri('afterfall.svg')).replaceAll('./icon.svg',uri('icon.svg'))
 .replace('<script type="module" src="./src/main.js"></script>',()=>inline)
 .replace('</body>',()=>'<!--\n'+load('credits.txt')+'\n'+load('vendor/three-license.txt')+'\n-->\n</body>');
const dest=path.resolve(process.argv[2]||'../AFTERFALL.html');
fs.writeFileSync(dest,output);
console.log('Standalone HTML',fs.statSync(dest).size,'bytes');
