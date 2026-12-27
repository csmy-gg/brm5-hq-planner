// Local review only. The guest build is served byte-for-byte, never modified or seeded.
import fs from 'node:fs';
import path from 'node:path';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {examples,scene} from './review-examples.mjs';
import {validateProfile} from '../src/profile.js';

const buildDirectory=process.env.QA_BUILD||'repair-final';
if(!/^[a-z0-9-]+$/.test(buildDirectory))throw Error('Invalid review build directory');
const root=fileURLToPath(new URL('../output/review/'+buildDirectory+'/',import.meta.url));
const build=JSON.parse(fs.readFileSync(path.join(root,'version.json')));
if(build.version!=='2.1.0')throw Error('Incorrect guest preview');
const mime={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain'};
mime['.xml']='application/xml';
const files=new Map();
for(const name of fs.readdirSync(root,{recursive:true})){
 const file=path.join(root,name),ext=path.extname(name);
 if(!mime[ext]||!fs.realpathSync(file).startsWith(root)||!fs.statSync(file).isFile())continue;
 const bytes=fs.readFileSync(file);
 if(ext==='.js'&&/https:\/\/[a-z0-9-]+\.supabase\.co/.test(bytes.toString()))throw Error('Hosted accounts forbidden');
 files.set('/'+name.replaceAll('\\','/'),[mime[ext],bytes]);
}
const address='127.0.0.1',base=Number(process.env.HQ_REVIEW_PORT||5320);
const url=port=>'http://'+address+':'+port;
const menu=url(base+1),names=Object.keys(examples);
const frame=(title,body)=>'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>body{background:#0b1520;color:#edf5fc;font:1rem/1.5 system-ui;max-width:38rem;margin:6vh auto;padding:1rem}h1{line-height:1.2;font-size:1.7rem}a,button{color:#83d6ff;font:inherit}nav a,button{display:block;text-align:left;background:#111f2e;border:1px solid #42627c;border-radius:5px;margin:.45rem 0;padding:.75rem;cursor:pointer}a:focus,button:focus{outline:2px solid white}</style><main><p>BRM5 HQ Planner · v2.1.0 · Guest preview</p><h1>'+title+'</h1>'+body+'</main></html>';
const startScript="const button=document.querySelector('#load'),note=document.querySelector('#note');\nfunction resume(){button.textContent='Open existing local session';button.onclick=()=>location.replace('/#today');button.disabled=false;}\nif(localStorage.length)resume();\nelse{\n button.disabled=false;\n button.onclick=async()=>{\n  button.disabled=true;\n  try{\n   const profile=await (await fetch('/sample.json')).json();\n   await navigator.locks.request('example-initialization',()=>{\n    if(localStorage.length){resume();return;}\n    localStorage.setItem('brm5-public-v2:guest:guest',JSON.stringify({format:1,profile,baseRevision:0,dirty:false,mutationId:crypto.randomUUID()}));\n    localStorage.setItem('brm5-ui-v1',JSON.stringify({version:1,mode:'easy',modeChosen:true,theme:'blueprint',layout:'compact',filter:'all',textSize:100}));\n    localStorage.setItem('brm5-seasonal-invite-christmas-2026','seen');\n    location.replace('/#today');\n   });\n  }catch{note.textContent='This example needs local storage and browser locks. Try a new private window.';}\n };\n}";
for(const [index,key] of [null,'menu',...names].entries()){
 const port=base+index,origin=url(port);
 const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const send=(type,bytes)=>{res.setHeader('Content-Type',type);res.end(bytes);};
  if(req.headers.host!==address+':'+port||!['GET','HEAD'].includes(req.method)){res.writeHead(403);res.end();return;}
  const route=req.url.split('?')[0];
  if(key==='menu'&&route==='/')return send(mime['.html'],frame('Choose a fictional HQ','<p>Each example has its own local storage. Open one to load the scenario on an empty origin or resume a previous visit. Use a fresh private window for a clean run.</p><nav>'+names.map((n,i)=>'<a href="'+url(base+2+i)+'/start">'+examples[n]+'</a>').join('')+'</nav><a href="'+url(base)+'/">Open the separate guest planner</a>'));
  if(key&&key!=='menu'){
   if(route==='/start')return send(mime['.html'],frame(examples[key],'<p id="note">This example uses fictional data. An existing HQ will never be replaced.</p><button disabled id="load">Load example</button><a href="'+menu+'">All examples</a><script src="/demo.js"></script>'));
   if(route==='/demo.js')return send(mime['.js'],startScript);
   if(route==='/sample.json')return send(mime['.json'],JSON.stringify(validateProfile(scene(key,Date.now()))));
  }
  const asset=files.get(route==='/'?'/index.html':route);
  if(asset&&key!=='menu')return send(...asset);
  res.writeHead(404);res.end();
 });
 await new Promise((ok,no)=>server.once('error',no).listen(port,address,ok));
 console.log(origin,key||'guest',build.id);
}
