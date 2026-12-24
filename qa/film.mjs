import {pw,pageFor,sample,guest,stable,save,issues,now,out} from './browser.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const sharp=createRequire(import.meta.url)(process.env.SHARP_PATH||'sharp');
const s=sample();
Object.assign(s,{cash:5000,res:[40,0,60,5],power:100,capacity:200,goal:'100',reserve:0,snapshot:now,assign:[0,0,0,0]});
s.staff.Delivery={'S++':1};for(const k in s.status)s.status[k]={state:'todo'};
const b=await pw.chromium.launch(),report=[];
try{
 for(const [width,height] of [[1265,712],[390,844]]){
 const mobile=width===390;
 const p=await pageFor(b,{profile:s,filter:'ready',size:[width,height],recordVideo:{dir:out+'/video',size:{width:width-(width%2),height}}});
 await stable(p);await p.locator('#finish-session-top').click();await p.locator('#ws-cash').waitFor();
 const box=p.locator('#ws-research-reflected');
 const card=p.locator('[data-ws-research="100"]');
 const start=card.locator('[data-ws-action="research-start"]');
 const align=async(el,y)=>{await el.evaluate((n,y)=>{const r=n.getBoundingClientRect(),scroll=n.closest('.ws-body');scroll.scrollTop+=r.y+r.height/2-y},y);await p.waitForTimeout(170)};
 async function frame(name,top,bottom){
  const buf=await p.screenshot({path:out+'/film-'+width+'-'+name+'.png'});
  if(!mobile){
   const image=await sharp(buf).extract({left:182,top,width:873,height:bottom-top}).resize(960).png().toBuffer();
   const meta=await sharp(image).metadata();assert.ok(meta.height+620<1120);
   await sharp({create:{width:1080,height:1920,channels:3,background:'#071321'}}).composite([{input:image,left:60,top:620}]).png().toFile(out+'/overlay-'+name+'.png');
   await sharp(image).resize(480).png().toFile(out+'/crop-'+name+'.png');
  }
 }
 await frame('balances',274,562);
 await align(box,mobile?337:364);
 await frame('before',251,554);
 const check=await box.boundingBox(),x=check.x+check.width/2,y=check.y+check.height/2;
 const hit=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]);
 assert.equal(hit,'ws-research-reflected');
 report.push({width,x,y,hit,oldPointer:mobile?null:await p.evaluate(()=>document.elementFromPoint(215,364)?.id)});
 await p.mouse.move(x,y,{steps:10});await p.mouse.click(x,y);assert.ok(await box.isChecked());
 await p.waitForTimeout(400);await frame('checked',295,588);
 await start.click();await p.waitForTimeout(400);assert.equal((await guest(p)).status[100].state,'active');
 await frame('started',302,560);await align(p.locator('#ws-cash'),mobile?380:450);await frame('after',326,584);
 const saved=await guest(p);assert.equal(saved.cash,5000);assert.deepEqual(saved.res,s.res);
 await p.waitForTimeout(450);const video=p.video();await p.context().close();const file=await video.path();
 report.at(-1).video=file.split(/[\\/]/).at(-1);report.at(-1).bytes=fs.statSync(file).size;
 }
}finally{await b.close();save('film',{report,issues});console.log(report,issues.slice(0,1))}
