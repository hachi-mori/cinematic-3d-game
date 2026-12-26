import sharp from 'sharp';
import fs from 'node:fs';
sharp.concurrency(3);
for(let name of ['direct','indirect','dir','ground']){
 const data=fs.readFileSync('../bake/'+name+'.raw');
 const floor=name==='ground';
 const scale=floor?Math.round(Math.sqrt(data.length/(176*240*3))):1;
 const raw={width:176*scale,height:240*scale*(floor?1:12),channels:3};
 const im=sharp(data,{raw});
 if(floor)await im.clone().resize({width:704}).linear(2.22).png().toFile('../bake/check.png');
 const info=await im.blur(floor?1.07:.52).jpeg({quality:floor?94:96,mozjpeg:true,chromaSubsampling:'4:4:4'}).toFile('./dist/assets/'+name+'.jpg');
 console.log(name,info.width,info.height,info.size);
}
