import fs from 'node:fs';
import path from 'node:path';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {createEmptyProfile} from '../src/empty-profile.js';
import {DATA} from '../src/full-data.js';
import {dispatch,recordHistory} from '../src/engine.js';
export const pw=createRequire(import.meta.url)(process.env.PW_PATH||'playwright');
export const engine=process.argv[2]||'chromium';
export const base='output/review',build=process.env.QA_BUILD||'final';
export const out=base+'/'+(process.env.SERIES||build)+'-'+engine;
fs.mkdirSync(out,{recursive:true});
export const key='brm5-public-v2:guest:guest',uiKey='brm5-ui-v1',season='brm5-seasonal-invite-christmas-2026',seen='brm5-update-notice-seen';
export const now=Date.parse('2026-12-24T13:00:00+01:00');
export const count=DATA.tasks.length;
export function fixture(kind='early'){
 let s=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
 Object.assign(s,{cash:42500,res:[280,75,180,92],power:200,capacity:800,autoCapacity:false,setupComplete:true,goal:'all',reserve:2000,snapshot:now-5400000,schedule:{mode:'daily',times:['13:00','19:00']},anchor:'2026-12-24T13:00',revision:'test-'+kind});
 s.session.scheduled=now;s.staff.Operations={'S++':8};s.staff.Delivery={'S++':2};s.assign=[3,1,2,2];
 if(kind==='early')return s;
 for(const t of DATA.tasks)s.status[t.id]={state:'done'};
 if(kind==='complete')return s;
 s.status[142]={state:'todo'};
 if(kind==='near')return s;
 s.status[142]={state:'active',end:now+3960000};
 if(kind==='mature')s.status[143]={state:'active',end:now+6960000};
 s=dispatch(s,2,1,DATA.wiki,now);
 for(let i=0;i<50;i++)s=recordHistory(s,s,'Visit '+i,now-50000+i);
 return s;
}
export async function server(){
 let selected=build;
 const headers=JSON.parse(fs.readFileSync('vercel.json')).headers.at(-2).headers;
 const files=name=>path.resolve(base,name);
 const version=name=>JSON.parse(fs.readFileSync(path.join(files(name),'version.json')));
 const requests=[];
 const app=createServer((req,res)=>{
  try{
   if(req.headers.host!==new URL(origin).host||req.method!=='GET')throw Error();
   const name=new URL(req.url,origin).pathname;
   const rel=name==='/'||name==='/auth/callback'?'index.html':name.slice(1);
   const options=rel.startsWith('assets/')?[selected,process.env.QA_FROM==='v200'?'v200':'v151']:[selected];
   const root=options.map(files).find(d=>fs.existsSync(path.join(d,rel)));
   const file=fs.realpathSync(path.join(root,rel));
   if(!file.startsWith(root+path.sep))throw Error();
   const data=fs.readFileSync(file),ext=path.extname(file);
   if(ext==='.js'&&/https:\/\/[a-z0-9-]+\.supabase\.co/.test(data.toString()))throw Error();
   for(const h of headers)res.setHeader(h.key,h.value.replace(' https://*.supabase.co wss://*.supabase.co',''));
   res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.woff2':'font/woff2','.ico':'image/x-icon','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain'})[ext]||'application/octet-stream');
   res.setHeader('Cache-Control',rel.startsWith('assets/')?'public,max-age=31536000,immutable':'no-store');
   requests.push({name,selected});res.end(data);
  }catch{res.writeHead(404);res.end('Not found');}
 });
 await new Promise((ok,no)=>app.once('error',no).listen(0,'127.0.0.1',ok));
 const origin='http://127.0.0.1:'+app.address().port;
 app.unref();
 return {origin,requests,version,use(name){selected=name;},close(){app.close();}};
}
export async function environment(context,origin,issues){
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).origin!==origin){issues.push('External request blocked');return r.abort();}
  return r.continue();
 });
 context.on('page',p=>watch(p,issues));
 await context.addInitScript(time=>{
  const Original=Date;
  globalThis.Date=class extends Original{
   constructor(...a){super(...(a.length?a:[globalThis.Date.now()]));}
   static now(){return globalThis.testClock??time;}
  };
 },now);
}
export function watch(p,issues){
 p.setDefaultTimeout(4500);
 p.on('pageerror',e=>issues.push(e.message));
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
 p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url());});
 p.on('requestfailed',r=>issues.push(r.url()+' '+r.failure()?.errorText));
}
export async function seed(p,origin,profile,ui={},settings={}){
 // One blank same-origin page. No seed script runs on subsequent upgrades or refreshes.
 await p.goto(origin+'/version.json');
 await p.evaluate(({profile,ui,settings,key,uiKey,season,seen})=>{
  if(profile)localStorage.setItem(key,JSON.stringify({format:1,profile,baseRevision:0,dirty:false,mutationId:crypto.randomUUID()}));
  localStorage.setItem(uiKey,JSON.stringify({version:1,mode:'advanced',theme:'blueprint',modeChosen:true,layout:'cards',filter:'all',textSize:100,...ui}));
  if(!settings.invitation)localStorage.setItem(season,'seen');
  if(settings.seen)localStorage.setItem(seen,'2.0.0');
  if(settings.stale)sessionStorage.setItem('brm5-update-intent',JSON.stringify({id:'stale',version:'1.3.0'}));
 },{profile,ui,settings,key,uiKey,season,seen});
}
export async function ready(p,origin){
 if(origin)await p.goto(origin);
 await p.waitForSelector('#stock-0',{state:'attached'});await p.evaluate(()=>document.fonts.ready);
}
export const shot=(p,name)=>p.screenshot({path:out+'/'+name+'.png',animations:'disabled'});
export const raw=p=>p.evaluate(k=>localStorage.getItem(k),key);
export function results(file,results,issues,extra={}){
 fs.writeFileSync(out+'/'+file+'.json',JSON.stringify({results,issues,...extra},null,2));
 console.log(file,engine,results.filter(t=>t.pass).length,'/',results.length,issues.length,'issues');
 if(issues.length||results.some(t=>!t.pass))process.exitCode=1;
}
