/* ============================================================
   Strivon V1.5 — Camada social (telas + fluxos)
   Registra telas em window.Screens e ações em window.Flows.
   Usa os helpers compartilhados em window.SC (topbar/subHeader).
   ============================================================ */
(function () {
  const esc = (s) => UI.esc(s);
  const SC = window.SC;
  const Social = { viewUser: null, viewGroup: null, feedTab: 'public' };

  /* ---------- utils ---------- */
  function timeAgo(iso) {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'agora';
    if (diff < 3600) return `${Math.floor(diff / 60)}min`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return `${Math.floor(diff / 86400)}d`;
  }
  const POST_META = {
    workout: { ic: '🏋️', tag: 'Treino', c: 'orange' },
    meal: { ic: '🍽️', tag: 'Refeição', c: 'green' },
    progress: { ic: '📸', tag: 'Evolução', c: 'violet' },
    achievement: { ic: '🏆', tag: 'Conquista', c: 'gold' },
    streak: { ic: '🔥', tag: 'Ofensiva', c: 'orange' },
    level_up: { ic: '⚡', tag: 'Level up', c: 'violet' },
    mission: { ic: '🎯', tag: 'Missão', c: 'green' },
    manual: { ic: '✍️', tag: 'Post', c: 'green' }
  };
  function avatarEl(info, cls = '') {
    if (info.avatar) return `<div class="avatar ${cls}"><img src="${info.avatar}"></div>`;
    return `<div class="avatar ${cls}">${info.emoji || (info.name || 'A')[0]}</div>`;
  }
  function validImage(file) {
    if (!file) return false;
    if (!/^image\/(jpeg|jpg|png|webp)$/.test(file.type || '')) { UI.toast('Use JPG, PNG ou WebP.'); return false; }
    if (file.size > 5 * 1024 * 1024) { UI.toast('Imagem com no máximo 5MB.'); return false; }
    return true;
  }
  function inviteUrl(params) {
    const q = new URLSearchParams(params);
    return `${location.origin}${location.pathname}?${q.toString()}`;
  }
  async function copyText(text, msg = 'Copiado!') {
    try { await navigator.clipboard.writeText(text); UI.toast(msg); }
    catch (e) { UI.toast(text); }
  }
  async function shareLink(url, title = 'FitLevup') {
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; } catch (e) {}
    }
    await copyText(url, 'Link copiado!');
  }

  /* ---------- POST CARD ---------- */
  function postCard(post) {
    const a = DB.userInfo(post.user_id);
    const meta = POST_META[post.type] || POST_META.manual;
    const liked = DB.hasLiked(post.id);
    return `<div class="card post mb12">
      <div class="row gap10 mb10">
        <div class="tap" onclick="App.openProfile('${a.user_id}')">${avatarEl(a)}</div>
        <div class="grow tap" onclick="App.openProfile('${a.user_id}')">
          <b>${esc(a.name)}${a.self ? ' (você)' : ''}</b>
          <div class="small muted">Nv ${a.level} · 🔥 ${a.streak} · ${timeAgo(post.created_at)}</div>
        </div>
        <span class="pill ${meta.c}">${meta.ic} ${meta.tag}</span>
      </div>
      ${post.text ? `<p class="post-text">${esc(post.text)}</p>` : ''}
      ${post.photo_url ? `<img class="post-photo" src="${post.photo_url}" alt="">` : ''}
      <div class="row gap16 mt10 post-actions">
        <button class="post-act ${liked ? 'liked' : ''}" onclick="Flows.toggleLike('${post.id}', this)">
          <span class="hb">${liked ? '❤️' : '🤍'}</span> <b>${post.likes_count || 0}</b>
        </button>
        <button class="post-act" onclick="Flows.openComments('${post.id}')">💬 <b>${post.comments_count || 0}</b></button>
        ${a.self ? '' : `<button class="post-act" style="margin-left:auto" title="Denunciar" onclick="Flows.report('post','${post.id}')">⚑</button>`}
      </div>
    </div>`;
  }

  /* ============================ FEED ============================ */
  Screens.feed = () => {
    const p = DB.getProfile();
    const tab = Social.feedTab || 'public';
    const groups = DB.getMyGroups ? DB.getMyGroups() : [];
    const feed = DB.getFeed(tab).filter(po => !po.hidden);
    const seg = [['public', 'Geral'], ['friends', 'Amigos'], ['group', 'Grupo']]
      .map(([id, label]) => `<button class="${tab === id ? 'on' : ''}" onclick="Flows.feedTab('${id}')">${label}</button>`).join('');
    const empty = tab === 'group' && !groups.length
      ? UI.emptyState('👥', 'Você ainda não está em um grupo', 'Crie um grupo ou entre em um para ver o feed do grupo.') +
        `<div class="row gap10 mt12"><button class="btn grow" onclick="Flows.createGroup()">Criar grupo</button><button class="btn secondary grow" onclick="App.openTab('groups')">Entrar em grupo</button></div>`
      : tab === 'friends'
        ? UI.emptyState('🤝', 'Sem posts de amigos ainda', 'Adicione atletas para acompanhar as conquistas deles.')
        : UI.emptyState('📭', 'Seu feed está vazio', 'Compartilhe um treino ou uma evolução.');
    return `<div class="screen">
      ${SC.topbar(p, 'Feed')}
      <div class="seg mb12">${seg}</div>
      <div class="row gap10 mb16">
        <button class="btn grow" onclick="Flows.composePost()">＋ Criar post</button>
        ${tab === 'friends' ? `<button class="btn secondary grow" onclick="Flows.addFriendModal()">➕ Adicionar amigo</button>` : ''}
      </div>
      ${feed.length ? feed.map(postCard).join('') : empty}
    </div>`;
  };
  Flows.feedTab = function (tab) { Social.feedTab = tab; App.refresh(); };

  Flows.composePost = function () {
    Social._composePhoto = '';
    Social._composeType = 'manual';
    Social._composeVisibility = 'public';
    Social._composeGroup = null;
    renderCompose();
  };
  function renderCompose() {
    const types = ['manual', 'workout', 'progress', 'achievement'];
    const groups = DB.getMyGroups ? DB.getMyGroups() : [];
    const selectedVisibility = Social._composeVisibility || 'public';
    const selectedGroup = Social._composeGroup || (groups[0] ? groups[0].id : null);
    UI.sheet(`
      <h3 class="h3 mb12">Criar post</h3>
      <textarea class="input mb12" id="post-text" placeholder="Conte como foi seu dia... 💪"></textarea>
      <div class="row gap8 wrap mb12">
        ${types.map(t => { const m = POST_META[t]; return `<button class="chip ${Social._composeType === t ? 'active' : ''}" onclick="Flows.composeType('${t}')">${m.ic} ${m.tag}</button>`; }).join('')}
      </div>
      <div id="post-photo-wrap" class="mb16">
        ${Social._composePhoto ? `<div class="upload-card"><img class="photo-preview" src="${Social._composePhoto}"><div class="row gap8 mt8"><label class="btn secondary grow">Trocar<input type="file" accept="image/*" hidden onchange="Flows.composePhoto(this)"></label><button class="btn ghost grow" onclick="Flows.removeComposePhoto()">Remover</button></div></div>` : `<label class="upload-card photo-drop tap">📷 Adicionar foto (opcional)<input type="file" accept="image/*" hidden onchange="Flows.composePhoto(this)"></label>`}
      </div>
      <div class="field"><label>Publicar em</label><select class="input" id="post-vis" onchange="Flows.composeVisibility(this.value)">
        <option value="public" ${selectedVisibility === 'public' ? 'selected' : ''}>Feed geral</option>
        <option value="friends" ${selectedVisibility === 'friends' ? 'selected' : ''}>Amigos</option>
        ${groups.length ? `<option value="group" ${selectedVisibility === 'group' ? 'selected' : ''}>Grupo</option>` : ''}
      </select></div>
      <div id="post-group-wrap" class="mb12">${selectedVisibility === 'group' ? `<select class="input" onchange="Social._composeGroup=this.value">${groups.map(g => `<option value="${g.id}" ${selectedGroup === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>` : ''}</div>
      <button class="btn" onclick="Flows.publishPost()">Publicar</button>
    `);
    Social._composeVisibility = selectedVisibility;
    Social._composeGroup = selectedGroup;
  }
  Flows.composeType = (t) => { Social._composeType = t; renderCompose(); };
  Flows.composeVisibility = (v) => {
    Social._composeVisibility = v;
    const wrap = document.getElementById('post-group-wrap');
    const groups = DB.getMyGroups ? DB.getMyGroups() : [];
    if (wrap) wrap.innerHTML = v === 'group'
      ? `<select class="input" onchange="Social._composeGroup=this.value">${groups.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select>`
      : '';
  };
  Flows.composePhoto = async (input) => { if (validImage(input.files[0])) { Social._composePhoto = await UI.readImage(input.files[0]); renderCompose(); } };
  Flows.removeComposePhoto = () => { Social._composePhoto = ''; renderCompose(); };
  Flows.publishPost = async function () {
    const text = (document.getElementById('post-text').value || '').trim();
    if (!text && !Social._composePhoto) return UI.toast('Escreva algo ou adicione uma foto');
    const isGroup = Social._composeVisibility === 'group';
    const post = await DB.createPost({ type: Social._composeType, text, photo_url: Social._composePhoto, visibility: Social._composeVisibility || 'public', group_id: isGroup ? Social._composeGroup : null });
    UI.closeModal();
    // XP reversível por post (action_id = id do post). Post vazio nunca dá XP (bloqueado acima).
    if (window.ECON && post && post.id) await ECON.awardActionReversible(isGroup ? 'group_post' : 'post', (isGroup ? 'group_post:' : 'post:') + post.id, isGroup ? 'Post no grupo' : 'Post criado');
    App.refresh();
    UI.toast('Publicado no feed! 🎉');
  };

  /* ---------- like (V3.3: XP reversível) ----------
     Quem curte ganha +1 (limite 20/dia), reversível pelo action_id único.
     Ao descurtir, o XP daquela curtida é removido (nunca abaixo de 0).
     Não dá XP por curtir o próprio post. O +2 do AUTOR que recebe a curtida
     é creditado no backend (Codex), pois depende de outro usuário real. */
  Flows.toggleLike = async function (postId, btn) {
    const liked = DB.hasLiked(postId);
    const me = DB.currentUserId ? DB.currentUserId() : null;
    const post = DB.getPost ? DB.getPost(postId) : null;
    const isOwn = post && me && post.user_id === me;
    const actionId = 'post_like:' + postId + ':' + (me || '');
    if (liked) {
      await DB.unlikePost(postId);
      if (window.ECON && !isOwn) await ECON.reverseReward('like_give', actionId, 'Curtida removida');
    } else {
      await DB.likePost(postId);
      if (!isOwn && btn) { const hb = btn.querySelector('.hb'); if (hb) { hb.textContent = '❤️'; hb.classList.add('pop'); } }
      if (window.ECON && !isOwn) await ECON.awardActionReversible('like_give', actionId, 'Curtida em post');
    }
    App.refresh();
  };

  /* ---------- comments ---------- */
  Flows.openComments = function (postId) {
    renderComments(postId);
  };
  function renderComments(postId) {
    const comments = DB.getComments(postId);
    UI.sheet(`
      <h3 class="h3 mb12">Comentários</h3>
      <div id="cmt-list" style="max-height:50vh;overflow-y:auto">
        ${comments.length ? comments.map(c => `
          <div class="row gap10 mb12" style="align-items:flex-start">
            ${avatarEl(c.author)}
            <div class="grow"><b class="small">${esc(c.author.name)}</b> <span class="tiny dim">${timeAgo(c.created_at)}</span><div class="small">${esc(c.text)}</div></div>
          </div>`).join('') : `<div class="empty-state" style="padding:24px"><div class="e">💬</div>Seja o primeiro a comentar</div>`}
      </div>
      <div class="row gap8 mt12">
        <input class="input grow" id="cmt-input" placeholder="Escreva um comentário..." onkeydown="if(event.key==='Enter')Flows.sendComment('${postId}')">
        <button class="btn" style="width:auto;padding:14px 18px" onclick="Flows.sendComment('${postId}')">Enviar</button>
      </div>
    `);
  }
  Flows.sendComment = async function (postId) {
    const inp = document.getElementById('cmt-input');
    const text = (inp.value || '').trim();
    if (!text) return;
    // anti-abuso: comentário < 3 chars ou repetido (mesmo texto seu no post) não dá XP
    const mine = DB.getComments(postId).filter(c => c.author && c.author.self);
    const tooShort = text.length < 3;
    const duplicate = mine.some(c => (c.text || '').trim().toLowerCase() === text.toLowerCase());
    const c = await DB.addComment(postId, text);
    // XP reversível por comentário (limite 5/dia). Sem XP se curto/repetido.
    if (window.ECON && !tooShort && !duplicate && c && c.id) {
      await ECON.awardActionReversible('comment', 'comment:' + postId + ':' + c.id, 'Comentário');
    }
    renderComments(postId);
    App.refresh();
  };

  /* ---------- compartilhamento ---------- */
  Flows.sharePrompt = function (type, text, photo) {
    const root = document.getElementById('modal-root');
    if (root && root.innerHTML.trim()) return; // não sobrepõe celebração aberta
    const m = POST_META[type] || POST_META.manual;
    const groups = DB.getMyGroups ? DB.getMyGroups() : [];
    UI.modal(`<div class="center">
      <div class="big-emoji" style="font-size:46px">${m.ic}</div>
      <h3 class="h3 mt8">Compartilhar no Feed?</h3>
      <p class="muted small mt8">${esc(text)}</p>
      <div class="col gap10 mt20">
        <button class="btn secondary" onclick="UI.closeModal()">Não compartilhar</button>
        <button class="btn" onclick="Flows.doShare('${type}', ${JSON.stringify(text).replace(/"/g, '&quot;')}, 'public')">Feed geral</button>
        ${groups.length ? groups.map(g => `<button class="btn secondary" onclick="Flows.doShare('${type}', ${JSON.stringify(text).replace(/"/g, '&quot;')}, 'group', '${g.id}')">Também no grupo: ${esc(g.name)}</button>`).join('') : ''}
      </div></div>`);
    Social._sharePhoto = photo || '';
  };
  Flows.doShare = async function (type, text, visibility = 'public', groupId = null) {
    const isGroup = visibility === 'group';
    const post = await DB.createPost({ type, text, photo_url: Social._sharePhoto || '', visibility, group_id: isGroup ? groupId : null });
    Social._sharePhoto = '';
    UI.closeModal();
    if (window.ECON && post && post.id) await ECON.awardActionReversible(isGroup ? 'group_post' : 'post', (isGroup ? 'group_post:' : 'post:') + post.id, isGroup ? 'Post no grupo' : 'Post criado');
    UI.toast('Compartilhado no feed! 🎉');
    App.refresh();
  };
  // botão dentro de modais de celebração (level up / conquista)
  Flows.quickShare = async function (type, text) {
    UI.closeModal();
    setTimeout(() => Flows.sharePrompt(type, text, ''), 80);
  };

  /* ============================ AMIGOS ============================ */
  Screens.friends = () => {
    const p = DB.getProfile();
    const requests = DB.getFriendRequests();
    const friends = DB.getFriends();
    return `<div class="screen">
      ${SC.subHeader('Amigos', '👥')}
      <button class="btn mb12" onclick="Flows.addFriendModal()">➕ Adicionar amigo</button>
      <div class="row gap8 mb16">
        <input class="input grow" id="friend-search" placeholder="🔍 Buscar atletas..." oninput="Flows.searchUsers(this.value)">
      </div>
      <div id="search-results"></div>
      ${requests.length ? `
        <div class="section-title">Solicitações (${requests.length})</div>
        ${requests.map(r => `
          <div class="lrow mb8">
            ${avatarEl(r.from)}
            <div class="grow tap" onclick="App.openProfile('${r.from.user_id}')"><b>${esc(r.from.name)}</b><div class="small muted">Nv ${r.from.level} · 🔥 ${r.from.streak}</div></div>
            <button class="btn sm" style="width:auto" onclick="Flows.acceptReq('${r.id}')">Aceitar</button>
            <button class="icon-btn" style="width:38px;height:38px" onclick="Flows.rejectReq('${r.id}')">✕</button>
          </div>`).join('')}` : ''}
      <div class="section-title">Meus amigos (${friends.length})</div>
      ${friends.length ? friends.map(f => `
        <div class="lrow mb8 tap" onclick="App.openProfile('${f.user_id}')">
          ${avatarEl(f)}
          <div class="grow"><b>${esc(f.name)}</b><div class="small muted">Nv ${f.level} · 🔥 ${f.streak} · ${f.xp.toLocaleString('pt-BR')} XP</div></div>
          <span style="color:var(--ink-3);font-size:20px">›</span>
        </div>`).join('') : `<div class="empty-state"><div class="e">🤝</div>Você ainda não tem amigos.<br>Busque atletas e adicione!</div>`}
    </div>`;
  };
  Flows.searchUsers = async function (q) {
    const list = await DB.searchUsers(q);
    const el = document.getElementById('search-results');
    if (!q || !q.trim()) { el.innerHTML = ''; return; }
    el.innerHTML = list.length ? `<div class="section-title">Resultados</div>` + list.map(u => {
      const friend = DB.isFriend(u.user_id), pending = DB.hasPendingTo(u.user_id);
      return `<div class="lrow mb8">
        ${avatarEl(u)}
        <div class="grow tap" onclick="App.openProfile('${u.user_id}')"><b>${esc(u.name)}</b><div class="small muted">${esc(u.handle || '')} · Nv ${u.level} · 🔥 ${u.streak}</div></div>
        ${friend ? `<span class="pill green">✓ Amigo</span>` : pending ? `<span class="pill">Enviado</span>` : `<button class="btn sm" style="width:auto" onclick="Flows.addFriend('${u.user_id}')">+ Adicionar</button>`}
      </div>`;
    }).join('') : `<div class="empty-state" style="padding:20px"><div class="e">🔍</div>Nenhum atleta encontrado</div>`;
  };
  Flows.addFriend = async function (uid) {
    const res = await DB.sendFriendRequest(uid);
    UI.toast(res && res.accepted ? 'Vocês agora são amigos! 🤝' : 'Solicitação enviada.');
    App.refresh();
  };
  Flows.addFriendModal = function () {
    const p = DB.getProfile();
    const link = inviteUrl({ i: 'f', u: p.user_id });
    UI.sheet(`
      <h3 class="h3 mb12">Adicionar amigo</h3>
      <div class="field"><label>Buscar por #</label><input class="input" id="friend-handle" placeholder="eduardo#4821" onkeydown="if(event.key==='Enter')Flows.findFriendHandle()"></div>
      <button class="btn mb16" onclick="Flows.findFriendHandle()">Buscar</button>
      <div id="friend-handle-result"></div>
      <div class="divider"></div>
      <div class="section-title" style="margin-top:0">Meu link de convite</div>
      <div class="card flat mb12"><div class="small muted" style="word-break:break-all">${esc(link)}</div></div>
      <div class="row gap10"><button class="btn secondary grow" onclick="Flows.copyInvite('${link}')">Copiar</button><button class="btn grow" onclick="Flows.shareInvite('${link}')">Compartilhar</button></div>
    `);
  };
  Flows.findFriendHandle = async function () {
    const handle = (document.getElementById('friend-handle')?.value || '').trim();
    const el = document.getElementById('friend-handle-result');
    if (!handle) return UI.toast('Digite o # do atleta');
    if (el) el.innerHTML = UI.loadingState ? UI.loadingState('Buscando...') : '<div class="spinner"></div>';
    const u = await DB.findUserByHandle(handle);
    if (!el) return;
    if (!u) { el.innerHTML = UI.emptyState('🔍', 'Atleta não encontrado', 'Confira o # e tente de novo.'); return; }
    el.innerHTML = `<div class="lrow mb12">${avatarEl(u)}<div class="grow"><b>${esc(u.name)}</b><div class="small muted">${esc(u.handle || '')}</div></div>${DB.isFriend(u.user_id) ? '<span class="pill green">✓ Amigo</span>' : `<button class="btn sm" style="width:auto" onclick="Flows.addFriend('${u.user_id}')">Enviar convite</button>`}</div>`;
  };
  Flows.copyInvite = (url) => copyText(url, 'Link copiado!');
  Flows.shareInvite = (url) => shareLink(url, 'Convite FitLevup');
  Flows.copyHandle = (handle) => copyText(handle, '# copiado!');
  Flows.openInvite = async function (invite) {
    if (!invite) return;
    if (invite.type === 'friend') return Flows.friendInvite(invite);
    if (invite.type === 'group') return Flows.groupInvite(invite);
  };
  Flows.friendInvite = async function (invite) {
    const u = await DB.loadPublicProfile(invite.user_id);
    if (!u) return UI.toast('Convite de amigo não encontrado.');
    if (DB.isFriend(u.user_id)) return UI.toast('Vocês já são amigos.');
    UI.modal(`<div class="center">
      ${avatarEl(u, 'lg')}
      <h3 class="h3 mt8">${esc(u.name)}</h3>
      ${u.handle ? `<button class="pill mt8" onclick="Flows.copyHandle('${esc(u.handle)}')">${esc(u.handle)} ⧉</button>` : ''}
      <p class="muted small mt12">Aceitar convite de amizade?</p>
      <div class="row gap10 mt16"><button class="btn secondary grow" onclick="UI.closeModal()">✕ Cancelar</button><button class="btn grow" onclick="Flows.acceptFriendInvite('${u.user_id}')">✓ Aceitar</button></div>
    </div>`);
  };
  Flows.acceptFriendInvite = async function (uid) {
    await DB.addFriendDirect(uid);
    UI.closeModal();
    App.refresh();
    UI.toast('Vocês agora são amigos! 🤝');
  };
  Flows.groupInvite = async function (invite) {
    const g = await DB.loadGroup(invite.group_id);
    if (!g) return UI.toast('Convite de grupo não encontrado.');
    if (g.joined) return UI.toast('Você já está nesse grupo.');
    UI.modal(`<div class="center">
      <div class="thumb" style="margin:0 auto 10px;width:68px;height:68px">${g.photo_url ? `<img src="${g.photo_url}">` : '👥'}</div>
      <h3 class="h3">${g.privacy === 'closed' ? '🔒 ' : ''}${esc(g.name)}</h3>
      ${g.handle ? `<button class="pill mt8" onclick="Flows.copyHandle('${esc(g.handle)}')">${esc(g.handle)} ⧉</button>` : ''}
      ${g.privacy === 'closed' ? '<input class="input mt14" id="invite-group-pass" type="password" placeholder="Senha do grupo">' : ''}
      <div class="row gap10 mt16"><button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button><button class="btn grow" onclick="Flows.acceptGroupInvite('${g.id}')">Entrar</button></div>
    </div>`);
  };
  Flows.acceptGroupInvite = async function (gid) {
    const pass = (document.getElementById('invite-group-pass')?.value || '').trim();
    try {
      await DB.joinGroup(gid, pass);
      UI.closeModal();
      if (window.ECON) await ECON.awardActionOnce('join_group', 'join_group:' + gid, 'Entrou no grupo');
      App.refresh();
      UI.toast('Você entrou no grupo!');
    } catch (e) { UI.toast('Senha inválida.'); }
  };
  Flows.acceptReq = async function (id) {
    await DB.acceptFriendRequest(id);
    await ECON.awardAction('new_friend');
    App.refresh();
  };
  Flows.rejectReq = async function (id) { await DB.rejectFriendRequest(id); App.refresh(); };
  Flows.confirmRemoveFriend = function (uid) {
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:46px">👋</div><h3 class="h3 mt8">Remover amigo?</h3><div class="row gap10 mt20"><button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button><button class="btn grow" style="background:var(--red);box-shadow:0 5px 0 #d63a4a" onclick="Flows.doRemoveFriend('${uid}')">Remover</button></div></div>`);
  };
  Flows.doRemoveFriend = async function (uid) { await DB.removeFriend(uid); UI.closeModal(); App.back(); UI.toast('Amigo removido'); };

  /* ============================ PERFIL PÚBLICO ============================ */
  App.openProfile = function (userId) { Social.viewUser = userId; App.openTab('publicProfile'); };
  Screens.publicProfile = () => {
    const pp = DB.getPublicProfile(Social.viewUser);
    if (!pp) return `<div class="screen">${SC.subHeader('Perfil', '👤')}<div class="empty-state"><div class="e">🤔</div>Perfil não encontrado</div></div>`;
    const posts = DB.getUserPosts(pp.user_id);
    const isFriend = DB.isFriend(pp.user_id);
    const achs = (pp.achievements || []).slice(0, 6).map(id => DB.ACHIEVEMENTS.find(a => a.id === id)).filter(Boolean);
    return `<div class="screen">
      ${SC.subHeader(pp.self ? 'Meu perfil público' : 'Perfil', '👤')}
      <div class="card center mb16">
        ${avatarEl(pp, 'lg')}
        <h2 class="h2 mt8">${esc(pp.name)}</h2>
        ${pp.handle ? `<button class="pill mt8" onclick="Flows.copyHandle('${esc(pp.handle)}')">${esc(pp.handle)} ⧉</button>` : ''}
        <div class="row gap8 mt12" style="justify-content:center">
          <span class="pill violet">⚡ Nv ${pp.level}</span>
          ${pp.streak != null ? `<span class="pill orange">🔥 ${pp.streak}</span>` : ''}
          ${pp.xp != null ? `<span class="pill green">${pp.xp.toLocaleString('pt-BR')} XP</span>` : ''}
        </div>
        ${!pp.self ? `<div class="mt16">${isFriend
          ? `<button class="btn secondary" onclick="Flows.confirmRemoveFriend('${pp.user_id}')">✓ Amigos — remover</button>`
          : DB.hasPendingTo(pp.user_id) ? `<button class="btn secondary" disabled>Solicitação enviada</button>`
          : `<button class="btn" onclick="Flows.addFriend('${pp.user_id}')">+ Adicionar amigo</button>`}</div>
        <button class="btn ghost mt8" style="color:var(--ink-3)" onclick="Flows.report('user','${pp.user_id}')">⚑ Denunciar</button>` : ''}
      </div>
      <div class="stats-row mb16">
        <div class="stat"><div class="big">${pp.workouts}</div><div class="lbl">treinos</div></div>
        <div class="stat"><div class="big">${pp.best_streak ?? '–'}</div><div class="lbl">recorde 🔥</div></div>
        <div class="stat"><div class="big">${pp.photos}</div><div class="lbl">fotos</div></div>
      </div>
      ${achs.length ? `<div class="section-title">Conquistas</div><div class="row gap8 wrap mb16">${achs.map(a => `<span class="pill gold">${a.icon} ${esc(a.title)}</span>`).join('')}</div>` : ''}
      <div class="section-title">Posts</div>
      ${posts.length ? posts.map(postCard).join('') : `<div class="empty-state"><div class="e">📭</div>Nenhum post ainda</div>`}
    </div>`;
  };

  /* ============================ GRUPOS ============================ */
  Screens.groups = () => {
    const p = DB.getProfile();
    const groups = DB.getGroups();
    return `<div class="screen">
      ${SC.subHeader('Grupos', '👥')}
      <button class="btn mb16" onclick="Flows.createGroup()">＋ Criar grupo</button>
      ${groups.length ? groups.map(g => `
        <div class="lrow mb10 tap" onclick="App.openGroup('${g.id}')">
          <div class="thumb">${g.photo_url ? `<img src="${g.photo_url}">` : '🏋️'}</div>
          <div class="grow"><b>${g.privacy === 'closed' ? '🔒 ' : ''}${esc(g.name)}</b><div class="small muted">${esc(g.handle || '')} · ${g.members} membros</div></div>
          ${g.joined ? `<span class="pill green">✓</span>` : `<span style="color:var(--ink-3);font-size:20px">›</span>`}
        </div>`).join('') : `<div class="empty-state"><div class="e">👥</div>Nenhum grupo ainda.<br>Crie o primeiro!</div>`}
    </div>`;
  };
  App.openGroup = function (gid) { Social.viewGroup = gid; App.openTab('group'); };
  Screens.group = () => {
    const g = DB.getGroup(Social.viewGroup);
    if (!g) return `<div class="screen">${SC.subHeader('Grupo', '👥')}<div class="empty-state"><div class="e">🤔</div>Grupo não encontrado</div></div>`;
    const challenges = DB.getGroupChallenges(g.id);
    const groupPosts = DB.getGroupFeed ? DB.getGroupFeed(g.id) : [];
    const membersRank = g.members.slice().map(m => ({ ...m, xp: m.xp || 0, streak: m.streak || 0 })).sort((a, b) => (b.xp || 0) - (a.xp || 0));
    return `<div class="screen">
      ${SC.subHeader('Grupo', '👥')}
      <div class="card mb16">
        <div class="row gap12">
          <div class="thumb" style="width:54px;height:54px;font-size:26px;border-radius:16px;background:var(--card-2);display:grid;place-items:center">${g.photo_url ? `<img src="${g.photo_url}" style="width:100%;height:100%;object-fit:cover;border-radius:16px">` : '🏋️'}</div>
          <div class="grow"><b class="h3">${g.privacy === 'closed' ? '🔒 ' : ''}${esc(g.name)}</b><div class="small muted">${esc(g.handle || '')} · ${g.members.length} membros</div></div>
        </div>
        ${g.description ? `<p class="muted small mt12">${esc(g.description)}</p>` : ''}
        <div class="row gap8 mt12 wrap">
          <span class="pill orange">🔥 Ofensiva do grupo: ${g.group_streak_days || 0} dias</span>
          <span class="pill gold">Recorde ${g.best_group_streak || 0}</span>
        </div>
        <div class="row gap10 mt12">${g.joined
          ? `<button class="btn secondary grow" onclick="Flows.leaveGroup('${g.id}')">Sair do grupo</button><button class="btn grow" onclick="Flows.inviteGroup('${g.id}')">Convidar</button>`
          : `<button class="btn grow" onclick="Flows.joinGroup('${g.id}')">Entrar no grupo</button>`}</div>
      </div>

      <div class="row between mb12"><div class="section-title" style="margin:0">Desafios</div>${g.joined ? `<button class="btn sm" style="width:auto" onclick="Flows.createChallenge('${g.id}')">+ Desafio</button>` : ''}</div>
      ${challenges.length ? challenges.map(c => challengeCard(c, g.joined)).join('') : `<div class="empty-state" style="padding:24px"><div class="e">🎯</div>Nenhum desafio ainda</div>`}

      <div class="section-title">Feed do grupo</div>
      ${groupPosts.length ? groupPosts.map(postCard).join('') : UI.emptyState('📣', 'Nenhum post no grupo', 'Compartilhe um treino ou evolução com este grupo.')}

      <div class="section-title">Ranking do grupo</div>
      ${membersRank.slice(0, 5).map((m, i) => `<div class="lrow mb8 tap" onclick="App.openProfile('${m.user_id}')"><div class="rank-pos">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</div><div class="avatar">${m.avatar ? `<img src="${m.avatar}">` : (m.emoji || '🏃')}</div><div class="grow"><b>${esc(m.name)}</b><div class="small muted">Nv ${m.level} · 🔥 ${m.streak}</div></div></div>`).join('')}

      <div class="section-title">Membros</div>
      ${g.members.map(m => `<div class="lrow mb8 tap" onclick="App.openProfile('${m.user_id}')"><div class="avatar">${m.emoji || (m.avatar ? `<img src="${m.avatar}">` : '🏃')}</div><div class="grow"><b>${esc(m.name)}</b><div class="small muted">Nv ${m.level}</div></div>${m.role === 'owner' ? '<span class="pill gold">Dono</span>' : ''}</div>`).join('')}
    </div>`;
  };
  function challengeCard(c, joined) {
    const pct = Math.round((c.progress / c.target) * 100);
    return `<div class="card tight mb10">
      <div class="row between mb6"><b class="small">${esc(c.title)}</b><span class="pill violet">⚡${c.xp_reward}</span></div>
      <div class="tiny muted mb8">${esc(c.description || '')} · até ${SC.fmtDate(c.end_date)}</div>
      <div class="row gap8"><div class="grow">${UI.progressBar(c.progress, c.target, 'violet')}</div><span class="tiny dim">${c.progress}/${c.target}</span></div>
      ${joined ? (c.completed ? `<div class="pill green mt8">✓ Concluído!</div>` : `<button class="btn sm secondary mt8" onclick="Flows.refreshChallenge('${c.id}')">Atualizar progresso</button>`) : ''}
    </div>`;
  }
  Flows.createGroup = function () {
    Social._groupPhoto = '';
    UI.sheet(`
      <h3 class="h3 mb12">Criar grupo</h3>
      <div id="grp-photo-wrap" class="mb12"><label class="upload-card photo-drop tap">📷 Foto do grupo<input type="file" accept="image/*" hidden onchange="Flows.groupPhoto(this)"></label></div>
      <div class="field"><label>Nome</label><input class="input" id="grp-name" placeholder="Ex: Foco Total 💪"></div>
      <div class="field"><label>Descrição</label><textarea class="input" id="grp-desc" placeholder="Sobre o que é o grupo?"></textarea></div>
      <div class="field"><label>Privacidade</label><select class="input" id="grp-privacy" onchange="Flows.groupPrivacy(this.value)"><option value="open">Aberto</option><option value="closed">Fechado com senha</option></select></div>
      <div id="grp-pass-wrap"></div>
      <button class="btn" onclick="Flows.doCreateGroup()">Criar grupo</button>
    `);
  };
  Flows.groupPrivacy = function (v) {
    const wrap = document.getElementById('grp-pass-wrap');
    if (wrap) wrap.innerHTML = v === 'closed' ? `<div class="field"><label>Senha do grupo</label><input class="input" id="grp-pass" type="password" placeholder="Senha para entrar"></div>` : '';
  };
  Flows.groupPhoto = async function (input) {
    if (!validImage(input.files[0])) return;
    Social._groupPhoto = await UI.readImage(input.files[0]);
    const wrap = document.getElementById('grp-photo-wrap');
    if (wrap) wrap.innerHTML = `<div class="upload-card"><img class="photo-preview" src="${Social._groupPhoto}"><button class="btn ghost mt8" onclick="Flows.removeGroupPhoto()">Remover</button></div>`;
  };
  Flows.removeGroupPhoto = function () {
    Social._groupPhoto = '';
    const wrap = document.getElementById('grp-photo-wrap');
    if (wrap) wrap.innerHTML = `<label class="upload-card photo-drop tap">📷 Foto do grupo<input type="file" accept="image/*" hidden onchange="Flows.groupPhoto(this)"></label>`;
  };
  Flows.doCreateGroup = async function () {
    const name = (document.getElementById('grp-name').value || '').trim();
    if (!name) return UI.toast('Dê um nome ao grupo');
    const privacy = document.getElementById('grp-privacy')?.value || 'open';
    const pass = (document.getElementById('grp-pass')?.value || '').trim();
    if (privacy === 'closed' && !pass) return UI.toast('Defina uma senha para grupo fechado');
    const g = await DB.createGroup({ name, description: (document.getElementById('grp-desc').value || '').trim(), photo_url: Social._groupPhoto || '', privacy, join_password: pass });
    Social._groupPhoto = '';
    UI.closeModal();
    App.openGroup(g.id);
    UI.toast('Grupo criado! 🎉');
  };
  Flows.joinGroup = async function (gid) {
    const g = DB.getGroup(gid);
    if (g && g.privacy === 'closed') return Flows.askGroupPassword(gid);
    await DB.joinGroup(gid);
    if (window.ECON) await ECON.awardActionOnce('join_group', 'join_group:' + gid, 'Entrou no grupo');
    App.refresh();
    UI.toast('Você entrou no grupo!');
  };
  Flows.askGroupPassword = function (gid) {
    UI.modal(`<div class="center"><h3 class="h3 mb8">Grupo fechado</h3><p class="muted small mb12">Digite a senha para entrar.</p><input class="input mb12" id="join-pass" type="password" placeholder="Senha"><div class="row gap10"><button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button><button class="btn grow" onclick="Flows.confirmJoinGroup('${gid}')">Entrar</button></div></div>`);
  };
  Flows.confirmJoinGroup = async function (gid) {
    const pass = (document.getElementById('join-pass')?.value || '').trim();
    try {
      await DB.joinGroup(gid, pass);
      UI.closeModal();
      if (window.ECON) await ECON.awardActionOnce('join_group', 'join_group:' + gid, 'Entrou no grupo');
      App.refresh();
      UI.toast('Você entrou no grupo!');
    } catch (e) { UI.toast('Senha inválida.'); }
  };
  Flows.inviteGroup = function (gid) {
    const g = DB.getGroup(gid);
    if (!g) return;
    const link = inviteUrl({ i: 'g', g: gid });
    UI.modal(`<div class="center"><h3 class="h3 mb8">Convidar para o grupo</h3><div class="thumb" style="margin:0 auto 8px;width:62px;height:62px">${g.photo_url ? `<img src="${g.photo_url}">` : '👥'}</div><b>${g.privacy === 'closed' ? '🔒 ' : ''}${esc(g.name)}</b><div class="small muted mt4">${esc(g.handle || '')}</div><div class="card flat mt12 mb12"><div class="tiny muted" style="word-break:break-all">${esc(link)}</div></div><div class="row gap10"><button class="btn secondary grow" onclick="Flows.copyInvite('${link}')">Copiar</button><button class="btn grow" onclick="Flows.shareInvite('${link}')">Compartilhar</button></div></div>`);
  };
  Flows.leaveGroup = async function (gid) { await DB.leaveGroup(gid); App.refresh(); UI.toast('Você saiu do grupo'); };
  Flows.createChallenge = function (gid) {
    const types = [['workouts', 'Treinos'], ['streak', 'Ofensiva'], ['meals', 'Refeições'], ['weight_checkins', 'Pesagens'], ['progress_photos', 'Fotos']];
    UI.sheet(`
      <h3 class="h3 mb12">Novo desafio</h3>
      <div class="field"><label>Título</label><input class="input" id="ch-title" placeholder="Ex: Treine 4x na semana"></div>
      <div class="field"><label>Tipo</label><select class="input" id="ch-type">${types.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
      <div class="row gap10">
        <div class="field grow"><label>Meta</label><input class="input" id="ch-target" inputmode="numeric" value="4"></div>
        <div class="field grow"><label>Dias</label><input class="input" id="ch-days" inputmode="numeric" value="7"></div>
      </div>
      <button class="btn" onclick="Flows.doCreateChallenge('${gid}')">Criar desafio</button>
    `);
  };
  Flows.doCreateChallenge = async function (gid) {
    const title = (document.getElementById('ch-title').value || '').trim();
    if (!title) return UI.toast('Dê um título');
    await DB.createGroupChallenge({
      group_id: gid, title, type: document.getElementById('ch-type').value,
      target: parseInt(document.getElementById('ch-target').value) || 1,
      days: parseInt(document.getElementById('ch-days').value) || 7
    });
    UI.closeModal(); App.refresh(); UI.toast('Desafio criado! 🎯');
  };
  Flows.refreshChallenge = async function (cid) {
    const r = await DB.updateChallengeProgress(cid);
    if (r && r.justDone) {
      // Desafio é evento único (justDone) — sem limite diário, recompensa cheia.
      await ECON.awardXP(r.challenge.xp_reward, 'Desafio de grupo concluído');
      await ECON.awardCoins(r.challenge.coins_reward, 'Desafio de grupo concluído', { bypassCap: true, type: 'challenge' });
      UI.confetti(); UI.toast('Desafio concluído! 🏆');
    } else {
      UI.toast('Progresso atualizado');
    }
    App.refresh();
  };

  /* ============================ RANKING V1.5 (override) ============================ */
  Object.assign(Screens, {
    ranking: () => {
      const p = DB.getProfile();
      const filter = Screens._rankFilter || 'global';
      const metric = Screens._rankMetric || 'xp';
      const self = { user_id: p.user_id, name: p.name, emoji: '🏅', avatar: p.avatar_url || '', level: p.level, xp: p.xp, streak: p.streak_days, workouts: DB.countWorkouts(), consistency: GAME.consistencyScore(), self: true };
      let list = DB.MOCK_USERS.map(u => ({ ...u, emoji: u.avatar, avatar: '', consistency: Math.min(100, 40 + (u.level * 2)) }));
      list.push(self);
      if (filter === 'friends') {
        const fids = DB.getFriends().map(f => f.user_id);
        list = list.filter(u => u.self || fids.includes(u.user_id));
      }
      const key = { xp: 'xp', streak: 'streak', consistency: 'consistency', workouts: 'workouts' }[metric] || 'xp';
      list.sort((a, b) => (b[key] || 0) - (a[key] || 0));
      const metrics = [['xp', 'XP'], ['streak', 'Ofensiva'], ['consistency', 'Consistência'], ['workouts', 'Treinos']];
      const filters = [['global', 'Global'], ['friends', 'Amigos'], ['week', 'Semana'], ['month', 'Mês'], ['all', 'Sempre']];
      return `<div class="screen">
        ${SC.subHeader('Ranking', '🏆')}
        <div class="seg mb12">${filters.slice(0, 3).map(([v, l]) => `<button class="${filter === v ? 'on' : ''}" onclick="Screens._rankFilter='${v}';App.refresh()">${l}</button>`).join('')}</div>
        <div class="row gap8 wrap mb16">${metrics.map(([v, l]) => `<button class="chip ${metric === v ? 'active' : ''}" onclick="Screens._rankMetric='${v}';App.refresh()">${l}</button>`).join('')}</div>
        ${filter === 'friends' && list.length <= 1 ? `<div class="empty-state"><div class="e">🤝</div>Adicione amigos para ver o ranking entre vocês</div>` :
          list.map((u, i) => `
          <div class="rank-row ${u.self ? 'me' : ''} ${i < 3 ? 'top' + (i + 1) : ''} tap" onclick="App.openProfile('${u.user_id}')">
            <div class="rank-pos">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</div>
            <div class="avatar">${u.avatar ? `<img src="${u.avatar}">` : u.emoji}</div>
            <div class="grow"><b>${esc(u.name)}${u.self ? ' (você)' : ''}</b><div class="small muted">Nv ${u.level} · 🔥 ${u.streak} · ${u.consistency}%</div></div>
            <div class="center"><b style="color:var(--violet)">${(u[key] || 0).toLocaleString('pt-BR')}</b><div class="tiny dim">${metrics.find(m => m[0] === metric)[1]}</div></div>
          </div>`).join('')}
      </div>`;
    }
  });

  /* ============================ PRIVACIDADE ============================ */
  const PRIV_OPTS = [
    ['public', 'Perfil público', '🌐'],
    ['showStreak', 'Mostrar ofensiva', '🔥'],
    ['showXp', 'Mostrar XP', '⚡'],
    ['showPhotos', 'Mostrar fotos de evolução no feed', '📸'],
    ['allowRequests', 'Permitir solicitações de amizade', '🤝']
  ];
  Flows.editPrivacy = function () {
    const p = DB.getProfile();
    const pv = p.privacy || {};
    UI.sheet(`
      <h3 class="h3 mb4">Privacidade</h3>
      <p class="muted small mb16">Controle o que os outros veem. (Salvo no seu perfil.)</p>
      ${PRIV_OPTS.map(([k, label, ic]) => {
        const on = pv[k] !== false; // default ligado
        return `<div class="lrow mb8"><div class="thumb">${ic}</div><b class="grow small">${label}</b>
          <button class="toggle ${on ? 'on' : ''}" onclick="Flows.togglePrivacy('${k}', this)"><span></span></button></div>`;
      }).join('')}
      <button class="btn mt12" onclick="UI.closeModal()">Pronto</button>
    `);
  };
  Flows.togglePrivacy = async function (key, btn) {
    const p = DB.getProfile();
    const pv = Object.assign({}, p.privacy || {});
    pv[key] = (pv[key] === false) ? true : false; // inverte (default true)
    await DB.updateProfile({ privacy: pv });
    btn.classList.toggle('on', pv[key] !== false);
  };

  window.Social = Social;
})();
