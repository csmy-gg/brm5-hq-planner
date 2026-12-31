import {createStockEditor} from './stockpile-ui.js';
import {switchGoal,stock,units} from './stockpile.js';
import {analyzePlan} from './plan-insights.js';
import {createInsightUI} from './insight-ui.js';
import {saveFeedback,showSaveFeedback} from './save-feedback.js';
import {installBoardTools} from './board-tools.js';
import {staffTable} from './staff-ui.js';
import {installNavigation} from './navigation.js';
import {orderResearch} from './research-review.js';
import {createCostReview} from './cost-review.js';
import {createForecastController} from './forecast-controller.js';
import {createDailyUI} from './daily-ui.js';
import {researchDuration as durationLabel} from './duration.js';
import {installFeedback} from './feedback.js';
import {installReleaseUpdates} from './release-updates.js';
import {GUIDE_KEY,guideInitiallyOpen,rememberGuideState,closeGuideForUpdate} from './guide-state.js';
import {scheduleChange} from './schedule.js';
import {installUpdateNotice} from './update-notice.js';
import {plannedStartText,plannedDelivery,plannedDeliveryText,productionBufferText,replenishmentText,storageWarning} from './forecast-ui.js';
import {researchCountdown} from './research-timing.js';
import {incomingSaveAction} from './save-state.js';
import {createPlannerUI} from './planner-ui.js';
import {readPreferences} from './preferences.js';
import {visibleResearch,goalProgress,productGoals} from './research-view.js';
import {resourceMarkup} from './resource-ui.js';
import {applySessionAction} from './session-actions.js';
import {validateProfile as validate} from './profile.js';
import {exportBackup,readBackup} from './backup.js';
import {createPersistence} from './persistence.js';
import {createAccountUI} from './account-ui.js';
import {zonedTimestamp,calendarInput,validTimezone} from './time.js';
import {createSetupResearch} from './setup-research.js';
import {createSessionWorkspace} from './session-workspace.js';
import {DATA,migrateResearchState} from './full-data.js';
import {KEYS,LABELS,AREAS,clone,defaults,count,metrics,tasksFor,goalIds,blocked,start,dispatch,collect,forecast,nextVisit,projectStock,normalizeDeliveries,freeDeliverySlots,recordHistory,restoreHistory,pragueTimestamp,finishSession,researchPowerUsed} from './engine.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],money=n=>'$'+Math.round(n).toLocaleString('en-US'),num=n=>(Math.floor(n*10)/10).toLocaleString('en-US'),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateFormatters=new Map();
const date=(t,short=false,seconds=false,year=false)=>t==null?'Set up your first visit':(()=>{const key=state.timezone+'|'+short+'|'+seconds+'|'+year;if(!dateFormatters.has(key))dateFormatters.set(key,new Intl.DateTimeFormat('en-GB',{timeZone:state.timezone,weekday:short?undefined:'short',year:year?'numeric':undefined,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:seconds?'2-digit':undefined,timeZoneName:'short'}));return dateFormatters.get(key).format(new Date(t));})();
$('#app-version').textContent='v'+__HQ_APP_VERSION__;
installFeedback();
let state=normalizeDeliveries(defaults(DATA.tasks),DATA.wiki),filter='all',full=false,toastTimer,storageOk=true;
let dailyUI,accountUI,plannerUI,releaseUpdates,releaseReloadApproved=false,lastIdentity=null,researchView=readPreferences(),deferredState=null,previousResearchLayout=null;
filter=researchView.filter;
let updateNotice,sessionSettled=false;
const pileEditor=createStockEditor(()=>state,DATA.wiki,commit);
const dirtyForms=new Set(),balanceEdits=new Set();let commitPending=false,dispatchToken=crypto.randomUUID();
function hasDrafts(){return commitPending||pileEditor.active||dirtyForms.size>0||Boolean(document.querySelector('.research-timer-editor:not([hidden]),.delivery-timer-editor:not([hidden])'))||workspace?.hasDrafts||setupResearch?.hasDrafts;}
function editing(){return hasDrafts()||plannerUI?.editing||Boolean(document.querySelector('dialog[open]'));}
function captureForm(id){const form=document.getElementById(id);return form?{id,hidden:form.hidden,fields:[...form.elements].map(el=>({id:el.id,value:el.value,checked:el.checked,tag:el.tagName}))}:null;}
function captureDrafts(){return [...dirtyForms].map(captureForm).filter(Boolean);}
function restoreDrafts(drafts){for(const draft of drafts){const form=document.getElementById(draft.id);if(!form)continue;form.hidden=draft.hidden;draft.fields.forEach((entry,i)=>{const el=entry.id?document.getElementById(entry.id):form.elements[i];if(el&&el.tagName===entry.tag){el.value=entry.value;if(el.type==='checkbox')el.checked=entry.checked;}});}}
function trackDraft(event){
 const form=event.target.form||event.target.closest('form');
 if(event.target.id!=='easy-department'&&form?.id&&!['start-research','sale','guide-research-form'].includes(form.id))dirtyForms.add(form.id);
 if(form?.id==='inventory'||form?.id==='cash-editor')balanceEdits.add(event.target.id);
}
document.addEventListener('input',trackDraft);
document.addEventListener('change',trackDraft);
function receiveIncoming(next,context={}){
 const identity=persistence.user?.id??null,switching=identity!==lastIdentity;
 const action=incomingSaveAction(state,next,{switching,reason:context.reason,hasDrafts:hasDrafts()||Boolean(plannerUI?.dirty),editing:editing()});
 if(action==='ignore'){deferredState=null;$('#remote-update').hidden=true;return;}
 if(action==='defer'){deferredState=next;$('#remote-update').hidden=false;return;}
 if(switching)plannerUI?.identityChanged();plannerUI?.existingAccount(next);
 state=next;deferredState=null;$('#remote-update').hidden=true;if(switching){pileEditor.close();costReview.clear();dirtyForms.clear();balanceEdits.clear();lastIdentity=identity;setupResearch.reset();}document.querySelector('#finish-session-dialog')?.close();render();
}
const syncBoardTools=installBoardTools(clearResearchFilters);
const costReview=createCostReview({getState:()=>state,getTasks:()=>tasksFor(state,DATA),money,esc,inspect:inspectResearch});
function syncFeedback(){
 if(!accountUI)return;
 const draft=hasDrafts()||Boolean(plannerUI?.dirty);
 showSaveFeedback(saveFeedback(persistence,{storageOk,stale:Boolean(deferredState),draft,settled:sessionSettled}));
 if(sessionSettled&&storageOk&&!persistence.locked&&!persistence.detail){
  updateNotice?.consider(state,{settled:true});
 }
}
const persistence=createPersistence({validate,empty:()=>defaults(DATA.tasks),onChange:receiveIncoming,onStatus:()=>{accountUI?.render();plannerUI?.syncStatus();syncFeedback();}});
try{state=persistence.load();}catch{storageOk=false;}
function toast(message,error=false){if(error){$('#persistent-error span').textContent=message;$('#persistent-error').hidden=false;return;}$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,6500);}
const planStatus=document.createElement('p');planStatus.id='forecast-status';planStatus.className='muted';planStatus.setAttribute('role','status');document.querySelector('#today .section-heading').after(planStatus);
const insights=createInsightUI({date,esc,navigate:goToAdvice});
let lastPlanView;
const forecastController=createForecastController({data:DATA,onChange:view=>{
 workspace?.onForecastChange(view);
 // A worker reply must never replace unrelated forms, draft edits or their focus.
 if(lastPlanView?.key!==view.key||lastPlanView?.pending!==view.pending||
    lastPlanView?.error!==view.error||lastPlanView?.result!==view.result)renderPlan(view);
}});
function requestForecast(visit=workspace?.forecastContext??null){
 return forecastController.request(state,Date.now(),persistence.user?.id||'guest',visit).catch(()=>null);
}
async function currentForecast(visit=null){const revision=state.revision,result=await requestForecast(visit);if(!result||revision!==state.revision)throw Error('Your HQ changed while the plan was updating. Open the check-in again.');return result;}
function describeAction(next,message){
 if(message?.startsWith('Restored the state before:')||message?.startsWith('Session:')||message?.startsWith('Session finished:'))return message;
 const tasks=tasksFor(state,DATA),started=tasks.filter(t=>state.status[t.id].state==='todo'&&next.status[t.id].state==='active'),completed=tasks.filter(t=>state.status[t.id].state!=='done'&&next.status[t.id].state==='done');
 if(started.length)return 'Started research: '+started.map(t=>t.name).join(', ');if(completed.length)return 'Completed research: '+completed.map(t=>t.name).join(', ');
 const added=next.ships.filter(x=>!state.ships.some(y=>y.id===x.id)),removed=state.ships.filter(x=>!next.ships.some(y=>y.id===x.id));
 if(added.length)return 'Dispatched '+added.map(x=>x.quantity+' '+LABELS[x.resource]).join(', ');if(removed.length)return 'Collected '+money(removed.reduce((n,x)=>n+x.value,0))+' from delivery';
 if(next.cash!==state.cash)return 'Cash changed: '+money(state.cash)+' → '+money(next.cash);return message||'Planning preferences updated';
}
let saveFailure='';
function failedWrite(message){
 storageOk=false;
 saveFailure=message;
 syncFeedback();
 throw Error(message);
}
async function commit(next,message,{form,afterSave}={}){
 const submitted=form?JSON.stringify(captureForm(form)):null,original=state;
 if(form)dirtyForms.add(form);
 if(commitPending)throw Error('A save is already in progress. Your edits are still here.');
 commitPending=true;
 try{
  await persistence.withWriteLock(()=>{
   if(state!==original)throw Error('The active HQ changed. Review it before saving again.');
   persistAction(next,message);
   if(form&&JSON.stringify(captureForm(form))===submitted){
    dirtyForms.delete(form);
    if(form==='inventory'||form==='cash-editor')
     for(const field of captureForm(form)?.fields??[])balanceEdits.delete(field.id);
    releaseUpdates?.savedForm(form);
   }
   afterSave?.();
  });
 }finally{commitPending=false;syncFeedback();}
 render();if(message)toast(message);return {persisted:true};
}
function persistAction(next,message){
 let current;try{current=persistence.readRaw();}catch{failedWrite('Browser storage is unavailable. Your changes have not been saved.');}
 if(current){const latest=JSON.parse(current);if(latest.revision!==state.revision){deferredState=latest;$('#remote-update').hidden=false;syncFeedback();throw Error('Progress changed in another tab. Your edits are still here. Review the updated values and try again.');}}
 next=validate(next);const candidate=recordHistory(message==='Backup restored.'?{...state,history:next.history}:state,next,describeAction(next,message));candidate.revision=Date.now()+'-'+Math.random().toString(36).slice(2,9);
 try{persistence.save(candidate);}catch(error){if(persistence.locked)throw error;failedWrite(error.message||'The browser could not save this action. Your recorded progress is unchanged.');}
 if(saveFailure&&$('#persistent-error span').textContent===saveFailure)$('#persistent-error').hidden=true;
 saveFailure='';
 state=candidate;deferredState=null;$('#remote-update').hidden=true;storageOk=true;
}
async function act(fn,msg,options){const form=options?.form;try{return await commit(fn(),msg,options);}catch(e){if(form)dirtyForms.add(form);toast(e.message,true);}}
function input(id){const raw=$('#'+id).value,n=Number(raw);if(raw.trim()===''||!Number.isFinite(n)||n<0)throw Error('Enter a valid nonnegative number.');return n;}
function resourceText(res){return res.map((n,i)=>n?`${num(n)} ${['CM','PM','Fuel','E'][i]}`:'').filter(Boolean).join(' · ')||'No resources';}
async function openFinishReview(scheduled,trigger,section,extra=false){try{await workspace.open(scheduled,trigger,section,extra);}catch(error){toast(error.message,true);}}
function updateVisitCountdowns(){
 const now=Date.now();$$('[data-visit-time]').forEach(el=>{const end=Number(el.dataset.visitTime);if(!el.dataset.visitTime){el.textContent='Complete setup to create a visit';return;}const difference=end-now;if(difference<=0){el.textContent=el.hasAttribute('data-reference-visit')&&difference<0?'Visit time passed':el.hasAttribute('data-current-session')?'Due now · awaiting confirmation':'Due now';return;}const total=Math.ceil(difference/60000),days=Math.floor(total/1440),hours=Math.floor(total%1440/60),minutes=total%60;el.textContent='In '+(days?days+'d ':'')+(hours||days?hours+'h ':'')+minutes+'m';});
}
function captureTimers(){return ['active-research','research-in-progress','research-list','shipment','active-deliveries'].flatMap(root=>[...document.querySelectorAll('#'+root+' fieldset:not([hidden])')].map(editor=>({root,id:editor.closest('[data-research-id],[data-delivery-id]').dataset.researchId??editor.closest('[data-delivery-id]').dataset.deliveryId,research:editor.classList.contains('research-timer-editor'),values:[...editor.querySelectorAll('input')].map(el=>el.value)})));}
function restoreTimers(drafts){for(const draft of drafts){const root=document.getElementById(draft.root),panel=root?.querySelector(draft.research?'[data-research-id="'+draft.id+'"]':'[data-delivery-id="'+draft.id+'"]');const editor=panel?.querySelector('fieldset');if(!editor)continue;editor.hidden=false;panel.querySelector('[aria-expanded]')?.setAttribute('aria-expanded','true');editor.querySelectorAll('input').forEach((el,i)=>el.value=draft.values[i]);}}
let lastTimerPower=null;
let cachedBoard=null;
function updateTimers(){
 if(!forecastController.view().error)requestForecast();
 updateVisitCountdowns();const now=Date.now(),tasks=tasksFor(state,DATA),power=researchPowerUsed(state,tasks,now);
 const free=$('[data-power-free]'),detail=$('[data-power-detail]');
 if(free)free.innerHTML=`${Math.max(0,state.power-power)} <small>/ ${state.power} free</small>`;
 if(detail){const active=tasks.filter(t=>state.status[t.id]?.state==='active');detail.textContent=`${active.filter(t=>state.status[t.id].end>now).length} running · ${power} in use${active.some(t=>state.status[t.id].end<=now)?' · completion to confirm':''}`;}
 if($('#research-power-used'))$('#research-power-used').textContent=`${power} / ${state.power} power in use`;
 if(lastTimerPower!==power){
  if(!hasDrafts()&&!document.activeElement?.closest('#research-list'))renderResearch(tasks);
  renderResearchStartDetails();lastTimerPower=power;
 }
 if(cachedBoard?.used!==power)$$('[data-start]').forEach(button=>{const task=tasks.find(t=>t.id===Number(button.dataset.start));if(!task)return;const why=blocked(task,state,tasks,now);button.disabled=why.length>0;const hint=button.parentElement.querySelector('[data-research-blocker]');if(hint)hint.textContent=why.length?why.join(' · '):'Ready with your recorded stock';});
 $$('[data-timer-end]').forEach(el=>{
  const end=Number(el.dataset.timerEnd),minutes=Math.max(0,Math.ceil((end-now)/60000)),research=el.dataset.timerKind==='research';
  el.textContent=research?researchCountdown(end,now)+(end>now?' · Due '+date(end,true):''):end<=now?'Arrived '+date(end,true):'Due '+date(end,true)+' · '+Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m remaining';
  if(!research){const panel=el.closest('.shipment');panel.querySelector('[data-collect]').disabled=end>now;const badge=panel.querySelector('.badge');badge.textContent=end<=now?'READY TO COLLECT':'IN TRANSIT';badge.classList.toggle('active',end>now);}
 });
}
function render(){
 const drafts=captureDrafts(),timerDrafts=captureTimers();requestForecast();
 const tasks=tasksFor(state,DATA),now=Date.now(),m=metrics(state,DATA.wiki),nxt=nextVisit(state),ids=goalIds(state,tasks);
 const needsSetup=!state.setupComplete||nxt===null;
 $('#today-date').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:state.timezone,day:'numeric',month:'long',year:'numeric'}).format(new Date(now));accountUI?.render();$('#timezone-label').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:state.timezone,timeZoneName:'short'}).formatToParts(now).find(part=>part.type==='timeZoneName')?.value||state.timezone;$('#timezone-label').title=state.timezone;$('#undo').disabled=!state.history?.length;
 $('#next-time').textContent=date(nxt);$('#next-visit-countdown').dataset.visitTime=nxt??'';
 const lastSession=state.session.completed.at(-1);
 $('#session-status').textContent=nxt<=now?'Due · waiting for you to finish':'Scheduled · completion required';
 $('#finish-session').dataset.finishSession=nxt;
 $('#finish-session-top').dataset.finishSession=nxt;
 $('#extra-checkin').hidden=!(state.setupComplete&&nxt>Date.now());
 $('#session-completion-note').textContent='Record what you did in the controls below, then mark this session finished. '+(lastSession?'Last confirmed '+date(lastSession.finishedAt,true)+'.':'The current session stays here until you confirm it.');
 $('#goal').innerHTML=`<option value="all">All research (${tasks.length} items)</option><option value="cash">Reach a cash balance</option><option value="resource">Build a resource stockpile</option>`+productGoals(tasks).map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('');const legacyGoal=!['all','cash','resource',...productGoals(tasks).map(t=>String(t.id))].includes(state.goal);if(legacyGoal)$('#goal').insertAdjacentHTML('afterbegin',`<option value="${esc(state.goal)}" disabled hidden>Choose a product or goal</option>`);$('#legacy-goal-note').hidden=!legacyGoal;$('#goal').value=state.goal;$('#target-wrap').hidden=state.goal!=='cash';$('#target').value=state.target;$('#goal-resource').hidden=true;pileEditor.render();
 const progress=goalProgress(state,tasks),goalName=state.goal==='all'?'All research':state.goal==='cash'?'Cash target':state.goal==='resource'?'Resource stockpile':tasks.find(t=>String(t.id)===state.goal)?.name||'Research goal';
 $('#goal-progress').innerHTML='<div class="goal-heading"><div><span class="eyebrow">YOUR GOAL</span><h3>'+esc(goalName)+'</h3></div><strong>'+(progress.kind==='resource'?Math.floor(progress.percent):Math.round(progress.percent))+'%</strong></div><progress max="100" value="'+progress.percent+'" aria-label="'+esc(goalName)+' progress"></progress>'+(progress.kind==='research'?'<p>'+progress.done+' / '+progress.total+' completed · '+progress.active+' active · '+progress.todo+' not started</p><div class="goal-shortages"><div><span class="muted">Cash shortfall now</span><strong>'+money(progress.cashShortfall)+'</strong></div><div><span class="muted">Resource shortfalls now</span><div>'+resourceMarkup(progress.resourceShortfalls)+'</div></div></div><details><summary>Remaining purchase totals</summary><p>'+money(progress.cash)+' · '+resourceMarkup(progress.resources)+'</p><p class="hint">Unstarted research only. Shared prerequisites count once; active research has already been paid for.</p></details>':progress.kind==='resource'?'<p>'+units(progress.shortfall)+' units still needed. Each resource must meet its own target.</p>':'<p>'+num(progress.current)+' / '+num(progress.target)+' · '+num(progress.shortfall)+' still needed</p>')+'<p class="hint">Current-balance estimate'+(progress.kind==='research'?' · protects your cash reserve':'')+'. Pending delivery income: '+money(progress.pendingIncome)+' (available only after collection). Forecast dates are estimates.</p>';
 const remaining=tasks.filter(t=>ids.has(t.id)&&state.status[t.id].state==='todo');$('#goal-needs').textContent=state.goal==='cash'?`Need ${money(Math.max(0,state.target-state.cash))} more cash.`:state.goal==='resource'?units(stock(state).need)+' units still needed across targets.':`Remaining research costs: ${money(remaining.reduce((n,t)=>n+t.cost,0))} · ${resourceText(KEYS.map((_,i)=>remaining.reduce((n,t)=>n+t.res[i],0)))}`;

 const done=tasks.filter(t=>state.status[t.id].state==='done').length,active=tasks.filter(t=>state.status[t.id].state==='active'),power=researchPowerUsed(state,tasks,now),used=state.res.reduce((a,b)=>a+b,0);
 const completion=$('#all-research-complete');
 completion.hidden=!tasks.length||done!==tasks.length;

 if(!completion.hidden)completion.querySelector('span').textContent=done+' / '+tasks.length;
 $('#stats').innerHTML=`<div class="stat"><span>RESEARCH COMPLETED</span><strong>${done} <small>/ ${tasks.length}</small></strong><div class="progress"><i style="width:${done/tasks.length*100}%"></i></div></div><div class="stat cash-stat"><span>AVAILABLE CASH</span><strong>${money(state.cash)}</strong><div class="cash-balance-footer"><small>${money(state.reserve)} protected reserve</small><button id="edit-cash" type="button" class="small-button" aria-expanded="false" aria-controls="cash-editor">Edit cash</button></div><form id="cash-editor" hidden><label for="current-cash">Current cash (USD)</label><input id="current-cash" type="number" min="0" step="0.01" required value="${state.cash}"><div class="cash-actions"><button class="small-button" type="submit">Save cash</button><button class="small-button" type="button" id="cancel-cash">Cancel</button></div><small>Enter your actual balance after purchases.</small></form></div><div class="stat"><span>RESEARCH POWER</span><strong data-power-free>${Math.max(0,state.power-power)} <small>/ ${state.power} free</small></strong><small data-power-detail>${active.filter(t=>state.status[t.id].end>now).length} running · ${power} in use${active.some(t=>state.status[t.id].end<=now)?' · completion to confirm':''}</small></div><div class="stat"><span>STORAGE USED</span><strong>${num(used)} <small>/ ${m.capacity}</small></strong><small>${num(Math.max(0,m.capacity-used))} space available</small></div>`;

 const activeMarkup=active.map(t=>researchTimerMarkup(t,now)).join('');
 $('#active-research').innerHTML=activeMarkup;
 $('#research-in-progress').innerHTML=activeMarkup||'<p class="hint">No active research. Choose an item to record its start.</p>';
 $('#research-power-used').textContent=`${power} / ${state.power} power in use`;
 renderResearchPicker();

 const free=freeDeliverySlots(state,DATA.wiki),capacity=free.reduce((n,x)=>n+x.capacity,0);
 const deliveryMarkup=state.ships.map(ship=>deliveryCard(ship,now)).join('')||'<p class="hint">No active deliveries. Delivery staff are available for a dispatch.</p>';
 $('#shipment').innerHTML=deliveryMarkup;
 $('#active-deliveries').innerHTML=`<h4>Active deliveries (${state.ships.length})</h4>`+deliveryMarkup;
 $('#sale button[type="submit"]').disabled=capacity===0||Boolean(state.session.actionKeys?.includes(dispatchToken));
 $('#inventory-fields').innerHTML=['Cash (USD)',...LABELS].map((name,i)=>`<label>${name}<input id="stock-${i}" type="number" min="0" step="${i?'any':0.01}" required value="${i?state.res[i-1]:state.cash}"></label>`).join('');$('#snapshot-label').textContent='Recorded '+date(state.snapshot,true);$('#delivery-limit').textContent=` ${free.length} staff free · ${capacity} units available`;
 $('#sale-resource').innerHTML=LABELS.map((n,i)=>`<option value="${i}" ${i===2?'selected':''}>${n} (${money(DATA.wiki.sellPrices[KEYS[i]])})</option>`).join('');
 for(const k of ['power','reserve','uptime','capacity','anchor','interval','visitMinutes','productionBuffer','raid','win','timezone'])$('#'+k).value=state[k];$('#auto-capacity').checked=state.autoCapacity;$('#capacity').disabled=state.autoCapacity;
 const ranks=Object.keys(DATA.wiki.staff).reverse();$('#staff-total').textContent=AREAS.reduce((n,a)=>n+Object.values(state.staff[a]).reduce((a,b)=>a+b,0),0)+' staff';
 $('#staff-table').innerHTML=staffTable(state,ranks);
 $('#allocation-fields').innerHTML=LABELS.map((n,i)=>`<label>${n}<input id="assign-${i}" type="number" inputmode="numeric" min="0" max="1000" required step="1" value="${state.assign[i]}"></label>`).join('');
 renderResearch(tasks);
 setupResearch.sync();

 $('#history-list').innerHTML=(state.history||[]).slice().reverse().map(entry=>`<article class="history-entry"><div><strong>${esc(entry.label)}</strong><small>${date(entry.at)}</small></div><button type="button" class="small-button" data-restore-history="${esc(entry.id)}">Restore before this</button></article>`).join('')||'<p class="hint">Your next saved change will appear here.</p>';
 if(needsSetup)$('#session-status').textContent='Setup needed';
 $$('[data-finish-session]').forEach(b=>b.disabled=needsSetup);
 $('#guide').dataset.setupComplete=String(state.setupComplete);
 $('#start-setup').hidden=!needsSetup;
 $('#finish-session-top').hidden=needsSetup;
 $('#today').classList.toggle('needs-setup',needsSetup);
 $('#setup-progress').textContent=state.setupComplete?'Setup complete. You can change your HQ details at any time.':'Your HQ starts empty. Save your details below, then finish setup.';
 $('#finish-setup').textContent=state.setupComplete?'Update setup & rebuild plan':'Finish setup & create my plan';
 restoreDrafts(drafts);restoreTimers(timerDrafts);plannerUI?.sync();
 renderPlan(forecastController.view(),tasks,ids);
 syncFeedback();
}

function goToAdvice(target,id,trigger){
 if(target==='retry'){requestForecast(null);return;}
 if(target==='plan'){
  location.hash='#plan';
  document.documentElement.dataset.easyTarget='plan';
 }
 if(target==='schedule'||target==='planning'){plannerUI.open(target==='schedule'?2:3,trigger);return;}
 if(target==='staff'||target==='deliveryStaff'){
  if(document.documentElement.dataset.uiMode==='easy'){
   const area=target==='deliveryStaff'?'Delivery':'Operations';
   $('#department-list [data-department="'+area+'"]').click();
  }
  target='staff';
 }
 if(target==='research'&&id!=null){
  // A temporary reveal keeps saved filters, cost picks and timer edits intact.
  if(!$('[data-research-card="'+id+'"]'))renderResearch(tasksFor(state,DATA),id);
  inspectResearch(id);
  return;
 }
 const selector={balances:'#inventory',delivery:'#sale',staff:'#staff-form',ops:'#allocation',plan:'#plan .easy-details',research:'#research'}[target];
 const node=selector&&$(selector);
 if(!node)return;
 for(let el=node;el;el=el.parentElement)if(el.matches('details'))el.open=true;
 node.tabIndex=-1;
 node.focus({preventScroll:true});
 node.scrollIntoView({block:'start',behavior:'instant'});
}

function renderPlan(view,tasks=tasksFor(state,DATA),ids=goalIds(state,tasks)){
 lastPlanView=view;
 const now=Date.now(),nxt=nextVisit(state),m=metrics(state,DATA.wiki);
 const identity=persistence.user?.id||'guest';
 if(view.identity!==identity||view.visit)view={current:false,pending:true,result:null};
 const f=view.current&&view.result?view.result:{rows:[],finished:false};
 const row=f.rows[0],used=state.res.reduce((a,b)=>a+b,0),power=researchPowerUsed(state,tasks,now);
 const plan=analyzePlan(state,DATA,view,now,tasks,ids);
 const {title,caption}=insights.render(state,plan,identity,!$('#all-research-complete').hidden&&state.goal==='all');
 const research=state.goal!=='cash'&&state.goal!=='resource';
 const has=(...kinds)=>plan.issues.some(issue=>kinds.includes(issue.kind));
 const hero=$('#hero-detail');
 hero.textContent=plan.action==='complete'?'Your goal is complete. You can still check in and record HQ changes.':
  row?.starts.length?row.starts.length+' research '+(row.starts.length===1?'start':'starts')+' planned within '+state.visitMinutes+' minutes, plus your HQ check-in.':
  'Review your balances, deliveries and assignments at check-in.';
 const starts=row?.starts.map(id=>tasks.find(x=>x.id===id))||[],assign=row?.assign||state.assign;
 const checklist=$('#checklist');
 const researchStep=starts.length?
  '<li><strong>Start research</strong><p>'+starts.length+(starts.length===1?' start':' starts')+' · '+money(starts.reduce((n,t)=>n+t.cost,0))+'. Follow the order in your check-in, including short follow-ups.</p></li>':'';
 const dispatchStep=plannedDelivery(row)?(row.delivery?.recovery?'Optional sale · ':'Planned delivery · ')+plannedDeliveryText(row,money)+'. ':'No delivery suggested. ';
 checklist.innerHTML='<li><strong>Recover your staff</strong><p>Send injured staff to Infirmary. Return recovered staff to their departments and update unavailable counts.</p></li>'+
  '<li><strong>Collect and check stock</strong><p>'+(row?.collected?'Planned collection · '+money(row.collected)+'. ':'')+'Confirm completed research and enter actual balances after any raids.</p></li>'+
  researchStep+'<li><strong>Dispatch &amp; assign Operations</strong><p>'+dispatchStep+'Suggested CM / PM / Fuel / E · <b>'+assign.join(' / ')+'</b>.</p></li>';
 const notices=[];
 if(used>m.capacity&&!has('storage'))notices.push('Recorded stock exceeds calculated storage. Check staff or use the storage override.');
 if(power>state.power&&!has('power','busy'))notices.push('Recorded active research exceeds your current power. Correct completed research or power.');
 if(research&&state.cash<state.reserve&&plan.action!=='complete'&&!has('cash','reserve','arrival','collect'))notices.push('Cash is below your protected reserve. Check your balance before new research.');
 if(AREAS.some(area=>(state.unavailable[area]||0)>0))notices.push('Some staff are unavailable. Production and capacity estimates have been reduced.');
 const storageNotice=row?.delivery?.recovery?replenishmentText(row.delivery):storageWarning(row,used,m.capacity,now,time=>date(time,false,true));
 if(storageNotice&&!has('storage','fill')&&plan.action!=='dispatch'&&plan.action!=='complete'&&view.current)notices.push(storageNotice);
 $('#attention').innerHTML=(notices.length?notices.map(n=>`<div class="attention-item">${esc(n)}</div>`).join(''):'<div class="attention-item good">No other urgent balance issues in your recorded HQ.</div>')+`<p class="hint">Raid chance ${state.raid===null?'not entered':state.raid+'%'} · defense win chance ${state.win===null?'not entered':state.win+'%'}. Losses and deaths vary; ${state.uptime}% uptime and ${money(state.reserve)} reserve are your planning buffers.</p>`;
 $('#timeline').innerHTML=f.rows.slice(0,full?160:8).map((r,i)=>`<article class="session-row ${i===0?'current-session-row':''}"><div class="session-date"><strong>${date(r.scheduledTime,true)}</strong><small>${i===0?'Current session · confirm to advance':'Upcoming visit '+i}</small><span class="visit-countdown" ${i===0?'data-current-session':''} data-visit-time="${r.scheduledTime}"></span></div><div class="session-content"><h3>${r.starts.length?r.starts.length===1?esc(tasks.find(x=>x.id===r.starts[0]).name):r.starts.length+' research starts in order':'Routine HQ check-in'}</h3><p>${r.completes.length?`Finish or confirm ${r.completes.length} research during this visit. `:''}${r.collected?`Collect ${money(r.collected)}. `:''}${plannedDelivery(r)?(r.delivery?.recovery?'Optional sale · ':'Send ')+plannedDeliveryText(r,money)+'. ':''}</p>${r.researchSteps?.length?`<details class="forecast-steps"><summary>Research order &amp; follow-ups · ${r.visitMinutes} minute visit</summary><ol>${r.researchSteps.map(step=>`<li><strong>${esc(tasks.find(t=>t.id===step.id).name)}</strong><span>${plannedStartText(step,r.time)}</span></li>`).join('')}</ol></details>`:''}${r.scheduleWarnings?.length?'<p class="hint">'+r.scheduleWarnings.map(esc).join(' ')+'</p>':''}${r.delivery?.replenishment||r.delivery?.recovery?'<p class="hint">'+replenishmentText(r.delivery)+'</p>':''}<p>Operations CM / PM / Fuel / E: <b>${r.assign.join(' / ')}</b></p>${r.productionBuffer?.extra?'<p class="hint">'+productionBufferText(r.productionBuffer)+'</p>':''}<span class="tag">Projected after actions: ${money(r.after.cash)} · ${resourceText(r.after.res)}</span>${i===0?`<div class="session-finish-inline"><button type="button" class="small-button" data-finish-session="${nxt}">Mark session finished</button></div>`:''}</div></article>`).join('')+(f.rows.length>8&&!full?`<p class="hint">Showing 8 of ${f.rows.length} forecast visits. Use “Show full forecast” for the entire plan.</p>`:'');
 if(!f.finished&&plan.action!=='complete')$('#timeline').insertAdjacentHTML('beforeend','<p class="notice">'+esc(title)+' '+esc(caption)+'</p>');
 if(plan.action==='complete')$('#timeline').innerHTML=`<article class="session-row current-session-row"><div class="session-date"><strong>${date(nxt,true)}</strong><small>Current session</small><span class="visit-countdown" data-current-session data-visit-time="${nxt}"></span></div><div class="session-content"><h3>Goal reached — finish your HQ check-in</h3><p>Confirm this session after recording what you did.</p><button type="button" class="small-button" data-finish-session="${nxt}">Mark session finished</button></div></article>`;
 $('#show-all').textContent=full?'Show next 8 visits':'Show full forecast';
 if(plan.action==='setup'){
  $('#hero-detail').textContent='Start with your real HQ balances, staff and completed research. Then choose your first visit.';
  $('#checklist').innerHTML='<li><strong>Set up your HQ</strong><p>Follow the five steps in the setup guide. Nothing is prefilled as researched.</p><a href="#guide" class="button secondary">Open setup guide</a></li>';
  $('#timeline').innerHTML='<p class="notice">Finish the setup guide to generate your first session plan.</p>';
 }else if(!view.current&&plan.action!=='complete'){
  checklist.innerHTML='<li>'+esc(title)+'</li>';
 }
 updateVisitCountdowns();
 dailyUI?.sync(plan,view);
}
function deliveryCard(ship,now){const minutes=Math.max(0,Math.ceil((ship.end-now)/60000));return `<div class="shipment" data-delivery-id="${ship.id}"><div class="delivery-heading"><strong>${resourceMarkup(KEYS.map((_,i)=>i===ship.resource?ship.quantity:0))}</strong><span class="badge ${ship.end<=now?'':'active'}">${ship.end<=now?'READY TO COLLECT':'IN TRANSIT'}</span></div><p class="hint">${ship.staffIds.length} delivery staff assigned</p><p class="delivery-payout">Payout: <b>${money(ship.value)}</b></p><p class="muted" data-timer-end="${ship.end}" data-timer-kind="delivery">${ship.end<=now?'Arrived '+date(ship.end,true):`Due ${date(ship.end,true)} · ${Math.floor(minutes/60)}h ${String(minutes%60).padStart(2,'0')}m remaining`}</p><button type="button" data-collect class="small-button" ${ship.end>now?'disabled':''}>Record payment collected</button><button type="button" data-edit-delivery-time class="small-button" aria-expanded="false">Edit remaining time</button><fieldset class="delivery-timer-editor" hidden><legend>Time remaining from now</legend><div class="timer-fields"><label>Hours<input type="number" data-timer-hours min="0" max="8760" step="1" required value="${Math.floor(minutes/60)}"></label><label>Minutes<input type="number" data-timer-minutes min="0" max="59" step="1" required value="${minutes%60}"></label></div><div class="cash-actions"><button type="button" data-save-delivery-time class="small-button">Save time</button><button type="button" data-cancel-delivery-time class="small-button">Cancel</button></div><p class="hint">Set 0 hours and 0 minutes if it has arrived, then record payment collected.</p></fieldset></div>`;}
function researchTimerMarkup(t,now=Date.now(),heading=true){
 const end=state.status[t.id].end,mins=Math.max(0,Math.ceil((end-now)/60000));
 return `<div class="active-item research-running-item" data-research-id="${t.id}">${heading?`<strong>${esc(t.name)}</strong>`:''}<span data-timer-end="${end}" data-timer-kind="research">${researchCountdown(end,now)}${end>now?' · Due '+date(end,true):''}</span><br><button type="button" class="small-button" data-complete="${t.id}">Confirm completed</button><button type="button" class="small-button" data-edit-research-time aria-expanded="false">Edit remaining time</button><fieldset class="research-timer-editor" hidden><legend>Time remaining from now</legend><div class="timer-fields"><label>Hours<input type="number" data-research-hours min="0" max="8760" step="1" required value="${Math.floor(mins/60)}"></label><label>Minutes<input type="number" data-research-minutes min="0" max="59" step="1" required value="${mins%60}"></label></div><div class="cash-actions"><button type="button" data-save-research-time class="small-button">Save time</button><button type="button" data-cancel-research-time class="small-button">Cancel</button></div><p class="hint">Set both to 0 if finished, then confirm completed. Elapsed timers free power automatically. Confirm completion to unlock prerequisites.</p></fieldset></div>`;
}
function renderResearchPicker(){
 const tasks=tasksFor(state,DATA),q=$('#research-start-search').value.toLowerCase().trim(),selected=$('#research-start-item').value;
 const options=tasks.filter(t=>state.status[t.id].state==='todo'&&t.name.toLowerCase().includes(q));
 $('#research-start-item').innerHTML='<option value="">'+(options.length?'Choose an unstarted research item':'No matching unstarted research')+'</option>'+options.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('');
 $('#research-start-item').value=options.some(t=>String(t.id)===selected)?selected:'';
 renderResearchStartDetails();
}
function renderResearchStartDetails(){
 const value=$('#research-start-item').value,t=tasksFor(state,DATA).find(t=>String(t.id)===value);
 if(!t){$('#research-start-details').innerHTML='<p class="hint">Try another search or update the research board status.</p>';$('#record-research-start').disabled=true;return;}
 const why=blocked(t,state,tasksFor(state,DATA),Date.now(),$('#research-paid').checked);
 $('#research-start-details').innerHTML=`<p class="research-start-cost">${money(t.cost)} · ${t.power} power · ${researchDuration(t)}</p><p class="hint">${resourceText(t.res)}</p><p class="hint">${why.length?esc(why.join(' · ')):'Ready to record with your current settings.'}</p>`;
 $('#record-research-start').disabled=why.length>0;
}
function researchDuration(t){return durationLabel(t.hours);}
function renderResearch(tasks,revealId=null){
 const layout=researchView.layout, used=researchPowerUsed(state,tasks);
 const signature=JSON.stringify([layout,used,filter,revealId,$('#research-sort').value,$('#search').value,$('#research-source').value]);
 if(cachedBoard?.state===state&&cachedBoard.signature===signature)return;
 const list=$('#research-list');
 const focused=document.activeElement?.closest('[data-research-card]');
 const focusKey=focused?.dataset.researchCard;
 const control=focused&&[...focused.querySelectorAll('button,summary,input,select')].indexOf(document.activeElement);
 const reuse=cachedBoard?.state===state&&cachedBoard.layout===layout&&cachedBoard.used===used;
 const nodes=reuse?cachedBoard.nodes:new Map();
 cachedBoard={state,layout,used,signature,nodes};
 const timerDrafts=captureTimers();
 const query=$('#search').value.trim().toLowerCase(),category=$('#research-source').value;
 const visible=orderResearch(visibleResearch(tasks,state,{filter,branch:category,search:query}),$('#research-sort').value);
 const reveal=revealId!=null&&!visible.some(t=>t.id===revealId)?tasks.find(t=>t.id===revealId):null;
 if(reveal)visible.unshift(reveal);
 const expanded=previousResearchLayout==='compact'&&researchView.layout==='compact'?new Set([...document.querySelectorAll('.research-extra[open]')].map(el=>el.closest('[data-research-card]').dataset.researchCard)):new Set();previousResearchLayout=researchView.layout;
 const template=document.createElement('template');
 const cards=visible.map(t=>{
 if(nodes.has(t.id))return nodes.get(t.id);
 const st=state.status[t.id].state,why=blocked(t,state,tasks),completed=t.deps.filter(id=>state.status[id]?.state==='done').length;
 template.innerHTML=`<article class="research-card ${st}" data-research-card="${t.id}"><div class="card-top"><label class="pick"><input type="checkbox" data-pick="${t.id}" aria-label="Include ${esc(t.name)} in cost review"> <span>${esc(t.category)}</span></label><span class="power-label">${t.power} RP</span><span class="badge ${st}">${st==='todo'&&!why.length?'Ready':{todo:'Not started',active:'In progress',done:'Completed'}[st]}</span></div><h3>${esc(t.name)}</h3><span class="cost">${money(t.cost)}</span><div class="research-res">${resourceMarkup(t.res)}</div><p class="hint duration">Time · ${researchDuration(t)}</p>${t.parent?`<p class="hint">Ammunition for ${esc(t.parent)}</p>`:''}<details class="research-extra" ${researchView.layout==='cards'||expanded.has(String(t.id))?'open':''}><summary>Details${t.deps.length?' · '+completed+'/'+t.deps.length+' prerequisites':''}</summary><div class="card-actions">${st==='active'?researchTimerMarkup(t,Date.now(),false):''}${st==='todo'?`<button class="small-button" data-start="${t.id}" ${why.length?'disabled':''}>Record research started</button><p class="hint" data-research-blocker="${t.id}">${why.length?esc(why.join(' · ')):'Ready with your recorded stock'}</p>`:''}${t.deps.length?`<details class="catalog-prerequisites"><summary>${completed} / ${t.deps.length} prerequisites complete</summary><ul>${t.deps.map(id=>`<li class="${state.status[id]?.state==='done'?'requirement-done':''}"><span aria-hidden="true">${state.status[id]?.state==='done'?'✓':'○'}</span> <button type="button" class="prereq-link" data-inspect="${id}">${esc(tasks.find(x=>x.id===id).name)}</button></li>`).join('')}</ul></details>`:''}<details class="advanced-control"><summary>Adjust recorded status</summary><label>Research status<select data-status="${t.id}"><option value="todo" ${st==='todo'?'selected':''}>Not started</option><option value="active" ${st==='active'?'selected':''}>In progress (timer from now)</option><option value="done" ${st==='done'?'selected':''}>Completed</option></select></label><p class="hint">Status correction only; stock and cash do not change. Use “Record research started” to deduct costs.</p></details></div></details></article>`;
 const node=template.content.firstElementChild;
 nodes.set(t.id,node);
 return node;
 });
 if(cards.length)list.replaceChildren(...cards);
 else list.innerHTML='<div class="panel research-empty"><h3>No matching research</h3><p>Try another filter, or update your recorded stock and prerequisites.</p><button type="button" class="ghost" data-clear-research>Clear filters</button> <a href="#stock">Update balances</a></div>';
 $('#temporary-research')?.remove();
 if(reveal){
  const note=document.createElement('p');note.id='temporary-research';note.className='notice';
  note.textContent=reveal.name+' is shown outside your filters. ';
  const close=document.createElement('button');close.type='button';close.className='small-button';close.textContent='Return to results';
  close.onclick=()=>{renderResearch(tasksFor(state,DATA));$('#open-filters').focus();};
  note.append(close);list.before(note);
 }
 document.querySelectorAll('[data-filter]').forEach(button=>{button.classList.toggle('selected',button.dataset.filter===filter);button.setAttribute('aria-pressed',String(button.dataset.filter===filter));});
 costReview.sync();
 if(focusKey){
   const replacement=nodes.get(Number(focusKey));
   const controlNode=replacement?.querySelectorAll('button,summary,input,select')[control];
   if(controlNode?.isConnected&&controlNode.getClientRects().length&&!controlNode.disabled)controlNode.focus({preventScroll:true});
   else if(replacement?.isConnected){replacement.tabIndex=-1;replacement.focus({preventScroll:true})}
   else $('#open-search').focus();
 }
 syncBoardTools({filter,visible:visible.length-Number(!!reveal),total:tasks.length});restoreTimers(timerDrafts);
}
const workspace=createSessionWorkspace({getState:()=>state,commit,data:DATA,date,money,getForecast:currentForecast});
const setupResearch=createSetupResearch({getState:()=>state,commit,data:DATA});
$('#inventory').onsubmit=e=>{e.preventDefault();act(()=>({...clone(state),cash:input('stock-0'),res:[1,2,3,4].map(i=>input('stock-'+i)),snapshot:Date.now()}),'Current stock recorded. Your plan has been rebuilt.',{form:e.currentTarget.id});};
$('#settings').onsubmit=e=>{e.preventDefault();act(()=>{const n=clone(state);for(const k of ['power','reserve','uptime','capacity','interval','visitMinutes'])n[k]=input(k);n.timezone=$('#timezone').value.trim();if(!validTimezone(n.timezone))throw Error('Choose a valid timezone.');n.anchor=$('#anchor').value;const schedule=scheduleChange(state,n);n.anchor=schedule.anchor;n.session.scheduled=schedule.scheduled;n.productionBuffer=$('#productionBuffer').value;n.autoCapacity=$('#auto-capacity').checked;return n;},'Planning settings updated.',{form:e.currentTarget.id});};$('#auto-capacity').onchange=()=>$('#capacity').disabled=$('#auto-capacity').checked;
$('#staff-form').onsubmit=e=>{e.preventDefault();act(()=>{const n=clone(state);$$('[data-area]').forEach(x=>n.staff[x.dataset.area][x.dataset.rank]=Number(x.value));$$('[data-unavailable]').forEach(x=>n.unavailable[x.dataset.unavailable]=Number(x.value));n.raid=$('#raid').value===''?null:input('raid');n.win=$('#win').value===''?null:input('win');let available=count(n,'Operations');n.assign=n.assign.map(x=>{const z=Math.min(x,available);available-=z;return z;});return n;},'Staffing saved. Check current power and raid readings after losses.',{form:e.currentTarget.id});};
$('#allocation').onsubmit=e=>{e.preventDefault();act(()=>({...clone(state),assign:KEYS.map((_,i)=>input('assign-'+i))}),'Operations assignments saved.',{form:e.currentTarget.id});};
$('#sale').onsubmit=e=>{e.preventDefault();act(()=>applySessionAction(state,{type:'dispatch',resource:Number($('#sale-resource').value),quantity:input('sale-qty'),alreadyReflected:$('#sale-reflected').checked,token:dispatchToken},DATA),'Delivery recorded. Choose Record another delivery to send more.',{form:e.currentTarget.id});};
const anotherDelivery=document.createElement('button');anotherDelivery.type='button';anotherDelivery.className='ghost';anotherDelivery.textContent='Record another delivery';$('#sale button[type=submit]').after(anotherDelivery);anotherDelivery.onclick=()=>{dispatchToken=crypto.randomUUID();$('#sale button[type=submit]').disabled=false;$('#sale-qty').focus();};
$('#goal').onchange=()=>{
 const goal=$('#goal').value;
 $('#goal').value=state.goal;
 if(goal==='resource'){pileEditor.open();return;}
 act(()=>switchGoal(state,goal));
};
$('#target').onchange=()=>act(()=>({...clone(state),target:input('target')}));
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||e.detail>1)return;
if(b.hasAttribute('data-clear-research'))clearResearchFilters();
if(b.id==='extra-checkin')openFinishReview(nextVisit(state),b,null,true);
if(b.hasAttribute('data-finish-session'))openFinishReview(Number(b.dataset.finishSession),b);
if(b.dataset.restoreHistory){const entry=state.history.find(x=>x.id===b.dataset.restoreHistory);if(entry)act(()=>restoreHistory(state,entry.id),'Restored the state before: '+entry.label);}
if(b.hasAttribute('data-edit-research-time')){const panel=b.closest('.research-running-item');panel.querySelector('.research-timer-editor').hidden=false;b.setAttribute('aria-expanded','true');panel.querySelector('[data-research-hours]').focus();}
if(b.hasAttribute('data-cancel-research-time')){const panel=b.closest('.research-running-item');panel.querySelector('.research-timer-editor').hidden=true;panel.querySelector('[data-edit-research-time]').setAttribute('aria-expanded','false');panel.querySelector('[data-edit-research-time]').focus();}
if(b.hasAttribute('data-save-research-time')){const panel=b.closest('.research-running-item'),id=Number(panel.dataset.researchId),hours=panel.querySelector('[data-research-hours]'),minutes=panel.querySelector('[data-research-minutes]');if(!hours.reportValidity()||!minutes.reportValidity())return;const submittedTime=[hours.value,minutes.value];act(()=>{if(state.status[id]?.state!=='active')throw Error('This research is no longer active.');const n=clone(state);n.status[id].end=Date.now()+(Number(hours.value)*60+Number(minutes.value))*60000;return n;},'Research time updated. Your plan has been rebuilt.',{afterSave:()=>{if(hours.value===submittedTime[0]&&minutes.value===submittedTime[1])panel.querySelector('fieldset').hidden=true;}});}
if(b.hasAttribute('data-edit-delivery-time')){const panel=b.closest('.shipment');panel.querySelector('.delivery-timer-editor').hidden=false;b.setAttribute('aria-expanded','true');panel.querySelector('[data-timer-hours]').focus();}
if(b.hasAttribute('data-cancel-delivery-time')){const panel=b.closest('.shipment');panel.querySelector('.delivery-timer-editor').hidden=true;panel.querySelector('[data-edit-delivery-time]').setAttribute('aria-expanded','false');panel.querySelector('[data-edit-delivery-time]').focus();}
if(b.hasAttribute('data-save-delivery-time')){const panel=b.closest('.shipment'),hours=panel.querySelector('[data-timer-hours]'),minutes=panel.querySelector('[data-timer-minutes]');if(!hours.reportValidity()||!minutes.reportValidity())return;const submittedTime=[hours.value,minutes.value];act(()=>{const n=clone(state),ship=n.ships.find(x=>x.id===panel.dataset.deliveryId);if(!ship)throw Error('No active delivery to edit.');ship.end=Date.now()+(Number(hours.value)*60+Number(minutes.value))*60000;return n;},'Delivery time updated. Your plan has been rebuilt.',{afterSave:()=>{if(hours.value===submittedTime[0]&&minutes.value===submittedTime[1])panel.querySelector('fieldset').hidden=true;}});}
if(b.id==='edit-cash'){$('#cash-editor').hidden=false;b.setAttribute('aria-expanded','true');$('#current-cash').focus();$('#current-cash').select();}if(b.id==='cancel-cash'){dirtyForms.delete('cash-editor');balanceEdits.delete('current-cash');$('#cash-editor').hidden=true;$('#edit-cash').setAttribute('aria-expanded','false');$('#edit-cash').focus();}if(b.dataset.start!==undefined)act(()=>start(state,Number(b.dataset.start),tasksFor(state,DATA)),'Research started and its cost deducted once.');if(b.dataset.complete!==undefined)act(()=>{const n=clone(state);n.status[b.dataset.complete]={state:'done'};return n;},'Research completion recorded.');if(b.hasAttribute('data-collect'))act(()=>collect(state,Date.now(),b.closest('.shipment').dataset.deliveryId),'Delivery payment added. Staff are available again.');if(b.dataset.filter){filter=b.dataset.filter;researchView={...researchView,filter};plannerUI.saveResearch({filter});renderResearch(tasksFor(state,DATA));dailyUI?.syncMode();}});
document.addEventListener('change',e=>{if(e.target.dataset.catalogIndex!==undefined){const index=Number(e.target.dataset.catalogIndex);act(()=>{const n=clone(state);n.legacy[index]=e.target.checked;return n;},'Research completion updated. Balances kept as recorded.');}if(e.target.dataset.status!==undefined){const id=Number(e.target.dataset.status);act(()=>{const n=clone(state),t=tasksFor(state,DATA).find(t=>t.id===id);n.status[id]={state:e.target.value,...(e.target.value==='active'?{end:Date.now()+t.hours*3600000}:{})};return n;},'Status corrected. Balances were kept as recorded.');}if(e.target.dataset.legacy!==undefined)act(()=>{const n=clone(state);n.legacy[e.target.dataset.legacy]=e.target.checked;return n;});});
$('#research-start-search').oninput=renderResearchPicker;$('#research-start-item').onchange=renderResearchStartDetails;$('#research-paid').onchange=renderResearchStartDetails;
$('#start-research').onsubmit=e=>{e.preventDefault();const paid=$('#research-paid').checked;act(()=>{const value=$('#research-start-item').value;if(value==='')throw Error('Choose a research item first.');return start(state,Number(value),tasksFor(state,DATA),Date.now(),paid);},paid?'Research started. Recorded balances kept as entered.':'Research started. Its cost was deducted once.',{form:e.currentTarget.id});};
$('#search').oninput=()=>{researchView.search=$('#search').value;plannerUI.saveResearch({search:researchView.search});renderResearch(tasksFor(state,DATA));};$('#research-source').onchange=()=>{researchView.branch=$('#research-source').value;plannerUI.saveResearch({branch:researchView.branch});renderResearch(tasksFor(state,DATA));};$('#show-all').onclick=()=>{full=!full;render();};
$('#research-layout').onchange=()=>{researchView.layout=$('#research-layout').value;plannerUI.saveResearch({layout:researchView.layout});renderResearch(tasksFor(state,DATA));};
function inspectResearch(id){
 const task=DATA.tasks.find(t=>t.id===id);
 if(!task)return;
 if(!document.querySelector('[data-research-card="'+id+'"]'))clearResearchFilters();
 const card=document.querySelector('[data-research-card="'+id+'"]');
 if(!card)return;
 card.querySelector('details').open=true;
 card.tabIndex=-1;
 card.focus({preventScroll:true});
 card.scrollIntoView({block:'center',behavior:'instant'});
}
$('#research-list').addEventListener('click',e=>{
 const button=e.target.closest('[data-inspect]');
 if(button)inspectResearch(Number(button.dataset.inspect));
});
$('#research-sort').onchange=()=>renderResearch(tasksFor(state,DATA));
function clearResearchFilters(keepQuery=false){
 const search=keepQuery?$('#search').value:'';
 $('#research-sort').value='default';
 filter='all';
 researchView={...researchView,filter,branch:'all',search};
 $('#search').value=search;
 $('#research-source').value='all';
 plannerUI.saveResearch({filter,branch:'all',search});
 renderResearch(tasksFor(state,DATA));
}
$('#clear-research-filters').onclick=()=>clearResearchFilters(true);
$('#undo').onclick=()=>{const entry=state.history?.at(-1);if(entry)act(()=>restoreHistory(state,entry.id),'Restored the state before: '+entry.label);};
$('#export').onclick=()=>{
 try{
  const a=document.createElement('a'),url=URL.createObjectURL(exportBackup(state));
  a.href=url;a.download='brm5-hq-backup-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(error){toast(error.message,true);}
};
$('#theme').value=window.HQTheme.get();
$('#import').onchange=async e=>{
 const file=e.target.files[0],previous=state;
 if(!file)return;
 try{
  const next=await readBackup(file);
  if(state!==previous)throw Error('Your HQ changed while reading the file. Review it before importing again.');
  await commit(next,'Backup restored.');
 }catch(error){toast(error.message,true);}
 finally{e.target.value='';}
};
// Recompute the date and elapsed timers each minute without overwriting unsaved form inputs.
dailyUI=createDailyUI({getState:()=>state,data:DATA,getForecastView:()=>forecastController.view(),date,money,onCheckIn:(section,trigger)=>openFinishReview(nextVisit(state),trigger,section),onAdvanced:()=>plannerUI.open(0)});
plannerUI=createPlannerUI({getState:()=>state,persistence,commit,adopt:next=>{costReview.clear();state=next;deferredState=null;$('#remote-update').hidden=true;setupResearch.reset();render();},notify:toast,hasDrafts,clearDrafts:id=>{if(id)dirtyForms.delete(id);else dirtyForms.clear();},onPreferences:value=>{researchView={...value};filter=value.filter;$('#search').value=value.search;$('#research-source').value=value.branch;$('#research-layout').value=value.layout;renderResearch(tasksFor(state,DATA));dailyUI?.syncMode();}});
setInterval(()=>{if(!document.hidden)updateTimers();},1000);
setInterval(()=>{if(!editing()&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))render();else updateTimers();},60000);
$('#persistent-error button').onclick=()=>$('#persistent-error').hidden=true;
function reviewLatest(keepBalances=false){
 if(!deferredState||commitPending)return;
 try{
  const raw=persistence.readRaw(),next=raw?validate(JSON.parse(raw)):deferredState;
  const balances=keepBalances?captureDrafts().filter(d=>['inventory','cash-editor'].includes(d.id))
   .map(d=>({...d,fields:d.fields.filter(field=>balanceEdits.has(field.id))})).filter(d=>d.fields.length):[];
  if(!persistence.user&&raw)persistence.receiveStorage();
  dirtyForms.clear();balanceEdits.clear();
  $$('fieldset.research-timer-editor,fieldset.delivery-timer-editor').forEach(el=>el.hidden=true);
  plannerUI.existingAccount(next);state=next;setupResearch.reset();deferredState=null;$('#remote-update').hidden=true;render();
  if(balances.length){
   restoreDrafts(balances);
   for(const draft of balances){dirtyForms.add(draft.id);for(const field of draft.fields)balanceEdits.add(field.id);}
   if(balances.some(d=>d.id==='cash-editor'))$('#edit-cash').setAttribute('aria-expanded','true');
   syncFeedback();
  }
 }catch(error){toast(error.message,true);}
}
const keepBalances=document.createElement('button');
keepBalances.type='button';keepBalances.className='secondary';keepBalances.textContent='Review and keep balance edits';
$('#discard-review-edits').before(keepBalances);
keepBalances.onclick=()=>{$('#review-edits-dialog').close();reviewLatest(true);};
$('#review-remote').onclick=()=>{
 if(hasDrafts()){
  keepBalances.hidden=!balanceEdits.size||[...dirtyForms].some(id=>!['inventory','cash-editor'].includes(id))||
   Boolean(document.querySelector('fieldset.research-timer-editor:not([hidden]),fieldset.delivery-timer-editor:not([hidden])'))||
   Boolean(pileEditor.active||workspace?.hasDrafts||setupResearch?.hasDrafts||plannerUI?.dirty);
  $('#review-edits-dialog').showModal();$('#cancel-review-edits').focus();return;
 }
 reviewLatest();
};
$('#cancel-review-edits').onclick=()=>$('#review-edits-dialog').close();$('#discard-review-edits').onclick=()=>{$('#review-edits-dialog').close();reviewLatest();};
render();


document.addEventListener('submit',e=>{if(e.target.id!=='cash-editor')return;e.preventDefault();act(()=>({...clone(state),cash:input('current-cash')}),'Cash balance updated. Your plan has been rebuilt.',{form:e.target.id});});

window.addEventListener('storage',e=>{if(e.key===persistence.key&&e.newValue){try{receiveIncoming(persistence.receiveStorage(),{reason:'remote'});}catch{storageOk=false;}syncFeedback();}});

document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateTimers();});

// Keep guide preferences separate from HQ progress and backups.
const guide=$('#setup-guide');let guidePreference=null;
try{guidePreference=localStorage.getItem(GUIDE_KEY);}catch{}
guide.open=guideInitiallyOpen(state.setupComplete,guidePreference,location.hash);
if(!guide.open)rememberGuideState(false);
guide.addEventListener('toggle',()=>rememberGuideState(guide.open));
$('#guide-close').onclick=()=>{closeGuideForUpdate(guide);guide.querySelector('summary').focus();};
document.querySelector('nav a[href="#guide"]').addEventListener('click',()=>{guide.open=true;});

$('#guide-export').onclick=()=>$('#export').click();
$('#guide-import').onclick=()=>$('#import').click();

const setupRequirements = 'Save your research power, storage and first visit in Planning settings before finishing setup.';
$('#finish-setup').onclick = async () => {
 const result = await act(() => {
  const n = clone(state);
  if (n.power <= 0 || metrics(n, DATA.wiki).capacity <= 0 || nextVisit(n) === null) throw Error(setupRequirements);
  n.setupComplete = true;
  return n;
 }, 'Setup complete. Your first session is ready.');
 if (result) {
  if ($('#persistent-error span').textContent === setupRequirements) $('#persistent-error').hidden = true;
  guide.open = false;
  location.hash = '#today';
 }
};
document.querySelector('#startup').remove();
installNavigation(trigger=>plannerUI.open(4,trigger));
accountUI=createAccountUI({persistence,getState:()=>state,toast});accountUI.render();
updateNotice=installUpdateNotice({
 version:__HQ_APP_VERSION__,current:__HQ_RELEASE_ID__,onSettings:group=>plannerUI.open(group),
 blocked:()=>!storageOk||editing()||persistence.locked||persistence.pending||deferredState||persistence.detail||
  ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)
});
// The form listeners can run later in the same dispatch, including on mobile.
let pendingFeedback;
function scheduleFeedback(){
 if(pendingFeedback)return;
 pendingFeedback=setTimeout(()=>{pendingFeedback=null;syncFeedback();},0);
}
for(const event of ['input','change','submit','click','close','focusout']){
 document.addEventListener(event,scheduleFeedback,true);
}
syncFeedback();
persistence.init().then(()=>{sessionSettled=true;syncFeedback();}).catch(error=>{
  updateNotice=null;sessionSettled=true;syncFeedback();toast(error.message,true);
});
window.addEventListener('online',()=>persistence.refresh());
window.addEventListener('focus',()=>persistence.refresh());
setInterval(()=>{if(!document.hidden)persistence.refresh();},30000);
window.addEventListener('beforeunload',event=>{if(!releaseReloadApproved&&(persistence.pending||hasDrafts()||plannerUI?.dirty)){event.preventDefault();event.returnValue='';}});
releaseUpdates=installReleaseUpdates({current:__HQ_RELEASE_ID__,enabled:import.meta.env.PROD,reload:()=>{closeGuideForUpdate(guide);releaseReloadApproved=true;location.reload();},getSafety:()=>({dirty:hasDrafts()||Boolean(plannerUI?.dirty),editing:editing(),pending:persistence.pending,locked:persistence.locked,conflict:Boolean(persistence.choice),saveError:Boolean(persistence.detail),storageError:!storageOk,deferred:Boolean(deferredState)})});
