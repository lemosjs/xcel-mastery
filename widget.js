(() => {
  if (window.top!==window || globalThis.__masteryPanel) return;
  globalThis.__masteryPanel=true;
  // Discard the inactive launcher left by an older extension context after reload.
  document.getElementById('xcel-mastery-widget')?.remove();
  const host=document.createElement('div');
  host.id='xcel-mastery-widget';
  host.style.cssText='all:initial;position:fixed;right:14px;bottom:min(82px,12vh);z-index:2147483647;pointer-events:none';
  const root=host.attachShadow({mode:'closed'});
  root.innerHTML=`<style>
  *{box-sizing:border-box;font:600 14px "Avenir Next","Segoe UI",sans-serif;color:#19233b}
  button,a{cursor:pointer;border:none;background:none;min-height:44px;display:inline-flex;align-items:center;justify-content:center}
  :focus-visible{outline:3px solid #214ccb;outline-offset:2px}
  #panel{position:absolute;right:0;bottom:56px;width:min(448px,100vw - 28px);height:min(670px,88dvh - 74px);display:flex;flex-direction:column;border:1px solid #ccd3df;border-radius:20px;overflow:hidden;background:#f8f8f5;box-shadow:0 18px 54px #18244730,0 4px 12px #18244718;transform-origin:bottom right;pointer-events:auto}
  #panel[inert]{opacity:0;transform:translateY(5px) scale(.97);pointer-events:none}
  #panel.pointer{transition:opacity 155ms cubic-bezier(.23,1,.32,1),transform 180ms cubic-bezier(.23,1,.32,1)}
  header{display:flex;align-items:center;gap:8px;padding:4px 8px 4px 18px;border-bottom:1px solid #d8dde5;background:white}
  strong{flex:1;font-size:16px;font-weight:700}a{color:#214ccb;text-decoration:none}#close{width:44px;font-size:23px}
  iframe{border:0;width:100%;flex:1;min-height:0}
  #launcher{pointer-events:auto;border-radius:24px;border:1px solid #ccd3df;background:white;padding:0 14px;gap:9px;box-shadow:0 3px 16px #18244720}
  #state{font-size:12px;color:#525f75;border-left:1px solid #d8dde5;padding-left:9px}
  #state.good{color:#176247}#state.bad{color:#a33c32}
  svg{width:21px;height:25px}
  button:active{background:#edf2ff!important}
  @media(prefers-reduced-motion:reduce){#panel.pointer{transition:opacity 100ms linear}#panel[inert]{transform:none}}
  </style><section id="panel" aria-label="Practice panel" inert><header><strong>XCEL Mastery</strong><a target="_blank" rel="noopener noreferrer">Full page ↗</a><button id="close" aria-label="Minimize">×</button></header></section>
  <button id="launcher" aria-controls="panel" aria-expanded="false"><svg viewBox="0 0 24 28" aria-hidden="true"><rect x="5" y="4" width="18" height="23" rx="4" fill="#abc2ff"/><g transform="rotate(-9 11 13)"><rect x="2" y="2" width="18" height="23" rx="4" fill="#214ccb"/><path d="M6 14l3 3 7-8" stroke="white" stroke-width="2" fill="none"/></g></svg>Mastery<span id="state" role="status">Waiting for quiz</span></button>`;
  const get=id=>root.getElementById(id);
  const panel=get('panel'), launcher=get('launcher'), close=get('close'), status=get('state');
  const url=chrome.runtime.getURL('dashboard.html');
  root.querySelector('a').href=url;
  let frame, fallback;
  function toggle(open,pointer=false){
    if(open&&!frame){
      frame=document.createElement('iframe');frame.title='Practice deck';frame.src=url+'?embedded=1';panel.append(frame);
      fallback=setTimeout(()=>{
        if(panel.querySelector('.notice'))return;
        const help=document.createElement('div');help.className='notice';
        help.style.cssText='padding:20px;line-height:1.6';
        help.textContent='If the deck stays blank, use Full page above to practice in a tab.';
        panel.insertBefore(help,frame);
      },3500);
    }
    panel.classList.toggle('pointer',pointer);
    panel.inert=!open;launcher.setAttribute('aria-expanded',String(open));
    // Focus the deck itself so quiz shortcuts (1–4, Enter) reach it.
    if(open)frame.focus({preventScroll:true});else launcher.focus({preventScroll:true});
  }
  launcher.onclick=e=>toggle(panel.inert,e.detail>0);
  close.onclick=e=>toggle(false,e.detail>0);
  root.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false);});
  window.addEventListener('message',e=>{if(!frame || e.source!==frame.contentWindow)return;if(e.data==='mastery-ready'){clearTimeout(fallback);panel.querySelector('.notice')?.remove();if(!panel.inert)frame.focus({preventScroll:true});}if(e.data==='minimize-deck')toggle(false);});
  // While the deck is open, send quiz keys pressed on the XCEL page to the deck instead.
  window.addEventListener('keydown',e=>{
    if(panel.inert||!frame||e.target===host||e.metaKey||e.ctrlKey||e.altKey||!/^([1-9]|Enter)$/.test(e.key))return;
    if(e.target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
    e.preventDefault();e.stopImmediatePropagation();
    frame.contentWindow.postMessage({type:'mastery-key',key:e.key,repeat:e.repeat},new URL(url).origin);
  },true);
  chrome.runtime.onMessage.addListener(m=>{
    if(m.type!=='indicator')return;
    const good=['Saved','In bank'].includes(m.value),bad=['Check capture','Save failed'].includes(m.value);
    launcher.setAttribute('aria-label','Mastery · '+m.value);
    status.textContent=(good?'✓ ':'')+m.value;
    status.className=good?'good':bad?'bad':'';
    launcher.title=bad?'Leave feedback visible and choose Reconnect XCEL in the deck.':'Open or minimize XCEL Mastery';
  });
  document.documentElement.append(host);
})();
