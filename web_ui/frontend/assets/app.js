const ICONS = {
  messages:'<rect x="3" y="4" width="18" height="14" rx="4"/><path d="m7 18-3 3v-5M8 9h8M8 13h5"/>',
  library:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22.5z"/><path d="M4 5.5v17M8 7h8M8 11h8"/>',
  bookmark:'<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V22l-6-4-6 4z"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-1.1 1.1-2 1.3-2 3M12 17.5h.01"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
  message:'<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.7 8.7 0 0 1-3.4-.7L4 20l1.4-3.7A7.1 7.1 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z"/>',
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>', arrowright:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  graduation:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3.5 3 8.5 3 12 0v-5M22 9v6"/>',
  check:'<path d="m5 12 4 4L19 6"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
  more:'<circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  workflow:'<rect x="3" y="3" width="7" height="6" rx="1.5"/><rect x="14" y="15" width="7" height="6" rx="1.5"/><path d="M6.5 9v3h11v3M17.5 12l-3-3m3 3 3-3"/>',
  database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  brain:'<path d="M12 4.5a3 3 0 0 0-5.8 1.1A3.5 3.5 0 0 0 4 11.8a3.5 3.5 0 0 0 2 6.2 3 3 0 0 0 6 0zM12 4.5a3 3 0 0 1 5.8 1.1 3.5 3.5 0 0 1 2.2 6.2 3.5 3.5 0 0 1-2 6.2 3 3 0 0 1-6 0zM12 4v16"/>',
  'arrow-up-right':'<path d="M7 17 17 7M7 7h10v10"/>', 'shield-check':'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  paperclip:'<path d="m8 12.5 7.5-7.5a3 3 0 0 1 4.2 4.2l-9.2 9.2a5 5 0 0 1-7.1-7.1l9-9"/>',
  send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  play:'<path d="m8 5 12 7-12 7z"/>', external:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', sparkle:'<path d="m12 3 1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8zM19 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
  moon:'<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.7 8.7 0 1 0 20.5 14.2Z"/>' ,
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>', captions:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h4M7 14h3M14 10h3M14 14h3"/>'
};

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => {
    const name = el.getAttribute('data-icon');
    if (ICONS[name]) el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  });
}
hydrateIcons();

const THEME_KEY = 'syllablist.custom-ui.theme.v1';
function applyTheme(theme, animate = false) {
  const nextTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = nextTheme;
  document.documentElement.style.colorScheme = nextTheme;
  try { localStorage.setItem(THEME_KEY, nextTheme); } catch (_) { /* Theme still works for this page view. */ }

  const dark = nextTheme === 'dark';
  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.innerHTML = `<i data-icon="${dark ? 'sun' : 'moon'}"></i>`;
    hydrateIcons(toggle);
    toggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-pressed', String(dark));
  }
  const themeMeta = document.getElementById('theme-color');
  if (themeMeta) themeMeta.content = dark ? '#10121b' : '#f4f5f7';

  if (animate) {
    document.documentElement.classList.remove('theme-changing');
    // Restart the subtle icon/colour transition when the toggle is used repeatedly.
    void document.documentElement.offsetWidth;
    document.documentElement.classList.add('theme-changing');
    window.setTimeout(() => document.documentElement.classList.remove('theme-changing'), 420);
  }
}

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'syllablist.custom-ui.conversations.v1';
const SAVED_KEY = 'syllablist.custom-ui.saved.v1';
const ACTIVE_KEY = 'syllablist.custom-ui.active.v1';
const state = {
  conversations: readStorage(STORAGE_KEY, []),
  saved: readStorage(SAVED_KEY, []),
  activeId: localStorage.getItem(ACTIVE_KEY) || null,
  messages: [], currentSource: null, currentSources: [], videos: [], view: 'chats', busy: false,
};
if (state.activeId) {
  const active = state.conversations.find(c => c.id === state.activeId);
  if (active) state.messages = active.messages || [];
  else state.activeId = null;
}

function readStorage(key, fallback) { try { const value = JSON.parse(localStorage.getItem(key)); return Array.isArray(value) ? value : fallback; } catch { return fallback; } }
function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.conversations.slice(0, 60)));
  localStorage.setItem(SAVED_KEY, JSON.stringify(state.saved.slice(0, 120)));
  if (state.activeId) localStorage.setItem(ACTIVE_KEY, state.activeId); else localStorage.removeItem(ACTIVE_KEY);
  $('saved-count-dot').classList.toggle('visible', state.saved.length > 0);
}
function uid() { return `${Date.now().toString(36)}${Math.random().toString(36).slice(2,7)}`; }
function escapeHTML(text='') { return String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function formatTime(date = new Date()) { return date.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); }
function ago(iso) { const d = new Date(iso || Date.now()); const diff = Date.now()-d.getTime(); if (diff < 60000) return 'Now'; if (diff < 3600000) return `${Math.floor(diff/60000)}m`; if (diff < 86400000) return `${Math.floor(diff/3600000)}h`; return d.toLocaleDateString([], {month:'short',day:'numeric'}); }
function thumbnail(videoId) { return videoId ? `https://img.youtube.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg` : ''; }
function renderText(text='') {
  let safe = escapeHTML(text);
  safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>');
  safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const lines = safe.split(/\n/); let html='', inList=false;
  for (const line of lines) {
    const match = line.match(/^\s*(?:[-*]|\d+\.)\s+(.+)$/);
    if (match) { if (!inList) {html+='<ul>';inList=true;} html+=`<li>${match[1]}</li>`; }
    else { if (inList) {html+='</ul>';inList=false;} if (line.trim()) html+=`<p>${line}</p>`; }
  }
  if (inList) html+='</ul>';
  return html || '<p></p>';
}
function persistActiveConversation() {
  if (!state.activeId) return;
  const convo = state.conversations.find(c => c.id === state.activeId);
  if (convo) { convo.messages = state.messages; convo.updatedAt = new Date().toISOString(); }
  state.conversations.sort((a,b) => new Date(b.updatedAt)-new Date(a.updatedAt));
  persist(); renderConversationList();
}
function newConversation() {
  state.activeId = null; state.messages = []; state.currentSources = []; state.currentSource = null;
  state.view = 'chats';
  setActiveRail(); renderMainView(); renderConversationList(); renderPlayer();
  $('message-input').focus();
}
function chooseConversation(id) {
  const convo = state.conversations.find(c => c.id === id); if (!convo) return;
  state.activeId = id; state.messages = convo.messages || []; state.view = 'chats';
  const lastAssistant = [...state.messages].reverse().find(m => m.role === 'assistant');
  state.currentSources = lastAssistant?.sources || [];
  if (state.currentSources.length) state.currentSource = state.currentSources[0]; else state.currentSource = null;
  persist(); setActiveRail(); renderMainView(); renderConversationList(); renderPlayer();
}
function setActiveRail() { document.querySelectorAll('.rail-button[data-view]').forEach(btn=>btn.classList.toggle('active',btn.dataset.view===state.view)); }
function renderConversationList() {
  const query = $('conversation-search').value.trim().toLowerCase();
  const list = state.conversations.filter(c => !query || c.title.toLowerCase().includes(query) || (c.messages||[]).some(m => m.content?.toLowerCase().includes(query)));
  $('conversation-count').textContent = state.conversations.length;
  $('sidebar-empty').classList.toggle('hidden', list.length>0 || !!query);
  $('conversation-list').innerHTML = list.map(c => {
    const last = [...(c.messages||[])].reverse().find(m=>m.role==='assistant'||m.role==='user');
    const preview = last?.content || 'New learning session';
    const selected = c.id===state.activeId;
    return `<button class="conversation-row ${selected?'active':''}" data-conversation="${escapeHTML(c.id)}"><span class="conversation-avatar ${selected?'':'purple'}">${escapeHTML((c.title||'S').slice(0,1).toUpperCase())}<i class="online-dot"></i></span><span class="conversation-copy"><span class="conversation-name-line"><span class="conversation-name">${escapeHTML(c.title)}</span><span class="conversation-time">${ago(c.updatedAt)}</span></span><span class="conversation-preview-line"><span class="conversation-preview">${escapeHTML(preview.slice(0,70))}</span></span></span></button>`;
  }).join('');
}
function renderMainView() {
  const welcome = $('welcome-state'), messages = $('message-list');
  if (state.view==='chats') {
    $('sidebar-heading').textContent='Messages';
    welcome.classList.toggle('hidden', state.messages.length>0);
    messages.innerHTML = state.messages.map(renderMessage).join('');
    hydrateIcons(messages);
    $('composer-form').classList.remove('hidden');
    requestAnimationFrame(()=>{ $('chat-scroll').scrollTop=$('chat-scroll').scrollHeight; });
  } else if (state.view==='library') {
    welcome.classList.add('hidden'); $('composer-form').classList.add('hidden');
    messages.innerHTML = renderLibrary();
    hydrateIcons(messages);
    bindLibrarySearch();
  } else if (state.view==='saved') {
    welcome.classList.add('hidden'); $('composer-form').classList.add('hidden');
    messages.innerHTML = renderSaved();
    hydrateIcons(messages);
  }
}
function renderMessage(message) {
  const isUser = message.role==='user';
  const avatar = isUser ? '' : `<div class="message-avatar"><svg viewBox="0 0 32 32"><path d="M16 3.5 18.5 12l8.5 4-8.5 3.2L16 28.5l-3-9.3L4.5 16l8.5-4L16 3.5Z" fill="currentColor"/></svg></div>`;
  const sources = !isUser && message.sources?.length ? `<div class="source-block"><div class="source-block-head"><svg viewBox="0 0 24 24"><path d="M4 5h16M4 12h10M4 19h7"/><circle cx="18" cy="12" r="2"/></svg> SOURCES FROM YOUR COURSE <span>· ${message.sources.length}</span></div>${message.sources.map((s,i)=>sourceCard(s,i)).join('')}</div>` : '';
  const typing = message.typing ? '<div class="typing-indicator"><span></span><span></span><span></span></div>' : '';
  const error = message.error ? `<div class="error-note">${escapeHTML(message.error)}</div>` : '';
  return `<div class="message-row ${isUser?'user':'assistant'}">${avatar}<div class="message-stack"><div class="message-bubble">${message.content ? renderText(message.content) : typing}${error}${sources}</div><div class="message-meta">${escapeHTML(message.time||'')}${isUser?'<span class="read-check">✓✓</span>':''}</div></div></div>`;
}
function sourceCard(s,i) {
  const exists = state.saved.some(x=>x.key===sourceKey(s));
  const thumb = s.videoId ? `<img class="source-thumb" src="${thumbnail(s.videoId)}" alt="" loading="lazy" onerror="this.style.display='none'"/>` : '<div class="source-thumb-fallback"><svg viewBox="0 0 24 24"><path d="m8 5 12 7-12 7z"/></svg></div>';
  return `<div class="source-card">${thumb}<div class="source-copy"><div class="source-title">${escapeHTML(s.title||'Course video')}</div><div class="source-subline">${escapeHTML(s.timestamp||'00:00')} · ${escapeHTML(s.playlist||'Course source')}</div></div><div class="source-actions"><button class="source-play" data-play="${escapeHTML(sourceKey(s))}" title="Play from ${escapeHTML(s.timestamp)}"><i data-icon="play"></i>${escapeHTML(s.timestamp||'Play')}</button><button class="source-save ${exists?'saved':''}" data-save="${escapeHTML(sourceKey(s))}" title="${exists?'Saved':'Save timestamp'}"><i data-icon="bookmark"></i></button></div></div>`;
}
function sourceKey(s) { return `${s.videoId||s.videoUrl||s.title}:${s.timestampSeconds||0}`; }
function renderPlayer() {
  const placeholder=$('player-placeholder'), active=$('player-active');
  if (!state.currentSource || !state.currentSource.videoId) {
    placeholder.classList.remove('hidden'); active.classList.add('hidden');
  } else {
    placeholder.classList.add('hidden'); active.classList.remove('hidden');
    const s=state.currentSource; const id=encodeURIComponent(s.videoId); const secs=Math.max(0,Number(s.timestampSeconds)||0);
    const frame=$('video-frame');
    const embed=`https://www.youtube-nocookie.com/embed/${id}?start=${secs}&autoplay=1&rel=0&modestbranding=1`;
    if (frame.dataset.video!==`${s.videoId}:${secs}`) { frame.innerHTML=`<iframe src="${embed}" title="${escapeHTML(s.title||'Course video')}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`; frame.dataset.video=`${s.videoId}:${secs}`; }
    $('playing-title').textContent=s.title||'Course video'; $('playing-playlist').textContent=s.playlist||'AI Engineering Course'; $('playing-time').textContent=s.timestamp||'00:00';
    $('open-youtube').href=s.videoUrl ? withTimestamp(s.videoUrl,secs) : `https://www.youtube.com/watch?v=${id}&t=${secs}s`;
    const saved=state.saved.some(x=>x.key===sourceKey(s)); $('save-current').classList.toggle('saved',saved); $('save-current').innerHTML=`<svg viewBox="0 0 24 24"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V22l-6-4-6 4z"/></svg> ${saved?'Saved':'Save moment'}`;
  }
  const sources=state.currentSources||[]; $('source-count').textContent=sources.length;
  $('related-list').innerHTML=sources.length ? sources.map((s,i)=>`<button class="related-item ${state.currentSource&&sourceKey(state.currentSource)===sourceKey(s)?'selected':''}" data-related="${escapeHTML(sourceKey(s))}"><span class="related-number">${String(i+1).padStart(2,'0')}</span><span class="related-copy"><strong>${escapeHTML(s.title||'Course video')}</strong><span>${escapeHTML(s.playlistPosition?`Lecture ${s.playlistPosition}`:'Course source')}</span></span><span class="related-time">${escapeHTML(s.timestamp||'00:00')}</span></button>`).join('') : '<div class="related-empty"><i data-icon="clock"></i><span>Timestamped sources will appear here after your first question.</span></div>';
  $('related-list').querySelectorAll('[data-icon]').forEach(el=>{const n=el.dataset.icon;if(ICONS[n])el.innerHTML=`<svg viewBox="0 0 24 24">${ICONS[n]}</svg>`;});
}
function withTimestamp(url,secs) { try { const u=new URL(url); u.searchParams.set('t',`${secs}s`); return u.toString(); } catch { return url; } }
function playSource(key) {
  const allMessageSources=state.messages.flatMap(m=>m.sources||[]);
  const s=[...state.currentSources,...allMessageSources,...state.saved].find(x=>sourceKey(x)===key);
  if (!s) return;
  state.currentSource=s; renderPlayer();
  if (window.innerWidth<900) $('lesson-panel').scrollIntoView({behavior:'smooth'});
}
function saveSource(s) {
  const key=sourceKey(s); const index=state.saved.findIndex(x=>x.key===key);
  if (index>=0) { state.saved.splice(index,1); toast('Removed from saved moments'); }
  else { state.saved.unshift({...s,key,savedAt:new Date().toISOString()}); toast('Timestamp saved for later'); }
  persist(); renderMainView(); renderPlayer();
}
function renderLibrary() {
  const cards=state.videos.map((v,i)=>`<article class="library-card" data-video-card="${escapeHTML(v.videoId)}"><div class="library-thumb">${v.videoId?`<img src="${thumbnail(v.videoId)}" alt="" loading="lazy" onerror="this.style.display='none'"/>`:''}<span class="library-order">LECTURE ${String(v.playlistPosition||i+1).padStart(2,'0')}</span></div><div class="library-card-copy"><strong>${escapeHTML(v.title)}</strong><span>${escapeHTML(v.playlist||'AI Engineering Course')}</span><button data-play-video="${escapeHTML(v.videoId)}">Open lecture <span>↗</span></button></div></article>`).join('');
  return `<div class="library-view"><div class="content-view-title"><div><div class="eyebrow">YOUR COURSE MATERIAL</div><h2>Course library</h2><p>Browse the videos connected to your transcript index.</p></div><label class="search-box view-search"><i data-icon="search"></i><input id="library-search" placeholder="Find a lecture" type="search"/></label></div><div class="library-grid" id="library-grid">${cards||'<p>No course videos found. Check data/video_manifest.json.</p>'}</div></div>`;
}
function bindLibrarySearch() { const input=$('library-search'); if(!input)return; input.addEventListener('input',()=>{const q=input.value.toLowerCase();document.querySelectorAll('.library-card').forEach(card=>card.classList.toggle('hidden',!card.textContent.toLowerCase().includes(q)));}); }
function renderSaved() {
  const items=state.saved.map(s=>`<div class="saved-row">${s.videoId?`<img src="${thumbnail(s.videoId)}" alt=""/>`:''}<div class="saved-row-copy"><strong>${escapeHTML(s.title||'Course video')}</strong><span>${escapeHTML(s.timestamp||'00:00')} · ${escapeHTML(s.playlist||'Course source')}</span></div><div class="saved-actions"><button data-saved-play="${escapeHTML(s.key)}">Play moment</button><button data-saved-remove="${escapeHTML(s.key)}">Remove</button></div></div>`).join('');
  return `<div class="saved-view"><div class="content-view-title"><div><div class="eyebrow">YOUR BOOKMARKS</div><h2>Saved moments</h2><p>Jump back to the exact lecture timestamp whenever you need it.</p></div></div>${items||'<div class="saved-empty"><i data-icon="bookmark"></i><strong>No saved moments yet</strong><span>Use the bookmark icon on any source to keep it here.</span></div>'}</div>`;
}
function toast(message) { const el=document.createElement('div');el.className='toast';el.textContent=message;$('toast-region').appendChild(el);setTimeout(()=>el.remove(),2600); }
function addUserMessage(text) { state.messages.push({id:uid(),role:'user',content:text,time:formatTime()}); }
async function sendMessage(raw) {
  const question=raw.trim(); if(!question||state.busy)return;
  if(state.view!=='chats') {state.view='chats';setActiveRail();}
  $('message-input').value='';autoResize();
  if(!state.activeId) {
    state.activeId=uid();
    state.conversations.unshift({id:state.activeId,title:question.slice(0,42)+(question.length>42?'…':''),messages:[],updatedAt:new Date().toISOString()});
  }
  addUserMessage(question);
  const assistant={id:uid(),role:'assistant',content:'',sources:[],time:formatTime(),typing:true}; state.messages.push(assistant);
  state.busy=true; $('send-button').disabled=true; $('send-button').innerHTML='<span class="send-spinner"></span>'; $('message-input').disabled=true;
  persistActiveConversation(); renderMainView();
  const prior=state.messages.slice(0,-2).filter(m=>m.role==='user'||m.role==='assistant').map(m=>({role:m.role,content:m.content}));
  try {
    const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,history:prior})});
    if(!response.ok) throw new Error(`Backend returned HTTP ${response.status}`);
    const reader=response.body.getReader(), decoder=new TextDecoder(); let buffer='';
    while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let boundary;while((boundary=buffer.indexOf('\n\n'))>=0){const block=buffer.slice(0,boundary);buffer=buffer.slice(boundary+2);const line=block.split('\n').find(l=>l.startsWith('data:'));if(!line)continue;let event;try{event=JSON.parse(line.slice(5).trim())}catch{continue;}if(event.type==='sources'){assistant.sources=event.sources||[];state.currentSources=assistant.sources;state.currentSource=state.currentSources[0]||null;renderPlayer();renderMainView();}else if(event.type==='token'){assistant.typing=false;assistant.content+=event.text;renderMainView();}else if(event.type==='error'){assistant.typing=false;assistant.error=event.message;renderMainView();}else if(event.type==='done'){assistant.typing=false;}}
    }
    assistant.typing=false;
    if(!assistant.content&&!assistant.error) assistant.content='I did not receive a response. Please try again.';
  } catch(error) {
    assistant.typing=false;assistant.error=`Could not reach the Syllablist backend. Make sure the local server is running. (${error.message})`;
  } finally {
    state.busy=false; $('send-button').disabled=false; $('send-button').innerHTML='<svg viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>'; $('message-input').disabled=false;
    assistant.time=formatTime(); state.currentSources=assistant.sources||[]; persistActiveConversation(); renderMainView(); renderPlayer(); $('message-input').focus();
  }
}
function autoResize(){const el=$('message-input');el.style.height='auto';el.style.height=Math.min(el.scrollHeight,115)+'px';}
async function checkHealth(){try{const r=await fetch('/api/health');if(!r.ok)throw new Error();const d=await r.json();$('connection-pill').classList.add('online');$('connection-label').textContent='Backend ready';}catch{$('connection-pill').classList.add('offline');$('connection-label').textContent='Backend offline';}}
async function loadVideos(){try{const r=await fetch('/api/videos');const d=await r.json();state.videos=d.videos||[];}catch{state.videos=[];}}

// Navigation and delegated controls.
document.querySelectorAll('.rail-button[data-view]').forEach(btn=>btn.addEventListener('click',()=>{state.view=btn.dataset.view;setActiveRail();renderMainView();$('sidebar-heading').textContent=state.view==='library'?'Course library':state.view==='saved'?'Saved moments':'Messages';}));
$('new-chat').addEventListener('click',newConversation);$('empty-new-chat').addEventListener('click',newConversation);
$('conversation-search').addEventListener('input',renderConversationList);
$('conversation-list').addEventListener('click',e=>{const btn=e.target.closest('[data-conversation]');if(btn)chooseConversation(btn.dataset.conversation);});
$('composer-form').addEventListener('submit',e=>{e.preventDefault();sendMessage($('message-input').value);});
$('message-input').addEventListener('input',autoResize);$('message-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage(e.currentTarget.value);}});
document.querySelectorAll('[data-prompt]').forEach(btn=>btn.addEventListener('click',()=>sendMessage(btn.dataset.prompt)));
document.addEventListener('click',e=>{
  const play=e.target.closest('[data-play]');if(play){playSource(play.dataset.play);return;}
  const save=e.target.closest('[data-save]');if(save){const s=[...state.currentSources].find(x=>sourceKey(x)===save.dataset.save);if(s)saveSource(s);return;}
  const related=e.target.closest('[data-related]');if(related){playSource(related.dataset.related);renderPlayer();return;}
  const playVideo=e.target.closest('[data-play-video]');if(playVideo){const v=state.videos.find(x=>x.videoId===playVideo.dataset.playVideo);if(v){state.currentSource={...v,timestamp:'00:00',timestampSeconds:0,excerpt:''};renderPlayer();toast('Lecture opened at the beginning');}return;}
  const card=e.target.closest('[data-video-card]');if(card&&!e.target.closest('button')){const v=state.videos.find(x=>x.videoId===card.dataset.videoCard);if(v){state.currentSource={...v,timestamp:'00:00',timestampSeconds:0};renderPlayer();}return;}
  const savedPlay=e.target.closest('[data-saved-play]');if(savedPlay){playSource(savedPlay.dataset.savedPlay);return;}
  const savedRemove=e.target.closest('[data-saved-remove]');if(savedRemove){const idx=state.saved.findIndex(x=>x.key===savedRemove.dataset.savedRemove);if(idx>=0)state.saved.splice(idx,1);persist();renderMainView();renderPlayer();toast('Saved moment removed');}
});
$('save-current').addEventListener('click',()=>{if(state.currentSource)saveSource(state.currentSource);});
$('attach-info').addEventListener('click',()=>toast('Answers are grounded in your indexed course transcripts.'));
function showAbout(){ $('modal-backdrop').classList.remove('hidden'); }
function hideAbout(){ $('modal-backdrop').classList.add('hidden'); }
$('about-button').addEventListener('click',showAbout);$('help-button').addEventListener('click',showAbout);$('modal-close').addEventListener('click',hideAbout);$('modal-done').addEventListener('click',hideAbout);$('modal-backdrop').addEventListener('click',e=>{if(e.target===$('modal-backdrop'))hideAbout();});$('more-button').addEventListener('click',()=>toast('Your conversations are stored locally in this browser.'));
$('player-menu').addEventListener('click',()=>toast('Choose a timestamped source to change the lecture.'));
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('conversation-search').focus();}});

const themeToggle = $('theme-toggle');
if (themeToggle) themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next, true);
  toast(`${next === 'dark' ? 'Dark' : 'Light'} mode enabled`);
});
applyTheme(document.documentElement.dataset.theme || 'light');

renderConversationList();renderMainView();renderPlayer();persist();checkHealth();loadVideos();
