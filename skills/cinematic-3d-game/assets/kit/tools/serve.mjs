// Development only. Bind the static dist folder to loopback, never the whole project.
import http from 'node:http';
import path from 'node:path';
import {readFile,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=await realpath(fileURLToPath(new URL('../dist/',import.meta.url)));
const types={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',wasm:'application/wasm',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',png:'image/png',avif:'image/avif',glb:'model/gltf-binary',gltf:'model/gltf+json',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',woff2:'font/woff2',txt:'text/plain;charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  try{
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
    const url=new URL(req.url,'http://127.0.0.1');
    const p=decodeURIComponent(url.pathname);
    const target=await realpath(path.resolve(root,'.'+(p==='/'?'/index.html':p)));
    if(!target.startsWith(root+path.sep))throw Error('Outside dist');
    const data=await readFile(target);
    res.writeHead(200,{'Content-Type':types[path.extname(target).slice(1).toLowerCase()]||'application/octet-stream','Content-Length':data.length,'Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:data);
  }catch{res.writeHead(404).end('Not found');}
});
server.listen(Number(process.argv[2]??4186),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
