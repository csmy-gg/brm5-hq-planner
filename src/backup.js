import {DATA} from './full-data.js';
import {validateProfile} from './profile.js';

// An indented export can exceed 1 MB with 50 history entries. Apply the
// same byte limit in both directions, before reading an uploaded file.
export const MAX_BACKUP_BYTES=5*1024*1024;
const ids=new Set(DATA.tasks.map(task=>String(task.id)));
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function checkSize(bytes){
 if(bytes>MAX_BACKUP_BYTES)throw Error('Backup exceeds the 5 MiB limit. Your HQ has not been changed.');
}

// JSON.parse checks syntax but silently keeps the last repeated key.
// In the validated text, skip string contents and compare decoded object
// keys, including escaped spellings of the same research ID.
function checkKeys(text){
 const stack=[];
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='{'||c==='['){
   if(stack.length>=32)throw Error('Backup is nested too deeply.');
   stack.push(c==='{'?new Set():null);
  }else if(c==='}'||c===']')stack.pop();
  else if(c==='"'){
   const start=i;
   while(++i<text.length&&text[i]!=='"')if(text[i]==='\\')i++;
   let next=i+1;
   while(next<text.length&&text.charCodeAt(next)<=32)next++;
   if(text[next]!==':')continue;
   const key=JSON.parse(text.slice(start,i+1)),keys=stack.at(-1);
   if(keys.has(key))throw Error('Backup contains a duplicate field or research ID.');
   keys.add(key);
  }
 }
}

function checkResearch(s){
 if(!isRecord(s)||!isRecord(s.status))throw Error('Backup is missing its research records.');
 const legacy=!Object.hasOwn(s,'profileSchemaVersion');
 if(!legacy&&s.profileSchemaVersion!==2)throw Error('Unsupported HQ backup version.');
 if(s.researchCatalogVersion!==2&&(!legacy||Object.hasOwn(s,'researchCatalogVersion')))throw Error('Unsupported research catalogue version.');
 const entries=Object.entries(s.status);
 if(!legacy&&entries.length!==ids.size)throw Error('Backup has incomplete research progress. Choose a complete export.');
 for(const [id,item] of entries){
  if(!ids.has(id))throw Error('Backup contains an unknown research ID.');
  if(!isRecord(item)||!['todo','active','done'].includes(item.state))throw Error('Invalid research status.');
 }
}

function checkBackup(s){
 checkResearch(s);
 if(s.history!=null){
  if(!Array.isArray(s.history)||s.history.length>50)throw Error('Invalid backup history.');
  for(const entry of s.history){
   checkResearch(entry?.before);
   if(entry.before.history!=null&&(!Array.isArray(entry.before.history)||entry.before.history.length))throw Error('Invalid nested backup history.');
  }
 }
}

export function exportBackup(profile){
 checkBackup(profile);
 const file=new Blob([JSON.stringify(profile)],{type:'application/json'});
 checkSize(file.size);
 return file;
}

export async function readBackup(file){
 checkSize(file.size);
 let text,input;
 try{
  text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
  input=JSON.parse(text);
 }catch{throw Error('Could not read the backup. Choose a valid HQ JSON file.')}
 if(text.length-text.trim().length>4096)throw Error('Backup contains excessive padding.');
 checkKeys(text);
 // Check the file and every Undo snapshot before any legacy fields are filled.
 checkBackup(input);
 return validateProfile(input);
}
