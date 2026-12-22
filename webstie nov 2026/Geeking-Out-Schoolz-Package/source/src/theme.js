const KEY='geeking-out-theme',named=theme=>theme==='dark'||theme==='day'?theme:null;

const glyph=paths=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const SUN=glyph('<circle cx="12" cy="12" r="4.1"/><path d="M12 2.800v2.200M12 19v2.200M2.800 12H5M19 12h2.200M5.500 5.500l1.600 1.600M16.900 16.900l1.600 1.600M18.500 5.500l-1.600 1.600M7.100 16.900l-1.600 1.600"/>'),MOON=glyph('<path d="M20 14.300A8.200 8.200 0 1 1 9.700 4 6.600 6.600 0 0 0 20 14.300z"/>');

export function mountTheme(){
  const button=document.getElementById('site-theme-toggle');
  const apply=theme=>{
    const dark=theme==='dark';
    document.documentElement.dataset.siteTheme=dark?'dark':'day';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#2B211A':'#F5EEE2');
    if(button){
      button.setAttribute('aria-label',dark?'Switch to daylight mode':'Switch to dark mode');
      button.setAttribute('title',dark?'Switch to daylight mode':'Switch to dark mode');
      button.setAttribute('aria-pressed',String(dark));
      button.querySelector('[data-theme-icon]').innerHTML=dark?MOON:SUN;
    }
    document.dispatchEvent(new CustomEvent('site-theme-change',{detail:{theme:dark?'dark':'day'}}));
  };
  // The page head already chose: the visitor's own pick, or else day or dark by the clock (studio/index.html).
  apply(document.documentElement.dataset.siteTheme||'dark');
  // The clock keeps running while the studio is open, until the visitor picks. `picked` stands in where storage is blocked.
  let picked=named(new URLSearchParams(location.search).get('theme'));
  const current=()=>{let kept=null;try{kept=named(localStorage.getItem(KEY))}catch{}return kept||picked||window.studioThemeNow?.()||'dark'};
  const follow=()=>{if(document.hidden)return;const theme=current();if(theme!==document.documentElement.dataset.siteTheme)apply(theme)};
  setInterval(follow,60000);
  document.addEventListener('visibilitychange',follow);
  window.addEventListener('pageshow',event=>{if(event.persisted)apply(current())});
  button?.addEventListener('click',()=>{
    const theme=document.documentElement.dataset.siteTheme==='dark'?'day':'dark';
    picked=theme;try{localStorage.setItem(KEY,theme)}catch{}
    const url=new URL(location.href);
    if(url.searchParams.has('theme')){url.searchParams.set('theme',theme);history.replaceState(history.state,'',url)}
    apply(theme);
  });
}
