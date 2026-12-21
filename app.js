const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];

const demoVideoUrl = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
const videos = [
  {id:'v1',title:'Find your quiet place.',creator:'Maya Chen',initials:'MC',avatar:'pink',category:'Lifestyle',duration:'8:42',views:'18.4K views',age:'2 days ago',image:'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=900&auto=format&fit=crop',description:'A little reminder to slow down, take a breath, and look around. Sometimes the best ideas arrive when we make a little space.',likes:1240},
  {id:'v2',title:'A creative desk setup that actually works',creator:'Studio K',initials:'SK',avatar:'gold',category:'Design',duration:'12:08',views:'9.2K views',age:'5 hours ago',image:'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&auto=format&fit=crop',description:'A practical look at building a workspace that helps you focus and make better things.',likes:832},
  {id:'v3',title:'48 hours in the city that never sleeps',creator:'Noah Williams',initials:'NW',avatar:'blue',category:'Travel',duration:'16:24',views:'42K views',age:'1 week ago',image:'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900&auto=format&fit=crop',description:'Street walks, hidden cafés, and unexpected moments from a weekend city escape.',likes:3100},
  {id:'v4',title:'The future of everyday technology',creator:'Ethan Cole',initials:'EC',avatar:'orange',category:'Tech',duration:'10:15',views:'6.7K views',age:'1 day ago',image:'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=900&auto=format&fit=crop',description:'A simple tour of the small pieces of technology changing how we work and live.',likes:568},
  {id:'v5',title:'Soft light, simple moments',creator:'Nina Rose',initials:'NR',avatar:'purple',category:'Design',duration:'6:51',views:'15.1K views',age:'3 days ago',image:'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop',description:'A visual collection of calm spaces, thoughtful details, and warm natural light.',likes:2100},
  {id:'v6',title:'A playlist for the long way home',creator:'Ava Morgan',initials:'AM',avatar:'green',category:'Music',duration:'22:30',views:'31K views',age:'6 days ago',image:'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900&auto=format&fit=crop',description:'Music, memories, and a few songs to keep you company on the way home.',likes:2800},
  {id:'v7',title:'Build a life you do not need a break from',creator:'Maya Chen',initials:'MC',avatar:'pink',category:'Lifestyle',duration:'9:17',views:'7.8K views',age:'4 days ago',image:'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=900&auto=format&fit=crop',description:'Small habits and gentle routines for a more intentional everyday life.',likes:740},
  {id:'v8',title:'Colour theory in 5 useful minutes',creator:'Studio K',initials:'SK',avatar:'gold',category:'Design',duration:'5:09',views:'22K views',age:'2 weeks ago',image:'https://images.unsplash.com/photo-1507908708918-778587c9e563?w=900&auto=format&fit=crop',description:'A quick guide to choosing colours that work together and communicate a feeling.',likes:1900},
  {id:'v9',title:'A tiny guide to big ideas',creator:'Ethan Cole',initials:'EC',avatar:'orange',category:'Tech',duration:'11:42',views:'4.3K views',age:'12 hours ago',image:'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=900&auto=format&fit=crop',description:'How to turn a rough thought into a clear idea you can actually build.',likes:390}
];
const shorts = [
  {title:'Golden hour kind of day',creator:'Maya Chen',image:'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600&auto=format&fit=crop',caption:'Take the scenic route. ☀️'},
  {title:'Tiny desk refresh',creator:'Studio K',image:'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=600&auto=format&fit=crop',caption:'A little reset for a clearer mind.'},
  {title:'Weekend somewhere new',creator:'Noah W.',image:'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=600&auto=format&fit=crop',caption:'You deserve a little adventure.'}
];
let currentFilter = 'All';
let selectedChat = 'maya';
let currentChatName = 'Maya Chen';
let userVideos = JSON.parse(localStorage.getItem('socialgo_user_videos') || '[]');
let publishedVideos = []; // Loaded from the public content.json library
let liked = new Set(JSON.parse(localStorage.getItem('socialgo_liked') || '[]'));
let saved = new Set(JSON.parse(localStorage.getItem('socialgo_saved') || '[]'));
let history = JSON.parse(localStorage.getItem('socialgo_history') || '[]');
let followed = new Set(JSON.parse(localStorage.getItem('socialgo_followed') || '["Maya Chen","Noah Williams","Studio K"]'));
let activeVideoUrl = '';
let activeObjectUrls = [];

function allVideos(){ return [...userVideos, ...publishedVideos, ...videos]; }
function toast(message){ const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2400); }
function saveState(){ localStorage.setItem('socialgo_user_videos',JSON.stringify(userVideos));localStorage.setItem('socialgo_liked',JSON.stringify([...liked]));localStorage.setItem('socialgo_saved',JSON.stringify([...saved]));localStorage.setItem('socialgo_history',JSON.stringify(history));localStorage.setItem('socialgo_followed',JSON.stringify([...followed])); }
function avatarClass(name){ const found=allVideos().find(v=>v.creator===name); return found?.avatar || 'purple'; }
function avatarMarkup(v){ return `<span class="video-avatar avatar-${v.avatar||'purple'}">${v.initials||'SG'}</span>`; }
function cardMarkup(v){
  const likedClass=liked.has(v.id)?'liked':''; const savedClass=saved.has(v.id)?'saved':'';
  return `<article class="video-card" data-video-card="${v.id}">
    <div class="thumb-wrap"><img loading="lazy" src="${v.image || ''}" alt="${escapeHtml(v.title)}" onerror="this.style.opacity='.15';this.style.background='linear-gradient(135deg,#32254e,#1b4849)'" /><span class="thumb-duration">${v.duration||'NEW'}</span>${v.local?' <span class="thumb-live">YOUR UPLOAD</span>':''}</div>
    <div class="video-details">${avatarMarkup(v)}<div class="video-copy"><h3>${escapeHtml(v.title)}</h3><p>${escapeHtml(v.creator||'You')}</p><p class="video-meta">${v.views||'Preview'} · ${v.age||'Just now'}</p></div><button class="card-more" data-more="${v.id}" aria-label="More options">···</button></div>
    <div class="card-actions"><button class="card-action ${likedClass}" data-like="${v.id}">♡ ${formatCount(v.likes||0)}</button><button class="card-action ${savedClass}" data-save="${v.id}">${saved.has(v.id)?'◆ Saved':'◇ Save'}</button><button class="card-action" data-share="${v.id}">↗ Share</button></div>
  </article>`;
}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function formatCount(n){ if(n>=1000000)return (n/1000000).toFixed(1)+'M'; if(n>=1000)return (n/1000).toFixed(n>=10000?0:1)+'K'; return String(n); }
function renderGrid(target,items){const el=$(target);if(!el)return;el.innerHTML=items.map(cardMarkup).join('');}
function renderHome(){let list=allVideos().filter(v=>currentFilter==='All'||v.category===currentFilter);renderGrid('#videoGrid',list);$('#homeEmpty').classList.toggle('hidden',list.length>0);renderGrid('#exploreGrid',allVideos().slice(0,6));renderGrid('#followingGrid',allVideos().filter(v=>followed.has(v.creator)));renderGrid('#savedGrid',allVideos().filter(v=>saved.has(v.id)));$('#savedEmpty').classList.toggle('hidden',saved.size>0);renderGrid('#historyGrid',history.map(id=>allVideos().find(v=>v.id===id)).filter(Boolean));$('#historyEmpty').classList.toggle('hidden',history.length>0);renderGrid('#profileGrid',userVideos);$('#profileVideoCount').textContent=userVideos.length;$('#studioVideoCount').textContent=userVideos.length;renderStudio();}
function renderStudio(){const list=$('#studioList');if(!list)return;if(!userVideos.length){list.innerHTML='<div class="studio-empty">Your uploaded videos will appear here after you add a local demo preview.</div>';return;}list.innerHTML=userVideos.map(v=>`<div class="studio-row"><img class="studio-thumb" src="${v.image||''}" alt=""><div><strong>${escapeHtml(v.title)}</strong><small>${escapeHtml(v.category)} · Local demo · ${v.duration||'New'}</small></div><button data-delete-video="${v.id}">Remove</button></div>`).join('');}
function openPage(page){const valid=['home','explore','shorts','subscriptions','messages','saved','history','profile','studio'];if(!valid.includes(page))page='home';$$('.page-view').forEach(p=>p.classList.remove('active'));$('#page-'+page)?.classList.add('active');$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));if(page==='home'||page==='explore'||page==='subscriptions'||page==='saved'||page==='history'||page==='profile'||page==='studio')renderHome();if(page==='shorts')renderShorts();if(page==='messages'){}window.location.hash=page==='home'?'home':page;$('#sidebar').classList.remove('open');$('#sidebarBackdrop').classList.remove('show');window.scrollTo({top:0,behavior:'smooth'});}
function openModal(id){$('#modalBackdrop').classList.add('open');$$('.modal').forEach(m=>m.classList.remove('open'));$(id).classList.add('open');}
function closeModal(){ $('#modalBackdrop').classList.remove('open');$$('.modal').forEach(m=>m.classList.remove('open')); }
function showNotice(title,copy){$('#noticeTitle').textContent=title;$('#noticeCopy').textContent=copy;openModal('#noticeModal');}
function renderShorts(){const rail=$('#shortsRail');rail.innerHTML=shorts.map((s,i)=>`<div class="short-rail-card" data-short="${i}"><img src="${s.image}" alt="${escapeHtml(s.title)}"><span>${escapeHtml(s.title)}</span></div>`).join('');if(!$('#shortsStage').dataset.loaded){$('#shortsStage').dataset.loaded='true';showShort(0);}}
function showShort(i){const s=shorts[i];if(!s)return;$('#shortsStage').innerHTML=`<img class="short-video" src="${s.image}" alt="${escapeHtml(s.title)}"><div class="shorts-caption"><strong>${escapeHtml(s.creator)}</strong><p>${escapeHtml(s.caption)}</p></div><div class="shorts-side-actions"><button data-short-like="${i}" title="Like">♡</button><button data-short-share="${i}" title="Share">↗</button><button data-short-next="${(i+1)%shorts.length}" title="Next">↓</button></div>`;}
function extractYoutubeId(raw=''){
  try{const u=new URL(raw);if(u.hostname.includes('youtu.be'))return u.pathname.slice(1).split('/')[0];if(u.hostname.includes('youtube.com'))return u.searchParams.get('v')||u.pathname.split('/').filter(Boolean).pop();}catch{}return '';
}
function extractDriveId(raw=''){const m=String(raw).match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);return m?m[1]:'';}
function openVideo(id){
  const v=allVideos().find(x=>x.id===id);if(!v)return;history=[id,...history.filter(x=>x!==id)].slice(0,30);saveState();renderHome();
  let modal=$('#watchModal');
  if(!modal){modal=document.createElement('section');modal.id='watchModal';modal.className='modal watch-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.innerHTML=`<div class="modal-head"><div><span class="eyebrow">NOW PLAYING ON SOCIALGO</span><h2 id="watchTitle"></h2></div><button class="modal-close" data-close-modal>×</button></div><div id="watchPlayerFrame" class="watch-player-frame"></div><p id="watchDescription" class="notice-copy"></p><div class="modal-actions"><button class="outline-btn" data-close-modal>Close player</button><button class="primary-btn" id="watchSave">◇ Save video</button></div>`;$('#modalBackdrop').appendChild(modal);}
  $('#watchTitle').textContent=v.title;$('#watchDescription').textContent=v.description||'Video shared on SocialGO.';
  const frame=$('#watchPlayerFrame');frame.innerHTML='';
  const type=v.videoType||'auto';const raw=v.videoUrl||'';const ytId=extractYoutubeId(raw);const driveId=extractDriveId(raw);
  if((type==='youtube'||(type==='auto'&&ytId))&&ytId){const iframe=document.createElement('iframe');iframe.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(ytId)+'?autoplay=1&rel=0';iframe.title=v.title+' video';iframe.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';iframe.allowFullscreen=true;frame.appendChild(iframe);}
  else if((type==='drive'||(type==='auto'&&driveId))&&driveId){const iframe=document.createElement('iframe');iframe.src='https://drive.google.com/file/d/'+encodeURIComponent(driveId)+'/preview';iframe.title=v.title+' video';iframe.allow='autoplay; fullscreen';iframe.allowFullscreen=true;frame.appendChild(iframe);}
  else{const player=document.createElement('video');player.controls=true;player.playsInline=true;player.preload='metadata';player.src=raw||demoVideoUrl;frame.appendChild(player);}
  $('#watchSave').onclick=()=>toggleSave(v.id);openModal('#watchModal');
}
async function loadPublishedVideos(){
  try{const response=await fetch('./content.json?refresh='+Date.now(),{cache:'no-store'});if(!response.ok)return;const data=await response.json();publishedVideos=Array.isArray(data)?data:(Array.isArray(data.videos)?data.videos:[]);renderHome();}
  catch(error){console.info('SocialGO content.json is not available yet; showing starter videos.',error);}
}
function toggleLike(id){if(liked.has(id)){liked.delete(id);toast('Like removed');}else{liked.add(id);toast('You liked this video');}saveState();renderHome();}
function toggleSave(id){if(saved.has(id)){saved.delete(id);toast('Removed from Saved');}else{saved.add(id);toast('Saved to your collection');}saveState();renderHome();}
function shareVideo(id){const url=location.href.split('#')[0]+'#video-'+id;if(navigator.clipboard?.writeText){navigator.clipboard.writeText(url).then(()=>toast('Demo link copied')).catch(()=>showNotice('Share this video',url));}else showNotice('Share this video',url);}
function renderSearch(q){const box=$('#searchResults');if(!q.trim()){box.classList.remove('show');return;}const matches=allVideos().filter(v=>(v.title+' '+v.creator+' '+v.category).toLowerCase().includes(q.toLowerCase())).slice(0,5);box.innerHTML=matches.length?matches.map(v=>`<button class="search-result" data-search-video="${v.id}"><span class="avatar avatar-${v.avatar||'purple'}">${v.initials||'SG'}</span><span>${escapeHtml(v.title)}<small>${escapeHtml(v.creator)} · ${escapeHtml(v.category)}</small></span></button>`).join(''):'<div class="search-result">No matches yet.</div>';box.classList.add('show');}
function setChat(key){selectedChat=key;const data={maya:{name:'Maya Chen',avatar:'pink',messages:[['received','Hey Afeef! Did you get a chance to see the new concept?','2:14 PM'],['sent','Just checked it out. The colours look amazing!','2:16 PM'],['received','That colour palette is perfect ✨','2:17 PM']]},noah:{name:'Noah Williams',avatar:'blue',messages:[['received','Found a cool little video from the weekend.','1:02 PM'],['sent','Nice! Send it over when you can.','1:05 PM'],['received','Sent you a video 🎬','1:08 PM']]},studio:{name:'Studio K',avatar:'gold',messages:[['received','Thanks for checking out the new workspace tour.','Yesterday'],['sent','Thanks for sharing!','Yesterday']]},nina:{name:'Nina Rose',avatar:'purple',messages:[['received','Are you joining the live?','Monday'],['sent','I will try to make it!','Monday']]}}[key]||{name:'New conversation',avatar:'purple',messages:[]};currentChatName=data.name;$('#chatName').textContent=data.name;const avatar=$('.chat-top .avatar');avatar.className='avatar avatar-'+data.avatar;avatar.textContent=data.name.split(' ').map(x=>x[0]).join('').slice(0,2);$('#chatMessages').innerHTML='<div class="chat-day">TODAY</div>'+data.messages.map(m=>`<div class="message ${m[0]}">${escapeHtml(m[1])}<span>${m[2]} ${m[0]==='sent'?'<b>✓✓</b>':''}</span></div>`).join('');$$('.conversation').forEach(b=>b.classList.toggle('active',b.dataset.chat===key));$('#chatMessages').scrollTop=$('#chatMessages').scrollHeight;}

// Main navigation
$$('.nav-item').forEach(btn=>btn.addEventListener('click',()=>openPage(btn.dataset.page)));
$$('[data-goto]').forEach(btn=>btn.addEventListener('click',()=>openPage(btn.dataset.goto)));
$('#openSidebar').addEventListener('click',()=>{$('#sidebar').classList.add('open');$('#sidebarBackdrop').classList.add('show');});
$('#closeSidebar').addEventListener('click',()=>{$('#sidebar').classList.remove('open');$('#sidebarBackdrop').classList.remove('show');});
$('#sidebarBackdrop').addEventListener('click',()=>{$('#sidebar').classList.remove('open');$('#sidebarBackdrop').classList.remove('show');});
$('#themeToggle').addEventListener('click',()=>{document.body.classList.toggle('light-mode');localStorage.setItem('socialgo_theme',document.body.classList.contains('light-mode')?'light':'dark');toast(document.body.classList.contains('light-mode')?'Light mode enabled':'Dark mode enabled');});
if(localStorage.getItem('socialgo_theme')==='light')document.body.classList.add('light-mode');
$('#globalSearch').addEventListener('input',e=>renderSearch(e.target.value));
$('#globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){const q=e.target.value;currentFilter='All';openPage('explore');renderGrid('#exploreGrid',allVideos().filter(v=>(v.title+' '+v.creator+' '+v.category).toLowerCase().includes(q.toLowerCase())));$('#searchResults').classList.remove('show');}});
document.addEventListener('click',e=>{if(!e.target.closest('.search-wrap'))$('#searchResults').classList.remove('show');});
$$('.filter-chip').forEach(btn=>btn.addEventListener('click',()=>{currentFilter=btn.dataset.filter;$$('.filter-chip').forEach(x=>x.classList.toggle('selected',x===btn));renderHome();}));
$$('.topic-card,.trend-item').forEach(btn=>btn.addEventListener('click',()=>{const topic=btn.dataset.topic;openPage('explore');const key=({Design:'Design',Travel:'Travel',Tech:'Tech',Lifestyle:'Lifestyle'})[topic]||topic;renderGrid('#exploreGrid',allVideos().filter(v=>(v.category+' '+v.title).toLowerCase().includes(key.toLowerCase())));toast('Showing '+topic+' discoveries');}));

// Delegated cards and creator actions
document.addEventListener('click',e=>{
  if(e.target.closest('[data-close-modal]')){closeModal();return;}
  const featured=e.target.closest('[data-open-video]');if(featured){openVideo(featured.dataset.openVideo);return;}
  const card=e.target.closest('[data-video-card]');
  if(card&&!e.target.closest('button')){openVideo(card.dataset.videoCard);return;}
  const like=e.target.closest('[data-like]');if(like){e.stopPropagation();toggleLike(like.dataset.like);return;}
  const save=e.target.closest('[data-save]');if(save){e.stopPropagation();toggleSave(save.dataset.save);return;}
  const share=e.target.closest('[data-share]');if(share){e.stopPropagation();shareVideo(share.dataset.share);return;}
  const more=e.target.closest('[data-more]');if(more){showNotice('Video options','This demo menu is ready for more options such as report, add to playlist, and creator details.');return;}
  const search=e.target.closest('[data-search-video]');if(search){$('#searchResults').classList.remove('show');openVideo(search.dataset.searchVideo);return;}
  const del=e.target.closest('[data-delete-video]');if(del){userVideos=userVideos.filter(v=>v.id!==del.dataset.deleteVideo);saveState();renderHome();toast('Demo upload removed');return;}
  const short=e.target.closest('[data-short]');if(short){showShort(Number(short.dataset.short));return;}
  const next=e.target.closest('[data-short-next]');if(next){showShort(Number(next.dataset.shortNext));return;}
  const shortLike=e.target.closest('[data-short-like]');if(shortLike){toast('You liked this short');return;}
  const shortShare=e.target.closest('[data-short-share]');if(shortShare){toast('Short link copied in this demo');return;}
});

// Upload and creator studio
function openUpload(){openModal('#uploadModal');}
$('#topCreate').addEventListener('click',openUpload);$('#sidebarCreate').addEventListener('click',openUpload);$('#studioUpload').addEventListener('click',openUpload);$('#studioUpload2').addEventListener('click',openUpload);$('#addStory').addEventListener('click',()=>showNotice('Stories','Story creation will be enabled after a media backend is connected.'));
$('#uploadForm').addEventListener('submit',e=>{e.preventDefault();const file=$('#uploadFile').files[0];const title=$('#uploadTitleInput').value.trim();if(!title){toast('Please add a video title');return;}let url='';if(file){url=URL.createObjectURL(file);activeObjectUrls.push(url);}const newVideo={id:'u'+Date.now(),title,creator:'Afeef Ahmed',initials:'A',avatar:'purple',category:$('#uploadCategory').value,duration:file?'LOCAL FILE':'NEW',views:'Private preview',age:'Just now',image:'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop',description:$('#uploadDescription').value||'A video added to the SocialGO local demo.',likes:0,videoUrl:url,local:true};userVideos.unshift(newVideo);saveState();e.target.reset();closeModal();renderHome();openPage('studio');toast(file?'Local video preview added':'Demo post added');});
$('#studioUpload').addEventListener('click',openUpload);$('#topProfile').addEventListener('click',()=>openPage('profile'));$('#rightProfile').addEventListener('click',()=>openPage('profile'));
$('#editProfileBtn').addEventListener('click',()=>openModal('#profileModal'));
$('#saveProfile').addEventListener('click',()=>{const name=$('#editName').value.trim()||'Afeef Ahmed';$('.profile-info h1').innerHTML=escapeHtml(name)+' <span class="verified">✓</span>';$('.profile-bio').textContent=$('#editBio').value;closeModal();toast('Profile updated in this browser');});
$('#clearHistory').addEventListener('click',()=>{history=[];saveState();renderHome();toast('Watch history cleared');});
$('#notificationsBtn').addEventListener('click',()=>showNotice('You are all caught up','Your new likes, replies, and creator updates will appear here when notifications are connected.'));
$('#settingsBtn').addEventListener('click',()=>showNotice('Settings','Account security, privacy controls, and notification preferences will be available after backend setup.'));
$('#newMessageBtn').addEventListener('click',()=>showNotice('Start a conversation','Choose a user from your community once SocialGO accounts and messaging are connected.'));
$$('.conversation').forEach(btn=>btn.addEventListener('click',()=>setChat(btn.dataset.chat)));
$('#chatSearch').addEventListener('input',e=>{$$('.conversation').forEach(c=>c.style.display=c.textContent.toLowerCase().includes(e.target.value.toLowerCase())?'flex':'none');});
$('#chatForm').addEventListener('submit',e=>{e.preventDefault();const input=$('#chatInput');const msg=input.value.trim();if(!msg)return;const node=document.createElement('div');node.className='message sent';node.textContent=msg;const time=document.createElement('span');time.innerHTML='Now <b>✓✓</b>';node.appendChild(time);$('#chatMessages').appendChild(node);input.value='';$('#chatMessages').scrollTop=$('#chatMessages').scrollHeight;});
$$('.mini-follow').forEach(btn=>btn.addEventListener('click',()=>{const row=btn.closest('.suggested-creator');const name=$('strong',row).textContent;if(followed.has(name)){followed.delete(name);btn.textContent='＋';toast('Unfollowed '+name);}else{followed.add(name);btn.textContent='✓';toast('Following '+name);}saveState();renderHome();}));
$$('.follow-toggle').forEach(btn=>btn.addEventListener('click',()=>{toast('You are following Maya Chen');}));
$$('[data-close-modal]').forEach(btn=>btn.addEventListener('click',closeModal));
$('#modalBackdrop').addEventListener('click',e=>{if(e.target===$('#modalBackdrop'))closeModal();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#globalSearch').focus();}});

// Deep link support and initial render
renderHome();loadPublishedVideos();setChat('maya');const initial=location.hash.replace('#','');if(initial.startsWith('video-')){setTimeout(()=>openVideo(initial.slice(6)),250);}else if(initial&&$('#page-'+initial))openPage(initial);
