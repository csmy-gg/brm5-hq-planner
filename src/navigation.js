import {icon} from './symbols.js';
const $=s=>document.querySelector(s);
export function installNavigation(openAccount) {
  const sidebar=$('.sidebar'), toggle=$('#nav-toggle'), menu=$('#sections');
  const links=[...menu.querySelectorAll('a')];
  const narrow=matchMedia('(max-width: 850px)');
  const sizeHeader=()=>document.documentElement.style.setProperty('--bar-height',getComputedStyle(sidebar).position==='sticky'?Math.ceil(sidebar.getBoundingClientRect().height+12)+'px':'8px');
  new ResizeObserver(()=>{if(!sidebar.classList.contains('expanded'))sizeHeader()}).observe(sidebar);
  const sections=links.map(a=>$(a.hash));
  const controls=[['#nav-toggle','menu'],['#workspace-link','account'],['.settings-nav','settings'],['#feedback-button','feedback']];
  for(const [selector,name] of controls) $(selector).insertAdjacentHTML('afterbegin',icon(name));
  $('#workspace-link').onclick=()=>openAccount($('#workspace-link'));
  function expand(value){
    toggle.setAttribute('aria-expanded',String(value));
    sidebar.classList.toggle('expanded',value);
  }
  toggle.onclick=()=>expand(!sidebar.classList.contains('expanded'));
  narrow.addEventListener('change',()=>expand(false));
  document.addEventListener('click',e=>{
    if(e.target instanceof Element&&!toggle.contains(e.target)&&!e.target.closest('.settings-nav,#workspace-link'))expand(false);
  });
  document.addEventListener('focusin',e=>{if(!sidebar.contains(e.target))expand(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&sidebar.classList.contains('expanded')){expand(false);toggle.focus()}
  });
  // Keep the original fragment URLs and DOM controls for bookmarks and recordings.
  function reveal(hash){
    if(hash==='#guide')$('#setup-guide').open=true;
    if(hash==='#sale')$('#sale').closest('details').open=true;
    if(['#staff','#history','#plan'].includes(hash))$(hash+' .easy-details').open=true;
  }
  for(const a of links)a.addEventListener('click',e=>{
    if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
    reveal(a.hash);
    const section=$(a.hash);
    section.tabIndex=-1;
    section.focus({preventScroll:true});
  });
  function follow(){
    reveal(location.hash);
    if(['#guide','#sale','#staff','#history','#plan','#research','#stock','#inventory','#today'].includes(location.hash)){
      const target=$(location.hash);
      if(target.getBoundingClientRect().top<0||target.getBoundingClientRect().top>innerHeight)target.scrollIntoView({behavior:'instant'});
    }
    update();
  }
  function update(){
    const line=sidebar.offsetHeight*(narrow.matches&&getComputedStyle(sidebar).position==='sticky'?1:0)+Math.min(140,innerHeight*.23);
    let active=$('#today'),top=-Infinity;
    for(const section of sections){
      const r=section.getBoundingClientRect();
      if(r.height && r.top<=line && r.top>top && (section.id!=='guide'||$('#setup-guide').open)){active=section;top=r.top}
    }
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-4&&$('#history').offsetHeight)active=$('#history');
    for(const link of links){
      const selected=link.hash==='#'+active.id;
      link.classList.toggle('active',selected);
      if(selected&&!link.hasAttribute('aria-current'))link.setAttribute('aria-current','location');
      else if(!selected)link.removeAttribute('aria-current');
    }
    $('#return-filters').hidden=active.id!=='research'||$('#board-toolbar').getBoundingClientRect().bottom>=0;
  }
  let pending=false;
  function schedule(){
    if(!pending)requestAnimationFrame(()=>{pending=false;update()});
    pending=true;
  }
  $('#return-filters').onclick=()=>{
    $('#board-toolbar').scrollIntoView({block:'start',behavior:'instant'});
    $('#open-filters').focus({preventScroll:true});
  };
  window.addEventListener('hashchange',follow);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  new ResizeObserver(schedule).observe($('main'));
  follow();
}
