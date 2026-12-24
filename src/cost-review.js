import {reviewCosts} from './research-review.js';
import {resourceMarkup} from './resource-ui.js';
const $=s=>document.querySelector(s);
export function createCostReview({getState, getTasks, money, esc, inspect}) {
  const selected=new Set();
  const dialog=$('#cost-review');
  const review=$('#review-costs');
  const body=$('#cost-body');
  function sync(){
    const n=selected.size;
    review.textContent=n?`Review costs (${n})`:'Review costs';
    $('#clear-picks').hidden=n===0;
    for(const box of document.querySelectorAll('input[data-pick]'))if(box instanceof HTMLInputElement)box.checked=selected.has(Number(box.dataset.pick));
    if(dialog.open)render();
  }
  function clear(){selected.clear();sync()}
  function render(){
    const s=getState(),tasks=getTasks();
    if(!selected.size){
      body.innerHTML='<p>Select research on the board to compare costs. Shared prerequisites count once. Your selection stays in this tab until you clear it or reload.</p><button class="primary" data-browse>Browse research</button>';
      return;
    }
    const {required,pending,cash,resources,shortCash,shortResources,shared}=reviewCosts(tasks,s,selected);
    const badges={todo:'Not started',active:'In progress',done:'Completed'};
    body.innerHTML=`<p>${selected.size} selected · ${required.length} including prerequisites · ${shared.length} shared</p>
      <dl class="cost-grid"><div><dt>Remaining purchases</dt><dd>${money(cash)}</dd><dd>${resourceMarkup(resources)}</dd></div>
      <div><dt>Still needed after stock</dt><dd>${money(shortCash)}</dd><dd>${resourceMarkup(shortResources)}</dd></div></dl>
      <p class="hint">Only unstarted items cost more. Shared prerequisites count once. Your ${money(s.reserve)} reserve stays protected. This review does not change your HQ.</p>
      <h3>${pending.length} purchases remaining</h3>
      <ul class="review-list">${required.map(t=>`<li><div><strong>${esc(t.name)}</strong>
        <span>${selected.has(t.id)?'Selected':'Prerequisite'}${shared.includes(t)?' · Shared':''} · ${badges[s.status[t.id].state]}</span></div>
        <b>${s.status[t.id].state==='todo'?money(t.cost):'—'}</b>
        <button class="ghost" type="button" data-inspect="${t.id}" aria-label="View ${esc(t.name)}">View</button></li>`).join('')}</ul>`;
  }
  review.onclick=()=>{render();dialog.showModal();dialog.scrollTop=0};
  $('#clear-picks').onclick=()=>{clear();review.focus()};
  $('#cost-close').onclick=()=>dialog.close();
  body.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    dialog.close();
    if(button.hasAttribute('data-browse')){$('#board-toolbar').scrollIntoView({block:'start'});$('#open-search').focus({preventScroll:true})}
    else inspect(Number(button.dataset.inspect));
  };
  $('#research-list').addEventListener('change',e=>{
    if(!e.target.matches('[data-pick]'))return;
    const id=Number(e.target.dataset.pick);
    if(e.target.checked)selected.add(id);else selected.delete(id);
    sync();
  });
  return {sync,clear};
}
