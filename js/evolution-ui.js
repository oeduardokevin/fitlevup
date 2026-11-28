/* ============================================================
   FitLevup V3.3 — Marco 2: Evolução corporal PRIVADA
   Registrar shape (privado por padrão) + histórico com filtros +
   carrossel + comparação antes/depois. Foto privada NUNCA aparece
   no feed/perfil público a menos que o usuário escolha compartilhar.
   Registra em window.Screens / window.Flows. Expõe window.EvoUI.
   ============================================================ */
(function () {
  const esc = (s) => UI.esc(s);
  const SC = window.SC;
  const Flows = window.Flows;
  const dec = (n) => (window.UI && UI.decBR) ? UI.decBR(n) : n;
  const fmtDate = (d) => (SC && SC.fmtDate) ? SC.fmtDate(d) : d;

  /* ---------- estado do carrossel ---------- */
  let _idx = 0;            // índice na lista filtrada
  let _filter = 'all';     // 1w | 1m | 3m | 1y | all
  let _reverse = false;    // mais recente primeiro

  const FILTERS = [['1w', '1 sem'], ['1m', '1 mês'], ['3m', '3 meses'], ['1y', '1 ano'], ['all', 'Tudo']];
  function cutoff(f) {
    const d = new Date();
    if (f === '1w') d.setDate(d.getDate() - 7);
    else if (f === '1m') d.setMonth(d.getMonth() - 1);
    else if (f === '3m') d.setMonth(d.getMonth() - 3);
    else if (f === '1y') d.setFullYear(d.getFullYear() - 1);
    else return null;
    return d.toISOString().slice(0, 10);
  }
  function photos() {
    let list = (window.DB && DB.getPhotos) ? DB.getPhotos().slice() : []; // já vem ordenado asc por data
    const c = cutoff(_filter);
    if (c) list = list.filter(p => (p.date || '') >= c);
    if (_reverse) list = list.reverse();
    return list;
  }

  /* ============================================================
     REGISTRAR SHAPE (privado por padrão)
     ============================================================ */
  let _shape = { photo_url: '' };
  Flows.registerShape = function () {
    _shape = { photo_url: '' };
    const p = (window.DB && DB.getProfile) ? DB.getProfile() : {};
    const groups = (window.DB && DB.getMyGroups) ? DB.getMyGroups() : [];
    UI.sheet(`
      <h3 class="h3 mb2">Registrar shape 📸</h3>
      <p class="tiny dim mb12">🔒 Sua evolução é privada por padrão. Só você vê, a menos que escolha compartilhar.</p>
      <div class="mb12" id="shape-photo-wrap"><label class="upload-card photo-drop tap">📸 Toque para adicionar foto<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.shapePhoto(this)"></label></div>
      <div class="row gap10">
        <div class="field grow"><label>Data</label><input class="input" id="shape-date" type="date" value="${(window.DB && DB.today) ? DB.today() : new Date().toISOString().slice(0, 10)}"></div>
        <div class="field grow"><label>Peso (kg) — opcional</label><input class="input" id="shape-weight" inputmode="decimal" value="${p.current_weight || ''}"></div>
      </div>
      <div class="field"><label>Observação — opcional</label><input class="input" id="shape-note" placeholder="Me sentindo mais forte 💪"></div>
      <div class="field"><label>Visibilidade</label>
        <select class="input" id="shape-vis">
          <option value="private" selected>🔒 Privada (só você)</option>
          <option value="feed">📣 Compartilhar no feed</option>
          ${groups.length ? `<option value="group">👥 Compartilhar no grupo</option>` : ''}
        </select>
        ${groups.length ? `<select class="input mt8" id="shape-group" style="display:none">${groups.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select>` : ''}
      </div>
      <button class="btn" onclick="Flows.saveShape()">Salvar shape</button>
    `);
    setTimeout(() => {
      const vis = document.getElementById('shape-vis'), grp = document.getElementById('shape-group');
      if (vis && grp) vis.onchange = () => { grp.style.display = vis.value === 'group' ? 'block' : 'none'; };
    }, 30);
  };
  Flows.shapePhoto = async function (input) {
    const f = input.files && input.files[0]; if (!f) return;
    try {
      _shape.photo_url = await UI.readImage(f);
      const w = document.getElementById('shape-photo-wrap');
      if (w) w.innerHTML = `<div class="upload-card"><img class="photo-preview" src="${_shape.photo_url}"><label class="btn secondary mt8">Trocar<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.shapePhoto(this)"></label></div>`;
    } catch (e) { UI.toast('Não consegui ler a foto'); }
  };
  Flows.saveShape = async function () {
    if (!_shape.photo_url) return UI.toast('Adicione uma foto');
    const date = (document.getElementById('shape-date').value) || ((window.DB && DB.today) ? DB.today() : new Date().toISOString().slice(0, 10));
    const weight = parseFloat(document.getElementById('shape-weight').value) || null;
    const note = (document.getElementById('shape-note').value || '').trim();
    const vis = document.getElementById('shape-vis').value || 'private';
    const groupId = (document.getElementById('shape-group') || {}).value || null;
    const photo = await DB.addPhoto({ date, photo_url: _shape.photo_url, note, weight, visibility: vis });
    if (weight) { try { await DB.updateProfile({ current_weight: weight }); } catch (e) {} }
    // XP da foto de evolução (1/dia) via economia
    if (window.ECON) { try { await ECON.awardAction('progress_photo'); } catch (e) {} }
    // compartilhamento opcional → cria post e guarda o vínculo
    if (vis === 'feed' || vis === 'group') {
      try {
        const post = await DB.createPost({ type: 'progress', text: note || 'Nova foto de evolução 📸', photo_url: _shape.photo_url, visibility: vis === 'group' ? 'group' : 'public', group_id: vis === 'group' ? groupId : null });
        if (post && post.id) {
          await DB.updatePhoto(photo.id, { shared_post_id: post.id });
          if (window.ECON) await ECON.awardActionReversible(vis === 'group' ? 'group_post' : 'post', (vis === 'group' ? 'group_post:' : 'post:') + post.id, vis === 'group' ? 'Post no grupo' : 'Post criado');
        }
      } catch (e) {}
    }
    try { if (window.GAME && GAME.afterAction) await GAME.afterAction(); } catch (e) {}
    _shape = { photo_url: '' };
    UI.closeModal();
    _idx = _reverse ? 0 : Math.max(0, photos().length - 1); // foca na mais nova
    App.openTab ? App.openTab('myEvolution') : App.refresh();
    UI.toast(vis === 'private' ? 'Shape salvo (privado) 🔒' : 'Shape salvo e compartilhado 🎉', 'xp');
  };

  /* ============================================================
     TELA: MINHA EVOLUÇÃO (privada)
     ============================================================ */
  Screens.myEvolution = function () {
    const list = photos();
    const total = list.length;
    if (_idx >= total) _idx = Math.max(0, total - 1);
    const cur = list[_idx];
    return `<div class="screen">
      ${SC.subHeader('Minha evolução 🔒', '📈')}
      <p class="tiny dim mb12" style="margin-top:-6px">Privado por padrão. Compare sua primeira foto com a mais recente e acompanhe seu shape.</p>
      <button class="btn orange mb12" onclick="Flows.registerShape()">📸 Registrar shape</button>
      <div class="seg mb12">
        ${FILTERS.map(([f, l]) => `<button class="${_filter === f ? 'on' : ''}" onclick="Flows.evoFilter('${f}')">${l}</button>`).join('')}
      </div>
      ${total === 0 ? `<div class="empty-state"><div class="e">📸</div>Nenhuma foto neste período.<br>Registre seu shape para começar.</div>` : evoCarousel(list, cur)}
      ${total >= 2 ? `<div class="row gap8 mt12">
        <button class="btn secondary grow sm" onclick="Flows.evoBeforeAfter()">↔️ Antes e depois</button>
        <button class="btn secondary grow sm" onclick="Flows.evoToggleOrder()">${_reverse ? '⬆️ Mais antigas' : '⬇️ Mais recentes'}</button>
      </div>` : ''}
    </div>`;
  };

  function evoCarousel(list, cur) {
    const total = list.length;
    const prevPhoto = _idx > 0 ? list[_idx - 1] : null;
    return `
      <div class="card tight">
        <div class="evo-stage">
          <img src="${cur.photo_url}" alt="" class="evo-img">
          ${cur.visibility && cur.visibility !== 'private' ? `<span class="evo-badge">${cur.visibility === 'group' ? '👥 grupo' : '📣 feed'}</span>` : `<span class="evo-badge">🔒 privada</span>`}
        </div>
        <div class="row between mt10">
          <button class="pill" ${_idx <= 0 ? 'disabled style="opacity:.35"' : ''} onclick="Flows.evoNav(-1)">‹</button>
          <div class="center">
            <b class="small">${fmtDate(cur.date)}</b>
            <div class="tiny dim">Foto ${_idx + 1} de ${total}${cur.weight ? ' · ' + dec(cur.weight) + ' kg' : ''}</div>
          </div>
          <button class="pill" ${_idx >= total - 1 ? 'disabled style="opacity:.35"' : ''} onclick="Flows.evoNav(1)">›</button>
        </div>
        ${cur.note ? `<div class="tiny muted mt8 center">${esc(cur.note)}</div>` : ''}
        <div class="row gap6 mt12 wrap">
          <button class="btn secondary grow sm" onclick="Flows.evoCompare('first')">vs 1ª</button>
          ${prevPhoto ? `<button class="btn secondary grow sm" onclick="Flows.evoCompare('prev')">vs anterior</button>` : ''}
          <button class="btn ghost grow sm" onclick="Flows.evoShare('${cur.id}')">📤</button>
          <button class="btn ghost grow sm" onclick="Flows.evoDelete('${cur.id}')">🗑️</button>
        </div>
      </div>`;
  }

  Flows.evoFilter = function (f) { _filter = f; _idx = 0; App.refresh(); };
  Flows.evoToggleOrder = function () { _reverse = !_reverse; _idx = 0; App.refresh(); };
  Flows.evoNav = function (dir) {
    const total = photos().length;
    _idx = Math.min(Math.max(0, _idx + dir), Math.max(0, total - 1));
    App.refresh();
  };

  /* ---------- comparação / antes-depois ---------- */
  function comparePair(a, b) {
    const days = Math.abs(Math.round((new Date(b.date) - new Date(a.date)) / 86400000));
    const dw = (a.weight != null && b.weight != null) ? +(b.weight - a.weight).toFixed(1) : null;
    return `<div class="card">
      <div class="row gap10">
        <div class="grow center"><img src="${a.photo_url}" class="evo-cmp"><div class="small bold mt8">Antes</div><div class="tiny muted">${fmtDate(a.date)}</div>${a.weight != null ? `<div class="pill green mt8">${dec(a.weight)} kg</div>` : ''}</div>
        <div class="grow center"><img src="${b.photo_url}" class="evo-cmp"><div class="small bold mt8">Depois</div><div class="tiny muted">${fmtDate(b.date)}</div>${b.weight != null ? `<div class="pill green mt8">${dec(b.weight)} kg</div>` : ''}</div>
      </div>
      <div class="divider"></div>
      <div class="stats-row">
        <div class="stat"><div class="big">${days}</div><div class="lbl">dias</div></div>
        <div class="stat"><div class="big">${a.weight != null ? dec(a.weight) : '–'}→${b.weight != null ? dec(b.weight) : '–'}</div><div class="lbl">peso (kg)</div></div>
        <div class="stat"><div class="big">${dw != null ? (dw > 0 ? '+' : '') + dw : '–'}</div><div class="lbl">kg</div></div>
      </div>
      <div class="tiny dim center mt8">Análise da IA chega no vídeo mensal de evolução (em breve).</div>
    </div>`;
  }
  Flows.evoCompare = function (which) {
    const list = (window.DB && DB.getPhotos) ? DB.getPhotos().slice() : []; // ordem cronológica real
    if (list.length < 2) return UI.toast('Você precisa de 2 fotos');
    const cur = photos()[_idx];
    const curPos = list.findIndex(p => p.id === cur.id);
    const a = which === 'first' ? list[0] : list[Math.max(0, curPos - 1)];
    const b = cur;
    if (!a || !b || a.id === b.id) return UI.toast('Sem foto anterior para comparar');
    UI.modal(`<h3 class="h3 mb12 center">Antes e depois</h3>${comparePair(a, b)}<button class="btn mt12" onclick="UI.closeModal()">Fechar</button>`);
  };
  Flows.evoBeforeAfter = function () {
    const list = (window.DB && DB.getPhotos) ? DB.getPhotos().slice() : [];
    if (list.length < 2) return UI.toast('Você precisa de 2 fotos');
    UI.modal(`<h3 class="h3 mb12 center">Antes e depois</h3>${comparePair(list[0], list[list.length - 1])}<button class="btn mt12" onclick="UI.closeModal()">Fechar</button>`);
  };

  /* ---------- excluir / compartilhar uma foto ---------- */
  Flows.evoDelete = function (photoId) {
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:42px">🗑️</div><h3 class="h3 mt8">Excluir esta foto?</h3><p class="muted small mt6">Isso remove a foto da sua evolução.</p><div class="row gap10 mt20"><button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button><button class="btn grow" style="background:var(--red);box-shadow:0 5px 0 #d63a4a" onclick="Flows.evoDoDelete('${photoId}')">Excluir</button></div></div>`);
  };
  Flows.evoDoDelete = async function (photoId) {
    await DB.deletePhoto(photoId);
    UI.closeModal();
    _idx = Math.max(0, _idx - 1);
    App.refresh();
    UI.toast('Foto excluída');
  };
  Flows.evoShare = function (photoId) {
    const ph = (window.DB && DB.getPhotos) ? DB.getPhotos().find(p => p.id === photoId) : null;
    if (!ph) return;
    if (ph.shared_post_id) return UI.toast('Esta foto já foi compartilhada');
    const groups = (window.DB && DB.getMyGroups) ? DB.getMyGroups() : [];
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:44px">📤</div><h3 class="h3 mt8">Compartilhar esta foto?</h3><p class="tiny dim mt6">Ela deixa de ser privada onde você publicar.</p>
      <div class="col gap10 mt16">
        <button class="btn secondary" onclick="UI.closeModal()">Manter privada</button>
        <button class="btn" onclick="Flows.evoDoShare('${photoId}','feed')">📣 Feed geral</button>
        ${groups.map(g => `<button class="btn secondary" onclick="Flows.evoDoShare('${photoId}','group','${g.id}')">👥 ${esc(g.name)}</button>`).join('')}
      </div></div>`);
  };
  Flows.evoDoShare = async function (photoId, vis, groupId) {
    const ph = (window.DB && DB.getPhotos) ? DB.getPhotos().find(p => p.id === photoId) : null;
    if (!ph) return;
    try {
      const post = await DB.createPost({ type: 'progress', text: ph.note || 'Foto de evolução 📸', photo_url: ph.photo_url, visibility: vis === 'group' ? 'group' : 'public', group_id: vis === 'group' ? groupId : null });
      if (post && post.id) {
        await DB.updatePhoto(photoId, { visibility: vis === 'group' ? 'group' : 'feed', shared_post_id: post.id });
        if (window.ECON) await ECON.awardActionReversible(vis === 'group' ? 'group_post' : 'post', (vis === 'group' ? 'group_post:' : 'post:') + post.id, vis === 'group' ? 'Post no grupo' : 'Post criado');
      }
    } catch (e) {}
    UI.closeModal(); App.refresh(); UI.toast('Compartilhado 🎉');
  };

  window.EvoUI = { photos };
})();
