import './hero.css';
import { mountWelcome } from './welcome.js';

const draw = paths => `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const ICONS = {
  drive: draw('<path d="M3.5 17v-3.4l2.3-.9 2.5-3.9q.4-.6 1.2-.6h6q.7 0 1.2.5l3.4 3.7 2.4.9V17"/><path d="M9.7 17h6.6M3.5 17H5m16 0h1.5"/><circle cx="7.3" cy="17.6" r="2.2"/><circle cx="18.6" cy="17.6" r="2.2"/>'),
  bike: draw('<circle cx="6.200" cy="17.300" r="3.700"/><circle cx="19.800" cy="17.300" r="3.700"/><path d="M6.200 17.300 10 11.800h6.200l3.600 5.500M10 11.800l3.300 5.500h-7.100M16.200 11.800 14.800 7.500h3M7.500 9.600h4"/>'),
  fly: draw('<rect x="7.2" y="3.6" width="4.9" height="12" rx="2.4"/><rect x="13.9" y="3.6" width="4.9" height="12" rx="2.4"/><path d="M12.1 8h1.8M8.6 18.4v2.2M11 18.4v3.8M15.2 18.4v3.8M17.6 18.4v2.2"/>'),
  mouse: draw('<rect x="7.5" y="3.5" width="11" height="19" rx="5.5"/><path d="M13 7.3v3.6"/>'),
  out: draw('<path d="M11 4.5H7.3A1.8 1.8 0 0 0 5.500 6.300v13.4a1.800 1.800 0 0 0 1.800 1.800H11M15.500 8.500 20 13l-4.500 4.500M10.500 13H20"/>'),
  horn: draw('<path d="M4 10.8v4.400h3.600L15 20V6L7.600 10.800zM18.300 10q1.700 3 0 6M20.900 7.800q3.200 5.200 0 10.400"/>'),
  land: draw('<path d="M13 4v11M8.300 10.800 13 15.500l4.700-4.700M5 20.500h16"/>'),
  up: draw('<path d="M13 21V5.500M6.500 12 13 5.500l6.500 6.500"/>'), down: draw('<path d="M13 5v15.500M6.500 14l6.500 6.500 6.500-6.500"/>'),
};

export const heroMarkup = `<div class="world-stage" aria-label="Walk through our NYC-inspired virtual storefront">
  <div class="world-canvas" aria-label="3D store view"></div>
  <span class="world-loading" role="status">Opening the 3D store…</span>
  <p class="world-unavailable">The 3D store couldn’t open on this device. Open the menu to explore our services, products, and team.</p>
  <div class="world-instructions"><span class="world-instructions-desktop"><kbd>W A S D</kbd> walk<span>·</span><kbd>Shift</kbd> run<span>·</span><kbd>E</kbd> open, or drive the car<span>·</span><kbd>Space</kbd> fly<span>·</span><kbd>F</kbd> wave<span>·</span><kbd>Esc</kbd> menu</span><span class="world-instructions-playing"><kbd>Mouse</kbd> look<span>·</span><kbd>W A S D</kbd> walk<span>·</span><kbd>Shift</kbd> run<span>·</span><kbd>Click</kbd> open or say hello<span>·</span><kbd>Space</kbd> fly<span>·</span><kbd>Esc</kbd> gives the mouse back</span><span class="world-instructions-drive"><kbd>W</kbd> go<span>·</span><kbd>S</kbd> brake, reverse<span>·</span><kbd>A D</kbd> steer<span>·</span><kbd>H</kbd> horn<span>·</span><kbd>E</kbd> <i data-world-out>get out</i></span><span class="world-instructions-fly"><kbd>W A S D</kbd> fly<span>·</span><kbd>Space</kbd> up<span>·</span><kbd>C</kbd> down<span>·</span><kbd>Shift</kbd> faster<span>·</span><kbd>E</kbd> land</span><span class="world-instructions-mobile"><b data-hint="walk">Push the joystick to walk. Drag to look around.</b><b data-hint="drive">Up to go, down to brake, sideways to steer.</b><b data-hint="fly">Joystick to fly. Up and Down to climb and sink.</b></span></div>
  <button type="button" class="world-reset" aria-label="Return to the store entrance. Home key also resets the view."><span class="world-reset-label">Back to entrance</span><span aria-hidden="true">↺</span></button>
  <nav class="world-station-links" aria-label="Explore the store stations"></nav>
  <a class="world-station-cue" hidden><kbd>Enter</kbd><span></span><b aria-hidden="true">↗︎</b></a>
  <div class="world-actions">
    <button type="button" class="world-ride" data-world-ride="drive">${ICONS.drive}<span>Drive</span></button>
    <button type="button" class="world-ride" data-world-ride="bike" hidden>${ICONS.bike}<span>Ride</span></button>
    <button type="button" class="world-ride" data-world-ride="fly">${ICONS.fly}<span>Fly</span></button>
    <button type="button" class="world-play-start">${ICONS.mouse}<span>Look with the mouse</span></button>
    <button type="button" class="world-ride" data-world-ride="out" hidden>${ICONS.out}<span data-world-out>Get out</span></button>
    <button type="button" class="world-ride" data-world-ride="horn" hidden>${ICONS.horn}<span>Horn</span></button>
    <button type="button" class="world-ride" data-world-ride="land" hidden>${ICONS.land}<span>Land</span></button>
  </div>
  <div class="world-lift" role="group" aria-label="Height"><button type="button" data-world-lift="1" aria-label="Fly up">${ICONS.up}</button><button type="button" data-world-lift="-1" aria-label="Fly down">${ICONS.down}</button></div>
  <button type="button" class="world-view" aria-pressed="false"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 13s3.7-6.3 10.2-6.3S23.2 13 23.2 13s-3.7 6.3-10.2 6.3S2.8 13 2.8 13z"/><circle cx="13" cy="13" r="3.1"/></svg><span class="world-view-label">Robot’s eyes</span></button>
  <div class="world-reticle" aria-hidden="true"><i></i><span></span></div>
  <div class="world-movement" aria-label="Walking controls"><button type="button" data-world-move="forward" aria-label="Walk forward">↑</button><button type="button" data-world-move="left" aria-label="Turn left">←</button><button type="button" data-world-move="backward" aria-label="Walk backward">↓</button><button type="button" data-world-move="right" aria-label="Turn right">→</button><div class="world-joystick" aria-hidden="true"><i class="world-joystick-cue"></i><span class="world-joystick-knob"></span></div></div>
</div><noscript><p class="world-no-script">Enable JavaScript to walk through the store and open its menu.</p></noscript>`;

export function mountHero(){
  const container=document.getElementById('hero-visual');
  if(!container)return;
  if(!container.querySelector('.world-stage'))container.innerHTML=heroMarkup;
  const stage=container.querySelector('.world-stage');
  // Plain HTML, so first-time visitors read where they are while the scene is still loading.
  mountWelcome(stage);
  import('./walk-scene.js').then(({mountWalkScene})=>mountWalkScene(stage)).catch(error=>{
    console.error('Unable to load the storefront scene:',error);
    stage.dataset.failed='true';
  });
}
