import {icon} from './symbols.js';
const $=s=>document.querySelector(s);

function installPanel(trigger,panel,field){
  const show=panel.querySelector('.show-results');
  const native=typeof panel.showPopover==='function';
  const visible=()=>panel.open||(native&&panel.matches(':popover-open'));
  const close=()=>panel.open?panel.close():panel.hidePopover();
  const viewport=window.visualViewport;
  let frame=0;
  function place(){
    frame=0;
    if(!visible())return;
    const rect=trigger.getBoundingClientRect();
    const margin=12,gap=8;
    const x=viewport?.offsetLeft||0,y=viewport?.offsetTop||0;
    const width=viewport?.width||innerWidth,height=viewport?.height||innerHeight;
    panel.style.maxWidth=Math.max(0,width-2*margin)+'px';
    panel.style.maxHeight=Math.max(0,height-2*margin)+'px';
    const w=panel.offsetWidth,h=panel.offsetHeight;
    const fitsBelow=rect.bottom+gap+h<=y+height-margin;
    const fitsAbove=rect.top-gap-h>=y+margin;
    const compact=width<620;
    const side=!compact&&!fitsBelow&&!fitsAbove&&rect.right+gap+w<=x+width-margin;
    const top=compact?y+height-margin-h:fitsBelow?rect.bottom+gap:fitsAbove?rect.top-gap-h:side?rect.top-h/2:y+(height-h)/2;
    panel.style.top=Math.max(y+margin,Math.min(top,y+height-h-margin))+'px';
    panel.style.left=(compact?x+(width-w)/2:Math.max(x+margin,Math.min(side?rect.right+gap:rect.left,x+width-w-margin)))+'px';
  }
  function queue(){if(!frame)frame=requestAnimationFrame(place)}
  function toggle(){
    const open=visible();
    trigger.setAttribute('aria-expanded',String(open));
    for(const obj of [window,viewport]){
      if(!obj)continue;
      for(const type of ['scroll','resize']){
        if(open)obj.addEventListener(type,queue,{passive:true});
        else obj.removeEventListener(type,queue);
      }
    }
    if(!open)return;
    panel.scrollTop=0;
    place();
    if(!panel.contains(document.activeElement))field.focus({preventScroll:true});
  }
  trigger.setAttribute('aria-controls',panel.id);
  trigger.setAttribute('aria-expanded','false');
  panel.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.isComposing){
      e.preventDefault();
      close();
      trigger.focus({preventScroll:true});
    }
  });
  // Autofocus can precede the asynchronous toggle event by a frame.
  // Position immediately so the panel cannot intercept a click at (0, 0).
  panel.addEventListener('focusin',e=>{if(e.target===field)place()});
  if(native)panel.addEventListener('toggle',toggle);
  panel.addEventListener('close',toggle);
  trigger.addEventListener('click',e=>{
    if(native&&!matchMedia('(max-width:619px)').matches)return;
    e.preventDefault();
    // Modal sheets intercept the backdrop tap before it can change an HQ.
    panel.showModal();
    toggle();
  });
  panel.addEventListener('click',e=>{
    if(!panel.open||e.target!==panel)return;
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  });
  panel.querySelector('.close-tool').onclick=e=>{
    e.preventDefault();
    close();
    trigger.focus({preventScroll:true});
  };
  show.addEventListener('click',e=>{
    e.preventDefault();
    if(visible())close();
    trigger.focus({preventScroll:true});
    const list=$('#research-list');
    const bounds=list.getBoundingClientRect();
    if(bounds.top>innerHeight*.72||bounds.top<0)$('#board-toolbar').scrollIntoView({block:'start',behavior:'instant'});
  });
  return {show};
}

export function installBoardTools(clearAll){
  const search=$('#search'),filters=$('#research-filters-panel'),source=$('#research-source');
  const openSearch=$('#open-search'),openFilters=$('#open-filters');
  openSearch.insertAdjacentHTML('afterbegin',icon('search'));
  openFilters.insertAdjacentHTML('afterbegin',icon('filters'));
  const searchPanel=installPanel(openSearch,$('#research-search-panel'),search);
  const filterPanel=installPanel(openFilters,filters,source);
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing){
      e.preventDefault();
      searchPanel.show.click();
    }
  });
  $('#clear-search').onclick=()=>{
    search.value='';
    search.dispatchEvent(new Event('input',{bubbles:true}));
    search.focus();
  };
  $('#applied-filters button').onclick=()=>{
    clearAll();
    openFilters.focus({preventScroll:true});
  };
  return function sync({filter,visible,total}){
    const query=search.value.trim();
    const order=$('#research-sort');
    const parts=[];
    if(source.value!=='all')parts.push(source.selectedOptions[0].textContent);
    if(filter!=='all')parts.push(filters.querySelector('[aria-pressed="true"]').textContent);
    if(order.value!=='default')parts.push(order.selectedOptions[0].textContent);
    $('#filter-count').hidden=!parts.length;
    $('#filter-count').textContent=String(parts.length);
    openFilters.classList.toggle('has-criteria',Boolean(parts.length));
    openSearch.classList.toggle('has-criteria',Boolean(query));
    if(query)parts.unshift('“'+query+'”');
    $('#applied-filters').hidden=!parts.length;
    $('#active-criteria').textContent=parts.join(' · ');
    $('#active-criteria').title=parts.join(' · ');
    $('#research-catalog-summary').textContent=`${visible} of ${total} items · Select items to review costs.`;
    $('#clear-search').disabled=!search.value;
    for(const panel of [searchPanel,filterPanel]){
      panel.show.textContent=`Show ${visible} ${visible===1?'item':'items'}`;
    }
  };
}
