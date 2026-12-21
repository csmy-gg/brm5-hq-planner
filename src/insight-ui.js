import {describeIssue,forecastText,objectiveText,links} from './insight-copy.js';
import {icon} from './symbols.js';

const $=selector=>document.querySelector(selector);
export function createInsightUI({date,esc,navigate}){
 const host=$('#today .hero'),goal=host.querySelector('.hero-goal');
 goal.insertAdjacentHTML('beforeend','<button type="button" class="insight-link" id="forecast-toggle" aria-expanded="false" aria-controls="forecast-breakdown" hidden></button>');
 host.insertAdjacentHTML('beforeend','<section id="forecast-breakdown" hidden aria-label="Forecast explanation"></section><section id="next-objective" aria-label="Next objective" hidden tabindex="-1"></section>');
 const toggle=$('#forecast-toggle'),breakdown=$('#forecast-breakdown'),objective=$('#next-objective');
 const caption=$('#estimate-caption'),eta=$('#eta');
 let currentTask=null,context=null,lastBody='',lastDetails='',lastSummary='',restoreLink=null;
 const link=(target,text=links[target])=>target?'<button class="insight-link" type="button" data-insight-link="'+target+'">'+esc(text)+icon('arrow')+'</button>':'';
 function disclosure(open){
  breakdown.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
 }
 toggle.onclick=()=>disclosure(breakdown.hidden);
 host.addEventListener('click',event=>{
  const button=event.target.closest('[data-insight-link]');
  if(button)navigate(button.dataset.insightLink,currentTask,button);
 });
 function render(s,plan,identity,finishedCatalogue){
  const next=JSON.stringify([identity,s.goal,s.goalResource,s.target,s.stockpile]);
  if(context!==next){disclosure(false);context=next;restoreLink=null;}
  currentTask=plan.task?.id;
  const {title,caption:subtitle,details}=forecastText(plan,s,date);
  eta.hidden=finishedCatalogue;
  eta.textContent=title;
  caption.textContent=finishedCatalogue?'You can still manage deliveries or choose a cash or stockpile goal.':subtitle;
  caption.hidden=!caption.textContent;
  const expandable=Boolean(details.length),loading=plan.action==='pending';
  if(!expandable&&!loading)disclosure(false);
  toggle.hidden=!(expandable||loading);
  toggle.textContent=loading?'Forecast details':plan.forecast.kind==='estimate'?'How this date is calculated':'Why there’s no date';
  // Keep the space occupied by open content during a refresh, without
  // retaining the previous recommendation or an out-of-date shortcut.
  for(const section of [breakdown,objective]){
   if(loading&&!section.hidden&&section.getAttribute('aria-busy')!=='true')section.style.minHeight=section.offsetHeight+'px';
   if(!loading)section.style.removeProperty('min-height');
   section.setAttribute('aria-busy',String(loading));
  }
  const lines=details.map(([title,text])=>'<div><dt>'+esc(title)+'</dt><dd>'+esc(text)+'</dd></div>');
  const extra=plan.issues.slice(3).filter(i=>i!==plan.forecast.cause).map(i=>describeIssue(i,date));
  for(const x of extra)lines.push('<div><dt>'+esc(x.title)+'</dt><dd>'+esc(x.text)+'</dd></div>');
  const detailMarkup=expandable?'<dl>'+lines.join('')+'</dl>'+link('plan','View session plan'):
    plan.action==='pending'?'<p>Updating forecast details…</p>':'';
  if(lastDetails!==detailMarkup){
   if(breakdown.contains(document.activeElement))(toggle.hidden?$('#goal'):toggle).focus({preventScroll:true});
   breakdown.innerHTML=detailMarkup;lastDetails=detailMarkup;
  }
  let body='',summary=title;
  if(loading){
   body='<div class="objective-copy"><h3>'+icon('plan')+'Next objective</h3><p>Checking requirements…</p></div>';
  }else if(plan.action==='error'){
   body='<div class="objective-action">'+link('retry')+'</div>';
  }else if(!['complete','setup'].includes(plan.action)){
   const main=objectiveText(plan,s,date),issues=plan.primary.map(i=>({...describeIssue(i,date),kind:i.kind}));
   const glyph=plan.task?'research':s.goal==='cash'?'cash':s.goal==='resource'?'stock':'plan';
   const destinations=new Set([main.link]);
   const rows=issues.map(issue=>{
    const jump=!destinations.has(issue.link)?link(issue.link):'';
    destinations.add(issue.link);
    return '<li data-constraint="'+issue.kind+'"><div><strong>'+esc(issue.title)+'</strong><span class="issue-when">'+esc(issue.urgency)+'</span></div><p>'+esc(issue.text)+'</p>'+jump+'</li>';
   });
   body='<div class="objective-main"><div class="objective-copy"><h3>'+icon(glyph)+'Next objective <span>'+esc(main.label)+'</span></h3>'+
    '<strong class="objective-title">'+esc(main.title)+'</strong><p>'+esc(main.text)+'</p></div>'+link(main.link)+'</div>'+
    (rows.length?'<ul class="constraint-list" aria-label="Current constraints">'+rows.join('')+'</ul>':'');
   summary='Next objective. '+main.title+'. '+main.label+'. '+title;
  }
  if(objective.contains(document.activeElement)){
   restoreLink=document.activeElement.dataset.insightLink??restoreLink;
  }else restoreLink=null;
  objective.dataset.action=plan.action;
  objective.hidden=!body;
  if(body!==lastBody){
   objective.innerHTML=body;
   lastBody=body;
   if(restoreLink){
    const target=objective.querySelector('[data-insight-link="'+restoreLink+'"]')??(body?objective:$('#goal'));
    target.focus({preventScroll:true});
    if(!loading)restoreLink=null;
   }
  }
  // Announce a settled decision once, without the ticking countdown.
  if(loading)summary='';
  if(summary!==lastSummary){
   $('#forecast-status').textContent=summary;
   lastSummary=summary;
  }
  return {title,caption:subtitle};
 }
 return {render};
}
