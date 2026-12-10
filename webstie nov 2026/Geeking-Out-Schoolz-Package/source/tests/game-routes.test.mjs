import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PANEL_PATHS,panelFromURL,panelHref,isPanelLink,ARCADE_GAMES,arcadeGameFromSearch} from '../src/game-routes.js';

test('every station URL resolves to a panel within the same store',()=>{
  for(const [key,path] of Object.entries(PANEL_PATHS))assert.equal(panelFromURL(path),key);
  assert.equal(panelFromURL('/'),null);
  assert.equal(panelFromURL('/studio/'),null);
  assert.equal(panelFromURL('/studio/','#menu'),'menu');
  assert.equal(panelFromURL('/','#menu'),'menu');
  assert.equal(panelFromURL('/','#faqs'),'faq');
  assert.equal(panelFromURL('/','#/products'),'products');
  assert.equal(panelFromURL('/','#about'),'about');
  assert.equal(panelFromURL('/','#main-content'),null);
});
test('opening and closing panels preserve the selected lighting query',()=>{
  assert.equal(panelHref('menu','?theme=dark'),'/studio/?theme=dark#menu');
  assert.equal(panelHref('social','?theme=day'),'/connect/?theme=day');
  assert.equal(panelHref(null,'?theme=dark'),'/studio/?theme=dark');
});
test('only known content routes enter the in-world router',()=>{
  const origin='https://example.test';
  for(const path of ['/services/','/contact/','/about/','/studio/','/studio/#menu'])assert.equal(isPanelLink(new URL(path,origin)),true);
  for(const path of ['/models/STAFF-ASSET-LICENSE.txt','/images/social-store.jpg','/studio/#contact-name'])assert.equal(isPanelLink(new URL(path,origin)),false);
  assert.equal(panelFromURL('/missing/'),'404');
});
test('cabinet links select only one of the four real arcade games',()=>{
  assert.deepEqual(ARCADE_GAMES,['breakout','snake','asteroids','invaders']);
  for(const game of ARCADE_GAMES){
    const href=panelHref('arcade','?theme=dark',game),url=new URL(href,'https://example.test');
    assert.equal(panelFromURL(url.pathname),'arcade');
    assert.equal(arcadeGameFromSearch(url.search),game);
    assert.equal(url.searchParams.get('theme'),'dark');
    assert.equal(isPanelLink(url),true);
  }
  for(const search of ['', '?game=missing','?game=INVADERS','?game=javascript:alert(1)'])assert.equal(arcadeGameFromSearch(search),null);
  assert.equal(panelHref('arcade','?theme=day&game=missing'),'/arcade/?theme=day');
});
test('leaving arcade removes game selection and keeps theme and other visit parameters',()=>{
  for(const key of [null,'menu','services','products','contact','concierge']){
    const url=new URL(panelHref(key,'?theme=dark&visit=abc&game=invaders'),'https://example.test');
    assert.equal(url.searchParams.has('game'),false);
    assert.equal(url.searchParams.get('theme'),'dark');
    assert.equal(url.searchParams.get('visit'),'abc');
  }
  assert.equal(panelHref('arcade','?theme=dark&game=breakout','invaders'),'/arcade/?theme=dark&game=invaders');
  assert.equal(panelHref('arcade','?theme=dark&game=invaders',null),'/arcade/?theme=dark');
});
test('the landing page at / is its own document, so a link to it leaves the store',()=>{
  const origin='https://example.test';
  for(const path of ['/','/#products','/#menu'])assert.equal(isPanelLink(new URL(path,origin)),false);
});
