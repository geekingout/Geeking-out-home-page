const KEY='geeking-out-theme',named=theme=>theme==='dark'||theme==='day'?theme:null;

export function mountTheme(){
  const button=document.getElementById('site-theme-toggle');
  const apply=theme=>{
    const dark=theme==='dark';
    document.documentElement.dataset.siteTheme=dark?'dark':'day';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#19161c':'#edcdb9');
    if(button){
      button.setAttribute('aria-label',dark?'Switch to daylight mode':'Switch to dark mode');
      button.setAttribute('title',dark?'Switch to daylight mode':'Switch to dark mode');
      button.setAttribute('aria-pressed',String(dark));
      button.querySelector('[data-theme-icon]').textContent=dark?'☾':'☀';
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
