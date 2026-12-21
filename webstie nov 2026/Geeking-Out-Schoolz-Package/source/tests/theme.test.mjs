import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Runs the studio page's own head script, so the rule tested is the one visitors get.
const script=fs.readFileSync(new URL('../studio/index.html',import.meta.url),'utf8').match(/<script>([\s\S]*?studioThemeNow[\s\S]*?)<\/script>/)[1];
function open({at,search='',kept=null,blocked=false}){
  const store=new Map(kept?[['geeking-out-theme',kept]]:[]),dataset={},refuse=()=>{throw new Error('storage is blocked')};
  const localStorage=blocked?{getItem:refuse,setItem:refuse,removeItem:refuse}:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  class Clock extends Date{constructor(...a){super(...(a.length?a:[at]))}}
  const window={};vm.runInNewContext(script,{window,location:{search},localStorage,document:{documentElement:{dataset}},URLSearchParams,Date:Clock});
  return{theme:dataset.siteTheme,kept:store.get('geeking-out-theme')??null};
}
const NOON=new Date(2026,11,21,12),NIGHT=new Date(2026,11,21,22);

test('the studio opens in daylight by day and dark at night',()=>{
  assert.equal(open({at:NOON}).theme,'day');
  assert.equal(open({at:NIGHT}).theme,'dark');
  assert.equal(open({at:new Date(2026,11,21,5)}).theme,'dark');
});
test('dusk follows the season',()=>{
  assert.equal(open({at:new Date(2026,11,21,18)}).theme,'dark');
  assert.equal(open({at:new Date(2026,5,21,18)}).theme,'day');
});
test('the clock alone is never saved as a choice',()=>{
  assert.equal(open({at:NOON}).kept,null);
});
test('a picked theme is kept whatever the hour',()=>{
  assert.equal(open({at:NOON,kept:'dark'}).theme,'dark');
  assert.equal(open({at:NIGHT,kept:'day'}).theme,'day');
});
test('?theme=day and ?theme=dark pick one, ?theme=auto goes back to the clock',()=>{
  assert.deepEqual(open({at:NIGHT,search:'?theme=day'}),{theme:'day',kept:'day'});
  assert.deepEqual(open({at:NOON,search:'?theme=auto',kept:'dark'}),{theme:'day',kept:null});
});
test('it still works where storage is blocked',()=>{
  assert.equal(open({at:NOON,blocked:true}).theme,'day');
  assert.equal(open({at:NOON,blocked:true,search:'?theme=dark'}).theme,'dark');
});
