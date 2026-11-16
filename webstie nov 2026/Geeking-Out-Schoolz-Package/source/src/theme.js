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
  // Dark is the default (2026-11-15); daylight only for visitors who chose it.
  apply(document.documentElement.dataset.siteTheme||'dark');
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    try{apply(localStorage.getItem('geeking-out-theme')==='day'?'day':'dark')}catch{}
  });
  button?.addEventListener('click',()=>{
    const theme=document.documentElement.dataset.siteTheme==='dark'?'day':'dark';
    try{localStorage.setItem('geeking-out-theme',theme)}catch{}
    const url=new URL(location.href);
    if(url.searchParams.has('theme')){url.searchParams.set('theme',theme);history.replaceState(history.state,'',url)}
    apply(theme);
  });
}
