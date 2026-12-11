import test from 'node:test';import assert from 'node:assert/strict';
import {HALLOWEEN_START as START,HALLOWEEN_END as END,halloweenActive,chooseSeasonal,expireSeasonal,shouldInvite,regularThemes} from '../src/seasonal.js';
import {preferenceDefaults,validatePreferences,readPreferences,savePreferences,PREFERENCES_KEY} from '../src/preferences.js';
import {CHRISTMAS_START,CHRISTMAS_END,christmasActive} from '../src/seasonal.js';
const store=()=>{const m=new Map();return {get length(){return m.size;},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
test('event is exactly three Prague calendar days, inclusive start and exclusive end',()=>{assert.equal(END-START,72*3600000);assert(!halloweenActive(START-1));assert(halloweenActive(START));assert(halloweenActive(END-1));assert(!halloweenActive(END));assert.equal(new Date(START).toISOString(),'2026-10-29T23:00:00.000Z');});
test('invitation is opt-in, once, and deferred for dialogs or drafts',()=>{const p={now:START,theme:'dark'};assert(shouldInvite(p));for(const change of [{seen:true},{busy:true},{canRemember:false},{theme:'halloween'},{now:END}])assert(!shouldInvite({...p,...change}));});
test('every regular theme restores exactly, including System',()=>{for(const theme of regularThemes){const original={...preferenceDefaults(),theme,textSize:150,motion:'reduced'};const selected=chooseSeasonal({...original,theme:'halloween'},original,START);assert.equal(selected.halloween.previous,theme);assert.equal(expireSeasonal(selected,END-1).theme,'halloween');const restored=expireSeasonal(selected,END);assert.equal(restored.theme,theme);assert.equal(restored.textSize,150);assert.equal(restored.motion,'reduced');assert.equal(restored.halloween,undefined);assert.equal(original.theme,theme);}});
test('pre-event selections expire too; post-event manual choices remain selected',()=>{const old={...preferenceDefaults(),theme:'blueprint'};assert.equal(chooseSeasonal({...old,theme:'halloween'},old,START-1000).halloween.until,END);const selected=chooseSeasonal({...old,theme:'halloween'},old,END);assert.equal(selected.halloween.until,null);assert.equal(expireSeasonal(selected,END+365*86400000).theme,'halloween');});
test('switching to a regular theme cancels restoration and never reverts a later choice',()=>{const selected=chooseSeasonal({...preferenceDefaults(),theme:'halloween'},preferenceDefaults(),START);const next=chooseSeasonal({...selected,theme:'contrast'},selected,START+1);assert.equal(next.halloween,undefined);assert.equal(expireSeasonal(next,END).theme,'contrast');});
test('seasonal metadata is validated and settings drafts do not mutate saved HQs',()=>{const s=store(),hq='{"profile":{"version":1,"cash":555}}';s.setItem('brm5-public-v2:guest:guest',hq);savePreferences({...preferenceDefaults(),theme:'blueprint'},s);const before=s.getItem(PREFERENCES_KEY);const draft={...readPreferences(s),theme:'halloween'};validatePreferences(draft);assert.equal(s.getItem(PREFERENCES_KEY),before);assert.equal(s.getItem('brm5-public-v2:guest:guest'),hq);const saved=savePreferences(draft,s);assert.equal(saved.halloween.previous,'blueprint');assert.equal(s.getItem('brm5-public-v2:guest:guest'),hq);assert.equal(validatePreferences({...draft,halloween:{previous:'bad',until:END}}).halloween,undefined);});
test('an expired persisted choice restores on read, survives refresh and preserves other preferences',()=>{const s=store();s.setItem(PREFERENCES_KEY,JSON.stringify({...preferenceDefaults(),theme:'halloween',textSize:125,halloween:{previous:'dark',until:END}}));const Original=Date.now;Date.now=()=>END;try{assert.equal(readPreferences(s).theme,'dark');assert.equal(readPreferences(s).textSize,125);assert.equal(JSON.parse(s.getItem(PREFERENCES_KEY)).theme,'dark');assert.equal(readPreferences(s).theme,'dark');}finally{Date.now=Original;}});
test('storage read failures retain usable preferences',()=>{assert.equal(readPreferences({getItem(){throw Error('blocked');},get length(){throw Error('blocked');}}).theme,'system');});

test('Christmas is offered within the Prague window and only when eligible',()=>{
 const facts={theme:'blueprint',event:'christmas'};
 assert.equal(new Date(CHRISTMAS_START).toISOString(),'2026-12-11T23:00:00.000Z');
 assert.equal(new Date(CHRISTMAS_END).toISOString(),'2027-01-01T23:00:00.000Z');
 assert(!christmasActive(CHRISTMAS_START-1));
 assert(christmasActive(CHRISTMAS_START));
 assert(christmasActive(CHRISTMAS_END-1));
 assert(!christmasActive(CHRISTMAS_END));
 assert(shouldInvite({...facts,now:CHRISTMAS_START}));
 for(const change of [{busy:true},{seen:true},{canRemember:false},{theme:'christmas'},{now:CHRISTMAS_END}])assert(!shouldInvite({now:CHRISTMAS_START,...facts,...change}));
});

test('Christmas invitation restores the exact former theme without changing the saved HQ',t=>{
 const s=store(),hq='{"profile":{"version":1,"cash":555}}';
 s.setItem('brm5-public-v2:guest:guest',hq);
 t.mock.method(Date,'now',()=>CHRISTMAS_START);
 for(const theme of [...regularThemes,'halloween']){
  const previous=savePreferences({...preferenceDefaults(),theme},s);
  const christmas=savePreferences({...previous,theme:'christmas'},s,{temporaryChristmas:true});
  assert.deepEqual(christmas.christmas,{previous:theme,until:CHRISTMAS_END});
  const withTextChange=savePreferences({...readPreferences(s),textSize:150},s);
  assert.deepEqual(withTextChange.christmas,christmas.christmas);
  assert.equal(expireSeasonal(withTextChange,CHRISTMAS_END-1).theme,'christmas');
  const restored=expireSeasonal(withTextChange,CHRISTMAS_END);
  assert.equal(restored.theme,theme);
  assert.equal(restored.textSize,150);
  assert.equal(restored.christmas,undefined);
 }
 assert.equal(s.getItem('brm5-public-v2:guest:guest'),hq);
});

test('a manually selected Christmas theme persists and switching themes cancels restoration',()=>{
 const original={...preferenceDefaults(),theme:'contrast'};
 const manual=chooseSeasonal({...original,theme:'christmas'},original,CHRISTMAS_START);
 assert.equal(manual.christmas,undefined);
 assert.equal(expireSeasonal(manual,CHRISTMAS_END).theme,'christmas');
 const temporary=chooseSeasonal({...original,theme:'christmas'},original,CHRISTMAS_START,{temporaryChristmas:true});
 const changed=chooseSeasonal({...temporary,theme:'blueprint'},temporary,CHRISTMAS_START+1);
 assert.equal(changed.christmas,undefined);
 assert.equal(expireSeasonal(changed,CHRISTMAS_END).theme,'blueprint');
 assert.equal(validatePreferences({...temporary,christmas:{previous:'broken',until:CHRISTMAS_END}}).christmas,undefined);
});
