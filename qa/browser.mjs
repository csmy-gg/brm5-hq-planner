import fs from 'node:fs';
import {createRequire} from 'node:module';
import {createEmptyProfile} from '../src/empty-profile.js';
import {DATA} from '../src/full-data.js';
const require=createRequire(import.meta.url);
export const pw=require(process.env.PW_PATH||'playwright');
export const variant=process.argv[2]||'preview',engine=process.argv[3]||'chromium';
export const origin=variant==='candidate'?await (await import('./guest-host.mjs')).testOrigin():'http://127.0.0.1:'+(variant==='before'?5273:5274);
export const out='output/playwright/'+variant+'-'+engine;
fs.mkdirSync(out,{recursive:true});
export const issues=[];
export const sizes=[[320,640],[375,812],[390,844],[412,915],[384,824],[768,1024],[1024,768],[1440,900],[1920,1080],[2560,1440],[3440,1440],[844,390],[915,412],[824,384],[568,320]];
export const now=Date.parse('2026-12-19T13:00:00+01:00'),key='brm5-public-v2:guest:guest';
export function sample(){
 const s=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
 Object.assign(s,{cash:42500,res:[280,75,180,92],power:200,capacity:800,autoCapacity:false,setupComplete:true,goal:'all',reserve:2000,snapshot:now-5400000,schedule:{mode:'daily',times:['13:00','19:00']},anchor:'2026-12-19T13:00'});
 s.session.scheduled=now;s.staff.Operations={'S++':8};s.staff.Delivery={'S++':2};s.assign=[3,1,2,2];
 for(const id of [100,101,102,103,105,107,108])s.status[id]={state:'done'};
 s.status[11]={state:'active',end:now+3960000};
 return s;
}
export async function pageFor(browser,{size=[1440,900],mode='easy',layout='compact',theme='blueprint',filter='all',profile=sample(),seed=true,motion='no-preference',scale=100,extra={},recordVideo,slow=0}={}){
 const [width,height]=size;
 const c=await browser.newContext({viewport:{width,height},timezoneId:'Europe/Prague',locale:'en-GB',colorScheme:'light',reducedMotion:motion,hasTouch:width<850,recordVideo});
 const p=await c.newPage(); p.setDefaultTimeout(5000);
 const issue=msg=>issues.push({width,mode,theme,msg});
 p.on('pageerror',e=>issue(e.message));p.on('console',m=>{if(m.type()==='error')issue(m.text())});
 p.on('requestfailed',r=>issue(r.url()+' '+r.failure()?.errorText));
 p.on('response',r=>{if(r.status()>=400)issue(r.url()+' '+r.status())});
 await c.route('**/*',async r=>{if(new URL(r.request().url()).origin!==origin){issue('external request blocked');return r.abort()}if(slow)await new Promise(resolve=>setTimeout(resolve,slow));return r.continue()});
 await p.addInitScript(time=>{const D=Date;globalThis.Date=class extends D{constructor(...a){super(...(a.length?a:[time]))}static now(){return time}}},now);
 await p.addInitScript(({key,seed,profile,ui})=>{
   if(seed&&!sessionStorage.getItem('qa-seeded')){
    localStorage.setItem('brm5-seasonal-invite-christmas-2026','seen');
    localStorage.setItem('brm5-ui-v1',JSON.stringify(ui));
    if(profile)localStorage.setItem(key,JSON.stringify({format:1,profile,baseRevision:0,dirty:false,mutationId:crypto.randomUUID()}));
    sessionStorage.setItem('qa-seeded','true');
   }
   window.shiftScore=0;window.longTasks=[];
   if(PerformanceObserver.supportedEntryTypes.includes('layout-shift'))new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.shiftScore+=e.value}).observe({type:'layout-shift',buffered:true});
   if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(l=>window.longTasks.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask',buffered:true});
 },{key,seed,profile,ui:{version:1,mode,theme,modeChosen:true,layout,filter,textSize:scale,...extra}});
 await p.goto(origin);await p.waitForSelector('#stock-0',{state:'attached'});await p.evaluate(()=>document.fonts.ready);
 return p;
}
export async function stable(p){
 await p.waitForFunction(()=>!document.querySelector('.plan-calculation')?.textContent.includes('Updating'));
 await p.waitForTimeout(250);
}
export const shot=(p,name)=>p.screenshot({path:out+'/'+name+'.png',animations:'disabled',timeout:6000});
export const save=(file,data)=>fs.writeFileSync(out+'/'+file+'.json',JSON.stringify(data,null,2));
export const guest=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.profile,key);
export async function jump(p,selector){
 await p.evaluate(s=>{const el=document.querySelector(s);for(let parent=el?.parentElement;parent;parent=parent.parentElement)if(parent.matches('details'))parent.open=true;el?.scrollIntoView({block:'start',behavior:'instant'})},selector);
 await p.waitForTimeout(100);
}
export async function audit(p){
 return p.evaluate(()=>{
 const vw=document.documentElement.clientWidth,over=[];
 for(const n of document.querySelectorAll('h1,h2,h3,h4,label,button,summary,input,select,.button,nav a,.hero,.panel,.research-card,.session-row,[role=alert]')){
  if(!n.getClientRects().length||n.closest('details:not([open])>*:not(summary)'))continue;
  const r=n.getBoundingClientRect();
  if((r.right>vw+1||r.left< -1)&&!n.closest('.table-scroll,.settings-tabs'))over.push(n.id||n.className||n.outerHTML.slice(0,40));
 }
 return {vw,scrollWidth:document.documentElement.scrollWidth,height:document.body.scrollHeight,over:[...new Set(over)].slice(0,10),cls:window.shiftScore};
 });
}
