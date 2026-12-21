import { bindSpecialPanel } from './store-panels.js';
import { panelFromURL, panelHref, pagePathFor, isPanelLink, arcadeGameFromSearch, ARCADE_GAMES } from './game-routes.js';
import { PAGES, SITE_ORIGIN } from './routes.ts';
import { initAudio } from './audio.js';
import { CREAM, markSVG } from './brand.js';

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={guide:'<rect x="4" y="7" width="16" height="13" rx="5"/><path d="M12 4v3M8 12h1M15 12h1M9 16q3 2 6 0"/>',menu:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',about:'<path d="M5 5h10a4 4 0 0 1 4 4v11H9a4 4 0 0 1-4-4zM9 9h6M9 13h6M9 17h3"/>',testimonials:'<path d="M4 4h16v13H9l-5 4zM8 9h8M8 13h5"/>',products:'<path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/>',social:'<path d="M6.6 3.5h2.6l1.4 4.1-2.1 1.5a12.2 12.2 0 0 0 6.4 6.4l1.5-2.1 4.1 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>',contact:'<path d="m4.5 12.5 15.5-8-4 15.5-5.5-6z"/><path d="m10.5 14 9.5-9.5"/>',sound:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>',soundOff:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M3.5 3.5l17 17"/>',a11y:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="7.2" r="1.35"/><path d="M7.2 9.9c1.6.45 3.2.68 4.8.68s3.2-.23 4.8-.68M12 10.6v3.6M12 14.2l-2.1 4.1M12 14.2l2.1 4.1"/>'};
const icon=key=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`;
const panelFooter=()=>`<footer class="game-panel-footer"><span>GEEKING OUT · UPPER EAST SIDE, NYC · EST. 2007</span><div class="game-panel-legal"><a href="/">Regular website</a><a href="/terms/">Terms</a><a href="/privacy/">Privacy</a><details class="game-credits"><summary>Scene credits</summary><p>Illustrative virtual store. 3D people: <a href="https://github.com/aws-samples/amazon-sumerian-hosts" target="_blank" rel="noopener noreferrer">Amazon Sumerian Hosts</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · Concept car: <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept" target="_blank" rel="noopener noreferrer">Eric Chadwick, Darmstadt Graphics Group</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, modified · Street surfaces, sky and furniture: <a href="https://polyhaven.com/" target="_blank" rel="noopener noreferrer">Poly Haven</a> · <a href="/city/CITY-ASSET-LICENSE.txt" target="_blank" rel="noopener noreferrer">City asset credits</a> · <a href="/models/STAFF-ASSET-LICENSE.txt" target="_blank" rel="noopener noreferrer">Asset credits & modifications</a>.</p></details></div></footer>`;

export function renderGameShell(initialKey,renderPanel){
  const panel=initialKey?renderPanel(initialKey):{title:'The store directory',kicker:'CHOOSE YOUR NEXT STOP',desc:'',html:''};
  return `<div id="world-shell" class="game-shell" data-initial-panel="${escape(initialKey||'')}"><a class="skip-content game-skip" href="/">Leave the 3D studio for the regular website</a><a class="skip-content game-skip" href="/studio/#menu">Open the store directory</a><main id="main-content"><section id="home" class="hero game-world" aria-label="Geeking Out virtual store"><h1 class="game-screen-reader">Geeking Out. AI-powered. Human-engineered.</h1><div id="hero-visual" class="hero-visual" aria-label="Explore the Geeking Out store"></div></section></main><div class="game-topline"><a class="game-brand" href="/" aria-label="Geeking Out, home"><span class="game-brand-mark">${markSVG(24,{g:CREAM})}</span><span><strong>Geeking Out</strong><small>AI &amp; Software · New York City</small></span></a><div class="game-top-actions"><button class="game-start-cta" type="button" data-game-panel="contact" aria-label="Start a project" aria-haspopup="dialog">${icon('contact')}<span>Start a project</span></button><button class="game-guide-trigger" type="button" data-game-panel="concierge" aria-label="Ask Olivia, our AI guide" aria-haspopup="dialog">${icon('guide')}<span>Ask Olivia</span></button><div class="go-sound"><button class="go-sound-toggle" id="go-sound-toggle" type="button" aria-label="Sound settings" title="Sound settings" aria-expanded="false" aria-controls="go-sound-panel" data-sound="off"><span class="go-sound-icon-on">${icon('sound')}</span><span class="go-sound-icon-off">${icon('soundOff')}</span></button></div><button class="site-theme-toggle" id="site-theme-toggle" type="button" aria-label="Switch to daylight mode" title="Switch to daylight mode" aria-pressed="true"><span data-theme-icon aria-hidden="true">☾</span></button><button class="game-menu-trigger" type="button" data-game-panel="menu" aria-label="Open the site menu" aria-haspopup="dialog">${icon('menu')}<span>Menu</span><kbd>M</kbd></button></div></div><nav class="game-edge-nav" aria-label="In-store discoveries">${[['about','Our story','01'],['products','Our products','02'],['social','Connect','03'],['contact','Start a project','04']].map(([key,label,number])=>`<button class="game-discovery" type="button" data-game-panel="${key}" title="${label}" aria-label="Open ${label}" aria-haspopup="dialog">${icon(key)}<span>${label}</span><small>${number}</small></button>`).join('')}<a class="game-discovery game-a11y-link" href="/" title="Regular website" aria-label="Leave the 3D studio for the regular website">${icon('a11y')}<span>Regular website</span></a></nav><dialog class="game-dialog" id="store-panel" aria-labelledby="world-panel-title" data-panel="${escape(initialKey||'')}"${initialKey?' open':''}><div class="game-panel-frame"><header class="game-panel-header"><div><p class="game-panel-kicker">${escape(panel.kicker)}</p><h2 class="game-panel-title" id="world-panel-title">${escape(panel.title)}</h2><p class="game-panel-desc"${panel.desc?'':' hidden'}>${escape(panel.desc)}</p></div><button class="game-panel-close" type="button" data-game-close aria-label="Back to the store" autofocus><span aria-hidden="true">×</span><small>ESC</small></button></header><nav class="game-panel-toolbar" aria-label="Store navigation"><a href="/studio/#menu">Menu</a><a href="/services/">Services</a><a href="/products/">Our products</a><a href="/about/">Our story</a><a href="/testimonials/">Client feedback</a><a href="/connect/">Connect</a><a class="game-toolbar-cta" href="/contact/">Start a project ↗︎</a></nav><div class="game-panel-content" tabindex="-1">${panel.html}</div>${panelFooter()}</div></dialog><noscript><div class="game-no-script"><p>JavaScript brings the store to life. You can still explore our pages.</p><nav><a href="/concierge/">Ask Olivia</a><a href="/services/">Services</a><a href="/products/">Products</a><a href="/team/">The team</a><a href="/about/">About us</a><a href="/testimonials/">Testimonials</a><a href="/connect/">Social links</a><a href="/contact/">Contact</a><a href="/">Regular website</a></nav></div></noscript></div>`;
}

export function mountGameShell({renderPanel,bindFeatures}){
  const shell=document.getElementById('world-shell');if(!shell)return()=>{};
  const dialog=document.getElementById('store-panel'),content=dialog.querySelector('.game-panel-content');
  const title=dialog.querySelector('.game-panel-title'),kicker=dialog.querySelector('.game-panel-kicker'),desc=dialog.querySelector('.game-panel-desc');
  let current=null,currentGame=null,cleanFeatures=()=>{},cleanSpecial=()=>{},disposed=false,mounted=false;
  initAudio();
  const drafts=new Map(),listeners=[];
  const on=(element,type,callback,options)=>{element.addEventListener(type,callback,options);listeners.push(()=>element.removeEventListener(type,callback,options))};
  const suspend=open=>{
    const stage=document.querySelector('.world-stage');if(stage)stage.dataset.suspended=String(open);
    if(open)document.documentElement.dataset.worldPanel=current||'menu';else delete document.documentElement.dataset.worldPanel;
    shell.dataset.panelOpen=String(open);
    document.dispatchEvent(new CustomEvent('world-overlay-change',{detail:{open}}));
  };
  function rememberForm(){const form=content.querySelector('#site-contact-form');if(form)drafts.set('contact',Object.fromEntries(new FormData(form)));}
  let flight=0;
  function show(key){
    flight++;rememberForm();cleanFeatures();cleanSpecial();
    current=key;currentGame=key==='arcade'?arcadeGameFromSearch(location.search):null;
    if(!key){
      if(dialog.open)dialog.close();dialog.dataset.panel='';content.innerHTML='';suspend(false);
      document.querySelector('.world-canvas canvas')?.focus({preventScroll:true});
    }else{
      const definition=renderPanel(key);
      title.textContent=definition.title;kicker.textContent=definition.kicker;desc.textContent=definition.desc||'';desc.hidden=!definition.desc;
      content.innerHTML=definition.html;content.scrollTop=0;dialog.dataset.panel=key;
      const draft=drafts.get('contact'),form=content.querySelector('#site-contact-form');
      if(draft&&form)for(const [name,value]of Object.entries(draft))if(form.elements[name])form.elements[name].value=value;
      cleanFeatures=bindFeatures(content)||(()=>{});cleanSpecial=bindSpecialPanel(content,key)||(()=>{});
      suspend(true);
      if(!dialog.matches(':modal')){if(dialog.open)dialog.close();dialog.showModal();}
      dialog.querySelector('[data-game-close]').focus({preventScroll:true});
      // Panel tick (audio.js plays it only when sound effects are on); not for the route the page loaded on.
      if(mounted)document.dispatchEvent(new CustomEvent('store-sfx',{detail:{name:'click'}}));
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)content.animate([{opacity:.3,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    // A panel's canonical is its regular page (/services/), not /studio/services/.
    const path=pagePathFor(key).replace(/\/$/,'');
    const metadata=PAGES.find(p=>p.path===path)||PAGES[0];
    document.title=metadata.doc;
    document.querySelector('meta[name="description"]')?.setAttribute('content',metadata.desc);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href',SITE_ORIGIN+path+'/');
    dialog.querySelectorAll('.game-panel-toolbar a').forEach(a=>{const active=panelFromURL(new URL(a.href).pathname,new URL(a.href).hash)===key;if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  }
  function navigate(key,{replace=false,game=undefined}={}){
    const url=panelHref(key,location.search,game);
    if(url!==location.pathname+location.search+location.hash)history[replace?'replaceState':'pushState']({worldPanel:key},'',url);
    if(!(current!==key||!dialog.open||(key==='arcade'&&currentGame!==arcadeGameFromSearch(location.search))))return;
    // From the open store, the camera pushes in first (walk-scene.js answers world-focus
    // with detail.wait); panel-to-panel, closing and back/forward stay instant. The
    // timeout keeps a panel from waiting on a scene that stopped drawing.
    if(key&&!dialog.open&&mounted){
      const focus=new CustomEvent('world-focus',{detail:{key,wait:null}});document.dispatchEvent(focus);
      if(focus.detail.wait){
        const token=++flight;
        Promise.race([focus.detail.wait,new Promise(resolve=>setTimeout(resolve,1100))]).then(()=>{if(token===flight)show(key)});
        return;
      }
    }
    show(key);
  }
  on(document,'click',event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const close=event.target.closest('[data-game-close]');if(close){event.preventDefault();navigate(null);return;}
    const trigger=event.target.closest('[data-game-panel]');if(trigger){event.preventDefault();navigate(trigger.dataset.gamePanel);return;}
    const link=event.target.closest('a[href]');if(!link||link.target==='_blank'||link.hasAttribute('download'))return;
    const url=new URL(link.href,location.href);if(url.origin!==location.origin||!isPanelLink(url))return;
    event.preventDefault();
    if(link.dataset.service)try{sessionStorage.setItem('geeking-out-service',link.dataset.service)}catch{}
    navigate(panelFromURL(url.pathname,url.hash),{game:arcadeGameFromSearch(url.search)});
  });
  on(document,'world-navigate',event=>{
    const url=new URL(event.detail?.path||'/',location.href);if(url.origin!==location.origin||!isPanelLink(url))return;
    event.preventDefault();navigate(panelFromURL(url.pathname,url.hash),{game:arcadeGameFromSearch(url.search)});
  });
  on(document,'world-arcade-game-change',event=>{
    if(current!=='arcade'||!dialog.open||!ARCADE_GAMES.includes(event.detail?.game))return;
    currentGame=event.detail.game;
    const url=panelHref('arcade',location.search,currentGame);
    if(url!==location.pathname+location.search+location.hash)history.replaceState({worldPanel:'arcade'},'',url);
  });
  on(dialog,'cancel',event=>{event.preventDefault();navigate(null)});
  on(dialog,'click',event=>{if(event.target!==dialog)return;const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)navigate(null)});
  on(document,'keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||dialog.open||event.defaultPrevented)return;
    const element=document.activeElement;if(element?.matches('input,textarea,select,[contenteditable=true]'))return;
    if(event.key==='Escape'||event.key.toLowerCase()==='m'){event.preventDefault();navigate('menu')}
  });
  const sync=()=>{const key=panelFromURL(location.pathname,location.hash);if(key!==current||dialog.open!==Boolean(key)||(key==='arcade'&&currentGame!==arcadeGameFromSearch(location.search)))show(key)};
  on(window,'popstate',sync);on(window,'hashchange',sync);
  show(panelFromURL(location.pathname,location.hash));mounted=true;
  const dispose=()=>{if(disposed)return;disposed=true;cleanFeatures();cleanSpecial();listeners.forEach(remove=>remove())};
  on(window,'pagehide',event=>{if(!event.persisted)dispose()});
  return dispose;
}
