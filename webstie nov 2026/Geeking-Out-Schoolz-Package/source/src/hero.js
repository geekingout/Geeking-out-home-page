import './hero.css';
import { mountWelcome } from './welcome.js';

export const heroMarkup = `<div class="world-stage" aria-label="Walk through our NYC-inspired virtual storefront">
  <div class="world-canvas" aria-label="3D store view"></div>
  <span class="world-loading" role="status">Opening the 3D store…</span>
  <p class="world-unavailable">The 3D store couldn’t open on this device. Open the menu to explore our services, products, and team.</p>
  <div class="world-instructions"><span class="world-instructions-desktop"><kbd>W A S D</kbd> or arrows walk<span>·</span><kbd>Shift</kbd> run<span>·</span><kbd>F</kbd> wave<span>·</span><kbd>V</kbd> see your robot<span>·</span><kbd>Esc</kbd> menu</span><span class="world-instructions-playing"><kbd>Mouse</kbd> look<span>·</span><kbd>W A S D</kbd> walk<span>·</span><kbd>Shift</kbd> run<span>·</span><kbd>Click</kbd> open or say hello<span>·</span><kbd>V</kbd> see your robot<span>·</span><kbd>Esc</kbd> gives the mouse back</span><span class="world-instructions-mobile">Push the joystick up to walk, sideways to turn</span></div>
  <button type="button" class="world-reset" aria-label="Return to the store entrance. Home key also resets the view."><span class="world-reset-label">Back to entrance</span><span aria-hidden="true">↺</span></button>
  <nav class="world-station-links" aria-label="Explore the store stations"></nav>
  <a class="world-station-cue" hidden><kbd>Enter</kbd><span></span><b aria-hidden="true">↗︎</b></a>
  <button type="button" class="world-play-start"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7.5" width="18" height="13.5" rx="5"/><path d="M13 7.5V4.6M9.7 12.6v1.8M16.3 12.6v1.8M10.4 17.4q2.6 1.7 5.2 0"/></svg>Walk with the mouse</button>
  <button type="button" class="world-view" aria-pressed="false"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7.5" width="18" height="13.5" rx="5"/><path d="M13 7.5V4.6M9.7 12.6v1.8M16.3 12.6v1.8M10.4 17.4q2.6 1.7 5.2 0"/></svg><span class="world-view-label">See your robot</span></button>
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
