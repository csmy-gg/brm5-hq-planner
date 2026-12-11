export const HALLOWEEN_START=Date.parse('2026-10-30T00:00:00+01:00');
export const HALLOWEEN_END=Date.parse('2026-11-02T00:00:00+01:00');
export const HALLOWEEN_INVITE='brm5-seasonal-invite-halloween-2026';
export const CHRISTMAS_START=Date.parse('2026-12-12T00:00:00+01:00');
export const CHRISTMAS_END=Date.parse('2027-01-02T00:00:00+01:00');
export const CHRISTMAS_INVITE='brm5-seasonal-invite-christmas-2026';
export const regularThemes=['system','light','dark','blueprint','contrast'];
export const halloweenActive=(now=Date.now())=>now>=HALLOWEEN_START&&now<HALLOWEEN_END;
export const christmasActive=(now=Date.now())=>now>=CHRISTMAS_START&&now<CHRISTMAS_END;
export const christmasPreviousThemes=[...regularThemes,'halloween'];
export function expireSeasonal(value,now=Date.now()){
 if(value.theme==='christmas'&&value.christmas?.until===CHRISTMAS_END&&now>=CHRISTMAS_END){
  const previous=value.christmas.previous;
  const next={...value,theme:christmasPreviousThemes.includes(previous)?previous:'system'};
  delete next.christmas;
  return next;
 }
 if(value.theme!=='halloween'||value.halloween?.until!==HALLOWEEN_END||now<HALLOWEEN_END)return value;
 const next={...value,theme:regularThemes.includes(value.halloween.previous)?value.halloween.previous:'system'};delete next.halloween;return next;
}
export function chooseSeasonal(value,previous,now=Date.now(),{temporaryChristmas=false}={}){
 const next={...expireSeasonal(value,now)};
 if(next.theme!=='christmas')delete next.christmas;
 else if(temporaryChristmas&&christmasActive(now)){
  const old=expireSeasonal(previous,now);
  if(old.theme!=='christmas')next.christmas={previous:christmasPreviousThemes.includes(old.theme)?old.theme:'system',until:CHRISTMAS_END};
 }
 if(next.theme!=='halloween'){delete next.halloween;return next;}
 if(!next.halloween){const old=expireSeasonal(previous,now);next.halloween={previous:regularThemes.includes(old.theme)?old.theme:'system',until:now<HALLOWEEN_END?HALLOWEEN_END:null};}
 return next;
}
export function shouldInvite({now=Date.now(),seen=false,theme,busy=false,canRemember=true,event='halloween'}){
 const active=event==='christmas'?christmasActive(now):halloweenActive(now);
 return canRemember&&active&&!seen&&theme!==event&&!busy;
}
const invitations=[
 {theme:'halloween',key:HALLOWEEN_INVITE,active:halloweenActive,title:'Halloween has arrived',description:'Try a seasonal look through 1 November. Your previous theme returns on 2 November.',label:'Halloween'},
 {theme:'christmas',key:CHRISTMAS_INVITE,active:christmasActive,title:'Christmas at HQ',description:'Try the Christmas theme. Your previous look returns on 2 January.',label:'Christmas'}
];
export function installSeasonal({getPreferences,selectTheme,refresh,isEditing,document:doc=globalThis.document,window:win=globalThis.window}){
 let banner=null,shownEvent=null;let storage;try{storage=win.localStorage;const key='brm5-seasonal-probe';storage.setItem(key,'1');storage.removeItem(key);}catch{storage=null;}
 function removeBanner(){banner?.remove();banner=null;shownEvent=null;}
 function tick(){
  refresh();const now=Date.now(),event=invitations.find(x=>x.active(now)),theme=getPreferences().theme;
  if(!event||theme===event.theme){removeBanner();return;}
  let decision;try{decision=storage?.getItem(event.key);}catch{return;}
  if(decision==='seen'||(shownEvent&&shownEvent!==event))removeBanner();
  if(banner||!shouldInvite({now,seen:decision!=null,theme,busy:isEditing(),canRemember:Boolean(storage),event:event.theme}))return;
  try{storage.setItem(event.key,'shown');}catch{return;}
  shownEvent=event;
  banner=doc.createElement('aside');banner.className='seasonal-invitation';banner.dataset.season=event.theme;banner.setAttribute('aria-label',`Optional ${event.label} theme`);
  banner.innerHTML=`<div><strong>${event.title}</strong><p>${event.description}</p></div><div class="seasonal-actions"><button type="button" class="primary" data-seasonal-try>Try ${event.label}</button><button type="button" class="ghost" data-seasonal-later>Not now</button><button type="button" class="ghost" aria-label="Dismiss ${event.label} invitation">×</button></div>`;
  function dismiss(){
   const restoreFocus=banner?.contains(doc.activeElement);
   try{storage.setItem(event.key,'seen');}catch{}
   removeBanner();
   if(restoreFocus)doc.querySelector('.settings-nav')?.focus();
  }
  banner.querySelector('[data-seasonal-try]').onclick=()=>{try{selectTheme(event.theme,{temporaryChristmas:event.theme==='christmas'});dismiss();}catch{banner.querySelector('p').textContent=`Could not save this preference. Try ${event.label} in Settings → Appearance → Seasonal Themes.`;}};
  banner.querySelector('[data-seasonal-later]').onclick=dismiss;banner.querySelector('[aria-label]').onclick=dismiss;doc.querySelector('main')?.prepend(banner);
 }
 const visible=()=>{if(!doc.hidden)tick();};const timer=win.setInterval(visible,15000);doc.addEventListener('visibilitychange',visible);win.addEventListener('storage',visible);tick();
 return {tick,destroy(){win.clearInterval(timer);doc.removeEventListener('visibilitychange',visible);win.removeEventListener('storage',visible);banner?.remove();}};
}
