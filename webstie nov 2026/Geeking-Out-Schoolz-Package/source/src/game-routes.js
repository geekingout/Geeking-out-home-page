export const PANEL_PATHS={services:'/services/',products:'/products/',team:'/team/',about:'/about/',testimonials:'/testimonials/',social:'/connect/',philosophy:'/philosophy/',process:'/process/',faq:'/faq/',arcade:'/arcade/',contact:'/contact/',concierge:'/concierge/',terms:'/terms/',privacy:'/privacy/','404':'/404/'};
const aliases={connect:'social',faqs:'faq',story:'about',reviews:'testimonials',directory:'menu'};
export const ARCADE_GAMES=Object.freeze(['breakout','snake','asteroids','invaders']);
export function arcadeGameFromSearch(search=''){
  const game=new URLSearchParams(search).get('game');
  return ARCADE_GAMES.includes(game)?game:null;
}
// The 3D store lives at /studio/ (2026-12-09) and is optional: the regular
// website is / and its pages (/services/, /team/ …). Inside the store, /studio/
// is the open floor (no panel) and each page opens as a panel over it at
// /studio/<page>/. PANEL_PATHS are the regular pages, which is also each
// panel's canonical; a link to one from inside the store opens its panel.
export const STORE_PATH='/studio/';
const storePath=pathname=>{const path=pathname.replace(/^\/+|\/+$/g,'');return path==='studio'?'':path.startsWith('studio/')?path.slice(7):path};
export function panelFromURL(pathname='/',hash=''){
  const path=storePath(pathname);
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
  return key==='menu'?STORE_PATH+query+'#menu':'/studio'+(PANEL_PATHS[key]||'/404/')+query;
}
export function isPanelLink(url){
  const raw=url.pathname.replace(/^\/+|\/+$/g,'');
  // The homepage is its own document: a link to / leaves the store.
  if(!raw)return false;
  if(raw==='studio')return !url.hash||panelFromURL('/',url.hash)!==null;
  const path=storePath(url.pathname);
  return Object.values(PANEL_PATHS).some(route=>route===`/${path}/`);
}
/** The regular-site page a panel stands for: its canonical, and where it leads outside the store. */
export const pagePathFor=key=>key&&key!=='menu'?(PANEL_PATHS[key]||'/404/'):STORE_PATH;
