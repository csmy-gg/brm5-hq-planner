import {installSeasonal,HALLOWEEN_END} from './seasonal.js';
import {readPreferences,savePreferences,applyPreferences,preferenceDefaults,PREFERENCES_KEY} from './preferences.js';
import {createTimezonePicker} from './timezone-picker.js';
import {validTimezone} from './time.js';
import {scheduleChange} from './schedule.js';
import {createScheduleControls} from './schedule-controls.js';
import {downloadJSON} from './account-ui.js';
import {AREAS,count} from './engine.js';
import {icon as drawIcon} from './symbols.js';
const $=s=>document.querySelector(s);
function trapFocus(dialog){dialog.addEventListener('keydown',event=>{if(event.key!=='Tab')return;const controls=[...dialog.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]):not([type="hidden"]),select:not([disabled]),summary,[tabindex="0"]')].filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));const first=controls[0],last=controls.at(-1);if(!first)return;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}});}
export function createPlannerUI({getState,persistence,commit,adopt,onPreferences,notify,hasDrafts,clearDrafts}){
  let preferences=readPreferences(),base=null,baseFields=null,trigger=null,lastMode=null,resetting=false,keepChristmas=false,saving=false;try{savePreferences(preferences);}catch{}
  const groups=['Appearance','Accessibility','Schedule','Planning','Account & data'];
  const drawer=document.createElement('dialog');drawer.id='settings-drawer';drawer.setAttribute('aria-labelledby','settings-title');
  drawer.innerHTML=`<header class="drawer-header"><div><span class="eyebrow">YOUR WORKSPACE</span><h2 id="settings-title">Settings</h2></div><button type="button" class="ghost" id="close-settings" aria-label="Close Settings">×</button></header><nav class="settings-tabs" aria-label="Settings categories">${groups.map((name,i)=>`<button type="button" data-settings-group="${i}" class="ghost">${name}</button>`).join('')}</nav><div class="drawer-content"><section data-settings-panel="0"><h3>Make it yours</h3><p class="muted">Preview changes here, then save. Your HQ progress stays separate.</p><label>Interface mode<select id="ui-mode"><option value="easy">Easy · daily essentials</option><option value="advanced">Advanced · every control</option></select></label><p class="hint">Both modes use the same HQ and plan. Extra controls stay available through expandable panels.</p><div id="drawer-theme"></div><label>Research layout<select id="ui-layout"><option value="cards">Cards</option><option value="compact">Compact list</option></select></label><button type="button" id="reset-appearance" class="ghost">Reset appearance preferences</button></section><section data-settings-panel="1" hidden><h3>Accessibility</h3><label>Text size<select id="ui-text-size"><option value="100">Default · 100%</option><option value="125">Large · 125%</option><option value="150">Extra large · 150%</option></select></label><label>Motion<select id="ui-motion"><option value="system">Follow device preference</option><option value="reduced">Reduce motion</option><option value="standard">Standard motion</option></select></label><label class="checkbox"><input id="ui-large-controls" type="checkbox">Larger controls and spacing</label><p class="hint">Keyboard navigation, text labels and visible focus are always available. High contrast is in Appearance.</p></section><section data-settings-panel="2" hidden><h3>Your visit schedule</h3><div id="drawer-schedule-fields" class="settings-grid"></div><div id="timezone-picker"></div><p class="hint">Changing timezone alone preserves all deadlines. A repeated autumn time uses its first occurrence. Daily visits at a nonexistent spring time are skipped; interval dates must be changed.</p></section><section data-settings-panel="3" hidden><div id="drawer-planning"></div></section><section data-settings-panel="4" hidden><h3>Account & data</h3><p id="drawer-account-summary"></p><p id="drawer-save-status" role="status"></p><div class="account-actions"><button type="button" class="secondary" data-account-proxy="google">Continue with Google</button><button type="button" class="secondary" data-account-proxy="discord">Continue with Discord</button><button type="button" class="ghost" id="drawer-sign-out">Sign out</button><button type="button" class="ghost" id="drawer-review-saves">Review saves</button></div><div id="drawer-workspace"></div><p class="hint">Backups contain your HQ progress. Interface preferences stay on this device.</p><a href="/privacy.html">Privacy Policy</a><details class="project-links"><summary>About this project</summary><p class="hint">BRM5 HQ Planner v${__HQ_APP_VERSION__}. Built with assistance from ChatGPT and OpenAI Codex.</p><div class="account-actions"><a class="button ghost" href="https://github.com/csmy-gg/brm5-hq-planner" target="_blank" rel="noopener noreferrer">GitHub repository ↗</a><a class="button ghost" href="https://github.com/csmy-gg/brm5-hq-planner/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer">Update log ↗</a></div></details><div class="reset-zone"><h3>Start over</h3><p id="reset-scope"></p><button type="button" class="danger" id="reset-hq">Reset HQ to empty template</button><p class="hint" id="reset-availability"></p></div></section></div><footer class="drawer-footer"><p id="settings-message" role="status"></p><div id="settings-unsaved" hidden><p>You have unsaved settings.</p><button type="button" class="secondary" id="settings-save-close">Save & close</button><button type="button" class="ghost" id="settings-discard">Discard changes</button><button type="button" class="ghost" id="settings-keep">Keep editing</button></div><div class="drawer-actions"><button type="button" class="ghost" id="settings-cancel">Cancel</button><button type="button" class="secondary" id="settings-save">Save settings</button></div></footer>`;
  document.body.append(drawer);
  trapFocus(drawer);
  const workspaceTools=$('.side-bottom');workspaceTools.className='workspace-tools';$('#drawer-workspace').append(workspaceTools);const importControl=workspaceTools.querySelector('label.import');importControl.tabIndex=0;importControl.setAttribute('role','button');importControl.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();$('#import').click();}};
  const theme=$('.theme-picker');$('#drawer-theme').append(theme);theme.querySelector('select').innerHTML='<option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option><option value="blueprint">Blueprint</option><option value="contrast">High contrast</option><option value="halloween" hidden>Halloween (seasonal)</option><option value="christmas" hidden>Christmas (seasonal)</option>';
  const settings=$('#settings');$('#drawer-planning').append(settings);settings.classList.remove('panel');settings.querySelector('button[type="submit"]').hidden=true;
  for(const id of ['anchor','interval','visitMinutes','timezone']){const input=$('#'+id);input.setAttribute('form','settings');$('#drawer-schedule-fields').append(input.closest('label'));}
  const scheduleControls=createScheduleControls($('#drawer-schedule-fields'),{getState,onEdit:()=>message('Unsaved changes.')});
  const timezone=createTimezonePicker($('#timezone'),$('#timezone-picker'),()=>{message('Timezone selected. Save settings to apply it.');scheduleControls.preview();});
  const resetDialog=document.createElement('dialog');resetDialog.id='reset-dialog';resetDialog.setAttribute('aria-labelledby','reset-title');resetDialog.innerHTML='<h2 id="reset-title">Reset your HQ?</h2><p id="reset-confirm-scope"></p><p>This clears cash, resources, staff, assignments, research, deliveries, visit plans, goals and action history. Setup will reopen. Your sign-in and interface preferences stay unchanged.</p><p class="hint">A recovery copy is kept in this browser. You can also download a backup before resetting.</p><button type="button" id="reset-backup" class="ghost">Download backup (optional)</button><p id="reset-error" role="alert"></p><div class="account-actions"><button type="button" id="cancel-reset" class="ghost" autofocus>Cancel</button><button type="button" id="confirm-reset" class="danger">Reset my HQ</button></div>';document.body.append(resetDialog);
  const disclosures=[];
  trapFocus(resetDialog);
  for(const [selector,label] of [['#staff','Update staff & assignments'],['#plan','View full session forecast'],['#history','View action history']]){
    const section=$(selector),details=document.createElement('details');details.className='easy-details';const summary=document.createElement('summary');summary.textContent=label;details.append(summary);for(const child of [...section.children])if(child.id!=='readiness-summary'&&!child.classList.contains('section-heading'))details.append(child);section.append(details);disclosures.push(details);
  }
  for(const [selector,label] of [['#sale','Send or manage deliveries'],['#start-research','Record a research start']]){const content=$(selector),details=document.createElement('details');details.className='easy-details contextual-controls';const summary=document.createElement('summary');summary.textContent=label;content.before(details);details.append(summary,content);disclosures.push(details);}
  const fields=()=>Object.fromEntries([...settings.elements].filter(el=>el.id).map(el=>[el.id,el.type==='checkbox'?el.checked:el.value]));
  const seasonalChoices=document.createElement('details');seasonalChoices.className='seasonal-choices';seasonalChoices.innerHTML='<summary>Seasonal Themes</summary><p>Halloween uses charcoal backgrounds, muted purple panels and warm orange accents.</p><p id="seasonal-expiry-note"></p><button type="button" class="secondary" id="preview-halloween">Preview Halloween</button>';seasonalChoices.insertAdjacentHTML('beforeend','<div class="christmas-choice"><span class="christmas-swatch" aria-hidden="true"></span><div><p>Pine green, warm ivory and cranberry. Choose it here to keep it year-round.</p><button type="button" class="secondary" id="preview-christmas">Preview Christmas</button></div></div>');$('#drawer-theme').append(seasonalChoices);
  $('#preview-christmas').onclick=()=>{keepChristmas=true;$('#theme').value='christmas';apply(fieldPreferences());message('Christmas preview. Save settings to keep it.');};
  $('#preview-halloween').onclick=()=>{$('#theme').value='halloween';apply(fieldPreferences());message('Halloween preview. Save settings to keep it.');};
  function fieldPreferences(){const value={...preferences,mode:$('#ui-mode').value,theme:$('#theme').value,layout:$('#ui-layout').value,textSize:Number($('#ui-text-size').value),motion:$('#ui-motion').value,largeControls:$('#ui-large-controls').checked};if(keepChristmas)delete value.christmas;return value;}
  function fillPreferences(value){keepChristmas=false;$('#ui-mode').value=value.mode;$('#theme').value=value.theme;$('#ui-layout').value=value.layout;$('#ui-text-size').value=value.textSize;$('#ui-motion').value=value.motion;$('#ui-large-controls').checked=value.largeControls;}
  function message(text,error=false){const el=$('#settings-message');el.textContent=text;el.setAttribute('role',error?'alert':'status');el.classList.toggle('error',error);}
  function dirty(){return drawer.open&&base&&(JSON.stringify(fieldPreferences())!==JSON.stringify(base)||JSON.stringify(fields())!==JSON.stringify(baseFields));}
  function apply(value){applyPreferences(value);if(lastMode!==value.mode){disclosures.forEach(el=>el.open=value.mode==='advanced');lastMode=value.mode;}onPreferences(value);}
  function selectGroup(group){drawer.querySelector(".drawer-content").scrollTop=0;drawer.querySelectorAll('[data-settings-panel]').forEach(el=>el.hidden=Number(el.dataset.settingsPanel)!==group);drawer.querySelectorAll('[data-settings-group]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.settingsGroup)===group)));}
  function fillHQ(){const s=getState();for(const id of ['power','reserve','uptime','capacity','anchor','interval','visitMinutes','productionBuffer','timezone'])$('#'+id).value=s[id];$('#auto-capacity').checked=s.autoCapacity;$('#capacity').disabled=s.autoCapacity;timezone.sync();scheduleControls.fill(s);}
  function open(group=0,element=null){if(saving)return;if(drawer.open){selectGroup(group);return;}trigger=element||document.activeElement;preferences=readPreferences();$('#seasonal-expiry-note').textContent=Date.now()<HALLOWEEN_END?'Returns to your previous theme on 2 November 2026 at 00:00 CET.':'Available year-round. Choose another theme whenever you like.';fillPreferences(preferences);fillHQ();base=structuredClone(preferences);baseFields=fields();$('#settings-unsaved').hidden=true;message('');selectGroup(group);drawer.showModal();$('#close-settings').focus();syncStatus();}
  function close(){if(saving)return;if(dirty()){$('#settings-unsaved').hidden=false;$('#settings-keep').focus();return;}drawer.close();}
  function discard(){if(saving)return;apply(base||preferences);preferences=base||preferences;fillPreferences(preferences);drawer.close();}
  async function save(closeAfter=false){
   if(saving)return false;
   const initialBase=base;
   const submitter=document.activeElement;
   try{
    const hqEdited=JSON.stringify(fields())!==JSON.stringify(baseFields);const invalid=hqEdited?[...settings.elements].find(el=>el.willValidate&&!el.checkValidity()):null;if(invalid){selectGroup(['anchor','interval','visitMinutes','timezone','schedule-mode'].includes(invalid.id)||invalid.id.startsWith('daily-visit-')?2:3);scheduleControls.preview();invalid.reportValidity();return false;}
    const s=getState(),next=structuredClone(s);for(const id of ['power','reserve','uptime','capacity','interval','visitMinutes']){const raw=$('#'+id).value;if(raw.trim()===''||!Number.isFinite(Number(raw))||Number(raw)<0)throw Error('Enter a valid '+id+'.');next[id]=Number(raw);}
    next.timezone=$('#timezone').value;if(!validTimezone(next.timezone))throw Error('Choose a valid timezone.');next.anchor=$('#anchor').value;
    next.schedule=scheduleControls.read(next.visitMinutes);
    const schedule=scheduleChange(s,next);next.anchor=schedule.anchor;next.session.scheduled=schedule.scheduled;
    next.productionBuffer=$('#productionBuffer').value;next.autoCapacity=$('#auto-capacity').checked;
    const changed=JSON.stringify(next.schedule)!==JSON.stringify(s.schedule)||['power','reserve','uptime','capacity','interval','visitMinutes','productionBuffer','timezone','anchor','autoCapacity'].some(key=>next[key]!==s[key]);
    if(changed){
     saving=true;drawer.inert=true;
     try{
      const result=await commit(next,'Planning settings updated.',{form:settings.id});
      if(!result?.persisted)throw Error('Could not save your planning settings.');
     }finally{
      drawer.inert=false;saving=false;
      if(drawer.open&&base===initialBase&&submitter?.isConnected)submitter.focus({preventScroll:true});
     }
     if(!drawer.open||base!==initialBase)return false;
    }
    clearDrafts('settings');
    preferences=savePreferences({...fieldPreferences(),modeChosen:true});apply(preferences);fillPreferences(preferences);fillHQ();base=structuredClone(preferences);baseFields=fields();$('#settings-unsaved').hidden=true;message('Settings saved.');if(closeAfter)drawer.close();return true;
   }catch(error){if(base===initialBase)message(error.message,true);return false;}
  }
  function syncStatus(){
    $('#account').classList.toggle('needs-attention',Boolean(persistence.choice||persistence.detail));
    $('#drawer-account-summary').textContent=persistence.user?'Signed in as '+(persistence.user.email||'a player'):'Guest HQ';
    $('#reset-scope').textContent=persistence.user?'Resets your account HQ and syncs the empty template to your other devices.':'Resets only this browser’s guest HQ.';
    $('#reset-hq').disabled=!persistence.canReset;$('#reset-availability').textContent=persistence.canReset?'Your current HQ will be preserved in browser recovery before reset.':'Finish syncing, reconnect and resolve save conflicts before resetting.';
    for(const button of drawer.querySelectorAll('[data-account-proxy]')){button.hidden=Boolean(persistence.user);button.disabled=!persistence.providers.includes(button.dataset.accountProxy);}
    $('#drawer-sign-out').hidden=!persistence.user;$('#drawer-review-saves').hidden=!persistence.choice;
  }
  function sync(){
    if(!preferences.modeChosen&&getState().setupComplete){preferences=savePreferences({...preferences,modeChosen:true});}
    if(!drawer.open)applyPreferences(preferences);syncStatus();
    const s=getState(),total=AREAS.reduce((sum,area)=>sum+Object.values(s.staff[area]).reduce((a,b)=>a+b,0),0),unavailable=AREAS.reduce((sum,area)=>sum+s.unavailable[area],0);
    $('#readiness-summary').innerHTML=`<div><strong>${total-unavailable} / ${total} available</strong><p class="muted">${unavailable} unavailable · ${count(s,'Operations')} Operations available</p></div><button type="button" class="ghost" id="update-readiness">Update staff</button>`;
    $('#update-readiness').onclick=()=>{disclosures[0].open=true;$('#staff-form').scrollIntoView({block:'start'});$('#staff-table .selected-department input')?.focus({preventScroll:true});};
    for(const selector of ['#inventory-fields','#allocation-fields'])$(selector)?.querySelectorAll('label').forEach((label,index)=>{const resource=selector==='#inventory-fields'?index-1:index;if(!label.querySelector('.resource-label-icon')){const icon=document.createElement('span');icon.className='resource-label-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML=drawIcon(['cash','materials','metals','fuel','equipment'][resource+1]);label.prepend(icon);}});
  }
  drawer.addEventListener('input',event=>{if(event.target.matches('#ui-mode,#theme,#ui-layout,#ui-text-size,#ui-motion,#ui-large-controls'))apply(fieldPreferences());if(event.target.form===settings||event.target.matches('#ui-mode,#theme,#ui-layout,#ui-text-size,#ui-motion,#ui-large-controls'))message('Unsaved changes.');if(event.target.matches('#visitMinutes,#timezone'))scheduleControls.preview();});
  drawer.addEventListener('change',event=>{if(event.target.matches('#ui-mode,#theme,#ui-layout,#ui-text-size,#ui-motion,#ui-large-controls'))apply(fieldPreferences());});
  drawer.querySelectorAll('[data-settings-group]').forEach(button=>button.onclick=()=>selectGroup(Number(button.dataset.settingsGroup)));
  $('#close-settings').onclick=$('#settings-cancel').onclick=close;$('#settings-save').onclick=()=>save();$('#settings-save-close').onclick=()=>save(true);$('#settings-discard').onclick=discard;$('#settings-keep').onclick=()=>{$('#settings-unsaved').hidden=true;$('#settings-save').focus();};
  settings.onsubmit=event=>{event.preventDefault();save();};
  drawer.addEventListener('cancel',event=>{event.preventDefault();close();});drawer.addEventListener('close',()=>{if(base&&dirty())apply(base);base=null;clearDrafts('settings');if(trigger?.isConnected)trigger.focus();});
  $('#reset-appearance').onclick=()=>{const defaults=preferenceDefaults();fillPreferences({...preferences,theme:defaults.theme,textSize:defaults.textSize,motion:defaults.motion,largeControls:false});apply(fieldPreferences());message('Appearance reset in preview. Save to keep it.');};
  $('#drawer-sign-out').onclick=()=>$('#sign-out').click();$('#drawer-review-saves').onclick=()=>$('#review-save').click();
  drawer.querySelectorAll('[data-account-proxy]').forEach(button=>button.onclick=()=>document.querySelector(`[data-sign-in="${button.dataset.accountProxy}"]`).click());
  $('#reset-hq').onclick=()=>{if(dirty()||hasDrafts()){message('Save or discard pending edits before resetting your HQ.',true);return;}if(!persistence.canReset)return;$('#reset-confirm-scope').textContent=$('#reset-scope').textContent;$('#reset-error').textContent='';resetDialog.showModal();$('#cancel-reset').focus();};
  $('#reset-backup').onclick=()=>downloadJSON(getState(),'brm5-before-reset');$('#cancel-reset').onclick=()=>{if(!resetting)resetDialog.close();};resetDialog.addEventListener('cancel',event=>{if(resetting)event.preventDefault();});
  $('#confirm-reset').onclick=async()=>{const button=$('#confirm-reset');if(button.disabled)return;button.disabled=true;resetting=true;$('#cancel-reset').disabled=true;$('#reset-backup').disabled=true;$('#reset-error').textContent='Resetting your HQ. Please wait for confirmation…';try{const empty=await persistence.resetProfile();clearDrafts();adopt(empty);resetDialog.close();drawer.close();$('#setup-guide').open=true;location.hash='#guide';notify('HQ reset to the empty template. Setup is ready.');}catch(error){$('#reset-error').textContent=error.message;}finally{button.disabled=false;resetting=false;$('#cancel-reset').disabled=false;$('#reset-backup').disabled=false;syncStatus();}};
  resetDialog.addEventListener('close',()=>$('#reset-hq').focus());
  document.querySelectorAll('[data-open-settings]').forEach(button=>button.onclick=()=>open(0,button));
  document.addEventListener('click',event=>{if(event.target.closest('a[href="#guide"]'))$('#setup-guide').open=true;const contextualLink=event.target.closest('a[href="#sale"]');if(contextualLink)$('#sale').closest('details').open=true;});
  const settingsSections = new Map([['#settings', 3]]);
  document.querySelectorAll('a[data-settings-section]').forEach(link => {
    const group = Number(link.dataset.settingsSection);
    settingsSections.set(link.hash, group);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(group, link);
    });
  });
  function openSettingsFromHash() {
    const group = settingsSections.get(location.hash);
    if (group !== undefined) open(group);
  }
  window.addEventListener('hashchange', openSettingsFromHash);
  queueMicrotask(openSettingsFromHash);
  window.addEventListener('storage',event=>{if(event.key===PREFERENCES_KEY&&!drawer.open){preferences=readPreferences();apply(preferences);}});
  apply(preferences);
  installSeasonal({getPreferences:()=>preferences,selectTheme:(theme,options)=>{preferences=savePreferences({...preferences,theme},undefined,options);apply(preferences);},refresh:()=>{const current=readPreferences();if(!drawer.open&&JSON.stringify(current)!==JSON.stringify(preferences)){preferences=current;applyPreferences(preferences);}else if(drawer.open)applyPreferences(fieldPreferences());},isEditing:()=>drawer.open||Boolean(document.querySelector('dialog[open]'))||hasDrafts()});
  return {sync,syncStatus,open,identityChanged(){if(resetDialog.open)resetDialog.close();if(drawer.open){apply(preferences);base=null;drawer.close();}clearDrafts('settings');},existingAccount(profile){if(!preferences.modeChosen&&profile.setupComplete){preferences=savePreferences({...preferences,mode:'advanced',layout:'cards',filter:'all',modeChosen:true});apply(preferences);}},get preferences(){return preferences;},get editing(){return drawer.open;},get dirty(){return dirty();},saveResearch(values){preferences=savePreferences({...preferences,...values});applyPreferences(preferences);},discardSettings:discard};
}
