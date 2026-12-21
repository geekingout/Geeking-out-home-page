// Scanned surfaces → WebP at two sizes; HDR skies → a range-compressed upper hemisphere.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const req=createRequire(import.meta.url); const sharp=req('sharp');
const [,,SRC,OUT,THREE_ROOT]=process.argv;
fs.mkdirSync(OUT,{recursive:true});
const jobs=[],skiesOnly=process.env.SKIES;
if(!skiesOnly)for(const file of fs.readdirSync(SRC).filter(f=>f.endsWith('.jpg'))){
  const [,id,channel]=file.match(/^(.*)-(color|normal|arm)\.jpg$/);
  for(const [size,suffix] of [[1024,''],[512,'-512']]){
    const s=channel==='arm'?size/2:size,q=channel==='normal'?82:channel==='color'?78:72;
    jobs.push(sharp(path.join(SRC,file)).resize(s,s).webp({quality:q,effort:5,smartSubsample:channel==='normal'}).toFile(path.join(OUT,`${id}-${channel}${suffix}.webp`)));
  }
}
const { HDRLoader }=await import(path.join(THREE_ROOT,'examples/jsm/loaders/HDRLoader.js'));
const THREE=await import(path.join(THREE_ROOT,'build/three.module.js'));
for(const [name,file] of [['sky-day','kloofendal_48d_partly_cloudy_puresky.hdr'],['sky-dusk','qwantani_dusk_2_puresky.hdr']]){
  const buffer=fs.readFileSync(path.join(SRC,file)); const loader=new HDRLoader().setDataType(THREE.FloatType);
  const {data,width:w,height:h}=loader.parse(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength));
  let best=-1,bi=0;const rows=Math.floor(h*.53);const mean=[0,0,0];
  for(let i=0;i<w*rows;i++){const l=data[i*4]+data[i*4+1]+data[i*4+2];if(l>best){best=l;bi=i}for(let c=0;c<3;c++)mean[c]+=data[i*4+c]/(w*rows)}
  // Smooth argmax: average direction of very bright pixels.
  let sx=0,sy=0,n=0;for(let i=0;i<w*rows;i++){const l=data[i*4]+data[i*4+1]+data[i*4+2];if(l>best*.5){sx+=i%w;sy+=Math.floor(i/w);n++}}
  const lum=(mean[0]+mean[1]+mean[2])/3,gain=.42/lum;
  const out=Buffer.alloc(w*rows*3);for(let i=0;i<w*rows;i++)for(let c=0;c<3;c++)out[i*3+c]=Math.min(254,Math.round(255*Math.sqrt(data[i*4+c]*gain/(1+data[i*4+c]*gain))));
  jobs.push(sharp(out,{raw:{width:w,height:rows,channels:3}}).resize(4096,Math.round(4096*rows/w)).webp({quality:93,effort:5,smartSubsample:true}).toFile(path.join(OUT,`${name}.webp`)));
  jobs.push(sharp(out,{raw:{width:w,height:rows,channels:3}}).resize(2048,Math.round(2048*rows/w)).webp({quality:91,effort:5,smartSubsample:true}).toFile(path.join(OUT,`${name}-2k.webp`)));
  console.log(name,{w,h,rows,max:best/3,sunU:sx/n/w,sunElevationDeg:90-180*(sy/n)/h,meanLum:lum,horizon:[0,1,2].map(c=>{let s=0;const y=Math.floor(h*.495);for(let x=0;x<w;x++)s+=data[(y*w+x)*4+c];return +(s/w*gain).toFixed(3)}),zenith:[0,1,2].map(c=>+(data[(Math.floor(h*.1)*w+100)*4+c]*gain).toFixed(3))});
}
await Promise.all(jobs);
