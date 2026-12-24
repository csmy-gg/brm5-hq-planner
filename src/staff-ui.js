import {AREAS, count} from './engine.js';
import {icon} from './symbols.js';

const $=s=>document.querySelector(s);
const byArea=['operations','delivery','stock','defense','infirmary','training'];
const sum=values=>values.reduce((n,value)=>n+value,0);

// A single set of inputs serves both the department view and the full roster.
// Keep the field order stable so unsaved entries survive a planner refresh.
export function staffTable(state,ranks) {
  function cell(area,rank){
    const missing=rank==='Unavailable';
    const value=missing?state.unavailable[area]:state.staff[area][rank]||0;
    const attributes=missing?`data-unavailable="${area}"`:`data-area="${area}" data-rank="${rank}" max="1000"`;
    return `<td${missing?' class="unavailable-cell"':''}><label><span>${rank}</span><input type="number" inputmode="numeric" min="0" step="1" value="${value}" ${attributes} aria-label="${area} ${missing?'unavailable':rank}"></label></td>`;
  }
  const fields=[...ranks,'Unavailable'];
  return `<thead><tr><th scope="col">Department</th>${fields.map(r=>`<th scope="col">${r}</th>`).join('')}</tr></thead><tbody>${AREAS.map(a=>`<tr data-department-row="${a}"><th scope="row">${a}</th>${fields.map(r=>cell(a,r)).join('')}</tr>`).join('')}</tbody>`;
}

export function createStaffUI(getState) {
  const form=$('#staff-form'), picker=$('#easy-department'), list=$('#department-list');
  const table=$('#staff-table'), allocation=$('#allocation');
  picker.innerHTML=AREAS.map(a=>`<option value="${a}">${a}</option>`).join('');
  list.innerHTML=AREAS.map((a,i)=>`<button type="button" class="department" data-department="${a}" aria-controls="staff-table">${icon(byArea[i])}<span>${a}</span><b></b></button>`).join('');
  const buttons=[...list.querySelectorAll('button')];
  const easy=()=>document.documentElement.dataset.uiMode==='easy';
  function select(area) {
    picker.value=area;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.department===area));
    for(const row of table.querySelectorAll('tbody tr'))row.classList.toggle('selected-department',row.dataset.departmentRow===area);
    $('#roster-area').textContent=easy()?area:'All departments';
  }
  function updateAssignments() {
    // Assignment saves use the saved Operations count, even when staffing has a draft.
    const available=count(getState(),'Operations');
    const inputs=[...allocation.querySelectorAll('#allocation-fields input')];
    const assigned=sum(inputs.map(el=>Number(el.value)));
    const remaining=available-assigned;
    const invalid=inputs.some(el=>!el.validity.valid||!el.value);
    const meter=$('#assignment-meter');
    meter.max=available||1;
    meter.value=available?Math.max(0,Math.min(assigned,available)):0;
    const problem=invalid?'Enter a whole number for each resource.':remaining<0?`Remove ${-remaining} assignments or save more Operations staff.`:'';
    $('#assignment-count').textContent=invalid?'Check assignments':`${assigned} / ${available} assigned${remaining>=0?' · '+remaining+' free':''}`;
    allocation.classList.toggle('over-limit',Boolean(problem));
    $('#assignment-message').textContent=problem;
  }
  function updateRoster(){
    const s=getState();
    let chosen=0,all=0,available=0,draftOps=0,invalid='';
    for(const row of table.querySelectorAll('tbody tr')){
      const area=row.dataset.departmentRow;
      const fields=[...row.querySelectorAll('input[data-area]')];
      const unavailable=row.querySelector('input[data-unavailable]');
      const total=sum(fields.map(x=>Number(x.value)));
      const free=total-Number(unavailable.value);
      unavailable.setCustomValidity(free<0?`${area} has only ${total} staff. Reduce the unavailable count.`:'');
      const bad=fields.some(x=>!x.validity.valid)||!unavailable.validity.valid;
      if(bad&&!invalid)invalid=free<0?unavailable.validationMessage:`Check the ${area} counts. Enter whole numbers from 0 to 1,000.`;
      const button=buttons[AREAS.indexOf(area)];
      button.querySelector('b').textContent=bad?'!':String(total);
      button.classList.toggle('invalid',bad);
      if(area==='Operations')draftOps=free;
      if(row.classList.contains('selected-department')){chosen=total;available=free}
      all+=total;
      for(const field of [...fields,unavailable])field.parentElement.classList.toggle('filled',Number(field.value)>0);
    }
    const saved=count(s,'Operations'),assigned=sum(s.assign);
    const change=draftOps<assigned?`Saving will reduce Operations assignments from ${assigned} to ${draftOps}.`:draftOps!==saved?'Save staffing to update available Operations staff.':'';
    $('#roster-count').textContent=easy()?`${chosen} total · ${Math.max(0,available)} available`:`${all} total`;
    const note=$('#staff-message');
    note.textContent=invalid||change;
    note.classList.toggle('warning',Boolean(invalid||draftOps<assigned));
  }
  function sync(){
    select(picker.value);
    updateRoster();
    updateAssignments();
  }
  picker.onchange=sync;
  for(const button of buttons)button.onclick=()=>{
    select(button.dataset.department);
    updateRoster();
  };
  list.addEventListener('keydown',e=>{
    const i=buttons.indexOf(e.target);
    if(i===-1)return;
    const next={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:buttons.length-1}[e.key];
    if(typeof next!=='number')return;
    e.preventDefault();
    const button=buttons[(next+buttons.length)%buttons.length];
    button.focus();
    button.click();
  });
  form.addEventListener('input',e=>{if(table.contains(e.target))updateRoster()});
  // A validation failure may be in a department that is not currently shown.
  form.addEventListener('invalid',e=>{
    const row=e.target.closest('tr');
    if(!row||!easy())return;
    // All invalid fields receive this event before the browser focuses the
    // first one. Later rows must not hide that first error or request focus.
    if(table.querySelector('input:invalid')!==e.target){
      e.preventDefault();
      return;
    }
    select(row.dataset.departmentRow);
    updateRoster();
  },true);
  allocation.addEventListener('input',updateAssignments);
  return {sync};
}
