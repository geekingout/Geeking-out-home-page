export const PANEL_PATHS={services:'/services/',products:'/products/',team:'/team/',about:'/about/',testimonials:'/testimonials/',social:'/connect/',philosophy:'/philosophy/',process:'/process/',faq:'/faq/',arcade:'/arcade/',contact:'/contact/',concierge:'/concierge/',terms:'/terms/',privacy:'/privacy/','404':'/404/'};
const aliases={connect:'social',faqs:'faq',story:'about',reviews:'testimonials',directory:'menu'};
export const ARCADE_GAMES=Object.freeze(['breakout','snake','asteroids','invaders']);
export function arcadeGameFromSearch(search=''){
  const game=new URLSearchParams(search).get('game');
  return ARCADE_GAMES.includes(game)?game:null;
}
// The 3D store lives at /studio/ (2026-12-09); / is the plain landing page,
// whose "Tour the studio" button opens it. Inside the store, /studio/ is the
// open floor (no panel) and every content page is a panel over it.
export const STORE_PATH='/studio/';
export function panelFromURL(pathname='/',hash=''){
  let path=pathname.replace(/^\/+|\/+$/g,'');
  if(path==='studio')path='';
  let key=path||hash.replace(/^#\/?|\/$/g,'');
  key=aliases[key]||key;
  if(!key||key==='home'||(!path&&!Object.hasOwn(PANEL_PATHS,key)&&key!=='menu'))return null;
  return key==='menu'||Object.hasOwn(PANEL_PATHS,key)?key:'404';
}
export function panelHref(key,search='',game=undefined){
  const params=new URLSearchParams(search);
  const selected=key==='arcade'?(game===undefined?arcadeGameFromSearch(search):ARCADE_GAMES.includes(game)?game:null):null;
  params.delete('game');if(selected)params.set('game',selected);
  const query=params.size?'?'+params.toString():'';
  if(!key)return STORE_PATH+query;
  return key==='menu'?STORE_PATH+query+'#menu':(PANEL_PATHS[key]||'/404/')+query;
}
export function isPanelLink(url){
  const path=url.pathname.replace(/^\/+|\/+$/g,'');
  // The landing page is its own document: a link to / leaves the store.
  if(!path)return false;
  if(path==='studio')return !url.hash||panelFromURL('/',url.hash)!==null;
  return Object.values(PANEL_PATHS).some(route=>route===`/${path}/`);
}
