(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const config = window.SOCIALGO_CONFIG || {};
  const configured = !!(window.supabase && config.supabaseUrl && config.supabaseAnonKey && !String(config.supabaseUrl).includes('PASTE_') && !String(config.supabaseAnonKey).includes('PASTE_'));
  const db = configured ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey) : null;
  const state = { user: null, profile: null, view: 'home', feedMode: 'all', search: '', currentCommentVideo: null, profileUserId: null, authMode: 'login', videos: [] };

  const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const initials = (name = 'User') => name.trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'U';
  const when = (value) => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, {month:'short',day:'numeric',year:d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined}); };
  const toast = (message) => { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2600); };
  const msg = (selector, value, error = false) => {
  const el = $(selector);

  if (!el) {
    console.warn('Missing message element:', selector);
    return;
  }

  el.textContent = value || '';
  el.style.color = error ? 'var(--danger)' : 'var(--accent)';
};
  const showDialog = (el) => { if (typeof el.showModal === 'function') el.showModal(); else el.setAttribute('open',''); };
  const closeDialog = (el) => { if (typeof el.close === 'function') el.close(); else el.removeAttribute('open'); };
  const requireConfig = () => { if (!configured) { $('#configWarning').hidden = false; toast('Complete the Supabase setup first.'); return false; } return true; };
  const requireUser = () => { if (!state.user) { openAuth(); return false; } return true; };

  function setActiveNavigation() {
    document.querySelectorAll('[data-view]').forEach(btn => btn.classList.toggle('active', btn.dataset.view === state.view));
    document.querySelectorAll('.mobile-nav button[data-view]').forEach(btn => btn.classList.toggle('active', btn.dataset.view === state.view));
  }
  function setUserUI() {
    const authBtn = $('#authBtn');
    authBtn.textContent = state.user ? 'Log out' : 'Log in';
    const name = state.profile?.display_name || state.user?.email?.split('@')[0] || 'Guest';
    const side = $('#sidebarUser');
   side.innerHTML = `<div class="avatar profile-avatar">
  ${state.profile?.avatar_url
    ? `<img src="${esc(state.profile.avatar_url)}" alt="${esc(name)} profile photo">`
    : esc(initials(name))}
</div><div><strong>${esc(name)}</strong><small>${state.user ? '@' + esc(state.profile?.username || 'member') : 'Not signed in'}</small></div>`;

$('#createBtn').textContent = state.user ? '＋ Create' : '＋ Join to create';
  }
  async function loadMyProfile() {
    if (!state.user) { state.profile = null; setUserUI(); return; }
    const { data, error } = await db.from('profiles').select('*').eq('id', state.user.id).maybeSingle();
    if (!error && data) state.profile = data;
    else state.profile = { id: state.user.id, display_name: state.user.email?.split('@')[0] || 'Member', username: 'member', bio: '' };
    setUserUI();
  }

  function emptyState(title, description, button = '') {
    $('#feed').innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><h3>${esc(title)}</h3><p>${esc(description)}</p>${button}</div>`;
  }

  async function loadFeed(mode = 'all') {
    state.view = mode === 'following' ? 'following' : 'home';
    state.feedMode = mode;
    state.profileUserId = null;
    $('#profilePanel').hidden = true;
    $('#feed').hidden = false;
    $('#welcomeRow').hidden = false;
    $('#feedTitle').textContent = mode === 'following' ? 'Creators you follow' : 'Fresh from the community';
    $('#feedEyebrow').textContent = mode === 'following' ? 'YOUR CREATOR CIRCLE' : 'THE COMMUNITY FEED';
    $('#forYouTab').classList.toggle('active', mode === 'all');
    $('#followingTab').classList.toggle('active', mode === 'following');
    setActiveNavigation();
    if (!requireConfig()) { emptyState('Your community starts here', 'Connect Supabase to show real posts from members.'); return; }
    $('#feed').innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><h3>Loading videos…</h3><p>Getting the latest from SocialGO.</p></div>`;

    let query = db.from('videos').select('*, profiles!videos_user_id_fkey(display_name,username), likes(user_id), comments(id)').order('created_at', {ascending:false}).limit(60);
    if (mode === 'following') {
      if (!state.user) { emptyState('Log in to see your following feed', 'Follow creators to see their latest videos here.', '<button class="primary-btn" id="emptyLogin">Log in</button>'); $('#emptyLogin')?.addEventListener('click', openAuth); return; }
      const { data: follows, error: followError } = await db.from('follows').select('following_id').eq('follower_id', state.user.id);
      if (followError) { emptyState('Could not load following', followError.message); return; }
      const ids = (follows || []).map(x => x.following_id);
      if (!ids.length) { emptyState('Your following feed is empty', 'Find a creator in Discover and follow them to see their videos.'); return; }
      query = query.in('user_id', ids);
    }
    const { data, error } = await query;
    if (error) { emptyState('Could not load videos', 'Check that the SQL setup has been completed. ' + error.message); return; }
    state.videos = data || [];
    const myFollowIds = new Set();
    if (state.user) {
      const { data: rows } = await db.from('follows').select('following_id').eq('follower_id', state.user.id);
      (rows || []).forEach(x => myFollowIds.add(x.following_id));
    }
    renderFeed(state.videos, myFollowIds);
  }
  async function loadFollowingProfiles() {
  state.view = 'following';
  state.feedMode = 'following';
  state.profileUserId = null;

  $('#profilePanel').hidden = true;
  $('#feed').hidden = false;
  $('#welcomeRow').hidden = false;

  $('#feedTitle').textContent = 'People You Follow';
  $('#feedEyebrow').textContent = 'YOUR FOLLOWING';

  setActiveNavigation();

  if (!requireConfig()) return;

  if (!requireUser()) {
    emptyState('Login Required', 'Log in to see the people you follow.');
    return;
  }

  $('#feed').innerHTML = '<div class="empty-state"><h3>Loading following...</h3></div>';

  const { data: follows, error } = await db
    .from('follows')
    .select('following_id')
    .eq('follower_id', state.user.id);

  if (error) {
    emptyState('Could not load following', error.message);
    return;
  }

  const ids = (follows || []).map(x => x.following_id);

  if (!ids.length) {
    emptyState('No following yet', 'Discover creators and follow them to see them here.');
    return;
  }

  const { data: profiles, error: profileError } = await db
    .from('profiles')
    .select('id,display_name,username,bio')
    .in('id', ids)
    .order('display_name', { ascending: true });

  if (profileError) {
    emptyState('Could not load profiles', profileError.message);
    return;
  }

  $('#feed').innerHTML = (profiles || []).map(p => `
    <article class="following-profile-card">
      <button class="avatar profile-link"
        data-profile-id="${esc(p.id)}">
        ${esc(initials(p.display_name || 'Member'))}
      </button>

      <div class="following-profile-meta">
        <strong>
          <button class="action-btn profile-link"
            data-profile-id="${esc(p.id)}">
            ${esc(p.display_name || 'Member')}
          </button>
        </strong>
        <small>@${esc(p.username || 'member')}</small>
      </div>

      <button class="outline-btn"
        data-profile-id="${esc(p.id)}">
        View Profile
      </button>
    </article>
  `).join('');
}
  let peopleSearchRequest = 0;

  async function searchPeople(term) {
  const box = $('#peopleSearchResults');
  const query = term.trim().toLowerCase();
  const requestId = ++peopleSearchRequest;

  if (!box) return;

  if (!query) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }

  box.hidden = false;
  box.innerHTML = '<div class="people-search-loading">Searching...</div>';

  const { data: profiles, error } = await db
    .from('profiles')
    .select('id,display_name,username')
    .neq('id', state.user.id)
    .order('display_name', { ascending: true })
    .limit(500);

  if (requestId !== peopleSearchRequest) return;

  if (error) {
    box.innerHTML = '<div class="people-search-loading">Search error: ' + esc(error.message) + '</div>';
    return;
  }

  const users = (profiles || []).filter(p => {
    const name = String(p.display_name || '').toLowerCase();
    const username = String(p.username || '').toLowerCase();

    return name.includes(query) || username.includes(query);
  });

  box.innerHTML = users.length
    ? users.map(user => {
        const name = user.display_name || 'SocialGO Member';

        return `
          <button type="button"
            class="people-search-item"
            data-profile-id="${esc(user.id)}">

            <span class="people-search-avatar">
              ${esc(initials(name))}
            </span>

            <span class="people-search-details">
              <strong>${esc(name)}</strong>
              <small>@${esc(user.username || 'member')}</small>
            </span>

            <span class="people-search-arrow">›</span>
          </button>
        `;
      }).join('')
    : '<div class="people-search-loading">No users found.</div>';
}
  function renderFeed(videos, followIds = new Set()) {
    const term = state.search.trim().toLowerCase();
    const filtered = videos.filter(v => !term || [v.title,v.description,v.category,v.profiles?.display_name,v.profiles?.username].some(x => String(x || '').toLowerCase().includes(term)));
    if (!filtered.length) { emptyState(term ? 'No matching videos' : 'No videos yet', term ? 'Try another search.' : 'Be the first to upload something to SocialGO.', state.user ? '<button class="primary-btn" id="emptyCreate">＋ Upload the first video</button>' : '<button class="primary-btn" id="emptyJoin">Create an account</button>'); $('#emptyCreate')?.addEventListener('click', openCreate); $('#emptyJoin')?.addEventListener('click', openAuth); return; }
    $('#feed').innerHTML = filtered.map(v => {
      const author = v.profiles?.display_name || 'SocialGO member';
      const liked = (v.likes || []).some(l => l.user_id === state.user?.id);
      const own = state.user?.id === v.user_id;
      const isFollowing = followIds.has(v.user_id);
      const likeCount = (v.likes || []).length;
      const commentCount = (v.comments || []).length;
      return `<article class="video-card" data-video-id="${esc(v.id)}">
        <video class="video-frame" controls playsinline preload="metadata" src="${esc(v.video_url)}"></video>
        <div class="video-info">
          <div class="creator-line"><button class="avatar profile-link profile-avatar"
  data-profile-id="${esc(v.user_id)}"
  title="View creator">
  ${v.profiles?.avatar_url
    ? `<img src="${esc(v.profiles.avatar_url)}" alt="${esc(author)}">`
    : esc(initials(author))}
</button><div class="creator-meta"><strong><button class="action-btn profile-link" data-profile-id="${esc(v.user_id)}">${esc(author)}</button></strong><small>@${esc(v.profiles?.username || 'member')} · ${esc(when(v.created_at))}</small></div>
          ${!own && state.user ? `<button class="follow-btn ${isFollowing?'following':''}" data-follow-id="${esc(v.user_id)}">${isFollowing?'Following ✓':'＋ Follow'}</button>` : ''}</div>
          <h3>${esc(v.title)}</h3><p class="description">${esc(v.description || '')}</p>
          <div class="video-meta"><span>${esc(v.category || 'General')}</span><span>${likeCount} likes · ${commentCount} comments</span></div>
          <div class="video-actions"><button class="action-btn like-btn ${liked?'liked':''}" data-like-id="${esc(v.id)}">${liked?'♥':'♡'} ${likeCount}</button><button class="action-btn comment-btn" data-comment-id="${esc(v.id)}">▢ Comment (${commentCount})</button>${own?`<button class="action-btn delete-btn" data-delete-id="${esc(v.id)}">Delete</button>`:''}</div>
        </div></article>`;
    }).join('');
  }

  async function openProfile(userId = state.user?.id) {
    if (!requireConfig()) return;
    if (!userId) { openAuth(); return; }
    state.view = 'profile'; state.profileUserId = userId; setActiveNavigation();
    $('#welcomeRow').hidden = true; $('#feed').hidden = true; $('#profilePanel').hidden = false;
    $('#profilePanel').innerHTML = `<div class="empty-state"><h3>Loading profile…</h3></div>`;
    const { data: profile, error } = await db.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error || !profile) { $('#profilePanel').innerHTML = `<div class="empty-state"><h3>Profile unavailable</h3><p>${esc(error?.message || 'This profile could not be found.')}</p></div>`; return; }
    const [{ count: videosCount }, { count: followersCount }, { count: followingCount }, { data: videos }] = await Promise.all([
      db.from('videos').select('*',{count:'exact',head:true}).eq('user_id',userId),
      db.from('follows').select('*',{count:'exact',head:true}).eq('following_id',userId),
      db.from('follows').select('*',{count:'exact',head:true}).eq('follower_id',userId),
      db.from('videos').select('*,profiles!videos_user_id_fkey(display_name,username,avatar_url),likes(user_id),comments(id)').eq('user_id',userId).order('created_at',{ascending:false}).limit(60)
    ]);
    let following = false;
    if (state.user && state.user.id !== userId) { const { data } = await db.from('follows').select('following_id').eq('follower_id',state.user.id).eq('following_id',userId).maybeSingle(); following = !!data; }
    const own = state.user?.id === userId;
    const name = profile.display_name || 'SocialGO member';
    $('#profilePanel').innerHTML = `<div class="profile-head"><div class="avatar profile-avatar">
  ${profile.avatar_url
    ? `<img src="${esc(profile.avatar_url)}" alt="${esc(name)} profile photo">`
    : esc(initials(name))}
</div><div class="profile-details"><h2>${esc(name)}</h2><p>@${esc(profile.username || 'member')} · ${esc(profile.bio || 'Welcome to my SocialGO profile.')}</p><div class="profile-stats"><span><strong>${videosCount || 0}</strong> videos</span><span><strong>${followersCount || 0}</strong> followers</span><span><strong>${followingCount || 0}</strong> following</span></div></div>${own?'<button class="outline-btn" id="editProfileBtn">Edit profile</button>':state.user?`<button class="outline-btn ${following?'following':''}" id="profileFollowBtn" data-follow-id="${esc(userId)}">${following?'Following ✓':'＋ Follow'}</button>`:''}</div><div class="feed-toolbar"><div><span class="eyebrow">CREATOR LIBRARY</span><h2>Videos by ${esc(name)}</h2></div></div><div class="feed-grid" id="profileVideos"></div>`;
    if (!videos?.length) $('#profileVideos').innerHTML = `<div class="empty-state"><h3>No videos published yet</h3><p>When this creator uploads a video, it will appear here.</p>${own?'<button class="primary-btn" id="profileCreate">＋ Upload video</button>':''}</div>`;
    else {
      const followSet = new Set(); if (state.user) { const {data: rows}=await db.from('follows').select('following_id').eq('follower_id',state.user.id); (rows||[]).forEach(r=>followSet.add(r.following_id)); }
      const oldFeed = $('#feed'); const panelFeed = $('#profileVideos');
      panelFeed.innerHTML = videos.map(v => videoCardHTML(v,followSet)).join('');
    }
    $('#profileCreate')?.addEventListener('click', openCreate);
  }

  function videoCardHTML(v, followIds = new Set()) {
    const author = v.profiles?.display_name || 'SocialGO member';
    const liked = (v.likes || []).some(l => l.user_id === state.user?.id);
    const own = state.user?.id === v.user_id;
    const isFollowing = followIds.has(v.user_id);
    return `<article class="video-card" data-video-id="${esc(v.id)}"><video class="video-frame" controls playsinline preload="metadata" src="${esc(v.video_url)}"></video><div class="video-info"><div class="creator-line"><div class="avatar profile-avatar">
  ${v.profiles?.avatar_url
    ? `<img src="${esc(v.profiles.avatar_url)}" alt="${esc(author)}">`
    : esc(initials(author))}
</div><div class="creator-meta"><strong>${esc(author)}</strong><small>@${esc(v.profiles?.username || 'member')} · ${esc(when(v.created_at))}</small></div>${!own&&state.user?`<button class="follow-btn ${isFollowing?'following':''}" data-follow-id="${esc(v.user_id)}">${isFollowing?'Following ✓':'＋ Follow'}</button>`:''}</div><h3>${esc(v.title)}</h3><p class="description">${esc(v.description||'')}</p><div class="video-meta"><span>${esc(v.category||'General')}</span><span>${(v.likes||[]).length} likes · ${(v.comments||[]).length} comments</span></div><div class="video-actions"><button class="action-btn like-btn ${liked?'liked':''}" data-like-id="${esc(v.id)}">${liked?'♥':'♡'} ${(v.likes||[]).length}</button><button class="action-btn comment-btn" data-comment-id="${esc(v.id)}">▢ Comment (${(v.comments||[]).length})</button>${own?`<button class="action-btn delete-btn" data-delete-id="${esc(v.id)}">Delete</button>`:''}</div></div></article>`;
  }
  async function openMessages() {
  if (!requireConfig() || !requireUser()) return;

  state.chatUser = null;
  $('#messageSearchInput').value = '';
  $('#messageSearchResults').innerHTML = '';
  $('#chatPanel').hidden = true;
  $('#chatPlaceholder').hidden = false;
  $('#messagesLayout').classList.remove('chat-active');
  msg('#messageStatus', '');

  showDialog($('#messagesModal'));
  await loadConversations();
  await searchMessageUsers();
}

  async function loadConversations() {
    const [sent, received] = await Promise.all([
      db.from('messages').select('*')
        .eq('sender_id', state.user.id)
        .order('created_at', {ascending:false}),
      db.from('messages').select('*')
        .eq('receiver_id', state.user.id)
        .order('created_at', {ascending:false})
    ]);

    if (sent.error || received.error) {
      $('#conversationList').textContent =
        sent.error?.message || received.error?.message;
      return;
    }

    const all = [...(sent.data || []), ...(received.data || [])]
      .sort((a,b) => new Date(b.created_at) - new Date(a.created_at));

    const latest = new Map();

    all.forEach(m => {
      const other = m.sender_id === state.user.id
        ? m.receiver_id : m.sender_id;
      if (!latest.has(other)) latest.set(other, m);
    });

    const ids = [...latest.keys()];

    if (!ids.length) {
      $('#conversationList').innerHTML =
        '<p class="tiny-note">No conversations yet. Search for a member to start chatting!</p>';
      return;
    }

    const {data: profiles, error} = await db.from('profiles')
      .select('id,display_name,username')
      .in('id', ids);

    if (error) {
      $('#conversationList').textContent = error.message;
      return;
    }

    const profileMap = new Map((profiles || []).map(p => [p.id, p]));

    $('#conversationList').innerHTML = ids.map(id => {
      const p = profileMap.get(id) || {};
      const name = p.display_name || 'Member';
      const username = p.username || 'member';
      const last = latest.get(id);

      return `<button type="button" class="action-btn"
        style="display:block;width:100%;text-align:left;margin:8px 0"
        data-chat-user="${esc(id)}"
        data-chat-name="${esc(name)}"
        data-chat-username="${esc(username)}">
        <strong>${esc(name)}</strong><br>
        <small>@${esc(username)} · ${esc(last.content.slice(0,60))}</small>
      </button>`;
    }).join('');
  }
   async function searchMessageUsers() {
  if (!requireUser()) return;

  const term = $('#messageSearchInput').value.trim();
  const output = $('#messageSearchResults');

  output.innerHTML = '<p class="tiny-note">Loading contacts...</p>';

  let contacts = [];
  let error = null;

  if (term) {
    const pattern = `%${term}%`;

    const [names, usernames] = await Promise.all([
      db.from('profiles')
        .select('id,display_name,username')
        .neq('id', state.user.id)
        .ilike('display_name', pattern)
        .limit(100),

      db.from('profiles')
        .select('id,display_name,username')
        .neq('id', state.user.id)
        .ilike('username', pattern)
        .limit(100)
    ]);

    error = names.error || usernames.error;

    const results = new Map();

    [...(names.data || []), ...(usernames.data || [])]
      .forEach(p => results.set(p.id, p));

    contacts = [...results.values()];
  } else {
    const result = await db.from('profiles')
      .select('id,display_name,username')
      .neq('id', state.user.id)
      .order('display_name', { ascending: true })
      .limit(500);

    contacts = result.data || [];
    error = result.error;
  }

  if (error) {
    output.textContent = error.message;
    return;
  }

  output.innerHTML = contacts.length
    ? contacts.map(p => {
        const name = p.display_name || 'Member';
        const username = p.username || 'member';
        const initial = name.trim().charAt(0).toUpperCase() || 'U';

        return `
          <button type="button"
            class="contact-item"
            data-chat-user="${esc(p.id)}"
            data-chat-name="${esc(name)}"
            data-chat-username="${esc(username)}">

            <span class="contact-avatar">${esc(initial)}</span>

            <span class="contact-details">
              <strong>${esc(name)}</strong>
              <small>@${esc(username)}</small>
            </span>

            <span class="contact-arrow">›</span>
          </button>
        `;
      }).join('')
    : '<p class="tiny-note">No contacts found.</p>';
}
   async function openChat(userId, name, username) {
  if (!requireUser()) return;

  state.chatUser = {
    id: userId,
    name: name,
    username: username
  };

  $('#chatPanel').hidden = false;
  $('#chatPlaceholder').hidden = true;
  $('#messagesLayout').classList.add('chat-active');
  $('#chatTitle').textContent = 'Chat with ' + name;
  msg('#messageStatus', '');

  await loadChatMessages();
}
    async function loadChatMessages() {
    if (!state.chatUser) return;

    const other = state.chatUser.id;

    const [sent, received] = await Promise.all([
      db.from('messages').select('*')
        .eq('sender_id', state.user.id)
        .eq('receiver_id', other)
        .order('created_at', {ascending:true}),

      db.from('messages').select('*')
        .eq('sender_id', other)
        .eq('receiver_id', state.user.id)
        .order('created_at', {ascending:true})
    ]);

    if (sent.error || received.error) {
      $('#messagesList').textContent =
        sent.error?.message || received.error?.message;
      return;
    }

    const incoming = received.data || [];
    const all = [...(sent.data || []), ...incoming]
      .sort((a,b) => new Date(a.created_at) - new Date(b.created_at));

  $('#messagesList').innerHTML = all.length
  ? all.map(m => `
      <div class="chat-message-row ${m.sender_id === state.user.id ? 'sent' : 'received'}">
        <div class="chat-message-bubble">
          <strong>${m.sender_id === state.user.id ? 'You' : esc(state.chatUser.name)}</strong>
          <p>${esc(m.content)}</p>
          <small>${esc(when(m.created_at))}</small>

          ${m.sender_id === state.user.id ? `
            <button type="button"
              class="delete-message-btn"
              data-delete-message="${esc(m.id)}">
              Delete for everyone
            </button>
          ` : ''}
        </div>
      </div>
    `).join('')
  : '<p class="tiny-note">Start your conversation!</p>';
    const unread = incoming.filter(m => !m.read_at).map(m => m.id);

    if (unread.length) {
      await db.from('messages').update({
        read_at: new Date().toISOString()
      }).in('id', unread).eq('receiver_id', state.user.id);
    }
  }
    async function sendMessage(event) {
    event.preventDefault();

    if (!requireUser() || !state.chatUser) return;

    const content = $('#messageInput').value.trim();
    if (!content) return;

    const {error} = await db.from('messages').insert({
      sender_id: state.user.id,
      receiver_id: state.chatUser.id,
      content: content
    });

    if (error) {
      msg('#messageStatus', error.message, true);
      return;
    }

    $('#messageInput').value = '';
    msg('#messageStatus', '');
    await loadChatMessages();
    await loadConversations();
  }
    function subscribeToMessages() {
    if (!state.user || state.messagesChannel) return;

    state.messagesChannel = db
      .channel(`messages-${state.user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${state.user.id}`
        },
        (payload) => {
          loadConversations();

          if (state.chatUser?.id === payload.new.sender_id) {
            loadChatMessages();
          }
        }
      )
      .subscribe((status) => {
        console.log('Messages realtime:', status);
      });
  }
  function openAuth() {
    if (!requireConfig()) return;
    state.authMode = 'login'; updateAuthMode(); msg('#authMessage',''); showDialog($('#authModal'));
  }
  function updateAuthMode() {
    const signup = state.authMode === 'signup';
    $('#authTitle').textContent = signup ? 'Create your account.' : 'Come on in.';
    $('#authDescription').textContent = signup ? 'Join SocialGO and share your videos with the community.' : 'Log in to your SocialGO account.';
    $('#nameField').hidden = !signup;
    $('#authSubmit').textContent = signup ? 'Create account' : 'Log in';
    $('#passwordInput').autocomplete = signup ? 'new-password' : 'current-password';
    $('#switchAuthText').innerHTML = signup ? 'Already a member? <button id="switchAuth" type="button">Log in</button>' : 'New to SocialGO? <button id="switchAuth" type="button">Create an account</button>';
    $('#switchAuth').addEventListener('click', () => { state.authMode = signup ? 'login' : 'signup'; updateAuthMode(); msg('#authMessage',''); });
  }
  async function handleAuth(event) {
    event.preventDefault(); if (!requireConfig()) return;
    const email = $('#emailInput').value.trim(); const password = $('#passwordInput').value; const signup = state.authMode === 'signup';
    $('#authSubmit').disabled = true; msg('#authMessage', signup ? 'Creating your account…' : 'Logging in…');
    let result;
    if (signup) {
      const displayName = $('#displayNameInput').value.trim();
      result = await db.auth.signUp({ email, password, options: { data: { display_name: displayName || email.split('@')[0] } } });
    } else result = await db.auth.signInWithPassword({ email, password });
    $('#authSubmit').disabled = false;
    if (result.error) { msg('#authMessage', result.error.message, true); return; }
    if (signup && !result.data.session) { msg('#authMessage', 'Account created. Check your email to confirm it, then log in.'); return; }
    state.user = result.data.user || state.user; await loadMyProfile(); closeDialog($('#authModal')); $('#authForm').reset(); toast(signup ? 'Welcome to SocialGO!' : 'You are logged in.'); await loadFeed(state.feedMode); if (state.view === 'profile') await openProfile();
  }

  function openCreate() {
    if (!requireConfig() || !requireUser()) return;
    $('#uploadForm').reset(); $('#fileName').textContent = 'MP4, WebM or another browser-supported video · max 50 MB on the free starter setup'; $('#uploadProgress').hidden = true; msg('#uploadMessage',''); showDialog($('#createModal'));
  }
  async function handleUpload(event) {
    event.preventDefault(); if (!requireUser()) return;
    const file = $('#videoFile').files[0];
    if (!file) { msg('#uploadMessage','Choose a video file first.',true); return; }
    if (!file.type.startsWith('video/')) { msg('#uploadMessage','Please choose a valid video file.',true); return; }
    if (file.size > 50 * 1024 * 1024) { msg('#uploadMessage','This starter setup accepts files up to 50 MB. Choose a smaller video.',true); return; }
    const title = $('#videoTitle').value.trim(); if (!title) { msg('#uploadMessage','Add a title for your video.',true); return; }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-90);
    const path = `${state.user.id}/${crypto.randomUUID()}-${safeName}`;
    $('#uploadSubmit').disabled = true; $('#uploadProgress').hidden = false; $('#uploadProgressBar').style.width = '8%'; msg('#uploadMessage','Uploading video… keep this tab open.');
    const { error: storageError } = await db.storage.from('videos').upload(path,file,{cacheControl:'3600',contentType:file.type,upsert:false});
    if (storageError) { $('#uploadSubmit').disabled=false; $('#uploadProgress').hidden=true; msg('#uploadMessage',storageError.message,true); return; }
    $('#uploadProgressBar').style.width='75%';
    const { data: publicData } = db.storage.from('videos').getPublicUrl(path);
    const { error: insertError } = await db.from('videos').insert({user_id:state.user.id,title,description:$('#videoDescription').value.trim(),category:$('#videoCategory').value,storage_path:path,video_url:publicData.publicUrl});
    if (insertError) {
      await db.storage.from('videos').remove([path]); $('#uploadSubmit').disabled=false; $('#uploadProgress').hidden=true; msg('#uploadMessage','Video upload succeeded but post creation failed: '+insertError.message,true); return;
    }
    $('#uploadProgressBar').style.width='100%'; closeDialog($('#createModal')); $('#uploadSubmit').disabled=false; toast('Your video is published!'); await loadFeed('all');
  }

  async function toggleLike(videoId) {
    if (!requireUser()) return;
    const { data: existing, error: findError } = await db.from('likes').select('video_id').eq('video_id',videoId).eq('user_id',state.user.id).maybeSingle();
    if (findError) { toast(findError.message); return; }
    const result = existing ? await db.from('likes').delete().eq('video_id',videoId).eq('user_id',state.user.id) : await db.from('likes').insert({video_id:videoId,user_id:state.user.id});
    if (result.error) { toast(result.error.message); return; }
    if (state.view === 'profile') await openProfile(state.profileUserId); else await loadFeed(state.feedMode);
  }

  async function toggleFollow(userId) {
    if (!requireUser()) return;
    if (userId === state.user.id) return;
    const { data: existing, error } = await db.from('follows').select('following_id').eq('follower_id',state.user.id).eq('following_id',userId).maybeSingle();
    if (error) { toast(error.message); return; }
    const result = existing ? await db.from('follows').delete().eq('follower_id',state.user.id).eq('following_id',userId) : await db.from('follows').insert({follower_id:state.user.id,following_id:userId});
    if (result.error) toast(result.error.message); else { toast(existing ? 'Unfollowed creator' : 'Following creator'); if (state.view === 'profile') await openProfile(state.profileUserId); else await loadFeed(state.feedMode); }
  }

  async function openComments(videoId) {
    if (!requireConfig()) return;
    state.currentCommentVideo = videoId; $('#commentsList').innerHTML = '<p class="tiny-note">Loading comments…</p>'; $('#commentInput').value=''; msg('#commentMessage',''); showDialog($('#commentsModal'));
    const { data, error } = await db.from('comments').select('*,profiles(display_name,username)').eq('video_id',videoId).order('created_at',{ascending:true}).limit(100);
    if (error) { $('#commentsList').innerHTML = `<p class="tiny-note">${esc(error.message)}</p>`; return; }
    renderComments(data || []);
  }
  function renderComments(comments) {
    $('#commentsList').innerHTML = comments.length ? comments.map(c=>`<div class="comment-item"><strong>${esc(c.profiles?.display_name || 'SocialGO member')}</strong><small>${esc(when(c.created_at))}</small><p>${esc(c.content)}</p></div>`).join('') : '<p class="tiny-note">No comments yet. Start the conversation.</p>';
  }
  async function handleComment(event) {
    event.preventDefault(); if (!requireUser()) return;
    const content=$('#commentInput').value.trim(); if(!content) return;
    const { error } = await db.from('comments').insert({video_id:state.currentCommentVideo,user_id:state.user.id,content});
    if(error){msg('#commentMessage',error.message,true);return;}
    $('#commentInput').value=''; msg('#commentMessage','Comment posted.');
    const {data}=await db.from('comments').select('*,profiles(display_name,username)').eq('video_id',state.currentCommentVideo).order('created_at',{ascending:true}).limit(100); renderComments(data||[]);
    if(state.view==='profile') await openProfile(state.profileUserId); else await loadFeed(state.feedMode);
  }

  async function deleteVideo(videoId) {
    if (!requireUser() || !confirm('Delete this video permanently?')) return;
    const video=state.videos.find(v=>v.id===videoId);
    let storagePath=video?.storage_path;
    if (!storagePath) { const {data}=await db.from('videos').select('storage_path').eq('id',videoId).eq('user_id',state.user.id).maybeSingle(); storagePath=data?.storage_path; }
    const {error}=await db.from('videos').delete().eq('id',videoId).eq('user_id',state.user.id);
    if(error){toast(error.message);return;}
    if(storagePath) await db.storage.from('videos').remove([storagePath]);
    toast('Video deleted.'); if(state.view==='profile') await openProfile(state.profileUserId); else await loadFeed(state.feedMode);
  }

 function updateAvatarPreview(url, name = 'User') {
  const img = $('#avatarPreview');
  const initialsEl = $('#avatarPreviewInitials');

  if (url) {
    img.src = url;
    img.hidden = false;
    initialsEl.hidden = true;
  } else {
    img.removeAttribute('src');
    img.hidden = true;
    initialsEl.hidden = false;
    initialsEl.textContent = initials(name);
  }
}

function openEditProfile() {
  if (!requireUser()) return;

  $('#editDisplayName').value = state.profile?.display_name || '';
  $('#editBio').value = state.profile?.bio || '';
  $('#avatarFileInput').value = '';

  updateAvatarPreview(
    state.profile?.avatar_url || '',
    state.profile?.display_name || 'User'
  );

  msg('#profileMessage', '');
  showDialog($('#editProfileModal'));
}

async function handleEditProfile(event) {
  event.preventDefault();

  if (!requireUser()) return;

  const display_name = $('#editDisplayName').value.trim();
  const bio = $('#editBio').value.trim();
  const file = $('#avatarFileInput').files[0];
  const submit = $('#editProfileForm button[type="submit"]');

  if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    msg('#profileMessage', 'Choose JPG, PNG or WebP image.', true);
    return;
  }

  if (file && file.size > 2 * 1024 * 1024) {
    msg('#profileMessage', 'Image must be smaller than 2 MB.', true);
    return;
  }

  submit.disabled = true;
  msg('#profileMessage', 'Saving profile...');

  try {
    let avatar_url = state.profile?.avatar_url || null;

    if (file) {
      const safeName = file.name
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(-70);

      const path = `${state.user.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await db.storage
        .from('avatars')
        .upload(path, file, {
          cacheControl: '3600',
          contentType: file.type,
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = db.storage
        .from('avatars')
        .getPublicUrl(path);

      avatar_url = publicData.publicUrl;
    }

    const { data, error } = await db
      .from('profiles')
      .update({
        display_name,
        bio,
        avatar_url
      })
      .eq('id', state.user.id)
      .select()
      .single();

    if (error) throw error;

    state.profile = data;
    setUserUI();

    closeDialog($('#editProfileModal'));
    toast('Profile updated successfully!');

    await openProfile(state.user.id);

  } catch (error) {
    msg('#profileMessage', error.message, true);
  } finally {
    submit.disabled = false;
  }
  }
// Double-click message to show delete option
document.addEventListener('dblclick', (event) => {
  const bubble = event.target.closest(
    '.chat-message-row.sent .chat-message-bubble'
  );

  if (!bubble) return;

  document.querySelectorAll(
    '#messagesList .chat-message-bubble.show-delete'
  ).forEach(item => {
    if (item !== bubble) item.classList.remove('show-delete');
  });

  bubble.classList.toggle('show-delete');
});

  // Global event delegation for cards, including profile cards.
  document.addEventListener('click', (event) => {
   const editProfileButton = event.target.closest('#editProfileBtn');

if (editProfileButton) {
  openEditProfile();
  return;
}
   const menuToggle = event.target.closest('#menuToggle');
   const sidebar = document.querySelector('.sidebar');

if (menuToggle && sidebar) {
  sidebar.classList.toggle('mobile-open');
  return;
}

if (sidebar && sidebar.classList.contains('mobile-open')) {
  if (!event.target.closest('.sidebar')) {
    sidebar.classList.remove('mobile-open');
  }
}
    const messagesButton = event.target.closest('#messagesBtn');
    if (messagesButton) { openMessages(); return; }
    const chatBack = event.target.closest('#chatBackBtn');
if (chatBack) {
  state.chatUser = null;
  $('#chatPanel').hidden = true;
  $('#chatPlaceholder').hidden = false;
  $('#messagesLayout').classList.remove('chat-active');
  msg('#messageStatus', '');
  return;
}
    const chat=event.target.closest('[data-chat-user]'); if(chat){openChat(chat.dataset.chatUser,chat.dataset.chatName,chat.dataset.chatUsername);return;}
    const like=event.target.closest('[data-like-id]'); if(like){toggleLike(like.dataset.likeId);return;}
    const comment=event.target.closest('[data-comment-id]'); if(comment){openComments(comment.dataset.commentId);return;}
    const follow=event.target.closest('[data-follow-id]'); if(follow){toggleFollow(follow.dataset.followId);return;}
    const profile=event.target.closest('[data-profile-id]'); if(profile){openProfile(profile.dataset.profileId);return;}
    const del=event.target.closest('[data-delete-id]'); if(del){deleteVideo(del.dataset.deleteId);return;}
  });

  document.querySelectorAll('[data-view]').forEach(btn=>btn.addEventListener('click',()=>{
    const view=btn.dataset.view;
    if(view==='home')loadFeed('all');
  else if(view==='following')loadFollowingProfiles();
  else openProfile();
  }));
  $('#forYouTab').addEventListener('click',()=>loadFeed('all'));
  $('#followingTab').addEventListener('click', loadFollowingProfiles);
  $('#createBtn').addEventListener('click',openCreate); $('#mobileCreate').addEventListener('click',openCreate);
  $('#authBtn').addEventListener('click',async()=>{ if(state.user){const {error}=await db.auth.signOut();if(error)toast(error.message);else toast('Logged out.');}else openAuth(); });
  $('#authForm').addEventListener('submit',handleAuth); $('#uploadForm').addEventListener('submit',handleUpload); $('#commentForm').addEventListener('submit',handleComment); $('#editProfileForm').addEventListener('submit',handleEditProfile);
  $('#avatarFileInput').addEventListener('change', event => {
  const file = event.target.files[0];

  if (!file) return;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 2 * 1024 * 1024) {
    toast('Choose JPG, PNG or WebP under 2 MB.');
    event.target.value = '';
    return;
  }

  const preview = $('#avatarPreview');
  const initialsEl = $('#avatarPreviewInitials');
  const url = URL.createObjectURL(file);

  preview.src = url;
  preview.hidden = false;
  initialsEl.hidden = true;

  preview.onload = () => URL.revokeObjectURL(url);
});
  const googleLoginBtn = $('#googleLoginBtn');

if (googleLoginBtn) {
  googleLoginBtn.addEventListener('click', async () => {
    if (!requireConfig()) return;

    googleLoginBtn.disabled = true;
    msg('#authMessage', 'Connecting to Google...');

    try {
      const { error } = await db.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'https://adheeahmed0-cyber.github.io/SocialGO/'
        }
      });

      if (error) throw error;

    } catch (error) {
      msg('#authMessage', error.message, true);
      googleLoginBtn.disabled = false;
    }
  });
}
  $('#messagesBtn').addEventListener('click', openMessages);
  $('#messageSearchBtn').addEventListener('click', searchMessageUsers);
  $('#messageForm').addEventListener('submit', sendMessage);
  $('#videoFile').addEventListener('change',()=>{const file=$('#videoFile').files[0];$('#fileName').textContent=file?`${file.name} · ${(file.size/1024/1024).toFixed(1)} MB`:'MP4, WebM or another browser-supported video · max 50 MB on the free starter setup';});
  $('#searchInput').addEventListener('input', event => {
  const term = event.target.value;
  state.search = term;

  if (state.view === 'home') {
    renderFeed(state.videos);

    if (configured) {
      searchPeople(term);
    }
  } else {
    const results = $('#peopleSearchResults');

    if (results) {
      results.hidden = true;
      results.innerHTML = '';
    }
  }
});
  $('#themeBtn').addEventListener('click',()=>document.body.classList.toggle('light'));
  $('#year').textContent=new Date().getFullYear();

  async function boot() {
    if(!configured){$('#configWarning').hidden=false;emptyState('Connect your SocialGO backend','Add your Supabase URL and publishable key in config.js, then run the SQL setup.');return;}
    const {data:{session}}=await db.auth.getSession();
state.user=session?.user||null;
await loadMyProfile();
if (state.user) subscribeToMessages();
await loadFeed('all');
    db.auth.onAuthStateChange(async(_event,sessionNow)=>{
      state.user=sessionNow?.user||null;
      // Avoid Supabase auth callback deadlocks by deferring follow-up requests.
      setTimeout(async()=>{
  await loadMyProfile();

  if (state.user) {
    subscribeToMessages();
  } else if (state.messagesChannel) {
    await db.removeChannel(state.messagesChannel);
    state.messagesChannel = null;
  }

  if (state.view === 'profile') {
    await openProfile(state.user?.id);
  } else {
    await loadFeed(state.feedMode);
  }
}, 0);
    });
  }
  boot();
document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-delete-message]');

  if (!button) return;

  const messageId = button.dataset.deleteMessage;

  if (!confirm('Delete this message for everyone?')) return;

  button.disabled = true;

  const { error } = await db
    .from('messages')
    .delete()
    .eq('id', messageId)
    .eq('sender_id', state.user.id);

  if (error) {
    alert(error.message);
    button.disabled = false;
    return;
  }

  button.closest('.chat-message-row')?.remove();
});
})();
