// Short labels live in the navigation. The same state supplies the account drawer.
export function saveFeedback(p,{storageOk=true,stale=false,draft=false,settled=true}={}){
 if(!storageOk)return ['error','Save failed','Browser storage failed. Check free space and retry. Export a backup of recorded progress.'];
 if(stale||p.choice)return ['review','Review saves',stale?'Another copy has changed. Review it before saving.':p.status];
 if(p.pending&&p.detail)return ['offline','Sync pending','Changes are on this device. Reconnect and retry account sync.'];
 if(p.detail)return ['error','Sync unavailable',p.detail];
 if(draft)return ['draft','Unsaved edits','Save or discard your edits.'];
 if(!settled||p.locked)return ['loading','Checking HQ…','Checking your saved HQ…'];
 if(p.pending)return ['pending','Syncing…',p.status];
 if(p.user)return ['synced','Synced',p.status];
 if(!p.hasDeviceSave)return ['empty','Guest mode','No HQ saved yet.'];
 return ['local','Saved locally',p.status];
}

export function showSaveFeedback([state,label,detail]){
 const status=document.getElementById('save-status');
 if(status.dataset.state!==state){
  status.dataset.state=state;
  status.querySelector('span').textContent=label;
 }
 if(status.title!==detail)status.title=detail;
 const drawer=document.getElementById('drawer-save-status');
 if(drawer&&drawer.textContent!==detail)drawer.textContent=detail;
}
