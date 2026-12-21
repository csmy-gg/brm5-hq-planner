import fs from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {examples} from './review-examples.mjs';
const pw=createRequire(import.meta.url)(process.env.PW_PATH||'playwright');
const root='output/review/repair-final/',base='http://127.0.0.1:',report={assets:[],examples:[],issues:[]};
for(const name of fs.readdirSync(root,{recursive:true}).filter(n=>fs.statSync(root+n).isFile())){
 const asset=await fetch(base+'5320/'+name.replaceAll('\\','/'));
 assert.ok(asset.ok);assert.ok(Buffer.from(await asset.arrayBuffer()).equals(fs.readFileSync(root+name)));
 report.assets.push(name);
}
const b=await pw.chromium.launch();
try{
 const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Europe/Prague'});
 await c.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const p=await c.newPage();p.setDefaultTimeout(5000);
 p.on('pageerror',e=>report.issues.push(e.message));p.on('requestfailed',r=>report.issues.push(r.url()));
 await p.goto(base+'5320/');await p.waitForSelector('#start-setup');
 const snapshot=()=>p.evaluate(()=>localStorage.getItem('brm5-public-v2:guest:guest'));
 const initial=await snapshot();
 for(const [i,name] of Object.keys(examples).entries()){
  await p.goto(base+'5321/');await p.locator('nav a').nth(i).click();await p.click('#load');
  await p.waitForFunction(()=>{const a=document.querySelector('#next-objective')?.dataset.action;return a&&a!=='pending'});
  const action=await p.getAttribute('#next-objective','data-action');
  assert.equal(action,['dispatch','adjust','dispatch','adjust','adjust','ready','collect','ready','produce','dispatch','adjust','produce','complete','delivery','confirm','dispatch'][i]);
  const before=await snapshot();assert.ok(before);
  await p.goto(base+(5322+i)+'/start');assert.match(await p.innerText('#load'),/existing/);await p.click('#load');await p.waitForSelector('#stock-0',{state:'attached'});
  assert.equal(before,await snapshot());report.examples.push({name,action,unchanged:true});
 }
 await p.goto(base+'5320/');await p.waitForSelector('#start-setup');assert.equal(await snapshot(),initial);
}finally{await b.close();fs.writeFileSync('output/evidence/local-check.json',JSON.stringify(report,null,2));}
assert.deepEqual(report.issues,[]);console.log(report.assets.length,'assets,',report.examples.length,'examples verified');
