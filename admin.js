(() => {
  const $ = (selector) => document.querySelector(selector);
  const form = $('#videoForm');
  const list = $('#videoList');
  let library = [];
  const fallbackImage = 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop';
  const escapeHtml = (value='') => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const initials = (name='SocialGO Creator') => name.trim().split(/\s+/).slice(0,2).map(part => part[0] || '').join('').toUpperCase() || 'SG';
  function setStatus(selector, message, isError=false){const node=$(selector);node.textContent=message;node.classList.toggle('error',isError);}
  function render(){
    $('#videoCount').textContent=library.length;
    $('#sourceCount').textContent=new Set(library.map(v=>v.videoType||'unknown')).size;
    $('#libraryBadge').textContent=`${library.length} VIDEO${library.length===1?'':'S'}`;
    if(!library.length){list.innerHTML='<div class="empty-list">No videos in your library yet. Add your first video using the form.</div>';return;}
    list.innerHTML=library.map((video,index)=>`<article class="admin-video"><img src="${escapeHtml(video.image||fallbackImage)}" alt="" onerror="this.src='${fallbackImage}'"><div class="admin-video-copy"><strong>${escapeHtml(video.title)}</strong><small>${escapeHtml(video.category||'Other')} · ${escapeHtml(video.videoType||'video')} · ${escapeHtml(video.duration||'Length not set')}</small></div><button class="remove-btn" type="button" data-remove="${index}" aria-label="Remove ${escapeHtml(video.title)}">Remove</button></article>`).join('');
  }
  function normalizeYoutube(url){try{const u=new URL(url);if(u.hostname.includes('youtu.be'))return u.href;if(u.hostname.includes('youtube.com'))return u.href;return '';}catch{return '';}}
  function normalizeDrive(url){try{const u=new URL(url);if(!u.hostname.includes('drive.google.com'))return '';const match=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);if(match)return `https://drive.google.com/file/d/${match[1]}/preview`;if(u.pathname.includes('/preview'))return u.href;return '';}catch{return '';}}
  function validDirect(url){return /^https:\/\//i.test(url) && /\.(mp4|webm|ogg|mov)(\?|#|$)/i.test(url);}
  function createVideo(data){
    const creator=data.creator.trim()||'SocialGO Creator';
    return {id:`sg-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,title:data.title.trim(),creator,initials:initials(creator),avatar:'purple',category:data.category,duration:data.duration.trim()||'NEW',views:'New',age:'Just added',image:data.thumbnail.trim()||fallbackImage,description:data.description.trim(),likes:0,videoType:data.videoType,videoUrl:data.videoUrl};
  }
  async function loadLibrary(){
    try{
      const response=await fetch(`./content.json?v=${Date.now()}`,{cache:'no-store'});
      if(response.ok){const data=await response.json();library=Array.isArray(data)?data:(Array.isArray(data.videos)?data.videos:[]);setStatus('#libraryStatus','Loaded the published content.json file.');}
      else{library=[];setStatus('#libraryStatus','No content.json found yet. Add a video to create your first library file.');}
    }catch(error){library=[];setStatus('#libraryStatus','Could not read content.json automatically. You can import an existing JSON file using the button above.');}
    render();
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const data={title:$('#videoTitle').value,creator:$('#creator').value,category:$('#category').value,duration:$('#duration').value,videoType:$('#sourceType').value,videoUrl:$('#videoUrl').value.trim(),thumbnail:$('#thumbnail').value,description:$('#description').value};
    if(!data.title.trim()){setStatus('#formStatus','Please enter a title.',true);return;}
    if(data.videoType==='youtube'&&!normalizeYoutube(data.videoUrl)){setStatus('#formStatus','Please paste a valid YouTube watch link or youtu.be link.',true);return;}
    if(data.videoType==='drive'&&!normalizeDrive(data.videoUrl)){setStatus('#formStatus','Please paste a Google Drive file sharing link.',true);return;}
    if(data.videoType==='direct'&&!validDirect(data.videoUrl)){setStatus('#formStatus','Please paste a direct HTTPS video URL ending in .mp4, .webm, .ogg or .mov.',true);return;}
    if(data.videoType==='drive')data.videoUrl=normalizeDrive(data.videoUrl);
    library.unshift(createVideo(data));render();form.reset();$('#creator').value='SocialGO Creator';setStatus('#formStatus','Added to the library. Download content.json to publish it.');
  });
  list.addEventListener('click',event=>{const button=event.target.closest('[data-remove]');if(!button)return;const index=Number(button.dataset.remove);if(Number.isInteger(index)&&index>=0&&index<library.length){const removed=library.splice(index,1)[0];render();setStatus('#libraryStatus',`Removed “${removed.title}” from this pending library. Download content.json to publish the removal.`);}});
  $('#sourceType').addEventListener('change',()=>{const value=$('#sourceType').value;$('#sourceHelp').textContent=value==='youtube'?'YouTube: paste the normal watch link or youtu.be link. Make sure embedding is allowed.':value==='drive'?'Google Drive: paste a share link. Set General access to Anyone with the link → Viewer. The site will use the Drive preview player.':'Direct video: paste a publicly accessible HTTPS video file URL, such as a .mp4 link.';});
  $('#downloadButton').addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify({videos:library},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download='content.json';document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);setStatus('#libraryStatus','Downloaded content.json. Upload it to your GitHub repository and commit the change.');
  });
  $('#importButton').addEventListener('click',()=>$('#importFile').click());
  $('#importFile').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());library=Array.isArray(data)?data:(Array.isArray(data.videos)?data.videos:[]);render();setStatus('#libraryStatus',`Imported ${library.length} video(s) from ${file.name}.`);}catch(error){setStatus('#libraryStatus','That file is not valid SocialGO JSON.',true);}event.target.value='';});
  loadLibrary();
})();
