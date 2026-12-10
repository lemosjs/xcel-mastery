import {shuffle,validItem} from './model.js';
import {practiceSounds} from './sound.js';
const $=id=>document.getElementById(id);
if(new URLSearchParams(location.search).has('embedded')) document.body.classList.add('embedded');
const sound = practiceSounds($('sound'));
if(window.parent!==window) parent.postMessage('mastery-ready','https://my.xcelsolutions.com');
let items=[],queue=[],index=0,missed=[],correct=0,answered=false,sessionId;
const say=(text,error=false)=>{$('status').textContent=text;$('status').classList.toggle('error',error);};
async function send(message){const result=await chrome.runtime.sendMessage(message);if(!result?.ok)throw Error(result?.error || 'Unable to save. Try reopening the extension.');return result;}
function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function view(name){for(const id of ['home','practice','summary'])$(id).hidden=id!==name;}
let mode='unmastered', filtered=[], fingerprint='';
const names={unmastered:'Learning',due:'Due',all:'All'};
const set=k=>items.filter(q=>k==='all'||(k==='due'?q.mastered && q.dueAt<=Date.now():!q.mastered));
const answer=q=>q.choices.find(c=>c.id===q.correctId).text;
const explain=q=>q.explanation.replace(/^Incorrect[.!]\s*(?:The correct answer is\s*["“].*?["”]\.?\s*)?/i,'');
async function load(){
  items=(await send({type:'list'})).items;
  const token=JSON.stringify(items)+set('due').length;
  if(token!==fingerprint){fingerprint=token;render();}
}
function render(){
  const mastered=items.length-set('unmastered').length;
  $('stats').replaceChildren(element('b',items.length),' saved  ·  ',element('b',mastered),' mastered');
  for(const [key,name] of Object.entries(names)){
    const btn=$(key);
    btn.textContent=name+'  '+set(key).length;
    btn.setAttribute('aria-pressed',key===mode);
    btn.onclick=()=>{mode=key;$('search').value='';render();};
  }
  $('export').disabled=!items.length;
  $('setName').textContent={unmastered:'Learning',due:'Due today',all:'All questions'}[mode];
  $('hint').textContent=mode==='due'?'Mastered questions return at increasing intervals.':'Fill all three dots by answering correctly three times in a row.';
  bank();
}
function bank(){
  const term=$('search').value.trim().toLowerCase();
  filtered=set(mode).filter(q=>(q.prompt+' '+q.explanation+' '+answer(q)).toLowerCase().includes(term)).sort((a,b)=>(b.lastSeen||0)-(a.lastSeen||0));
  $('start').disabled=!filtered.length;
  $('start').textContent=filtered.length?'Start quiz  ·  '+filtered.length+'  →':'Start quiz';
  const open=new Set([...$('bank').querySelectorAll('details[open]')].map(e=>e.dataset.id));
  $('bank').replaceChildren(...filtered.map((q,i)=>{
    const d=element('details',undefined,'bankItem'), title=element('summary'),dots=element('span',undefined,'dots');
    d.dataset.id=q.id;d.open=open.has(q.id);
    dots.setAttribute('role','img');dots.setAttribute('aria-label',(q.streak||0)+' correct in a row');
    for(let j=0;j<3;j++)dots.append(element('i',undefined,q.streak>j?'filled':''));
    title.append(element('span',String(i+1).padStart(2,'0'),'num'),element('span',q.prompt),dots);
    const notes=element('div',undefined,'notes'), selected=q.choices.find(c=>c.id===q.selectedId);
    notes.append(element('b',answer(q)),element('p',explain(q)));
    if(selected)notes.append(element('p','You chose “'+selected.text+'” on XCEL.'));
    notes.append(element('small',(q.misses||1)+' XCEL '+(q.misses>1?'misses':'miss')+' · '+(q.mastered?'Mastered':(q.streak||0)+' of 3 correct in a row')));
    d.append(title,notes);return d;
  }));
  if(!filtered.length)$('bank').append(element('p',!items.length?'Missed answers appear here when XCEL shows your feedback. Revisit earlier results to save them.':term?'No matches. Try another search.':mode==='due'?'No reviews due. Your first review is one day after mastery.':'You mastered every question. Select All to practice again.'));
}
$('start').onclick=()=>start(filtered);
$('repeat').onclick=()=>start(queue);
$('connect').onclick=()=>send({type:'connect'}).then(r=>say(r.count?'Reconnected. Check the corner of your XCEL quiz.':'Open your XCEL quiz and allow site access in Brave, then try again.')).catch(e=>say(e.message,true));
function start(list){if(!list.length)return;queue=shuffle(list);index=0;missed=[];correct=0;sessionId=crypto.randomUUID();say('');view('practice');question();}
function question(){
  window.scrollTo(0,0);$('prompt').focus({preventScroll:true});answered=false;const q=queue[index];$('progress').textContent=`QUESTION ${index+1} OF ${queue.length}`;$('meter').max=queue.length;$('meter').value=index;$('prompt').textContent=q.prompt;
  $('answers').replaceChildren(...shuffle(q.choices).map((c,n)=>{const l=element('label',undefined,'choice');const input=element('input');input.type='radio';input.name='choice';input.value=c.id;input.required=true;l.append(input,element("b",String(n+1)),element('span',c.text));return l;}));
  $('feedback').hidden=true;$('submit').hidden=false;$('submit').disabled=false;$('next').hidden=true;$('next').textContent=index+1===queue.length?'See results':'Next question';
}
$('answers').addEventListener('submit',async e=>{
  e.preventDefault();if(answered)return;const choiceId=new FormData(e.currentTarget).get('choice');if(!choiceId)return;answered=true;sound.prepare();$('exit').disabled=true;$('submit').disabled=true;
  try{
    const q=queue[index];const result=await send({type:'review',id:q.id,choiceId,eventId:sessionId+':'+index});const right=choiceId===q.correctId;sound.play(!right?'miss':result.item.streak===3?'mastery':'correct');if(right)correct++;else missed.push(result.item);
    for(const input of $('answers').querySelectorAll('input')){input.disabled=true;if(input.value===q.correctId || input.checked)input.nextElementSibling.textContent=input.value===q.correctId?'✓':'×';input.parentElement.classList.toggle('right',input.value===q.correctId);input.parentElement.classList.toggle('wrong',!right && input.value===choiceId);}
    $('feedback').replaceChildren(element('h3',right?'Correct':'Incorrect'),element('p','Correct answer: '+q.choices.find(c=>c.id===q.correctId).text),element('p',explain(q)),element('p',`${result.item.streak} correct in a row${result.item.mastered?' · Mastered':''}`));$('feedback').hidden=false;$('submit').hidden=true;$('next').hidden=false;$('meter').value=index+1;$('next').focus({preventScroll:true});$('feedback').scrollIntoView({block:'nearest'});
  }catch(err){answered=false;$('submit').disabled=false;say(err.message,true);}finally{$('exit').disabled=false;}
});
$('next').onclick=()=>{if(!answered)return;index++;if(index<queue.length)question();else{sound.prepare();sound.play(missed.length?'complete':'perfect');view('summary');window.scrollTo(0,0);$('score').focus();$('score').textContent=`${Math.round(correct/queue.length*100)}% · ${correct} of ${queue.length}`;$('summaryText').textContent=missed.length?`${missed.length} question(s) need another pass. Your progress has been saved.`:'Perfect session. Keep practicing until every question has a three-answer streak.';$('retry').hidden=!missed.length;load().catch(e=>say(e.message,true));}};
$('retry').onclick=()=>start(missed);$('homeButton').onclick=()=>view('home');$('exit').onclick=async()=>{view('home');await load().catch(e=>say(e.message,true));};
$('search').oninput=bank;
$('export').onclick=async()=>{try{await load();const blob=new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),items},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=element('a');a.href=url;a.download='xcel-mastery-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){say(e.message,true);}};
$('import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>25000000)throw Error('Backup is too large (maximum 25 MB).');const data=JSON.parse(await file.text());if(data.version!==1 || !Array.isArray(data.items) || !data.items.every(validItem))throw Error('This is not a valid XCEL Mastery backup.');await send({type:'import',items:data.items});await load();say('Backup imported. Existing questions and progress were kept.');}catch(err){say(err.message,true);}finally{e.target.value='';}};
load().catch(e=>say(e.message,true));
// Refresh the dashboard as the user answers questions in another tab.
setInterval(()=>{if(!$('home').hidden)load().catch(e=>say(e.message,true));},5000);

chrome.runtime.onMessage.addListener(m=>{if(m.type==='changed')load().catch(e=>say(e.message,true));});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&window.parent!==window)parent.postMessage('minimize-deck','https://my.xcelsolutions.com');});
// Quiz shortcuts: 1–9 picks a choice, Enter checks the answer, then Enter again moves on.
// Returns true when the key was used.
function shortcut(key,repeat){
  if($('practice').hidden)return false;
  const inputs=[...$('answers').querySelectorAll('input')];
  if(/^[1-9]$/.test(key)){const input=inputs[key-1];if(!input||input.disabled)return false;input.checked=true;input.focus({preventScroll:true});return true;}
  if(key!=='Enter')return false;
  if(repeat)return true;
  if(!$('next').hidden)$('next').click();
  else if(!answered&&inputs.some(i=>i.checked))$('answers').requestSubmit();
  return true;
}
document.addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&shortcut(e.key,e.repeat))e.preventDefault();});
// The XCEL page forwards these keys while the embedded deck is open but not focused.
window.addEventListener('message',e=>{if(e.source===window.parent&&e.origin==='https://my.xcelsolutions.com'&&e.data?.type==='mastery-key')shortcut(e.data.key,e.data.repeat);});
