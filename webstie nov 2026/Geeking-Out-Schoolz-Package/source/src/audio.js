/* Store sound: an original score generated live with Web Audio, a street
   ambience bed for the sidewalk, and a handful of quiet effects. No audio
   files, so nothing to license and nothing to download.

   Silent until the visitor turns it on (browser autoplay rules and WCAG
   1.4.2). The AudioContext is created on that first gesture, never before.

   Public API — other modules talk to this one only through events:
     document.dispatchEvent(new CustomEvent('store-sfx',{detail:{name:'chime'|'step'|'click'|'blip'|'door'|'honk'|'thud'|'whoosh',pitch?:number}}))
     document.dispatchEvent(new CustomEvent('store-motor',{detail:{kind:'drive'|'bike'|'fly'|'walk',level:0..1}}))   the car's hum, the bike's whine, or the jetpack
     document.dispatchEvent(new CustomEvent('store-area',{detail:{area:'sidewalk'|'store'|'studio'}}))
   `pitch` is a frequency ratio (1 = the effect's own pitch, 2 = an octave
   up); for `blip` a value above 20 is read as Hz. `initAudio()` binds the
   listeners and the header control, and is safe to call more than once. */
import './audio.css';

const STORAGE_KEY='go-sound';
const DEFAULTS=Object.freeze({music:false,sfx:false,volume:.6});

// ── Tempo and timing ─────────────────────────────────────────────────────
const BPM=78,STEPS=16,STEP=60/BPM/4,BAR=STEP*STEPS,SWING=.27;
// A bar (about 3 s) is scheduled up to 1.2 s before it plays. The old 0.3 s
// window was shorter than a busy frame of the 3D store on a slower machine: the
// scheduler missed its bar, the bar was dropped, and the music stuttered or
// seemed never to start.
const LOOKAHEAD=1.2,TICK_MS=120;

// Outside, the shop's music is heard through the open door (softened, a little
// quieter) over the street; inside, the street drops to a murmur. Everyone starts
// on the sidewalk, so it must be plainly music there: at half volume through a
// 650 Hz filter it was a muffled thump under traffic, and read as "not playing".
const AREAS={
  sidewalk:{amb:.75,music:.85,wall:2600},
  store:{amb:.1,music:1,wall:16000},
  studio:{amb:.05,music:.85,wall:11000},
  schoolz:{amb:.1,music:.9,wall:13000},
  staffy:{amb:.1,music:1,wall:15000},
  cafe:{amb:.12,music:.9,wall:15000},
};

// ── Harmony (D major, extended voicings) ─────────────────────────────────
// Each bar is one chord: a bass note plus a four-note pad voicing.
const PROGRESSIONS=[
  // Gmaj9 · F#m11 · Em9 · A13
  [{bass:43,pad:[59,62,66,69]},{bass:42,pad:[57,61,64,71]},{bass:40,pad:[55,59,62,66]},{bass:45,pad:[55,61,64,66]}],
  // Bm9 · Gmaj9 · Em11 · A13sus
  [{bass:47,pad:[57,62,66,73]},{bass:43,pad:[54,59,62,69]},{bass:40,pad:[55,59,62,69]},{bass:45,pad:[55,62,64,66]}],
  // Dmaj9 · Bm9 · Gmaj9 · A11
  [{bass:38,pad:[54,57,61,64]},{bass:35,pad:[57,61,62,66]},{bass:43,pad:[57,59,62,66]},{bass:45,pad:[55,59,62,66]}],
];

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const mtof=note=>440*2**((note-69)/12);
const rand=(min,max)=>min+Math.random()*(max-min);
const chance=p=>Math.random()<p;
const pick=list=>list[Math.floor(Math.random()*list.length)];

// ── State ────────────────────────────────────────────────────────────────
let state={...DEFAULTS};
let initialized=false;
let ctx=null,nodes=null;
let area='sidewalk';
let suspendTimer=null,stopTimer=null;
const ui={};

function loadState(){
  try{
    const parsed=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
    if(!parsed||typeof parsed!=='object')return{...DEFAULTS};
    const volume=Number(parsed.volume);
    return{music:parsed.music===true,sfx:parsed.sfx===true,volume:Number.isFinite(volume)?clamp(volume,0,1):DEFAULTS.volume};
  }catch{return{...DEFAULTS}}
}
function saveState(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}catch{}}
const anythingOn=()=>state.music||state.sfx;
const activation=()=>navigator.userActivation;
const isActive=()=>Boolean(activation()?.isActive);
const hasBeenActive=()=>activation()?activation().hasBeenActive:true;

// ── Audio graph ──────────────────────────────────────────────────────────
function ensureContext(){
  if(ctx)return ctx;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  try{ctx=new AC({latencyHint:'balanced'})}catch{try{ctx=new AC()}catch{return null}}
  buildGraph();setSession();
  return ctx;
}

function gainNode(value=1){const g=ctx.createGain();g.gain.value=value;return g}
function filterNode(type,frequency,Q=.7){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=Q;return f}
function lfo(frequency,depth,target,type='sine'){
  const o=ctx.createOscillator();o.type=type;o.frequency.value=frequency;
  const g=gainNode(depth);o.connect(g).connect(target);o.start();return o;
}
function panner(value){
  if(!ctx.createStereoPanner)return gainNode(1);
  const p=ctx.createStereoPanner();p.pan.value=clamp(value,-1,1);return p;
}

function buildGraph(){
  const sr=ctx.sampleRate;
  // Noise is generated once and shared by every hat, footstep and passing car.
  const white=ctx.createBuffer(1,sr*2,sr);
  {const d=white.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const brown=makeBrown(6);

  const master=gainNode(volumeGain());
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.knee.value=12;limiter.ratio.value=4;limiter.attack.value=.01;limiter.release.value=.3;
  master.connect(limiter).connect(ctx.destination);

  // Music: voices → tape saturation → tape lowpass → wow (a slowly wobbling
  // delay) → the shop "wall" (lowpass when heard from outside) → on/off gate.
  const musicBus=gainNode(1);
  const shaper=ctx.createWaveShaper();
  {const n=1024,curve=new Float32Array(n),k=1.6,norm=Math.tanh(k);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;curve[i]=Math.tanh(k*x)/norm}shaper.curve=curve;shaper.oversample='2x';}
  const tape=filterNode('lowpass',6800,.5);
  const wow=ctx.createDelay(.05);wow.delayTime.value=.009;
  const wall=filterNode('lowpass',AREAS[area].wall,.4);
  const musicGate=gainNode(0);
  musicBus.connect(shaper).connect(tape).connect(wow).connect(wall).connect(musicGate).connect(master);
  const verb=ctx.createConvolver();verb.normalize=true;verb.buffer=makeImpulse(2.6,2.6);
  const verbIn=gainNode(1),verbOut=gainNode(.32);
  verbIn.connect(verb).connect(verbOut).connect(shaper);

  const padBus=filterNode('lowpass',950,.6);
  padBus.connect(musicBus);padBus.connect(gainNode(.55)).connect(verbIn);
  const keysBus=gainNode(1);
  keysBus.connect(musicBus);keysBus.connect(gainNode(.42)).connect(verbIn);
  const drumBus=filterNode('lowpass',6500,.5);drumBus.connect(musicBus);

  // Ambience: brown-noise city rumble, a faint band of air, passing cars.
  const ambGate=gainNode(0);ambGate.connect(master);
  const rumble=filterNode('lowpass',300,.5);rumble.connect(gainNode(.26)).connect(ambGate);
  const air=filterNode('bandpass',900,.35);air.connect(gainNode(.018)).connect(ambGate);
  const cars=gainNode(1);cars.connect(ambGate);

  // Effects: dry, plus one short damped echo so the bell has a room.
  const sfxBus=gainNode(1);sfxBus.connect(master);
  const echoIn=gainNode(1),echo=ctx.createDelay(.5),feedback=gainNode(.26),damp=filterNode('lowpass',2600,.5);
  echo.delayTime.value=.13;
  echoIn.connect(echo).connect(damp).connect(feedback).connect(echo);
  damp.connect(gainNode(.5)).connect(master);

  // Slow movement: pad filter breathing, tape wow and flutter, street drift.
  const lfos=[lfo(.045,320,padBus.frequency),lfo(.43,.0007,wow.delayTime),lfo(5.7,.00005,wow.delayTime),lfo(.031,90,rumble.frequency),lfo(4.6,.12,keysBus.gain)];
  nodes={white,brown,master,musicBus,wall,musicGate,verbIn,padBus,keysBus,drumBus,ambGate,rumble,air,cars,sfxBus,echoIn,lfos};
}

// A stereo impulse that darkens as it decays: a small, warm room.
function makeImpulse(seconds,decay){
  const sr=ctx.sampleRate,len=Math.floor(sr*seconds),pre=Math.floor(sr*.014);
  const buffer=ctx.createBuffer(2,len,sr);
  for(let c=0;c<2;c++){
    const d=buffer.getChannelData(c);let lp=0;
    for(let i=pre;i<len;i++){const p=i/len;lp+=(Math.random()*2-1-lp)*(.8-.72*p);d[i]=lp*(1-p)**decay}
  }
  return buffer;
}
// Brown noise with its ends crossfaded, so the loop has no seam to click on.
function makeBrown(seconds){
  const sr=ctx.sampleRate,n=Math.floor(sr*seconds),fade=Math.floor(sr*.3);
  const raw=new Float32Array(n+fade);let x=0,peak=1e-6;
  for(let i=0;i<raw.length;i++){x=(x+.02*(Math.random()*2-1))/1.02;raw[i]=x;peak=Math.max(peak,Math.abs(x))}
  const buffer=ctx.createBuffer(1,n,sr),d=buffer.getChannelData(0);
  for(let i=0;i<n;i++){const v=i<fade?raw[i]*(i/fade)+raw[n+i]*(1-i/fade):raw[i];d[i]=v/peak*.9}
  return buffer;
}

const volumeGain=()=>state.volume**2*1.4;

// iOS Safari routes Web Audio through the ringer: with the silent switch on, the
// music "plays" without a sound. Music the visitor switched on is playback audio
// (like a video), so it ignores the switch; effects alone stay ambient and respect it.
function setSession(){
  try{if(navigator.audioSession)navigator.audioSession.type=state.music?'playback':'ambient'}catch{}
}

// ── Voices ───────────────────────────────────────────────────────────────
// Every scheduled music source is tracked so it can be cut when music stops.
const active=new Set();
function track(source){active.add(source);source.onended=()=>active.delete(source);return source}
function osc(type,frequency,t,stop,{detune=0,music=true}={}){
  const o=ctx.createOscillator();o.type=type;o.frequency.value=frequency;o.detune.value=detune;
  o.start(t);o.stop(stop);return music?track(o):o;
}
function noise(t,stop,{music=true,buffer=nodes.white,loop=false}={}){
  const s=ctx.createBufferSource();s.buffer=buffer;s.loop=loop;
  s.start(t,Math.random()*(buffer.duration-.5));s.stop(stop);return music?track(s):s;
}

function padNote(note,t,dur){
  const f=mtof(note),level=.022,end=t+dur;
  const g=ctx.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.9);
  g.gain.setValueAtTime(level,end);g.gain.setTargetAtTime(0,end,.5);
  osc('triangle',f,t,end+3,{detune:rand(-8,-4)}).connect(g);
  const saw=gainNode(.28);osc('sawtooth',f,t,end+3,{detune:rand(4,8)}).connect(saw).connect(g);
  g.connect(nodes.padBus);
}

function bassNote(note,t,len,vel){
  const f=mtof(note),g=ctx.createGain(),peak=vel*.15;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.015);
  g.gain.setTargetAtTime(peak*.6,t+.02,.25);g.gain.setTargetAtTime(0,t+len,.06);
  osc('sine',f,t,t+len+.6).connect(g);
  // A quiet second harmonic so the line survives laptop and phone speakers.
  const h=gainNode(.2);osc('sine',f*2,t,t+len+.6).connect(h).connect(g);
  g.connect(nodes.musicBus);
}

// Electric piano: two-operator FM whose brightness falls away after the
// strike, plus a short high "tine" partial.
function keyNote(note,t,vel,len,pan=0){
  const f=mtof(note),stop=t+len+1.4,peak=vel*.07;
  const amp=ctx.createGain();
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(peak,t+.005);
  amp.gain.setTargetAtTime(0,t+.005,.95);amp.gain.setTargetAtTime(0,t+len,.2);
  const carrier=osc('sine',f,t,stop);
  const depth=ctx.createGain();depth.gain.setValueAtTime(f*(1+vel*1.4),t);depth.gain.setTargetAtTime(f*.1,t,.17);
  osc('sine',f,t,stop).connect(depth).connect(carrier.frequency);
  carrier.connect(amp);
  const tine=ctx.createGain();tine.gain.setValueAtTime(vel*.1,t);tine.gain.exponentialRampToValueAtTime(.0001,t+.08);
  osc('sine',Math.min(f*7,12000),t,t+.1).connect(tine).connect(amp);
  amp.connect(panner(pan)).connect(nodes.keysBus);
}

function kick(t,vel){
  const o=osc('sine',115,t,t+.45),g=ctx.createGain();
  o.frequency.setValueAtTime(115,t);o.frequency.exponentialRampToValueAtTime(46,t+.12);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel*.22,t+.004);g.gain.exponentialRampToValueAtTime(.0005,t+.38);
  o.connect(g).connect(nodes.drumBus);
}
function brushSnare(t,vel){
  const g=ctx.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel*.055,t+.01);g.gain.exponentialRampToValueAtTime(.0004,t+.24);
  noise(t,t+.26).connect(filterNode('bandpass',2100,.6)).connect(g).connect(panner(-.12)).connect(nodes.drumBus);
}
function hat(t,vel,len=.05){
  const g=ctx.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel*.034,t+.004);g.gain.exponentialRampToValueAtTime(.0003,t+len);
  noise(t,t+len+.02).connect(filterNode('highpass',7200,.5)).connect(g).connect(panner(.22)).connect(nodes.drumBus);
}

function car(t){
  const dur=rand(3,6),dir=chance(.5)?1:-1,peak=rand(.045,.11);
  const g=ctx.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+dur*.5);g.gain.linearRampToValueAtTime(0,t+dur);
  const sweep=filterNode('lowpass',260,.9);
  sweep.frequency.setValueAtTime(260,t);sweep.frequency.linearRampToValueAtTime(rand(900,1300),t+dur*.5);sweep.frequency.linearRampToValueAtTime(240,t+dur);
  const p=panner(-.8*dir);
  if(p.pan){p.pan.setValueAtTime(-.8*dir,t);p.pan.linearRampToValueAtTime(.8*dir,t+dur)}
  noise(t,t+dur+.05,{loop:true}).connect(filterNode('highpass',110,.5)).connect(sweep).connect(g).connect(p).connect(nodes.cars);
}

// ── Composer ─────────────────────────────────────────────────────────────
// A phrase is four bars. Keys play a short motif mapped onto the current
// chord's tones, so the same shape lands differently on each chord; it is
// varied, transposed, answered or dropped, and sections change every eight
// bars, so the 4-bar progression never sounds like a 4-bar loop.
let musicOn=false,timer=null,nextBarTime=0,nextCarTime=0,barCount=0;
let progression=0,section='float',mode='motif',motif=[];

function stepTime(barStart,step){return barStart+step*STEP+(step%2?SWING*STEP:0)+rand(-.005,.005)}
function chordPool(chord){
  const pcs=new Set([chord.bass,...chord.pad].map(n=>n%12)),pool=[];
  for(let n=62;n<=81;n++)if(pcs.has(n%12))pool.push(n);
  return pool;
}
function newMotif(){
  const slots=[0,2,3,4,6,7,8,10,11,12,14],count=2+Math.floor(Math.random()*3),chosen=new Set();
  while(chosen.size<count){const s=pick(slots);if(s%2===0||chance(.4))chosen.add(s)}
  let idx=2+Math.floor(Math.random()*3);
  return[...chosen].sort((a,b)=>a-b).map(step=>{const note={step,idx,len:rand(2,6),vel:rand(.55,.9)};idx+=pick([-2,-1,-1,0,1,1,2]);return note});
}
function playMotif(events,pool,barStart,shift=0){
  for(const e of events){
    const note=pool[clamp(e.idx+shift,0,pool.length-1)];
    keyNote(note,stepTime(barStart,e.step),e.vel,e.len*STEP,rand(-.3,.3));
  }
}
function comp(chord,barStart,step,vel){
  const t=stepTime(barStart,step),notes=chord.pad.map(n=>n<57?n+12:n);
  notes.forEach((n,i)=>keyNote(n,t+i*rand(.012,.022),vel*rand(.85,1),BAR*.55,(i-1.5)*.15));
}

function scheduleBar(t){
  const n=barCount++,k=n%4;
  if(n%8===0&&n>0&&chance(.4))progression=(progression+1+Math.floor(Math.random()*(PROGRESSIONS.length-1)))%PROGRESSIONS.length;
  if(n>=4&&(n-4)%8===0){const r=Math.random();section=r<.55?'full':r<.8?'brush':'float'}
  const chords=PROGRESSIONS[progression],chord=chords[k],next=chords[(k+1)%4];

  // Pad, with an occasional revoicing so the top line moves.
  let voicing=chord.pad;
  if(chance(.25))voicing=[...voicing.slice(0,-1),voicing[voicing.length-1]-12].sort((a,b)=>a-b);
  else if(chance(.2))voicing=[...voicing.slice(1),voicing[0]+12];
  voicing.forEach(note=>padNote(note,t,BAR+.35));

  // Bass: root, a pickup on the "and" of three, a chromatic step into the next chord.
  if(section==='float')bassNote(chord.bass,t,BAR*.9,.7);
  else{
    bassNote(chord.bass,t,STEP*7,.9);
    if(chance(.65))bassNote(chord.bass+pick([0,7,12,7]),stepTime(t,10),STEP*3,.7);
    if(chance(.3))bassNote(next.bass+pick([-1,1]),stepTime(t,14),STEP*1.6,.55);
  }

  // Drums.
  if(section!=='float'){
    const full=section==='full';
    if(full){kick(t,1);if(chance(.7))kick(stepTime(t,10),.75);if(chance(.15))kick(stepTime(t,7),.5)}
    else if(chance(.4))kick(t,.55);
    brushSnare(stepTime(t,4),full?.85:.55);brushSnare(stepTime(t,12),full?.85:.55);
    if(full&&n%8===7){for(const s of[13,14,15])if(chance(.5))brushSnare(stepTime(t,s),.3)}
    else if(chance(.15))brushSnare(stepTime(t,15),.28);
    for(let s=0;s<16;s+=2)hat(stepTime(t,s),(s%4===2?.75:.45)*(full?1:.7),s===14&&chance(.25)?.16:.05);
    for(let s=1;s<16;s+=2)if(chance(.15))hat(stepTime(t,s),.25);
  }

  // Keys.
  const pool=chordPool(chord);
  if(k===0){
    const r=Math.random();mode=section==='float'?(r<.45?'comp':r<.85?'motif':'arp'):(r<.25?'comp':r<.85?'motif':'arp');
    if(!motif.length||chance(.7))motif=newMotif();
  }
  // The very first bar strikes a chord on the downbeat, so switching music on is
  // heard at once rather than after a pad has slowly swelled in.
  if(section==='float'&&mode!=='comp'&&(n===0||chance(.5)))comp(chord,t,0,n===0?.45:.32);
  if(mode==='comp'){
    if(k%2===0||chance(.3))comp(chord,t,pick([0,0,2,3]),.4);
    if(chance(.35))keyNote(pool[pool.length-1-Math.floor(Math.random()*3)],stepTime(t,pick([6,8,10])),.5,STEP*4);
  }else if(mode==='arp'){
    const up=n%2===0,order=up?pool.slice(1,7):pool.slice(1,7).reverse();
    order.forEach((note,i)=>{if(i===0||!chance(.2))keyNote(note,stepTime(t,i*2),rand(.38,.52),STEP*3,rand(-.25,.25))});
  }else if(k===0)playMotif(motif,pool,t);
  else if(k===1){if(!chance(.35))playMotif(motif.filter(()=>!chance(.15)).map(e=>chance(.3)?{...e,idx:e.idx+pick([-1,1])}:e),pool,t)}
  else if(k===2){if(chance(.4))motif=newMotif();playMotif(motif,pool,t,chance(.6)?pick([1,2]):0)}
  else if(!chance(.4)){
    // The answer: one or two long, low notes.
    keyNote(pool[1+Math.floor(Math.random()*3)],stepTime(t,pick([0,2,4])),rand(.45,.65),STEP*8);
    if(chance(.4))keyNote(pool[Math.floor(Math.random()*3)],stepTime(t,pick([8,10])),rand(.4,.55),STEP*6);
  }
}

function tick(){
  timer=null;
  if(!musicOn||!ctx||document.hidden)return;
  const now=ctx.currentTime,horizon=now+LOOKAHEAD;
  if(nextBarTime<now-.05)nextBarTime=now+.1;
  while(nextBarTime<horizon){scheduleBar(nextBarTime);nextBarTime+=BAR}
  while(nextCarTime<horizon){if(nextCarTime>=now-.05)car(nextCarTime);nextCarTime+=rand(6,17)}
  timer=setTimeout(tick,TICK_MS);
}

let ambSources=[];
function startAmbience(){
  if(ambSources.length)return;
  const t=ctx.currentTime;
  ambSources=[noise(t,t+1e6,{music:false,buffer:nodes.brown,loop:true}),noise(t,t+1e6,{music:false,loop:true})];
  ambSources[0].connect(nodes.rumble);ambSources[1].connect(nodes.air);
}
function stopAmbience(){ambSources.forEach(s=>{try{s.stop()}catch{}});ambSources=[]}

function startMusic(){
  clearTimeout(stopTimer);stopTimer=null;
  if(musicOn)return;
  musicOn=true;
  const now=ctx.currentTime;
  // Turned back on before the old bar finished: carry on from where it was.
  if(!(nextBarTime>now&&nextBarTime<now+BAR+.5)){barCount=0;section='float';motif=[];progression=0;nextBarTime=now+.05}
  if(!(nextCarTime>now))nextCarTime=now+rand(4,9);
  startAmbience();
  if(!timer)tick();
}
function stopMusic(){
  if(!musicOn)return;
  musicOn=false;clearTimeout(timer);timer=null;
  clearTimeout(stopTimer);
  stopTimer=setTimeout(()=>{
    stopTimer=null;if(musicOn)return;
    active.forEach(s=>{try{s.stop()}catch{}});active.clear();stopAmbience();nextBarTime=0;nextCarTime=0;
  },1200);
}

// ── Levels and lifecycle ─────────────────────────────────────────────────
function applyLevels(rise=.9){
  if(!ctx)return;
  const now=ctx.currentTime,a=AREAS[area],on=state.music?1:0;
  nodes.master.gain.setTargetAtTime(volumeGain(),now,.05);
  nodes.musicGate.gain.cancelScheduledValues(now);
  nodes.musicGate.gain.setTargetAtTime(on*a.music,now,on?rise:.25);
  nodes.ambGate.gain.cancelScheduledValues(now);
  nodes.ambGate.gain.setTargetAtTime(on*a.amb,now,on?.9:.25);
  nodes.wall.frequency.setTargetAtTime(a.wall,now,.7);
}
function apply(){
  renderUI();
  if(!ctx)return;
  setSession();
  applyLevels(.2);
  if(state.music)startMusic();else stopMusic();
  clearTimeout(suspendTimer);suspendTimer=null;
  if(anythingOn()){
    if(ctx.state!=='running'&&!document.hidden&&hasBeenActive())ctx.resume().then(()=>{if(ctx.state!=='running')armUnlock()},()=>armUnlock());
  }else suspendTimer=setTimeout(()=>{if(!anythingOn()&&ctx.state==='running')ctx.suspend().catch(()=>{})},1500);
}

// A stored "on" waits for the next gesture anywhere on the page.
const GESTURES=['pointerdown','pointerup','keydown','touchend','click'];
let unlockArmed=false;
function armUnlock(){if(unlockArmed)return;unlockArmed=true;GESTURES.forEach(type=>document.addEventListener(type,onGesture,{capture:true,passive:true}))}
function disarmUnlock(){if(!unlockArmed)return;unlockArmed=false;GESTURES.forEach(type=>document.removeEventListener(type,onGesture,{capture:true}))}
function onGesture(){
  if(!anythingOn()){disarmUnlock();return}
  // A touch pointerdown is not an activating gesture; wait for the pointerup.
  if(document.hidden||(activation()&&!isActive()))return;
  if(!ensureContext()){disarmUnlock();return}
  if(ctx.state==='running'){disarmUnlock();apply();return}
  ctx.resume().then(()=>{if(ctx.state==='running'){disarmUnlock();apply()}},()=>{});
}

let pausedForHidden=false;
function onVisibility(){
  if(!ctx)return;
  if(document.hidden){
    clearTimeout(timer);timer=null;
    if(ctx.state==='running'){pausedForHidden=true;ctx.suspend().catch(()=>{})}
  }else{
    if(pausedForHidden&&anythingOn())ctx.resume().then(()=>{if(ctx.state!=='running')armUnlock()},()=>armUnlock());
    pausedForHidden=false;
    if(musicOn&&!timer)tick();
  }
}

function setArea(next){
  if(!AREAS[next]||next===area)return;
  area=next;applyLevels();
}

// ── Effects ──────────────────────────────────────────────────────────────
function bell(t,frequency,level){
  const out=ctx.createGain();out.gain.value=level;
  [[1,1,1.7],[2,.32,.9],[2.76,.22,.6],[5.4,.06,.25]].forEach(([ratio,amp,decay])=>{
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+decay);
    osc('sine',frequency*ratio,t,t+decay+.05,{music:false}).connect(g).connect(out);
  });
  out.connect(nodes.sfxBus);out.connect(nodes.echoIn);
}
const SFX={
  // Shop door bell: two soft tones, high then low.
  chime(t,r){bell(t,1318.5*r,.06);bell(t+.3,1046.5*r,.055)},
  // Concrete is a brighter tick than the shop's wooden floor.
  step(t,r){
    const outside=area==='sidewalk',pitch=r*rand(.85,1.15),g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(rand(.035,.05),t+.003);g.gain.exponentialRampToValueAtTime(.0003,t+.06);
    noise(t,t+.08,{music:false}).connect(filterNode('bandpass',(outside?1500:650)*pitch,outside?1.4:1.1)).connect(g).connect(nodes.sfxBus);
    if(!outside){
      const thump=ctx.createGain();thump.gain.setValueAtTime(.04,t);thump.gain.exponentialRampToValueAtTime(.0003,t+.07);
      osc('sine',95*pitch,t,t+.08,{music:false}).connect(thump).connect(nodes.sfxBus);
    }
  },
  click(t,r){
    const g=ctx.createGain(),o=osc('sine',1500*r,t,t+.05,{music:false});
    o.frequency.exponentialRampToValueAtTime(1050*r,t+.03);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+.002);g.gain.exponentialRampToValueAtTime(.0002,t+.035);
    o.connect(g).connect(nodes.sfxBus);
    const n=ctx.createGain();n.gain.setValueAtTime(.025,t);n.gain.exponentialRampToValueAtTime(.0002,t+.012);
    noise(t,t+.02,{music:false}).connect(filterNode('highpass',3200,.7)).connect(n).connect(nodes.sfxBus);
  },
  blip(t,r){
    const f=660*r,g=ctx.createGain(),o=osc('square',f,t,t+.12,{music:false});
    o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.92,t+.07);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.04,t+.003);g.gain.exponentialRampToValueAtTime(.0002,t+.09);
    o.connect(filterNode('lowpass',Math.min(f*4,9000),.5)).connect(g).connect(nodes.sfxBus);
  },
  // A soft car door: a low thump and a small click.
  door(t,r){
    const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16,t+.004);g.gain.exponentialRampToValueAtTime(.0003,t+.16);
    osc('sine',88*r,t,t+.18,{music:false}).connect(g).connect(nodes.sfxBus);
    const n=ctx.createGain();n.gain.setValueAtTime(.05,t);n.gain.exponentialRampToValueAtTime(.0002,t+.05);noise(t,t+.06,{music:false}).connect(filterNode('bandpass',900*r,.8)).connect(n).connect(nodes.sfxBus);
  },
  // Two friendly notes, more scooter than truck.
  honk(t,r){
    for(const f of [440,554]){const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.012);g.gain.setValueAtTime(.045,t+.2);g.gain.exponentialRampToValueAtTime(.0003,t+.3);osc('triangle',f*r,t,t+.32,{music:false}).connect(g).connect(nodes.sfxBus)}
  },
  thud(t,r){
    const g=ctx.createGain(),o=osc('sine',120*r,t,t+.22,{music:false});o.frequency.exponentialRampToValueAtTime(48*r,t+.16);g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.0003,t+.2);o.connect(g).connect(nodes.sfxBus);
  },
  whoosh(t,r){
    const g=ctx.createGain(),f=filterNode('bandpass',420*r,.7);f.frequency.setValueAtTime(320*r,t);f.frequency.exponentialRampToValueAtTime(1500*r,t+.3);f.frequency.exponentialRampToValueAtTime(500*r,t+.8);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.12,t+.16);g.gain.exponentialRampToValueAtTime(.0003,t+.85);noise(t,t+.9,{music:false}).connect(f).connect(g).connect(nodes.sfxBus);
  },
};
// The car's motor and the jetpack run for as long as they are used: an electric hum that climbs with
// speed, or a soft rush of air. Built on first use, silent whenever the effects are off.
let motor=null;
function setMotor({kind,level=0}={}){
  const loud=state.sfx&&!document.hidden&&level>0?Math.min(1,level):0;if(!ctx||ctx.state!=='running'||(!motor&&!loud))return;
  if(!motor){
    const hum=ctx.createGain(),air=ctx.createGain(),low=ctx.createOscillator(),high=ctx.createOscillator(),tone=filterNode('lowpass',700,.6),band=filterNode('bandpass',520,.55),wind=ctx.createBufferSource(),buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;wind.buffer=buffer;wind.loop=true;hum.gain.value=air.gain.value=0;low.type='triangle';high.type='sine';low.connect(tone);high.connect(tone);tone.connect(hum).connect(nodes.sfxBus);wind.connect(band).connect(air).connect(nodes.sfxBus);low.start();high.start();wind.start();motor={hum,air,low,high,band};
  }
  const t=ctx.currentTime,to=(param,value)=>param.setTargetAtTime(value,t,.12),drive=kind==='drive'?loud:0,bike=kind==='bike'?loud:0,fly=kind==='fly'?loud:0;
  to(motor.hum.gain,drive*.05+bike*.046);to(motor.air.gain,fly*.075+drive*.012+bike*.03);if(drive){to(motor.low.frequency,58+drive*120);to(motor.high.frequency,174+drive*430);to(motor.band.frequency,380+drive*500)}if(bike){to(motor.low.frequency,84+bike*200);to(motor.high.frequency,336+bike*820);to(motor.band.frequency,520+bike*1300)}if(fly)to(motor.band.frequency,300+fly*520);
}
const SFX_GAP={door:120,honk:260,thud:180,whoosh:300,chime:300,step:90,click:40,blip:20};
const lastSfx={};
function ratio(name,pitch){
  const p=Number(pitch);
  if(!Number.isFinite(p)||p<=0)return 1;
  return clamp(name==='blip'&&p>20?p/660:p,.25,4);
}
function playSfx(name,pitch){
  if(!state.sfx||document.hidden||!Object.hasOwn(SFX,name))return;
  const now=performance.now();if(now-(lastSfx[name]||0)<SFX_GAP[name])return;lastSfx[name]=now;
  if(!ctx){
    if(!isActive()||!ensureContext())return;
    apply();
  }
  const run=()=>SFX[name](ctx.currentTime+.005,ratio(name,pitch));
  if(ctx.state==='running')run();
  else if(isActive())ctx.resume().then(()=>{if(ctx.state==='running')run()},()=>{});
}

// ── Header control ───────────────────────────────────────────────────────
function panelMarkup(){
  const row=(key,label)=>`<div class="go-sound-row"><label class="go-sound-label" id="go-sound-${key}-label" for="go-sound-${key}">${label}</label><button class="go-sound-switch" id="go-sound-${key}" type="button" role="switch" aria-checked="false" aria-labelledby="go-sound-${key}-label" data-sound-switch="${key}"><span class="go-sound-state" aria-hidden="true">Off</span><span class="go-sound-track" aria-hidden="true"><span class="go-sound-knob"></span></span></button></div>`;
  return `<p class="go-sound-heading" id="go-sound-heading">Sound</p>${row('music','Music')}${row('sfx','Sound effects')}<div class="go-sound-row go-sound-volume"><label class="go-sound-label" for="go-sound-volume">Volume</label><input id="go-sound-volume" type="range" min="0" max="100" step="5" value="60"><span class="go-sound-value" aria-hidden="true">60%</span></div><p class="go-sound-note">Original music, played live in your browser.</p>`;
}

function renderUI(){
  if(!ui.button)return;
  ui.button.dataset.sound=anythingOn()?'on':'off';
  for(const key of['music','sfx']){
    const on=state[key],button=ui.switches[key];
    button.setAttribute('aria-checked',String(on));
    button.querySelector('.go-sound-state').textContent=on?'On':'Off';
  }
  const percent=Math.round(state.volume*100);
  ui.volume.value=String(percent);ui.volume.setAttribute('aria-valuetext',`${percent}%`);
  ui.value.textContent=`${percent}%`;
}

function mountControl(){
  const button=document.getElementById('go-sound-toggle');
  if(!button||button.dataset.soundBound)return;
  button.dataset.soundBound='true';
  const wrap=button.closest('.go-sound')||button.parentElement;
  let panel=document.getElementById('go-sound-panel');
  if(!panel){
    panel=document.createElement('div');panel.id='go-sound-panel';panel.className='go-sound-panel';panel.hidden=true;
    panel.setAttribute('role','group');panel.setAttribute('aria-labelledby','go-sound-heading');
    panel.innerHTML=panelMarkup();wrap.append(panel);
  }
  Object.assign(ui,{button,panel,switches:{music:panel.querySelector('#go-sound-music'),sfx:panel.querySelector('#go-sound-sfx')},volume:panel.querySelector('#go-sound-volume'),value:panel.querySelector('.go-sound-value')});

  const isOpen=()=>!panel.hidden;
  const open=()=>{panel.hidden=false;button.setAttribute('aria-expanded','true');ui.switches.music.focus({preventScroll:true})};
  const close=({focus=true}={})=>{
    if(!isOpen())return;
    panel.hidden=true;button.setAttribute('aria-expanded','false');
    if(focus)button.focus({preventScroll:true});
  };
  button.addEventListener('click',()=>isOpen()?close():open());
  wrap.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!isOpen())return;
    // Claimed here so the store doesn't also read Escape as "open the menu".
    event.preventDefault();close();
  });
  wrap.addEventListener('focusout',event=>{if(isOpen()&&event.relatedTarget&&!wrap.contains(event.relatedTarget))close({focus:false})});
  document.addEventListener('pointerdown',event=>{
    if(!isOpen()||wrap.contains(event.target))return;
    close({focus:false});
    // Back to the button unless the click put focus somewhere itself.
    setTimeout(()=>{if(!document.activeElement||document.activeElement===document.body)button.focus({preventScroll:true})},0);
  },true);
  document.addEventListener('world-overlay-change',event=>{if(event.detail?.open)close({focus:false})});

  for(const key of['music','sfx'])ui.switches[key].addEventListener('click',()=>{
    state[key]=!state[key];saveState();
    if(state[key]&&ensureContext()&&ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{});
    apply();
    if(key==='sfx'&&state.sfx)playSfx('click');
  });
  ui.volume.addEventListener('input',()=>{state.volume=clamp(Number(ui.volume.value)/100,0,1);renderUI();applyLevels()});
  ui.volume.addEventListener('change',()=>{saveState();playSfx('click')});
  renderUI();
}

export function initAudio(){
  if(typeof document==='undefined')return;
  if(!initialized){
    initialized=true;
    state=loadState();
    document.addEventListener('store-sfx',event=>playSfx(event.detail?.name,event.detail?.pitch));
    document.addEventListener('store-motor',event=>setMotor(event.detail||{}));
    document.addEventListener('store-area',event=>setArea(event.detail?.area));
    document.addEventListener('visibilitychange',onVisibility);
    if(anythingOn())armUnlock();
  }
  mountControl();
}
