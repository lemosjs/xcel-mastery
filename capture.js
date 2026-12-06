(() => {
  if (globalThis.__xcelMasteryScan) { globalThis.__xcelMasteryScan(); return; }
  const pending = new Set(), saved = new Set();
  let state, issue;
  function report(value) {
    if (value === state) return;
    state = value;
    try { chrome.runtime.sendMessage({type:'signal', value}).catch(()=>{}); } catch {}
  }
  async function save(item, key, attempt = 0) {
    pending.add(key);
    try {
      const result = await chrome.runtime.sendMessage({type:'capture',item});
      if (!result?.ok) throw Error(result?.error);
      saved.add(key);
      if (item.wrong) report(result.duplicate ? 'In bank' : 'Saved');
    } catch {
      if (item.wrong && attempt < 3) {
        setTimeout(()=>save(item,key,attempt+1), 500 * 2 ** attempt);
        return;
      }
      if (item.wrong) report('Save failed');
    }
    pending.delete(key);
  }
  function scan() {
    const item = XcelExtractor.extract(document);
    if (!item) {
      if (document.querySelector?.('.artisan-question-feedback.incorrect')) {
        issue ??= setTimeout(()=>{issue=null; report('Check capture');},900);
      } else {
        clearTimeout(issue);issue=null;
        if(document.querySelector?.('.artisan-question')) report('Watching');
      }
      return;
    }
    clearTimeout(issue);issue=null;
    if(item.wrong===false){report('Watching');return;}
    const key = item.prompt+'|'+item.selectedId;
    if(saved.has(key)){if(item.wrong && state!=='Saved')report('In bank');return;}
    if(pending.has(key))return;
    if(item.wrong)report('Saving…');
    return save(item,key);
  }
  globalThis.__xcelMasteryScan=scan;
  new MutationObserver(scan).observe(document.documentElement,{
    subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:['aria-label','checked','disabled','class','hidden','style']
  });
  document.addEventListener('click',scan,true);
  scan();
})();
