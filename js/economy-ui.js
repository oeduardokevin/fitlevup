/* ============================================================
   Strivon V3.1 — UI da Economia (Loja, Inventário, Histórico,
   presente diário, baús) + cards na Home.
   Registra em window.Screens/Flows e expõe window.EconUI.
   ============================================================ */
(function () {
  const esc = (s) => UI.esc(s);
  const SC = window.SC;
  const RAR = { 'comum': ['Comum', 'var(--ink-3)'], 'raro': ['Raro', 'var(--blue)'], 'épico': ['Épico', 'var(--violet)'], 'lendário': ['Lendário', 'var(--gold)'] };

  function coinSmall(n) { return `${UI.COIN} ${UI.numBR(n)}`; }

  /* ============================ LOJA (FASE 7) ============================ */
  Screens.shop = () => {
    const p = DB.getProfile();
    const bal = ECON.balance();
    const groups = [['Proteção de ofensiva', ['streak_freeze', 'streak_restore', 'streak_restore_premium']],
      ['Visual', ['frame_bronze', 'frame_prata', 'frame_dourada', 'theme_dark', 'badge_consistente', 'title_monstro']],
      ['Boosters', ['booster_xp2x', 'booster_mission']]];
    return `<div class="screen">
      ${SC.subHeader('Loja', '🛒')}
      <div class="card mb16 row between"><b>Seu saldo</b><span class="pill gold" style="font-size:15px">${coinSmall(bal)}</span></div>
      ${groups.map(([label, keys]) => `
        <div class="section-title">${label}</div>
        ${keys.map(k => shopCard(ECON.shopItem(k), bal)).join('')}
      `).join('')}
      <div class="tiny dim center mt12">Sem pay-to-win. Moedas só se ganham jogando 😉</div>
    </div>`;
  };
  function shopCard(it, bal) {
    if (!it) return '';
    const r = RAR[it.rarity] || RAR['comum'];
    const owned = ['profile_frame', 'theme', 'badge', 'title'].includes(it.type) && ECON.owns(it.key);
    const afford = bal >= it.price;
    return `<div class="card tight mb10 shop-card r-${it.rarity}">
      <div class="row gap12">
        <div class="thumb" style="font-size:24px">${it.emoji}</div>
        <div class="grow"><b class="small">${esc(it.title)}</b> <span class="rar" style="color:${r[1]}">• ${r[0]}</span><div class="tiny muted">${esc(it.desc)}</div></div>
      </div>
      <div class="row between mt10">
        <span class="pill gold">${coinSmall(it.price)}</span>
        ${owned ? `<span class="pill green">✓ Adquirido</span>`
          : `<button class="btn sm" style="width:auto;${afford ? '' : 'opacity:.5'}" onclick="Flows.buyItem('${it.key}')">Comprar</button>`}
      </div>
    </div>`;
  }
  Flows.buyItem = async function (key) {
    const it = ECON.shopItem(key);
    if (!it) return;
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:46px">${it.emoji}</div><h3 class="h3 mt8">Comprar ${esc(it.title)}?</h3><p class="muted small mt8">${coinSmall(it.price)}</p><div class="row gap10 mt20"><button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button><button class="btn grow" onclick="Flows.doBuy('${key}')">Comprar</button></div></div>`);
  };
  Flows.doBuy = async function (key) {
    const r = await ECON.buyShopItem(key);
    UI.closeModal();
    if (!r.ok) return UI.toast(r.error || 'Não foi possível comprar');
    UI.confetti();
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:56px">${r.item.emoji}</div><h3 class="h2 mt8">Compra concluída!</h3><p class="muted mt8">${esc(r.item.title)} foi para o seu inventário.</p><button class="btn mt16" onclick="UI.closeModal(); App.refresh();">Ver inventário depois</button></div></div>`);
  };

  /* ============================ INVENTÁRIO (FASE 8) ============================ */
  Screens.inventory = () => {
    const p = DB.getProfile();
    const inv = ECON.getInventory();
    const groups = [['Proteções', ['streak_freeze', 'streak_restore']], ['Boosters', ['booster']], ['Visual', ['profile_frame', 'badge', 'title', 'theme']]];
    return `<div class="screen">
      ${SC.subHeader('Inventário', '🎒')}
      ${inv.length ? groups.map(([label, types]) => {
        const items = inv.filter(i => types.includes(i.item_type));
        if (!items.length) return '';
        return `<div class="section-title">${label}</div>${items.map(invCard).join('')}`;
      }).join('') : UI.emptyState('🎒', 'Inventário vazio', 'Ganhe itens em baús, presentes diários ou compre na Loja.')}
    </div>`;
  };
  function invCard(it) {
    const meta = it.metadata || {};
    const cosmetic = ['profile_frame', 'badge', 'title', 'theme'].includes(it.item_type);
    const label = (meta.title) || it.item_key.replace(/_/g, ' ');
    const action = it.item_type === 'streak_freeze' ? 'Usar' : it.item_type === 'streak_restore' ? 'Usar' : it.item_type === 'booster' ? 'Ativar' : (it.active ? 'Ativo' : 'Ativar');
    return `<div class="lrow mb8">
      <div class="thumb">${invEmoji(it.item_type)}</div>
      <div class="grow"><b class="small">${esc(label)}</b><div class="tiny muted">${it.quantity > 1 ? 'x' + it.quantity + ' · ' : ''}${meta.rarity ? esc(meta.rarity) : it.item_type}</div></div>
      ${cosmetic && it.active ? `<span class="pill green">✓ Ativo</span>` : `<button class="btn sm secondary" style="width:auto" onclick="Flows.useItem('${it.id}')">${action}</button>`}
    </div>`;
  }
  function invEmoji(t) { return { streak_freeze: '❄️', streak_restore: '🔥', booster: '⚡', profile_frame: '🖼️', badge: '🏅', title: '🏷️', theme: '🌙' }[t] || '🎁'; }
  Flows.useItem = async function (id) {
    const r = await ECON.useInventoryItem(id);
    if (!r.ok) return UI.toast(r.error || 'Não foi possível usar');
    if (r.activated) UI.toast('Ativado ✅');
    else if (r.boosted) UI.toast('Booster ativado por 1h ⚡');
    else if (r.message) UI.toast(r.message);
    App.refresh();
  };

  /* ============================ HISTÓRICO (FASE 17) ============================ */
  Screens.rewardHistory = () => {
    const p = DB.getProfile();
    const h = ECON.getRewardHistory();
    return `<div class="screen">
      ${SC.subHeader('Histórico', '🧾')}
      ${h.length ? h.map(t => {
        const pos = t.amount >= 0;
        const ic = t.kind === 'xp' ? '⚡' : (UI.COIN);
        return `<div class="lrow mb8"><div class="thumb">${t.kind === 'xp' ? '⚡' : '🪙'}</div><div class="grow"><b class="small">${esc(t.reason || t.type)}</b><div class="tiny muted">${new Date(t.created_at).toLocaleDateString('pt-BR')} · ${t.kind === 'xp' ? 'XP' : 'moedas'}</div></div><b style="color:${pos ? 'var(--green-d)' : 'var(--red)'}">${pos ? '+' : ''}${UI.numBR(t.amount)}</b></div>`;
      }).join('') : UI.emptyState('🧾', 'Sem histórico ainda', 'Ganhe XP e moedas para ver aqui.')}
    </div>`;
  };

  /* ============================ PRESENTE DIÁRIO + BAÚS ============================ */
  Flows.claimDaily = async function () {
    const r = await ECON.claimDailyReward();
    if (!r.ok) return UI.toast(r.error);
    UI.confetti();
    const rw = r.reward;
    const lines = rw.chest
      ? `<div class="reward"><div class="reward-chip"><span class="em">${ECON.CHESTS[rw.chest].emoji}</span></div></div><p class="muted mt8">Abriu um ${ECON.CHESTS[rw.chest].name}!<br>+${rw.coins} moedas · +${rw.xp} XP${rw.item ? ' · item especial 🎁' : ''}</p>`
      : `<div class="reward"><div class="reward-chip"><span class="em">⚡</span>+${rw.xp}<span class="tiny dim">XP</span></div><div class="reward-chip"><span class="em">🪙</span>+${rw.coins}<span class="tiny dim">moedas</span></div></div>`;
    UI.modal(`<div class="celebrate"><div class="big-emoji" style="font-size:64px">🎁</div><h2 class="h2 mt8">Presente diário!</h2>${lines}<button class="btn mt20" onclick="UI.closeModal(); App.refresh();">Coletar</button></div>`);
  };
  Flows.openChestFlow = async function (type) {
    const r = await ECON.openChest(type, 'Baú aberto');
    UI.confetti();
    UI.modal(`<div class="celebrate"><div class="big-emoji" style="font-size:64px">${r.emoji}</div><h2 class="h2 mt8">${esc(r.name)}!</h2><div class="reward"><div class="reward-chip"><span class="em">🪙</span>+${r.coins}</div><div class="reward-chip"><span class="em">⚡</span>+${r.xp}</div></div>${r.item ? `<p class="muted mt12">🎁 Item especial: <b>${esc(r.item.key.replace(/_/g, ' '))}</b></p>` : ''}<button class="btn mt16" onclick="UI.closeModal(); App.refresh();">Que massa!</button></div>`);
  };

  /* ============================ RECUPERAR OFENSIVA ============================ */
  Flows.restoreStreakFlow = function () {
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:50px">🔥</div><h3 class="h3 mt8">Recuperar ofensiva?</h3><p class="muted small mt8">Recupere por <b>150 moedas</b> (até 24h) ou <b>300</b> (premium, até 72h).</p><div class="col gap8 mt16"><button class="btn" onclick="Flows.doRestore('normal')">Recuperar — 150 🪙</button><button class="btn secondary" onclick="Flows.doRestore('premium')">Premium — 300 🪙</button><button class="btn ghost" onclick="UI.closeModal()">Deixar zerar</button></div></div>`);
  };
  Flows.doRestore = async function (type) {
    const r = await ECON.restoreStreak(type);
    UI.closeModal();
    UI.toast(r.ok ? (r.message || 'Recuperada!') : (r.error || 'Falhou'));
    App.refresh();
  };

  /* ============================ CARDS NA HOME (FASE 16) ============================ */
  EconUI = {
    homeCards() {
      if (!window.ECON || !DB.getProfile()) return '';
      const p = DB.getProfile();
      const li = ECON.levelInfo(p.xp || 0);
      const dailyOn = ECON.dailyAvailable();
      const prev = ECON.dailyPreview();
      return `
        ${dailyOn ? `<div class="daily-gift tap mb12" onclick="Flows.claimDaily()">
          <div class="row gap12"><span class="dg-emoji">🎁</span><div class="grow"><b>Presente diário</b><div class="small" style="opacity:.95">Abra e ganhe ${esc(prev.label)}</div></div><span class="dg-arrow">›</span></div>
        </div>` : ''}
        <div class="card mb12 tap" onclick="App.openTab('shop')">
          <div class="row between mb6"><b>Nível ${li.level}</b><span class="tiny dim">${UI.numBR(li.into)} / ${UI.numBR(li.need)} XP</span></div>
          ${UI.progressBar(li.into, li.need, 'violet')}
          <div class="tiny muted mt8">Faltam ${UI.numBR(li.toNext)} XP para o nível ${li.level + 1} · próxima recompensa: baú 🎁</div>
        </div>`;
    }
  };
  window.EconUI = EconUI;
})();
