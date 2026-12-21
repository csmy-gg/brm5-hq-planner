import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const headers=JSON.parse(fs.readFileSync('vercel.json')).headers.at(-2).headers;
export async function testOrigin(){
const root=/^[a-z0-9-]+$/.test(process.env.QA_BUILD||'')?'output/review/'+process.env.QA_BUILD:'output/candidate';
const dir=path.resolve(root);
const server=createServer((req,res)=>{
try{
 const pathname=new URL(req.url,'http://127.0.0.1').pathname;
 if(!['GET','HEAD'].includes(req.method)||!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))throw Error();
 const file=path.resolve(dir,'.'+(['/','/auth/callback'].includes(pathname)?'/index.html':pathname));
 if(!file.startsWith(dir+path.sep)||!fs.realpathSync(file).startsWith(dir+path.sep))throw Error();
 const content=fs.readFileSync(file);
 if(file.endsWith('.js')&&/https:\/\/[a-z0-9-]+\.supabase\.co/.test(content.toString()))throw Error();
 for(const h of headers)res.setHeader(h.key,h.value.replace(' https://*.supabase.co wss://*.supabase.co',''));
 res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.woff2':'font/woff2','.ico':'image/x-icon','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain'})[path.extname(file)]||'application/octet-stream');
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex');
 res.end(content);
}catch{res.writeHead(404);res.end('Not found')}
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const port=server.address().port;
server.unref();
return 'http://127.0.0.1:'+port;
}
