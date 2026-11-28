/* ============================================================
   Strivon V2.1 — Notificações (tela), Admin, Denúncias e
   estados reutilizáveis (Empty/Loading/Error/Offline).
   Registra em window.Screens / window.Flows / window.UI.
   Carrega depois de app.js, social.js e notifications.js.
   ============================================================ */
(function () {
  const esc = (s) => UI.esc(s);
  const SC = window.SC;

  /* ---------- Estados reutilizáveis (FASE 6) ---------- */
  UI.emptyState = (emoji, title, sub = '') =>
    `<div class="empty-state"><div class="e">${emoji}</div><b>${esc(title)}</b>${sub ? `<div class="small mt8">${esc(sub)}</div>` : ''}</div>`;
  UI.loadingState = (text = 'Carregando...') =>
    `<div class="empty-state"><div class="spinner"></div><div class="small mt12">${esc(text)}</div></div>`;
  UI.errorState = (text, retry) =>
    `<div class="empty-state"><div class="e">⚠️</div><b>${esc(text || 'Algo deu errado')}</b>${retry ? `<button class="btn secondary mt12" style="width:auto" onclick="${retry}">Tentar de novo</button>` : ''}</div>`;
  UI.skeletonCard = () => `<div class="card mb12"><div class="skeleton" style="height:16px;width:50%;margin-bottom:10px"></div><div class="skeleton" style="height:12px;width:80%;margin-bottom:6px"></div><div class="skeleton" style="height:120px;width:100%"></div></div>`;

  /* ---------- Offline banner (FASE 6) ---------- */
  function setOffline(off) {
    let b = document.getElementById('offline-banner');
    if (off) {
      if (!b) {
        b = document.createElement('div');
        b.id = 'offline-banner';
        b.className = 'offline-banner';
        b.innerHTML = '📡 Você está offline — algumas ações podem não salvar agora.';
        document.body.appendChild(b);
      }
    } else if (b) { b.remove(); }
  }
  window.addEventListener('online', () => { setOffline(false); UI.toast('De volta online ✅'); });
  window.addEventListener('offline', () => setOffline(true));
  if (!navigator.onLine) setOffline(true);

  /* ============================ NOTIFICAÇÕES (FASE 5) ============================ */
  const NOTIF_ROWS = [
    ['workout_enabled', '🏋️ Lembrete de treino', 'workout_time'],
    ['meals_enabled', '🍽️ Lembrete de refeições', null],
    ['weight_enabled', '⚖️ Pesagem diária', 'weight_time'],
    ['streak_enabled', '🔥 Ofensiva acabando', null],
    ['protein_enabled', '🥩 Meta de proteína', null],
    ['missions_enabled', '🎯 Missões', null],
    ['rewards_enabled', '🎁 Baús e recompensas', null]
  ];
  Screens.notifsettings = () => {
    const s = Notify.getNotificationSettings();
    const supported = Notify.supported();
    const master = s.notifications_enabled && Notification.permission === 'granted';
    return `<div class="screen">
      ${SC.subHeader('Notificações', '🔔')}
      ${!supported ? `<div class="card mb16">${UI.errorState('Seu navegador não suporta notificações. Você ainda recebe avisos dentro do app.')}</div>` : ''}
      <div class="card mb16">
        <div class="row between"><div><b>Ativar notificações</b><div class="small muted">Lembretes para manter sua ofensiva</div></div>
          <button class="toggle ${master ? 'on' : ''}" onclick="Flows.toggleMasterNotif(this)"><span></span></button></div>
        ${Notification && Notification.permission === 'denied' ? `<div class="small mt12" style="color:var(--red)">Permissão bloqueada no navegador. Reative nas configurações do site.</div>` : ''}
      </div>
      <div class="section-title">Tipos</div>
      ${NOTIF_ROWS.map(([k, label, timeKey]) => `
        <div class="lrow mb8">
          <b class="grow small">${label}</b>
          ${timeKey ? `<input class="input" style="width:96px;padding:8px 10px;text-align:center" type="time" value="${s[timeKey]}" onchange="Flows.setNotifTime('${timeKey}', this.value)">` : ''}
          <button class="toggle ${s[k] ? 'on' : ''}" onclick="Flows.toggleNotif('${k}', this)"><span></span></button>
        </div>`).join('')}
      <div class="card flat mt16"><div class="small muted">As notificações em PWA dependem do suporte do navegador e da permissão. Lembretes agendados disparam enquanto o app está aberto; quando indisponíveis, mostramos avisos dentro do app.</div></div>
    </div>`;
  };
  Flows.toggleMasterNotif = async function (btn) {
    const s = Notify.getNotificationSettings();
    if (!(s.notifications_enabled && Notification.permission === 'granted')) {
      const perm = await Notify.requestNotificationPermission();
      if (perm !== 'granted') { App.refresh(); return; }
    } else {
      await Notify.updateNotificationSettings({ notifications_enabled: false });
      Notify.cancelReminder('');
    }
    App.refresh();
  };
  Flows.toggleNotif = async function (key, btn) {
    const s = Notify.getNotificationSettings();
    await Notify.updateNotificationSettings({ [key]: !s[key] });
    btn.classList.toggle('on', !s[key]);
  };
  Flows.setNotifTime = async function (key, val) {
    await Notify.updateNotificationSettings({ [key]: val });
    UI.toast('Horário salvo');
  };

  /* ============================ DENÚNCIAS (FASE 7) ============================ */
  const REASONS = ['Conteúdo inadequado', 'Spam', 'Assédio', 'Informação falsa', 'Outro'];
  Flows.report = function (targetType, targetId) {
    UI.modal(`<div>
      <h3 class="h3 mb12 center">Denunciar ${targetType === 'post' ? 'post' : 'perfil'}</h3>
      <div class="col gap8">
        ${REASONS.map(r => `<button class="btn secondary" onclick="Flows.submitReport('${targetType}','${targetId}','${esc(r)}')">${r}</button>`).join('')}
      </div>
      <button class="btn ghost mt12" onclick="UI.closeModal()">Cancelar</button>
    </div>`);
  };
  Flows.submitReport = async function (type, id, reason) {
    try {
      if (window.DB && DB.createReport) await DB.createReport({ target_type: type, target_id: id, reason });
      else { // fallback local
        const arr = JSON.parse(localStorage.getItem('strivon:reports') || '[]');
        arr.push({ id: Date.now(), target_type: type, target_id: id, reason, status: 'pending', created_at: new Date().toISOString() });
        localStorage.setItem('strivon:reports', JSON.stringify(arr));
      }
    } catch (e) {}
    UI.closeModal();
    UI.toast('Denúncia enviada. Obrigado! 🙏');
  };

  /* ============================ ADMIN (FASE 7) ============================ */
  let adminCache = null;
  let adminLoading = false;
  async function loadAdminStats() {
    if (adminLoading || !window.DB || !DB.adminCounts) return;
    adminLoading = true;
    try {
      const counts = await DB.adminCounts();
      const reports = DB.adminReports ? await DB.adminReports() : JSON.parse(localStorage.getItem('strivon:reports') || '[]');
      const st = DB._state ? DB._state() : {};
      adminCache = { counts, reports, posts: (st.posts || []).slice(0, 8), error: null };
    } catch (e) {
      adminCache = { error: e.message || 'Erro ao carregar painel admin' };
    } finally {
      adminLoading = false;
      if (window.App && App.refresh) App.refresh();
    }
  }
  Screens.admin = () => {
    const p = DB.getProfile();
    const isAdmin = p && (p.is_admin || localStorage.getItem('strivon:dev_admin') === '1');
    if (!isAdmin) {
      return `<div class="screen">${SC.subHeader('Admin', '🛠️')}${UI.errorState('Acesso restrito. Esta área é só para administradores.')}</div>`;
    }
    if (!adminCache && !adminLoading) loadAdminStats();
    if (adminLoading && !adminCache) {
      return `<div class="screen">${SC.subHeader('Admin', '🛠️')}${UI.loadingState('Carregando painel admin...')}</div>`;
    }
    if (adminCache && adminCache.error) {
      return `<div class="screen">${SC.subHeader('Admin', '🛠️')}${UI.errorState(adminCache.error, "Flows.reloadAdmin()")}</div>`;
    }
    const st = DB._state ? DB._state() : {};
    const posts = (adminCache && adminCache.posts) || (st.posts || []);
    const reports = (adminCache && adminCache.reports) || JSON.parse(localStorage.getItem('strivon:reports') || '[]');
    const c = (adminCache && adminCache.counts) || {};
    const counts = [
      ['Usuários', c.users ?? (st.users_profile || []).length, '👤'],
      ['Posts', c.posts ?? posts.length, '📣'],
      ['Treinos', c.workouts ?? (st.workouts || []).length, '🏋️'],
      ['Refeições', c.meals ?? (st.meals || []).length, '🍽️'],
      ['Grupos', c.groups ?? (st.groups || []).length, '👥'],
      ['Denúncias', c.reports ?? reports.length, '🚩']
    ];
    return `<div class="screen">
      ${SC.subHeader('Admin', '🛠️')}
      <div class="stats-row mb12">${counts.slice(0, 3).map(([l, v, ic]) => `<div class="stat"><div class="big">${v}</div><div class="lbl">${ic} ${l}</div></div>`).join('')}</div>
      <div class="stats-row mb16">${counts.slice(3).map(([l, v, ic]) => `<div class="stat"><div class="big">${v}</div><div class="lbl">${ic} ${l}</div></div>`).join('')}</div>
      <div class="section-title">Denúncias recentes</div>
      ${reports.length ? reports.slice(-8).reverse().map(r => `<div class="lrow mb8"><div class="thumb">🚩</div><div class="grow"><b class="small">${esc(r.reason)}</b><div class="tiny muted">${r.target_type} · ${r.status}</div></div><button class="btn sm secondary" style="width:auto" onclick="Flows.adminHide('${r.target_id}')">Ocultar</button></div>`).join('') : UI.emptyState('✅', 'Nenhuma denúncia', 'Tudo tranquilo por aqui.')}
      <div class="section-title">Posts recentes</div>
      ${posts.slice(0, 8).map(po => `<div class="lrow mb8"><div class="thumb">${(POSTICON[po.type] || '✍️')}</div><div class="grow"><b class="small">${esc((po.text || '').slice(0, 40) || 'Post')}</b><div class="tiny muted">${po.hidden ? 'oculto' : 'visível'}</div></div><button class="btn sm secondary" style="width:auto" onclick="Flows.adminHide('${po.id}')">${po.hidden ? 'Mostrar' : 'Ocultar'}</button></div>`).join('') || UI.emptyState('📭', 'Sem posts')}
    </div>`;
  };
  const POSTICON = { workout: '🏋️', meal: '🍽️', progress: '📸', achievement: '🏆', streak: '🔥', level_up: '⚡', mission: '🎯' };
  Flows.reloadAdmin = function () { adminCache = null; App.refresh(); };
  Flows.adminHide = async function (postId) {
    try {
      const st = DB._state ? DB._state() : null;
      if (st && st.posts) { const po = st.posts.find(x => x.id === postId); if (po) po.hidden = !po.hidden; }
      if (window.DB && DB.hidePost) await DB.hidePost(postId);
      adminCache = null;
    } catch (e) {}
    App.refresh(); UI.toast('Atualizado');
  };

  window.STRIVON_V21 = true;
})();
