import {transaction,getAll} from './db.js';
import {review,validItem} from './model.js';
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:chrome.runtime.getURL('dashboard.html')}));
// Attach to an already open course on installation, without refreshing the exam.
async function attach() {
  const tabs=await chrome.tabs.query({url:'https://my.xcelsolutions.com/*'});
  let count=0;
  for (const tab of tabs) {try {await chrome.scripting.executeScript({target:{tabId:tab.id,allFrames:true},files:['extractor.js','widget.js','capture.js']});count++;}catch{}}
  return count;
}
chrome.runtime.onInstalled.addListener(attach);
async function digest(s) {return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
async function handle(message,sender) {
  const internal=sender.url?.startsWith(chrome.runtime.getURL(''));
  if (message.type==='signal' && sender.tab && sender.origin==='https://my.xcelsolutions.com') {
    await chrome.tabs.sendMessage(sender.tab.id,{type:'indicator',value:message.value},{frameId:0}).catch(()=>{});
    return {ok:true};
  }
  if (message.type==='capture') {
    if (!sender.tab || new URL(sender.url).origin!=='https://my.xcelsolutions.com') throw Error('Invalid capture source');
    const q=message.item;if(!validItem(q) || !q.choices.some(c=>c.id===q.selectedId)) throw Error('Invalid question');
    const id=await digest(q.prompt.toLowerCase().replace(/\s+/g,' ').trim()+'|'+q.choices.map(c=>c.text.toLowerCase()).sort().join('|'));
    // Per-document identity prevents revisiting feedback from inflating mistake counts.
    const launch=new URL(sender.tab.url || sender.url).searchParams.get('configuration')?.match(/LaunchedOn[|]([0-9]+)/)?.[1];
    const eventId=await digest([sender.tab.id,launch || sender.documentId || sender.frameId,id,q.selectedId].join('|'));
    const now=Date.now();
    return transaction(['questions','events'],(tx,done)=>{
      const events=tx.objectStore('events');const seen=events.get(eventId);
      seen.onsuccess=()=>{
        if(seen.result) {done({ok:true,duplicate:true});return;}
        events.put({id:eventId,at:now});
        const store=tx.objectStore('questions');const request=store.get(id);
        request.onsuccess=()=>{
          const previous=request.result;
          if(launch && previous?.recoveredLaunch===launch && previous.selectedId===q.selectedId) {
            done({ok:true,duplicate:true});return;
          }
          if(q.selectedId!==q.correctId) store.put({...previous,...q,id,streak:0,mastered:false,dueAt:now,firstSeen:previous?.firstSeen || now,lastSeen:now,misses:(previous?.misses || 0)+1});
          done({ok:true});
        };
      };
    });
  }
  if(!internal) throw Error('Invalid source');
  if(message.type==='connect'){return {ok:true,count:await attach()};}
  if(message.type==='list') return {ok:true,items:await getAll()};
  if(message.type==='review') return transaction(['questions','events'],(tx,done)=>{
    if(typeof message.eventId!=='string' || message.eventId.length>200) {done({ok:false,error:'Invalid review'});return;}
    const events=tx.objectStore('events'),eventId='review:'+message.eventId,seen=events.get(eventId);
    seen.onsuccess=()=>{
      if(seen.result){done({ok:true,item:seen.result.item});return;}
      const store=tx.objectStore('questions'),req=store.get(message.id);
      req.onsuccess=()=>{
        if(!req.result){done({ok:false,error:'Question no longer exists'});return;}
        if(!req.result.choices.some(c=>c.id===message.choiceId)){done({ok:false,error:'Invalid answer'});return;}
        const item=review(req.result,message.choiceId===req.result.correctId);store.put(item);events.put({id:eventId,item});done({ok:true,item});
      };
    };
  });
  if(message.type==='import') {
    if(!Array.isArray(message.items) || message.items.length>10000 || !message.items.every(validItem)) throw Error('Invalid backup');
    // Recompute identifiers and sanitize progress rather than trusting imported fields.
    const items=await Promise.all(message.items.map(async q=>({...q,id:await digest(q.prompt.toLowerCase().replace(/\s+/g,' ').trim()+'|'+q.choices.map(c=>c.text.toLowerCase()).sort().join('|')),streak:Math.max(0,Math.min(100,Number(q.streak)||0)),mastered:Number(q.streak)>=3,dueAt:Number(q.dueAt)||Date.now()})));
    return transaction(['questions'],(tx,done)=>{const s=tx.objectStore('questions');for(const q of items){const req=s.get(q.id);req.onsuccess=()=>{if(!req.result)s.put(q);};}done({ok:true});});
  }
  throw Error('Unknown action');
}
chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{handle(message,sender).then(result=>{
  sendResponse(result);
  if(result.ok && ['capture','review','import'].includes(message.type)) chrome.runtime.sendMessage?.({type:'changed'}).catch(()=>{});
}).catch(e=>sendResponse({ok:false,error:e.message}));return true;});

