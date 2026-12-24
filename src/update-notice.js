export const UPDATE_INTENT_KEY='brm5-update-intent';
export const UPDATE_NOTICE_KEY='brm5-update-notice-seen';
export function rememberUpdateIntent(storage,release){try{if(release?.id)storage?.setItem(UPDATE_INTENT_KEY,JSON.stringify({id:release.id,version:release.version}));}catch{}}
export function consumeUpdateNotice({version,current,existing,local,session,settled=false,blocked=false}){
 let intent=null,seen=null;
 try{const raw=session?.getItem(UPDATE_INTENT_KEY);intent=raw?JSON.parse(raw):null;}catch{}
 try{seen=local?.getItem(UPDATE_NOTICE_KEY);}catch{}
 if(version==='2.0.0'){
  if(!settled||blocked)return false;
  try{
   if(intent?.id===current)session?.removeItem(UPDATE_INTENT_KEY);
   if(!local||local.getItem(UPDATE_NOTICE_KEY)===version)return false;
   // Mark a first-ever visit as handled too, before a new setup can be mistaken for an upgrade.
   local.setItem(UPDATE_NOTICE_KEY,version);
   return Boolean(existing);
  }catch{return false;}
 }
 const announced=['1.2.0','1.3.0'].includes(version);const clicked=announced&&intent?.id===current;
 if(!announced){if(intent?.id===current)try{session?.removeItem(UPDATE_INTENT_KEY);}catch{}return false;}
 // 1.1.0 did not record update clicks. Existing HQs get this release's notice
 // once on arrival; later refreshes require an explicit update intent.
 const firstSchedulingRelease=version==='1.2.0'&&existing&&seen!==version;
 if(!clicked&&!firstSchedulingRelease){if(settled&&version==='1.2.0')try{local?.setItem(UPDATE_NOTICE_KEY,version);}catch{}return false;}
 try{session?.removeItem(UPDATE_INTENT_KEY);}catch{}
 try{local?.setItem(UPDATE_NOTICE_KEY,version);}catch{}
 return true;
}
export function installUpdateNotice({version,current,document:doc=globalThis.document,window:win=globalThis.window,onSettings,blocked=()=>false}){
 let displayed=false;
 if(version==='2.0.0'&&current!=='development'){
  let pending=false,decided=false;
  async function attempt(){
   if(displayed||!pending)return;
   let local,session;
   try{local=win.localStorage;session=win.sessionStorage;}catch{return;}
   function show(){
    if(displayed||!pending)return;
    try{if(local.getItem(UPDATE_NOTICE_KEY)===version){pending=false;return;}}catch{return;}
    if(doc.hidden){doc.addEventListener('visibilitychange',attempt,{once:true});return;}
    if(blocked()||doc.querySelector('dialog[open],.seasonal-invitation,#release-update:not([hidden])')){
     win.setTimeout(attempt,800);
     return;
    }
    pending=false;
    const welcome=doc.createElement('aside');
    welcome.dataset.v2Welcome='';
    welcome.setAttribute('aria-labelledby','welcome-title');
    welcome.innerHTML=`<div class="welcome-copy">
      <h2 id="welcome-title">v2.0.0 — The Planner Overhaul</h2>
      <p>Use the new navigation to open your check-in, review shared research costs and see staff totals as you edit. Backups are smaller and support larger HQs.</p>
     </div>
     <div class="welcome-controls">
      <button type="button" class="primary" data-continue>Continue to HQ</button>
      <a target="_blank" rel="noopener noreferrer" href="https://github.com/csmy-gg/brm5-hq-planner/blob/main/CHANGELOG.md">Full update log</a>
     </div>
     <button type="button" class="ghost" data-dismiss aria-label="Dismiss update message">×</button>`;
    const heading=doc.querySelector('main .topbar');
    if(!heading||!consumeUpdateNotice({version,current,existing:true,local,session,settled:true}))return;
    heading.after(welcome);
    displayed=true;
    function close(proceed){
     welcome.remove();
     const target=doc.querySelector('#today');
     target?.focus({preventScroll:true});
     if(proceed)target?.scrollIntoView({block:'start'});
    }
    welcome.querySelector('[data-continue]').onclick=()=>close(true);
    welcome.querySelector('[data-dismiss]').onclick=()=>close(false);
    welcome.addEventListener('keydown',event=>{if(event.key==='Escape')close(false);});
   }
   // Only one visible tab may claim a welcome. Always check storage again inside the lock.
   if(win.navigator?.locks){
    try{await win.navigator.locks.request('brm5-update-welcome',show);}catch{return;}
   }else show();
  }
  return {consider(profile,{settled=false}={}){
   if(!settled||decided)return;
   decided=true;
   if(!profile.setupComplete){
    try{consumeUpdateNotice({version,current,existing:false,local:win.localStorage,session:win.sessionStorage,settled:true});}catch{}
    return;
   }
   pending=true;
   void attempt();
  }};
 }
 return {consider(profile,{settled=false}={}){
  if(displayed||current==='development')return;
  let local,session;try{local=win.localStorage;session=win.sessionStorage;}catch{return;}
  if(!consumeUpdateNotice({version,current,existing:profile.setupComplete,local,session,settled}))return;
  displayed=true;
  const bubble=doc.createElement('aside');bubble.className='update-notice';bubble.setAttribute('aria-label','Website updated');
  const scheduling=version==='1.2.0',daily=version==='1.3.0';
  bubble.innerHTML=`<div class="update-notice-header"><strong>${scheduling?'More flexible visit schedules':daily?'A clearer daily view':'Website updated'}</strong><button type="button" class="ghost" aria-label="Dismiss update message">×</button></div><p role="status">${scheduling?'Scheduling has been updated. Choose specific daily times, such as 14:00 and 20:00, in Settings → Schedule.':daily?'Try the focused Easy mode, faster planning and optional Halloween colors in Appearance settings.':'Your website update is ready. See what changed in the update log.'}</p><div class="update-notice-actions">${(scheduling||daily)?'<button type="button" class="secondary" data-open-schedule>Open settings</button>':''}<a class="button ghost" href="https://github.com/csmy-gg/brm5-hq-planner/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer">Full Update Log</a></div>`;
  bubble.querySelector('[aria-label="Dismiss update message"]').onclick=()=>bubble.remove();
  const settings=bubble.querySelector('[data-open-schedule]');if(settings)settings.onclick=()=>{bubble.remove();onSettings(daily?0:2);};
  doc.body.append(bubble);
 }};
}
