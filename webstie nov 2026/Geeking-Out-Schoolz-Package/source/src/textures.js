import * as THREE from 'three';
import { INK, CREAM, PAPER, PANEL, ORANGE, LABEL, MUTED, DISPLAY, TEXT, MONO, drawMark } from './brand.js';

let seed = 1729;
const surfaceChannels = new WeakMap();
export function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
export function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A soft dark rectangle: the shade under a vehicle. Worked out dot by dot, because Safari's canvas has no blur and drew it with hard edges. */
export function shadeTexture(width = 128, height = 64, { x = 17, y = 14, soft = 9 } = {}) {
  const edge = (at, from, to) => 1 / (1 + Math.exp(-1.7 * (at - from) / soft)) - 1 / (1 + Math.exp(-1.7 * (at - to) / soft));
  return canvasTexture(width, height, c => { const image = c.createImageData(width, height); for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) image.data[(j * width + i) * 4 + 3] = 255 * edge(i + .5, x, width - x) * edge(j + .5, y, height - y) * Math.min(1, i / 6, j / 6, (width - 1 - i) / 6, (height - 1 - j) / 6); c.putImageData(image, 0, 0); });
}

// Every surface carries aligned height / roughness channels; no network assets are needed.
function surfaceCanvas(size) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  return { canvas, context:canvas.getContext('2d') };
}
function finishSurface(map,height,roughness,repeatX=1,repeatY=1) {
  const bumpMap=new THREE.CanvasTexture(height.canvas),roughnessMap=new THREE.CanvasTexture(roughness.canvas);
  for(const texture of [map,bumpMap,roughnessMap]) {
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);texture.anisotropy=8;
  }
  bumpMap.colorSpace=roughnessMap.colorSpace=THREE.NoColorSpace;
  surfaceChannels.set(map,{bumpMap,roughnessMap});
  return map;
}
export function surfaceMaps(map) { return {map,...surfaceChannels.get(map)}; }

export function brickTexture() {
  const size=1024,height=surfaceCanvas(size),roughness=surfaceCanvas(size);
  const hc=height.context,rc=roughness.context;
  const texture=canvasTexture(size,size,(c,w,h)=>{
    c.fillStyle='#aaa090';c.fillRect(0,0,w,h);
    hc.fillStyle='#2c2c2c';hc.fillRect(0,0,w,h);rc.fillStyle='#eeeeee';rc.fillRect(0,0,w,h);
    const rowHeight=64,brickWidth=256;
    for(let row=0;row<16;row++)for(let column=-1;column<5;column++) {
      const x=column*brickWidth+(row%2)*brickWidth/2,y=row*rowHeight;
      const shade=Math.floor(random()*29),brickHeight=168+Math.floor(random()*24);
      c.fillStyle=`rgb(${151+shade},${91+shade*.64},${63+shade*.53})`;
      c.fillRect(x+3,y+3,brickWidth-6,rowHeight-6);
      hc.fillStyle=`rgb(${brickHeight},${brickHeight},${brickHeight})`;hc.fillRect(x+3,y+3,brickWidth-6,rowHeight-6);
      rc.fillStyle=`rgb(${210+shade},${210+shade},${210+shade})`;rc.fillRect(x+3,y+3,brickWidth-6,rowHeight-6);
      // Eroded edges soften the mortar relief instead of a perfectly printed grid.
      c.fillStyle='#f7dcc627';c.fillRect(x+4,y+4,brickWidth-9,2);
      c.fillStyle='#3d271d25';c.fillRect(x+4,y+rowHeight-7,brickWidth-9,3);
      hc.fillStyle='#808080';hc.fillRect(x+3,y+3,brickWidth-6,2);hc.fillRect(x+3,y+rowHeight-5,brickWidth-6,2);
      for(let i=0;i<170;i++) {
        const dx=x+4+random()*(brickWidth-8),dy=y+5+random()*(rowHeight-10),width=random()*5+.4;
        c.fillStyle=random()>.5?'#ffe7c51c':'#3623171b';c.fillRect(dx,dy,width,random()*2.5+.4);
        hc.fillStyle=random()>.5?'#c6c6c6':'#8d8d8d';hc.fillRect(dx,dy,width,1);
      }
      for(let i=0;i<4;i++){const dx=x+random()*brickWidth,dy=y+random()*rowHeight;c.fillStyle='#62504415';c.fillRect(dx,dy,random()*45+4,random()*5+1)}
    }
    // Mortar receives a fine aggregate, distinct from the brick face.
    for(let i=0;i<18000;i++) {
      c.fillStyle=random()>.5?'#fff7df09':'#271e1709';c.fillRect(random()*w,random()*h,1,1);
    }
  });
  return finishSurface(texture,height,roughness,2.6,2.5);
}

export function woodTexture({floor=false}={}) {
  const size=floor?1024:512,height=surfaceCanvas(size),roughness=surfaceCanvas(size);
  const hc=height.context,rc=roughness.context;
  const texture=canvasTexture(size,size,(c,w,h)=>{
    c.fillStyle='#c5a177';c.fillRect(0,0,w,h);hc.fillStyle='#a6a6a6';hc.fillRect(0,0,w,h);rc.fillStyle='#b1b1b1';rc.fillRect(0,0,w,h);
    const plankHeight=floor?128:512;
    for(let row=0;row<Math.ceil(h/plankHeight);row++) {
      const tint=Math.floor(random()*18),y=row*plankHeight;
      c.fillStyle=`rgb(${184+tint},${147+tint*.8},${105+tint*.7})`;c.fillRect(0,y,w,plankHeight);
      if(floor){
        c.fillStyle='#64533b45';c.fillRect(0,y,w,1.3);c.fillStyle='#f4e2b950';c.fillRect(0,y+1.6,w,.8);
        hc.fillStyle='#626262';hc.fillRect(0,y,w,1.6);rc.fillStyle='#c6c6c6';rc.fillRect(0,y,w,2);
        const end=((row*317)%w);c.fillStyle='#6b513b30';c.fillRect(end,y,1.4,plankHeight);
        hc.fillStyle='#777777';hc.fillRect(end,y,1.3,plankHeight);
      }
      for(let i=0;i<(floor?170:620);i++) {
        const gy=y+random()*plankHeight,variation=random()*1.2+.2;
        c.strokeStyle=random()>.46?'#6c4b2c19':'#fff2cf24';c.lineWidth=variation;c.beginPath();c.moveTo(0,gy);
        hc.strokeStyle=random()>.5?'#969696':'#b6b6b6';hc.lineWidth=variation;hc.beginPath();hc.moveTo(0,gy);
        for(let x=0;x<=w;x+=32){const yy=gy+Math.sin(x*.012+i*.27)*2.3+Math.sin(x*.045+i)*.5;c.lineTo(x,yy);hc.lineTo(x,yy)}
        c.stroke();hc.stroke();
      }
      // Pale oak pores interrupt the grain without cartoon knot rings.
      for(let i=0;i<(floor?100:160);i++){const x=random()*w,yy=y+random()*plankHeight;c.fillStyle='#7753321d';c.fillRect(x,yy,2+random()*8,.6);hc.fillStyle='#8e8e8e';hc.fillRect(x,yy,2+random()*8,.6)}
    }
  });
  return finishSurface(texture,height,roughness,floor?2.8:1.1,floor?8:1.3);
}

export function plasterTexture({ceiling=false}={}) {
  const size=512,height=surfaceCanvas(size),roughness=surfaceCanvas(size);
  const hc=height.context,rc=roughness.context;
  const texture=canvasTexture(size,size,(c,w,h)=>{
    c.fillStyle=ceiling?'#d7d3cf':'#dfdad3';c.fillRect(0,0,w,h);
    hc.fillStyle='#999999';hc.fillRect(0,0,w,h);rc.fillStyle='#ededed';rc.fillRect(0,0,w,h);
    for(let i=0;i<16000;i++){
      const x=random()*w,y=random()*h,bright=random()>.5;
      c.fillStyle=bright?'#ffffff08':'#544e4207';c.fillRect(x,y,2,1);
      hc.fillStyle=bright?'#a7a7a7':'#8c8c8c';hc.fillRect(x,y,1,1);
    }
    if(ceiling){c.strokeStyle='#8a887c19';c.lineWidth=1;hc.strokeStyle='#747474';hc.lineWidth=1;for(const y of [0,256]){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();hc.beginPath();hc.moveTo(0,y);hc.lineTo(w,y);hc.stroke()}}
  });
  return finishSurface(texture,height,roughness,ceiling?4:2,ceiling?5:2);
}

export function leafTexture() {
  return canvasTexture(128,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#7b8f5c');g.addColorStop(.46,'#a9b580');g.addColorStop(.54,'#b7c18f');g.addColorStop(1,'#768950');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.strokeStyle='#d0d5a94d';c.lineWidth=1.5;c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.stroke();
    c.strokeStyle='#d0d5a92f';c.lineWidth=.7;
    for(let y=25;y<h;y+=23)for(const side of [-1,1]){c.beginPath();c.moveTo(w/2,y);c.quadraticCurveTo(w/2+side*20,y-6,w/2+side*60,y-28);c.stroke()}
  });
}

export function pavementTexture() {
  const size=512,height=surfaceCanvas(size),roughness=surfaceCanvas(size);
  const hc=height.context,rc=roughness.context;
  const texture=canvasTexture(size,size,(c,w,h)=>{
    c.fillStyle='#b0aca1';c.fillRect(0,0,w,h);hc.fillStyle='#adadad';hc.fillRect(0,0,w,h);rc.fillStyle='#e2e2e2';rc.fillRect(0,0,w,h);
    for(let i=0;i<26000;i++){
      const x=random()*w,y=random()*h,light=random()>.5;
      c.fillStyle=light?'#fff7df12':'#302a2611';c.fillRect(x,y,1.4,1.4);hc.fillStyle=light?'#bdbdbd':'#8d8d8d';hc.fillRect(x,y,1,1);
    }
    c.strokeStyle='#79776d55';c.lineWidth=2;hc.strokeStyle='#444444';hc.lineWidth=2;
    for(let y=0;y<=h;y+=256){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();hc.beginPath();hc.moveTo(0,y);hc.lineTo(w,y);hc.stroke()}
    for(let x=0;x<=w;x+=256){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();hc.beginPath();hc.moveTo(x,0);hc.lineTo(x,h);hc.stroke()}
  });
  return finishSurface(texture,height,roughness,16,4);
}

export function screenTexture(kind='automation',phase=-1) {
  return canvasTexture(1024,640,(c,w,h)=>{
    c.fillStyle=CREAM;c.fillRect(0,0,w,h);
    drawMark(c,46,36,30);
    c.fillStyle=INK;c.font=`400 24px ${DISPLAY}`;c.fillText(kind==='automation'?'AUTOMATION & AGENTS':kind==='code'?'BUILD SOMETHING GOOD.':kind==='schoolz'?'SCHOOLZ':'LOOMINO.AI',126,61);
    c.fillStyle='#D8CBB6';c.fillRect(40,90,944,2);
    if(kind==='automation'){
      c.fillStyle=MUTED;c.font=`500 18px ${TEXT}`;c.fillText('FROM A CUSTOMER REQUEST TO A CLEAR NEXT STEP.',46,140);
      const labels=['REQUEST','ORGANIZE','REVIEW','READY'];
      labels.forEach((label,i)=>{
        const x=48+i*244,active=phase>=i;
        c.fillStyle=active?ORANGE:PANEL;c.beginPath();c.roundRect(x,215,204,160,12);c.fill();
        c.fillStyle=active?INK:MUTED;c.font=`400 37px ${DISPLAY}`;c.fillText(phase>i?'✓':String(i+1).padStart(2,'0'),x+28,278);
        c.font=`400 14px ${DISPLAY}`;c.fillText(label,x+25,339);
        if(i<3){c.fillStyle=MUTED;c.font=`500 26px ${TEXT}`;c.fillText('→',x+214,308)}
      });
      c.fillStyle=INK;c.font=`400 30px ${DISPLAY}`;c.fillText(phase===3?'READY FOR THE HUMAN TOUCH.':'LESS BUSYWORK. MORE POSSIBILITY.',46,465);
      c.fillStyle=MUTED;c.font=`500 19px ${TEXT}`;c.fillText('ILLUSTRATIVE DEMO  /  GO-001',46,562);
    }else if(kind==='code'){
      const lines=['const idea = await discover();','','const project = {','  strategy: "make it useful",','  design: "make it human",','  build: "make it work",','};','','await team.ship(project);'];
      lines.forEach((line,i)=>{c.font=`500 22px ${MONO}`;c.fillStyle=MUTED;c.fillText(String(i+1).padStart(2,'0'),40,152+i*43);c.fillStyle=i%3===0?LABEL:INK;c.fillText(line,100,152+i*43)})
    }else{
      c.fillStyle=PAPER;c.fillRect(45,130,934,445);
      c.fillStyle=PANEL;c.fillRect(45,130,210,445);
      ['Overview','Your workspace','Projects','Your team','Settings'].forEach((t,i)=>{c.fillStyle=i===0?LABEL:MUTED;c.font=`500 19px ${TEXT}`;c.fillText(t,66,179+i*62)});
      c.fillStyle=INK;c.font=`400 29px ${DISPLAY}`;c.fillText('Good things are taking shape.',290,194);
      for(let i=0;i<3;i++){c.fillStyle=[PANEL,'#F7C59E',PANEL][i];c.fillRect(290+i*220,235,195,110);c.fillStyle=INK;c.font=`400 18px ${DISPLAY}`;c.fillText(['BUILD','CREATE','EXPLORE'][i],310+i*220,280)}
      for(let i=0;i<5;i++){c.fillStyle='#D8CBB6';c.fillRect(290,385+i*32,620-i*60,13)}
    }
  });
}

export function labelTexture(text, { background=CREAM, color=INK, sub='', width=1024, height=256, size=88, align='center' }={}) {
  return canvasTexture(width,height,(c,w,h)=>{
    c.fillStyle=background;c.fillRect(0,0,w,h);
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=`400 ${Math.round(size*.86)}px ${DISPLAY}`;
    c.fillText(text,align==='center'?w/2:40,sub?h*.4:h*.51,w-65);
    if(sub){c.font=`500 26px ${TEXT}`;c.fillStyle=color;c.globalAlpha=.8;c.fillText(sub,align==='center'?w/2:40,h*.76,w-65)}
  });
}

export function shadowTexture(){return canvasTexture(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'#17140da8');g.addColorStop(.2,'#17140d78');g.addColorStop(.52,'#17140d32');g.addColorStop(1,'#17140d00');c.fillStyle=g;c.fillRect(0,0,w,h)})}
