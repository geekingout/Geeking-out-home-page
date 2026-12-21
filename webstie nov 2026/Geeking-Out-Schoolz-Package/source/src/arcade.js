import './arcade.css';
import { arcadeGameFromSearch } from './game-routes.js';

const W=480,H=360,ORANGE='#f26a1b',CREAM='#f5eee2',SLATE='#aca49a';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const down=(keys,...codes)=>codes.some(code=>keys.has(code));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const wrap=o=>{o.x=(o.x+W)%W;o.y=(o.y+H)%H};
const games=[
  {id:'breakout',name:'Breakout',year:'1976',tag:'The paddle is an aiming device.',how:'Keep the ball in play and clear the wall. Where the ball lands on your paddle changes its angle. Clear every brick to build a new wall.',controls:'Move: ← → or A / D, or move the pointer over the screen. On a phone, drag across the screen.',pad:[['ArrowLeft','←','Move left'],['ArrowRight','→','Move right']]},
  {id:'snake',name:'Snake',year:'1976',tag:'Eat, grow, run out of room.',how:'Find the orange dot, make yourself a little longer, and try not to box yourself in. The walls and your own tail are the only things standing in your way.',controls:'Steer: arrow keys or W / A / S / D. On a phone, swipe on the screen or use the pad. You can’t reverse direction.',pad:[['ArrowLeft','←','Turn left'],['ArrowUp','↑','Turn up'],['ArrowDown','↓','Turn down'],['ArrowRight','→','Turn right']]},
  {id:'asteroids',name:'Asteroids',year:'1979',tag:'Momentum is the real enemy.',how:'Turn, thrust, and break the rocks into smaller pieces. Your ship wraps around the screen. Let go of thrust to coast, and keep an eye on what’s coming back around.',controls:'Turn: ← → or A / D. Thrust: ↑ or W. Fire: space. On a phone, turn with your left thumb and thrust or fire with your right.',pad:[['ArrowLeft','↶','Turn left'],['ArrowRight','↷','Turn right'],['ArrowUp','↑','Thrust'],['Space','FIRE','Fire']]},
  {id:'invaders',name:'Invaders',year:'1978',tag:'One shot in the air at a time.',how:'Hold the line as the formation crosses the screen. Clear the fleet before it reaches your ship. The next wave gets a little faster.',controls:'Move: ← → or A / D. Fire: space. On a phone, drag to move; your ship fires while your finger is down.',pad:[['ArrowLeft','←','Move left'],['ArrowRight','→','Move right'],['Space','FIRE','Fire']]},
];
const mounts=new WeakMap();
const FULL_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',EXIT_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
const coarse=()=>Boolean(window.matchMedia?.('(pointer: coarse)').matches);

function fresh(id){
  const base={id,score:0,lives:3,over:false,level:1};
  if(id==='snake')return {...base,body:[{x:8,y:9},{x:7,y:9},{x:6,y:9}],dir:{x:1,y:0},turns:[],food:{x:16,y:8},clock:0,rate:5};
  if(id==='breakout')return {...base,paddle:W/2,ball:{x:W/2,y:322,vx:110,vy:-215},serve:.9,bricks:bricks()};
  if(id==='asteroids'){const state={...base,ship:{x:W/2,y:H/2,vx:0,vy:0,a:-Math.PI/2},rocks:[],shots:[],cool:0,invulnerable:1.5};spawnRocks(state);return state}
  return {...base,ship:W/2,fleet:aliens(),fx:42,fy:42,dir:1,shot:null,bombs:[],bombClock:1.2,invulnerable:0};
}
function bricks(){const result=[];for(let y=0;y<5;y++)for(let x=0;x<9;x++)result.push({x:26+x*48,y:53+y*22,w:42,h:15,alive:true,color:['#ee9470','#bca98b','#989592','#d1a064','#f26d36'][y],points:(5-y)*10});return result}
function aliens(){const result=[];for(let row=0;row<5;row++)for(let col=0;col<9;col++)result.push({col,row,alive:true});return result}
function rock(x,y,r){const a=Math.random()*Math.PI*2,s=25+Math.random()*35+(32-r)*1.5;return {x,y,r,vx:Math.cos(a)*s,vy:Math.sin(a)*s,a:Math.random()*6,spin:(Math.random()-.5),shape:Array.from({length:10},()=>.76+Math.random()*.35)}}
function spawnRocks(s){s.rocks=[];for(let i=0;i<3+s.level;i++){let x,y;do{x=Math.random()*W;y=Math.random()*H}while(Math.hypot(x-W/2,y-H/2)<105);s.rocks.push(rock(x,y,32))}}
function food(s){const available=[];for(let x=0;x<24;x++)for(let y=0;y<18;y++)if(!s.body.some(b=>b.x===x&&b.y===y))available.push({x,y});if(!available.length){s.over=true;return} s.food=available[Math.floor(Math.random()*available.length)]}
function snakeTurn(s,code){
  const dirs={ArrowLeft:{x:-1,y:0},KeyA:{x:-1,y:0},ArrowRight:{x:1,y:0},KeyD:{x:1,y:0},ArrowUp:{x:0,y:-1},KeyW:{x:0,y:-1},ArrowDown:{x:0,y:1},KeyS:{x:0,y:1}};
  const next=dirs[code],last=s.turns.at(-1)||s.dir;
  if(next&&s.turns.length<2&&(next.x!==last.x||next.y!==last.y)&&!(next.x===-last.x&&next.y===-last.y))s.turns.push(next);
}

function step(s,dt,keys){
  if(s.id==='snake'){
    s.clock+=dt;while(s.clock>=1/s.rate&&!s.over){s.clock-=1/s.rate;if(s.turns.length)s.dir=s.turns.shift();const head={x:s.body[0].x+s.dir.x,y:s.body[0].y+s.dir.y};const eating=head.x===s.food.x&&head.y===s.food.y;const occupied=s.body.slice(0,eating?s.body.length:-1);if(head.x<0||head.x>=24||head.y<0||head.y>=18||occupied.some(b=>b.x===head.x&&b.y===head.y)){s.over=true;break}s.body.unshift(head);if(eating){s.score+=10;s.rate=Math.min(10.5,s.rate+.18);food(s)}else s.body.pop()}
  }else if(s.id==='breakout'){
    const move=(down(keys,'ArrowRight','KeyD')?1:0)-(down(keys,'ArrowLeft','KeyA')?1:0);s.paddle=clamp(s.paddle+move*340*dt,39,W-39);
    if(s.serve>0){s.serve-=dt;s.ball.x=s.paddle;s.ball.y=322;return}
    for(let k=0;k<4;k++){
      const b=s.ball,t=dt/4;b.x+=b.vx*t;b.y+=b.vy*t;
      if(b.x<5){b.x=5;b.vx=Math.abs(b.vx)}if(b.x>W-5){b.x=W-5;b.vx=-Math.abs(b.vx)}if(b.y<5){b.y=5;b.vy=Math.abs(b.vy)}
      if(b.vy>0&&b.y+5>=330&&b.y-5<=339&&Math.abs(b.x-s.paddle)<43){b.y=325;const speed=Math.min(360,Math.hypot(b.vx,b.vy)+1),angle=-Math.PI/2+clamp((b.x-s.paddle)/38,-1,1)*1.05;b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed}
      for(const brick of s.bricks){if(!brick.alive||b.x+5<brick.x||b.x-5>brick.x+brick.w||b.y+5<brick.y||b.y-5>brick.y+brick.h)continue;brick.alive=false;s.score+=brick.points;const throughX=Math.min(b.x+5-brick.x,brick.x+brick.w-(b.x-5)),throughY=Math.min(b.y+5-brick.y,brick.y+brick.h-(b.y-5));if(throughX<throughY)b.vx*=-1;else b.vy*=-1;break}
      if(b.y>H+5){if(--s.lives<=0)s.over=true;else {s.serve=.8;b.vx=110;b.vy=-215}break}
    }
    if(s.bricks.every(b=>!b.alive)){s.level++;s.bricks=bricks();s.serve=.8;s.ball.vy=-230-s.level*10}
  }else if(s.id==='asteroids'){
    const p=s.ship;s.cool-=dt;s.invulnerable-=dt;
    p.a+=((down(keys,'ArrowRight','KeyD')?1:0)-(down(keys,'ArrowLeft','KeyA')?1:0))*3.6*dt;
    s.thrust=down(keys,'ArrowUp','KeyW');if(s.thrust){p.vx+=Math.cos(p.a)*155*dt;p.vy+=Math.sin(p.a)*155*dt}
    p.vx*=Math.pow(.995,dt*60);p.vy*=Math.pow(.995,dt*60);p.x+=p.vx*dt;p.y+=p.vy*dt;wrap(p);
    if(down(keys,'Space')&&s.cool<=0){s.cool=.20;s.shots.push({x:p.x+Math.cos(p.a)*14,y:p.y+Math.sin(p.a)*14,vx:Math.cos(p.a)*350+p.vx,vy:Math.sin(p.a)*350+p.vy,life:1.15})}
    for(const a of s.rocks){a.x+=a.vx*dt;a.y+=a.vy*dt;a.a+=a.spin*dt;wrap(a)}
    for(const b of s.shots){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;wrap(b)}
    const pieces=[];for(const b of s.shots){if(b.life<=0)continue;for(const r of s.rocks){if(r.dead||distance(b,r)>r.r)continue;r.dead=true;b.life=0;s.score+=r.r>25?20:r.r>15?50:100;if(r.r>13)for(let i=0;i<2;i++)pieces.push(rock(r.x,r.y,r.r*.55));break}}
    s.rocks=s.rocks.filter(r=>!r.dead).concat(pieces);s.shots=s.shots.filter(b=>b.life>0);
    if(s.invulnerable<=0&&s.rocks.some(r=>distance(p,r)<r.r+8)){if(--s.lives<=0)s.over=true;else {Object.assign(p,{x:W/2,y:H/2,vx:0,vy:0,a:-Math.PI/2});s.invulnerable=2}}
    if(!s.rocks.length){s.level++;spawnRocks(s);s.invulnerable=2}
  }else{
    s.invulnerable-=dt;s.ship=clamp(s.ship+((down(keys,'ArrowRight','KeyD')?1:0)-(down(keys,'ArrowLeft','KeyA')?1:0))*270*dt,19,W-19);
    const remaining=s.fleet.filter(a=>a.alive);s.fx+=s.dir*(11+(45-remaining.length)*1.12+s.level*3)*dt;
    const edge=remaining.some(a=>s.fx+a.col*40<10||s.fx+a.col*40+24>W-10);if(edge){s.dir*=-1;s.fx=clamp(s.fx,10,W-344-10);s.fy+=12}
    if(down(keys,'Space')&&!s.shot)s.shot={x:s.ship,y:319};
    if(s.shot){s.shot.y-=340*dt;for(const a of remaining){const x=s.fx+a.col*40,y=s.fy+a.row*27;if(s.shot.x>x-2&&s.shot.x<x+26&&s.shot.y>y-4&&s.shot.y<y+20){a.alive=false;s.score+=(5-a.row)*10;s.shot=null;break}}if(s.shot?.y<0)s.shot=null}
    s.bombClock-=dt;if(s.bombClock<=0&&remaining.length){s.bombClock=Math.max(.3,1.1-s.level*.1);const a=remaining[Math.floor(Math.random()*remaining.length)];s.bombs.push({x:s.fx+a.col*40+12,y:s.fy+a.row*27+18})}
    for(const b of s.bombs){b.y+=(120+s.level*10)*dt;if(Math.abs(b.x-s.ship)<17&&Math.abs(b.y-328)<10&&s.invulnerable<=0){b.y=H+20;s.lives--;s.invulnerable=1.4;if(s.lives<=0)s.over=true}}
    s.bombs=s.bombs.filter(b=>b.y<H+10);if(remaining.some(a=>s.fy+a.row*27+16>=313))s.over=true;
    if(s.fleet.every(a=>!a.alive)){s.level++;s.fleet=aliens();s.fx=42;s.fy=42;s.bombs=[];s.shot=null;s.invulnerable=1.2}
  }
}

function draw(c,s){
  c.fillStyle='#211812';c.fillRect(0,0,W,H);
  c.strokeStyle='#b9b0a20b';c.lineWidth=1;for(let x=20;x<W;x+=20){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()}for(let y=20;y<H;y+=20){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
  if(s.id==='snake'){
    s.body.forEach((p,i)=>{c.fillStyle=i?SLATE:CREAM;c.fillRect(p.x*20+2,p.y*20+2,16,16)});c.fillStyle=ORANGE;c.beginPath();c.arc(s.food.x*20+10,s.food.y*20+10,6,0,Math.PI*2);c.fill();
  }else if(s.id==='breakout'){
    for(const b of s.bricks)if(b.alive){c.fillStyle=b.color;c.fillRect(b.x,b.y,b.w,b.h)}
    c.fillStyle=CREAM;c.fillRect(s.paddle-38,330,76,8);c.fillStyle=ORANGE;c.beginPath();c.arc(s.ball.x,s.ball.y,5,0,Math.PI*2);c.fill();
  }else if(s.id==='asteroids'){
    c.lineWidth=1.7;c.strokeStyle=SLATE;
    for(const r of s.rocks){c.beginPath();r.shape.forEach((n,i)=>{const a=r.a+i/r.shape.length*Math.PI*2,x=r.x+Math.cos(a)*r.r*n,y=r.y+Math.sin(a)*r.r*n;if(i)c.lineTo(x,y);else c.moveTo(x,y)});c.closePath();c.stroke()}
    c.fillStyle=ORANGE;for(const b of s.shots){c.beginPath();c.arc(b.x,b.y,2.5,0,Math.PI*2);c.fill()}
    if(s.invulnerable<=0||Math.floor(s.invulnerable*8)%2){c.save();c.translate(s.ship.x,s.ship.y);c.rotate(s.ship.a);c.strokeStyle=CREAM;c.beginPath();c.moveTo(14,0);c.lineTo(-10,-9);c.lineTo(-5,0);c.lineTo(-10,9);c.closePath();c.stroke();if(s.thrust){c.strokeStyle=ORANGE;c.beginPath();c.moveTo(-9,-5);c.lineTo(-20,0);c.lineTo(-9,5);c.stroke()}c.restore()}
  }else{
    const colors=['#f29a77','#d5b88c','#b8ab95','#a9a19a','#a9a19a'];
    for(const a of s.fleet)if(a.alive){const x=s.fx+a.col*40,y=s.fy+a.row*27;c.strokeStyle=colors[a.row];c.lineWidth=2;c.beginPath();c.moveTo(x+3,y+16);c.lineTo(x+3,y+7);c.lineTo(x+8,y+2);c.lineTo(x+16,y+2);c.lineTo(x+21,y+7);c.lineTo(x+21,y+16);c.moveTo(x+3,y+12);c.lineTo(x+21,y+12);c.moveTo(x+8,y+6);c.lineTo(x+8,y+9);c.moveTo(x+16,y+6);c.lineTo(x+16,y+9);c.stroke()}
    if(s.invulnerable<=0||Math.floor(s.invulnerable*8)%2){c.fillStyle=CREAM;c.fillRect(s.ship-15,326,30,9);c.fillRect(s.ship-3,319,6,9)}
    if(s.shot){c.fillStyle=ORANGE;c.fillRect(s.shot.x-1,s.shot.y,2,10)}c.fillStyle='#f1b288';for(const b of s.bombs)c.fillRect(b.x-1,b.y,3,9);
  }
}

/** Mount one self-contained arcade cabinet. Nothing runs until the visitor presses Play. */
export function mountArcade(container,{game:requestedGame=arcadeGameFromSearch(window.location.search)}={}){
  if(!container)return()=>{};mounts.get(container)?.();
  container.innerHTML=`<div class="ar-root"><div class="ar-selector" role="tablist" aria-label="Choose an arcade game">${games.map((g,i)=>`<button class="ar-tab" role="tab" id="ar-tab-${g.id}" aria-selected="${i===0}" aria-controls="ar-game-panel" data-game="${g.id}"><small>CABINET 0${i+1} / ${g.year}</small>${g.name}</button>`).join('')}</div><div class="ar-layout" role="tabpanel" id="ar-game-panel" aria-labelledby="ar-tab-breakout"><div class="ar-stage"><div class="ar-scorebar"><span>SCORE <strong data-ar-score>0000</strong></span><span data-ar-lives>3 LIVES</span></div><canvas class="ar-canvas" width="960" height="720" tabindex="0" aria-label="Breakout game. Move with arrow keys or pointer. Press Play to begin.">Your browser needs Canvas support to play. You can still explore our services.</canvas><div class="ar-pad" aria-label="Onscreen game controls"></div></div><div class="ar-sidebar"><p class="ar-kicker" data-ar-era></p><h2 class="ar-title" data-ar-tag></h2><p class="ar-how" data-ar-how></p><div class="ar-keys"><strong>HOW TO PLAY</strong><span data-ar-controls></span></div><div class="ar-actions"><button class="ar-play" data-ar-play>Play Breakout →</button><button class="ar-reset" data-ar-reset>Reset</button><button class="ar-reset ar-full-toggle" type="button" data-ar-full aria-pressed="false" aria-label="Full screen" title="Full screen">${FULL_ICON}</button></div><p class="ar-status" data-ar-status role="status" aria-live="polite">Ready when you are.</p><p class="ar-note">One cabinet at a time. Games pause when you leave the screen. No account, no downloads, no scores sent anywhere.</p></div></div></div>`;
  const root=container.querySelector('.ar-root'),canvas=root.querySelector('canvas'),c=canvas.getContext('2d'),keys=new Set();
  if(!c){root.innerHTML='<p>Your browser does not support Canvas games. Please try a recent browser.</p>';return()=>{}}
  const q=s=>root.querySelector(s);let game=games[0],state=fresh(game.id),running=false,started=false,raf=0,last=0,disposed=false;
  const stageActions=q('.ar-actions');stageActions.classList.add('ar-stage-actions');q('.ar-stage').insertBefore(stageActions,canvas);
  let readyFrame=0,drag=null,full=false,nativeActive=false;
  const stage=q('.ar-stage'),fullButton=q('[data-ar-full]');
  let lastScore=-1,lastLives=-1;
  function fitCanvas(){
    if(full){
      const box=root.querySelector('.ar-stage');
      const cs=getComputedStyle(box),padX=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight),padY=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);
      let used=0;for(const element of [q('.ar-scorebar'),stageActions,q('.ar-pad')]){const style=getComputedStyle(element);if(style.position!=='absolute'&&style.display!=='none')used+=element.getBoundingClientRect().height}
      const value=`${Math.floor(Math.max(80,Math.min(box.clientWidth-padX-8,(box.clientHeight-padY-used-8)*4/3)))}px`;
      if(root.style.getPropertyValue('--ar-fit-width')!==value)root.style.setProperty('--ar-fit-width',value);return;
    }
    const panel=root.closest('.game-panel-content');if(!panel)return;
    const stage=q('.ar-stage'),panelRect=panel.getBoundingClientRect(),stageRect=stage.getBoundingClientRect();
    if(!panelRect.height||!stageRect.height)return;
    const page=container.closest('.arcade-page'),bottom=page?parseFloat(getComputedStyle(page).paddingBottom)||0:12;
    const top=stageRect.top-panelRect.top+panel.scrollTop;
    const overhead=stageRect.height-canvas.getBoundingClientRect().height;
    const value=`${Math.floor(Math.max(Math.min(stageRect.width,300)*3/4,panel.clientHeight-top-bottom-overhead-2)*4/3)}px`;
    if(root.style.getPropertyValue('--ar-fit-width')!==value)root.style.setProperty('--ar-fit-width',value);
  }
  function scale(){fitCanvas();const dpi=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(W*dpi);canvas.height=Math.round(H*dpi);c.setTransform(dpi,0,0,dpi,0,0);paint()}
  function paint(){draw(c,state);if(!running){c.fillStyle='#211812bb';c.fillRect(0,0,W,H);c.textAlign='center';c.fillStyle=CREAM;c.font='400 30px Anton, "Arial Narrow", Arial';c.fillText(state.over?'GOOD RUN.':started?'TAKE YOUR TIME.':game.name.toUpperCase(),W/2,H/2-8);c.fillStyle='#bbb3a5';c.font='500 12px Manrope,Arial';const tap=coarse();c.fillText(state.over?(tap?'Tap the screen to try again.':'Press Play to try again.'):started?(tap?'Tap the screen to resume.':'Press Resume when you’re ready.'):(tap?'Tap the screen to begin.':'Press Play to begin.'),W/2,H/2+20)}
    if(state.score!==lastScore){if(lastScore>=0&&state.score>lastScore)document.dispatchEvent(new CustomEvent('store-sfx',{detail:{name:'blip',pitch:Math.min(2,1+(state.score-lastScore)/100)}}));q('[data-ar-score]').textContent=String(state.score).padStart(4,'0');lastScore=state.score}const lives=game.id==='snake'?state.body.length:state.lives;if(lives!==lastLives){q('[data-ar-lives]').textContent=game.id==='snake'?`${lives} SEGMENTS`:`${lives} ${lives===1?'LIFE':'LIVES'}`;lastLives=lives}
  }
  function pause(message='Paused. Take your time.'){if(!running)return;running=false;cancelAnimationFrame(raf);keys.clear();drag=null;q('[data-ar-play]').textContent='Resume →';q('[data-ar-status]').textContent=message;paint()}
  function frame(now){if(!running||disposed)return;const dt=Math.min((now-last)/1000,.04);last=now;step(state,dt,keys);if(state.over){running=false;keys.clear();document.dispatchEvent(new CustomEvent('store-sfx',{detail:{name:'blip',pitch:.5}}));q('[data-ar-play]').textContent='Play again →';q('[data-ar-status]').textContent=`Game over. Your score: ${state.score}.`;paint();return}paint();raf=requestAnimationFrame(frame)}
  function play(){if(running){pause();return}if(state.over){state=fresh(game.id);lastScore=lastLives=-1}started=true;running=true;last=performance.now();q('[data-ar-play]').textContent='Pause Ⅱ';q('[data-ar-status]').textContent=`Playing ${game.name}.`;canvas.focus({preventScroll:true});q('.ar-stage').scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});raf=requestAnimationFrame(frame)}
  function reset(){cancelAnimationFrame(raf);running=false;started=false;keys.clear();state=fresh(game.id);lastScore=lastLives=-1;q('[data-ar-play]').textContent=`Play ${game.name} →`;q('[data-ar-status]').textContent='Ready when you are.';paint()}
  function bindPad(){const pad=q('.ar-pad'),act=([key])=>key==='Space'||(game.id==='asteroids'&&key==='ArrowUp'),html=([key,icon,label])=>`<button type="button" data-key="${key}" aria-label="${label}">${icon}</button>`;pad.dataset.layout=game.id;pad.innerHTML=`<div class="ar-pad-group ar-pad-move">${game.pad.filter(p=>!act(p)).map(html).join('')}</div><div class="ar-pad-group ar-pad-act">${game.pad.filter(act).map(html).join('')}</div>`;pad.querySelectorAll('button').forEach(button=>{button.addEventListener('pointerdown',event=>{event.preventDefault();if(!running)play();if(!running)return;try{button.setPointerCapture(event.pointerId)}catch{}const code=button.dataset.key;keys.add(code);if(game.id==='snake')snakeTurn(state,code)});['pointerup','pointercancel','lostpointercapture'].forEach(type=>button.addEventListener(type,()=>keys.delete(button.dataset.key)))})}
  function choose(id,{updateURL=false}={}){if(!games.some(g=>g.id===id))return;pause();game=games.find(g=>g.id===id);root.dataset.game=id;reset();root.querySelectorAll('[data-game]').forEach(button=>{button.setAttribute('aria-selected',String(button.dataset.game===id));button.tabIndex=button.dataset.game===id?0:-1});q('#ar-game-panel').setAttribute('aria-labelledby',`ar-tab-${id}`);q('[data-ar-era]').textContent=`CABINET 0${games.indexOf(game)+1} · ${game.year}`;q('[data-ar-tag]').textContent=game.tag;q('[data-ar-how]').textContent=game.how;q('[data-ar-controls]').textContent=game.controls;canvas.setAttribute('aria-label',`${game.name} game. ${game.controls} Press Play or Space to begin. Enter pauses or resumes.`);bindPad();if(updateURL)document.dispatchEvent(new CustomEvent('world-arcade-game-change',{detail:{game:id}}))}
  root.querySelectorAll('[data-game]').forEach(button=>button.addEventListener('click',()=>choose(button.dataset.game,{updateURL:true})));
  q('.ar-selector').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const index=games.indexOf(game);const next=event.key==='Home'?0:event.key==='End'?games.length-1:(index+(event.key==='ArrowRight'?1:-1)+games.length)%games.length;choose(games[next].id,{updateURL:true});q(`[data-game="${games[next].id}"]`).focus()});
  q('[data-ar-play]').addEventListener('click',play);q('[data-ar-reset]').addEventListener('click',reset);
  const codes=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space']);
  function keydown(event){
    if(disposed||event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey)return;
    const active=document.activeElement,ownsKeys=active===canvas||q('.ar-pad').contains(active);
    if(!ownsKeys)return;
    if(active===canvas&&((event.code==='Space'&&!running)||event.code==='Enter')){event.preventDefault();if(!event.repeat)play();return}
    if(!running||!codes.has(event.code))return;event.preventDefault();if(game.id==='snake'&&!keys.has(event.code))snakeTurn(state,event.code);keys.add(event.code);
  }
  function keyup(event){keys.delete(event.code)}
  function blur(){pause('Paused while you were away.')}
  function visibility(){if(document.hidden)pause('Paused while you were away.')}
  function follow(event){const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left)/r.width*W;if(game.id==='breakout')state.paddle=clamp(x,39,W-39);else if(game.id==='invaders')state.ship=clamp(x,19,W-19)}
  function pointerDown(event){if(event.button>0)return;event.preventDefault();if(!running)play();if(!running)return;canvas.focus({preventScroll:true});drag={id:event.pointerId,x:event.clientX,y:event.clientY,fire:false};try{canvas.setPointerCapture(event.pointerId)}catch{}follow(event);if(game.id==='invaders'){keys.add('Space');drag.fire=true}}
  function pointerMove(event){if(!running)return;if(drag){if(event.pointerId!==drag.id)return}else if(event.pointerType!=='mouse'||game.id!=='breakout')return;
    if(game.id==='snake'){const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(Math.hypot(dx,dy)<22)return;snakeTurn(state,Math.abs(dx)>Math.abs(dy)?(dx>0?'ArrowRight':'ArrowLeft'):(dy>0?'ArrowDown':'ArrowUp'));drag.x=event.clientX;drag.y=event.clientY;return}
    follow(event)}
  function pointerUp(event){if(!drag||event.pointerId!==drag.id)return;if(drag.fire)keys.delete('Space');drag=null}
  const isNative=()=>(document.fullscreenElement||document.webkitFullscreenElement)===stage;
  function setFull(on){full=on;stage.classList.toggle('ar-full',on);root.classList.toggle('ar-root-full',on);document.documentElement.classList.toggle('ar-fullscreen-open',on);const label=on?'Exit full screen':'Full screen';fullButton.setAttribute('aria-pressed',String(on));fullButton.setAttribute('aria-label',label);fullButton.title=label;fullButton.innerHTML=on?EXIT_ICON:FULL_ICON;if(!on)root.style.removeProperty('--ar-fit-width');scale()}
  function toggleFull(){
    if(full){if(isNative()){const exit=document.exitFullscreen||document.webkitExitFullscreen;try{exit?.call(document)?.catch?.(()=>{})}catch{}}nativeActive=false;setFull(false)}
    else{setFull(true);const request=stage.requestFullscreen||stage.webkitRequestFullscreen;if(request){try{request.call(stage,{navigationUI:'hide'})?.catch?.(()=>{})}catch{}}q('[data-ar-status]').textContent=`Full screen. ${coarse()?'Tap the exit button':'Press Escape'} to leave.`}
    canvas.focus({preventScroll:true})}
  function fullChange(){if(isNative()){nativeActive=true;scale()}else if(nativeActive){nativeActive=false;if(full)setFull(false)}}
  function escapeFull(event){if(event.key!=='Escape'||!full||isNative())return;event.preventDefault();event.stopImmediatePropagation();toggleFull()}
  function cancelFull(event){if(!full)return;event.preventDefault();toggleFull()}
  function focusOut(event){keys.clear();if(running&&event.relatedTarget&&!root.contains(event.relatedTarget))pause('Paused while you explore the store controls.')}
  window.addEventListener('keydown',keydown,{passive:false});window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerdown',pointerDown);for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,pointerUp);
  fullButton.addEventListener('click',toggleFull);document.addEventListener('fullscreenchange',fullChange);document.addEventListener('webkitfullscreenchange',fullChange);window.addEventListener('keydown',escapeFull,true);const dialog=root.closest('dialog');dialog?.addEventListener('cancel',cancelFull);
  root.addEventListener('focusout',focusOut);
  let observer;if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)pause('Paused while the cabinet is offscreen.')},{threshold:.1});observer.observe(canvas)}
  const resizeObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(scale):null;resizeObserver?.observe(canvas);resizeObserver?.observe(stage);
  const panel=root.closest('.game-panel-content');if(panel)resizeObserver?.observe(panel);
  for(const element of [q('.ar-scorebar'),stageActions,q('.ar-pad')])resizeObserver?.observe(element);
  const selected=games.some(g=>g.id===requestedGame)?requestedGame:'breakout';choose(selected);scale();
  if(requestedGame===selected)readyFrame=requestAnimationFrame(()=>{if(disposed||!container.isConnected)return;q('[data-ar-play]').focus({preventScroll:true});q('.ar-stage').scrollIntoView({block:'start',behavior:'auto'})});
  const destroy=()=>{disposed=true;cancelAnimationFrame(raf);cancelAnimationFrame(readyFrame);keys.clear();observer?.disconnect();resizeObserver?.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerdown',pointerDown);for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.removeEventListener(type,pointerUp);document.removeEventListener('fullscreenchange',fullChange);document.removeEventListener('webkitfullscreenchange',fullChange);window.removeEventListener('keydown',escapeFull,true);dialog?.removeEventListener('cancel',cancelFull);if(isNative()){try{(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch?.(()=>{})}catch{}}document.documentElement.classList.remove('ar-fullscreen-open');root.removeEventListener('focusout',focusOut);mounts.delete(container)};mounts.set(container,destroy);return destroy;
}
