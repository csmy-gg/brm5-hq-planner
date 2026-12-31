import {LABELS,metrics} from './engine.js';
import {applyStock,stock,resources,units,validateTargets} from './stockpile.js';

export function createStockEditor(getState,wiki,save){
 const dialog=document.createElement('dialog');
 dialog.id='stock-editor';
 dialog.setAttribute('aria-labelledby','pile-heading');
 dialog.innerHTML='<form><h2 id="pile-heading">Resource stockpile</h2><p>Set the balances you want to hold together.</p><div id="pile-rows"></div><button type="button" class="ghost" id="pile-add">+ Add resource</button><p role="status" id="pile-space"></p><div class="pile-actions"><button type="button" class="ghost" id="pile-cancel">Cancel</button><button type="submit" class="primary" id="pile-apply">Apply</button></div></form>';
 document.body.append(dialog);
 const $=q=>dialog.querySelector(q),rows=$('#pile-rows'),note=$('#pile-space'),add=$('#pile-add');
 const panel=document.createElement('div');panel.id='pile-summary';
 document.querySelector('#target-wrap').after(panel);
 const capacity=()=>metrics(getState(),wiki).capacity;
 // Keep the precision of the submitted decimal. Some browsers round valueAsNumber.
 const entries=()=>Array.from(rows.children,row=>{
  const value=row.querySelector('input').value;
  return [row.querySelector('select').value,value===''?NaN:Number(value)];
 });
 function summary(p){
  return units(p.used)+' / '+units(p.capacity)+' storage · '+units(p.free)+' free · '+units(p.need)+' units needed.'+
   (p.overfull?' Recorded stock exceeds capacity by '+units(p.overfull)+'. Verify balances.':'')+
   (p.excess?' Targets exceed capacity by '+units(p.excess)+'. Reduce targets or review capacity.':
   p.release?' Free '+units(p.release)+' units of space.':'');
 }
 function review(){
  const list=entries(),map=Object.fromEntries(list);
  add.disabled=list.length>=4;
  try{
   if(list.length!==Object.keys(map).length)throw Error('Choose each resource only once.');
   validateTargets(map);
   const p=stock({stockpile:map},getState().res,capacity());
   note.textContent=summary(p);
   for(const [i,row] of Array.from(rows.children).entries()){
    const n=getState().res[resources.indexOf(list[i][0])];
    row.querySelector('small').textContent=units(n)+' recorded · '+units(Math.max(0,list[i][1]-n))+' needed';
   }
   return !p.excess;
  }catch(e){
   for(const el of rows.querySelectorAll('small'))el.textContent='';
   note.textContent=e.message+' Capacity '+units(capacity())+'.';return false;
  }
 }
 function append(key,value){
  const row=document.createElement('div');row.className='pile-row';
  row.innerHTML='<label>Resource<select>'+resources.map((k,i)=>'<option value="'+k+'">'+LABELS[i]+'</option>').join('')+'</select></label><label>Target<input type="number" step="any" min="0" required></label><button type="button" class="ghost">Remove</button><small></small>';
  const input=row.querySelector('input');
  row.querySelector('select').value=key;
  input.value=value??'';
  input.placeholder='Try '+units(Math.min(capacity(),getState().res[resources.indexOf(key)]+Math.max(0,capacity()-getState().res.reduce((a,b)=>a+b,0))));
  row.querySelector('button').onclick=()=>{row.remove();review();add.focus();};
  rows.append(row);review();return input;
 }
 add.onclick=()=>append(resources.find(k=>!entries().some(([v])=>v===k))).focus();
 dialog.oninput=review;
 const form=$('form');
 let source,saving=false;
 $('#pile-cancel').onclick=()=>{if(!saving)dialog.close();};
 dialog.addEventListener('cancel',event=>{if(saving)event.preventDefault();});
 form.onsubmit=async e=>{
  e.preventDefault();
  if(saving)return;
  if(source!==getState()){note.textContent='HQ changed. Cancel and reopen to review the latest values.';return;}
  if(!review())return;
  let errorMessage;
  saving=true;form.inert=true;
  try{
   const result=await save(applyStock(source,entries(),capacity()),'Stockpile goal saved.');
   if(!result?.persisted)throw Error('Could not save. Review the current HQ.');
  }catch(error){errorMessage=error.message||'Could not save your stockpile goal.';}
  finally{form.inert=false;saving=false;}
  if(!dialog.open)return;
  if(errorMessage){note.textContent=errorMessage;$('#pile-apply').focus({preventScroll:true});}
  else dialog.close();
 };
 function open(){
  if(dialog.open||saving)return;
  source=getState();rows.replaceChildren();
  const saved=stock(source).rows;
  if(saved.length)for(const r of saved)append(resources[r.resource],r.required);
  else append('fuel');
  dialog.showModal();$('input').focus();
 }
 function render(){
  const s=getState();panel.hidden=s.goal!=='resource';if(panel.hidden)return;
  const p=stock(s,s.res,capacity());
  panel.replaceChildren();
  for(const r of p.rows){
   const line=document.createElement('div');
   const name=document.createElement('strong');name.textContent=LABELS[r.resource];
   const amounts=document.createElement('span');
   amounts.textContent=String(r.recorded)+' / '+String(r.required)+' · '+units(r.missing)+' needed';
   line.append(name,amounts);panel.append(line);
  }
  const info=document.createElement('p');info.textContent=summary(p);
  const edit=document.createElement('button');edit.type='button';edit.className='ghost';edit.id='edit-pile';edit.textContent='Edit targets';edit.onclick=open;
  panel.append(info,edit);
 }
 return {open,render,close:()=>dialog.close(),get active(){return dialog.open;}};
}
