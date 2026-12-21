import {pw,engine,pageFor,sizes,stable,shot,save,jump,audit,issues} from './browser.mjs';
const b=await pw[engine].launch(),reports={};
try{
for(const size of sizes){
 const w=size[0];
 for(const scene of [ 'home', ...([320,390,768,1440,1920].includes(w)?['first','advanced']:[]) ]){
  const p=await pageFor(b,{size,...(scene==='first'?{seed:false}:scene==='advanced'?{mode:'advanced',layout:'cards',theme:'dark'}:{})});
  await stable(p);const name=scene+'-'+w;reports[name]=await audit(p);
  await shot(p,name);
  if(scene!=='first'){
   await jump(p,'#research');await shot(p,name+'-research');
   if([320,390,768,1440].includes(w)){
    for(const id of ['#stock','#staff-form','#history','#plan']){
     await p.evaluate(id=>{location.hash=id},id);await jump(p,id);await shot(p,name+'-'+id.slice(1));
    }
    await p.locator('[data-open-settings]').first().click();await shot(p,name+'-settings');await p.keyboard.press('Escape');
    await p.locator('#finish-session-top').click();await p.waitForSelector('#finish-session-dialog[open]');await shot(p,name+'-checkin');
   }
  }
  await p.context().close();save('audit',{reports,issues});console.log(name,reports[name].over.join(','));
 }
}
}finally{await b.close();console.log(issues.slice(0,3))}
