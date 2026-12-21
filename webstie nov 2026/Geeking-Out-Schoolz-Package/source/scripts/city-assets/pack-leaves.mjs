// Leaf clusters for the street trees, composed from Poly Haven's scanned leaves (CC0).
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path';
const here=path.dirname(new URL(import.meta.url).pathname), req=createRequire('/Users/mumu/Documents/schoolzcms website and app/school-app/package.json'), sharp=createRequire(here+'/package.json')('sharp');
const puppeteer=(await import(req.resolve('puppeteer'))).default, T=here+'/../ph/src/island_tree_02/textures/island_tree_02_', OUT=process.argv[2];
const b=await puppeteer.launch({headless:true}), page=await b.newPage();
const png=await page.evaluate(async src=>{
  const img=new Image(); img.src=src; await img.decode(); let seed=7; const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const k=img.width/900, boxes=[[13,15,134,362],[147,15,306,355],[322,25,438,328],[463,40,588,328],[620,15,738,375],[13,563,166,870],[193,515,322,872],[378,540,508,884]];
  const leaves=boxes.map(([a,c,d,e])=>{const w=(d-a)*k,h=(e-c)*k,v=new OffscreenCanvas(w,h),x=v.getContext('2d');x.drawImage(img,a*k,c*k,w,h,0,0,w,h);const p=x.getImageData(0,0,w,h);for(let i=0;i<p.data.length;i+=4){const m=Math.max(p.data[i],p.data[i+1]);p.data[i+3]=m<16?0:m<34?(m-16)/18*255:255;
    // scanned under flat light and quite yellow: pull toward a cooler, deeper street-tree green
    const g=p.data[i+1];p.data[i]=p.data[i]*.72;p.data[i+1]=g*.98;p.data[i+2]=p.data[i+2]*1.1+10}x.putImageData(p,0,0);return v});
  const N=1024,cell=512,out=new OffscreenCanvas(N,N),o=out.getContext('2d');
  for(let c=0;c<4;c++){const cx=(c%2)*cell+cell/2,cy=Math.floor(c/2)*cell+cell/2;o.save();o.beginPath();o.rect(cx-cell/2+4,cy-cell/2+4,cell-8,cell-8);o.clip();
    // twigs first, then leaves from the back (dark) to the front (bright)
    const tips=[];for(let t=0;t<9;t++){const a=t/9*6.28+R()*.5,len=130+R()*85;let x=cx,y=cy;o.strokeStyle='#4b3b2a';o.lineCap='round';for(let s=1;s<=6;s++){const nx=cx+Math.cos(a+Math.sin(s)*.12)*len*s/6,ny=cy+Math.sin(a+Math.sin(s)*.12)*len*s/6;o.lineWidth=6-s*.8;o.beginPath();o.moveTo(x,y);o.lineTo(nx,ny);o.stroke();x=nx;y=ny;tips.push([x,y,a,s])}}
    const total=170;for(let i=0;i<total;i++){const [x,y,a,s]=tips[Math.floor(R()*tips.length)],leaf=leaves[Math.floor(R()*leaves.length)],h=(54+R()*34)*(1.05-s*.04),w=h*leaf.width/leaf.height*(.65+R()*.4),depth=i/total;
      o.save();o.translate(x+(R()-.5)*26,y+(R()-.5)*26);o.rotate(a+Math.PI/2+(R()-.5)*2.3);o.filter=`brightness(${(.42+depth*.72+R()*.16).toFixed(2)}) hue-rotate(${Math.round((R()-.4)*22)}deg)`;o.drawImage(leaf,-w/2,-h,w,h);o.restore()}
    o.restore()}
  // color under the transparent parts, so distant mips don't darken at the edges
  const d=o.getImageData(0,0,N,N);let r=0,g=0,bb=0,n=0;for(let i=0;i<d.data.length;i+=4)if(d.data[i+3]>200){r+=d.data[i];g+=d.data[i+1];bb+=d.data[i+2];n++}
  for(let i=0;i<d.data.length;i+=4){const a=d.data[i+3]/255;if(a<1){d.data[i]=d.data[i]*a+r/n*(1-a);d.data[i+1]=d.data[i+1]*a+g/n*(1-a);d.data[i+2]=d.data[i+2]*a+bb/n*(1-a)}}
  let s='';const raw=d.data;for(let i=0;i<raw.length;i+=32768)s+=String.fromCharCode(...raw.subarray(i,i+32768));return btoa(s)
},'data:image/jpeg;base64,'+readFileSync(T+'leaves_diff_1k.jpg').toString('base64'));
await b.close(); const raw=Buffer.from(png,'base64');
await sharp(raw,{raw:{width:1024,height:1024,channels:4}}).webp({quality:82,alphaQuality:90,exact:true}).toFile(OUT+'/leaves.webp');
for(const [n,q] of [['diff',80],['nor_gl',84]])await sharp(T+`branches_${n}_1k.jpg`).resize(512,512).webp({quality:q}).toFile(`${OUT}/bark-${n==='diff'?'color':'normal'}.webp`);
await sharp(raw,{raw:{width:1024,height:1024,channels:4}}).flatten({background:'#b9cad8'}).jpeg().toFile(here+'/../shots/clusters.jpg');
