/* ============================================================
   Strivon V3.1 — Motor de Economia (XP, Moedas, Loja, Baús)
   Balanceamento centralizado + anti-abuso + histórico.
   Persistência local agora (localStorage), pronta para espelhar
   no Supabase (db.js V3.1 pode expor logTxn/logXp/saveInventory).
   XP/moedas vivem no perfil (DB); aqui ficam transações, limites,
   inventário, presente diário e baús.
   ============================================================ */
(function () {
  const ECON = {};
  const KEY = 'strivon:econ:v1';

  /* ---------- estado local ---------- */
  function blank() { return { txns: [], inventory: [], daily: { date: '', claimed: false }, limits: { date: '', counts: {} }, coinsDay: { date: '', total: 0 }, frames: { active: '' }, title: '', theme_premium: false, booster: null }; }
  function load() { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return blank(); } }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  let state = load();
  if (window.DB && DB.getEconomyState) {
    try {
      const remote = DB.getEconomyState();
      if (remote) state = Object.assign(blank(), state, remote, {
        txns: remote.txns && remote.txns.length ? remote.txns : state.txns,
        inventory: remote.inventory && remote.inventory.length ? remote.inventory : state.inventory,
        daily: remote.daily || state.daily,
        coinsDay: remote.coinsDay || state.coinsDay
      });
      save();
    } catch (e) {}
  }
  const today = () => (window.DB && DB.today) ? DB.today() : new Date().toISOString().slice(0, 10);
  const uid = () => 'tx_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
  const rint = (a, b) => Math.floor(a + Math.random() * (b - a + 1));

  /* ---------- BALANCEAMENTO XP (FASE 2) ---------- */
  ECON.XP = {
    meal: 15, meal_photo: 25, meal_items: 20, protein_goal: 50, kcal_goal: 35, all_meals: 100,
    workout: 80, workout_photo: 100, workout_long: 25, first_week_workout: 40, weekly_workouts: 150,
    weigh: 20, progress_photo: 40, weigh_week: 100,
    post: 10, comment: 5, like_give: 1, like_received: 2, new_friend: 10, join_group: 15, group_post: 15,
    ai_meal: 10, ai_weekly: 50, ai_plan: 30
  };
  /* ---------- BALANCEAMENTO MOEDAS (FASE 5) ---------- */
  ECON.COINS = {
    keep_streak: 5, complete_diet: 8, complete_workout: 10, all_goals: 15
  };
  ECON.COIN_DAILY_CAP = 100; // ações comuns; baús/conquistas ultrapassam

  /* ---------- LIMITES ANTI-ABUSO (FASE 3) ---------- */
  // Máximo de vezes que cada actionType concede XP por dia. Sem chave = sem limite.
  ECON.XP_LIMITS = {
    post: 3, comment: 5, like_give: 20, like_received: 30, meal: 8, workout: 2,
    progress_photo: 1, weigh: 1, ai: 3,
    protein_goal: 1, kcal_goal: 1, all_meals: 1,
    new_friend: 10, join_group: 5, group_post: 3
  };

  /* ---------- MAPA DE AÇÕES (FONTE ÚNICA) — FASE 2/3 ----------
     Toda ação antiga que dava XP/moedas passa por aqui: o valor vem
     de ECON.XP e o limite anti-abuso de ECON.XP_LIMITS (via actionType). */
  ECON.ACTIONS = {
    meal:           { xp: 'meal',           limit: 'meal',           reason: 'Refeição registrada' },
    meal_photo:     { xp: 'meal_photo',     limit: 'meal',           reason: 'Refeição com foto' },
    meal_items:     { xp: 'meal_items',     limit: 'meal',           reason: 'Alimentos pesados' },
    protein_goal:   { xp: 'protein_goal',   limit: 'protein_goal',   reason: 'Meta de proteína batida' },
    kcal_goal:      { xp: 'kcal_goal',      limit: 'kcal_goal',      reason: 'Meta de calorias batida' },
    all_meals:      { xp: 'all_meals',      limit: 'all_meals',      reason: 'Dieta do dia concluída' },
    workout:        { xp: 'workout',        limit: 'workout',        reason: 'Treino registrado' },
    workout_photo:  { xp: 'workout_photo',  limit: 'workout',        reason: 'Treino com foto' },
    weigh:          { xp: 'weigh',          limit: 'weigh',          reason: 'Pesagem diária' },
    progress_photo: { xp: 'progress_photo', limit: 'progress_photo', reason: 'Foto de evolução' },
    post:           { xp: 'post',           limit: 'post',           reason: 'Post criado' },
    group_post:     { xp: 'group_post',     limit: 'group_post',     reason: 'Post no grupo' },
    comment:        { xp: 'comment',        limit: 'comment',        reason: 'Comentário' },
    like_give:      { xp: 'like_give',      limit: 'like_give',      reason: 'Curtida em post' },
    like_received:  { xp: 'like_received',  limit: 'like_received',  reason: 'Curtida recebida' },
    new_friend:     { xp: 'new_friend',     limit: 'new_friend',     reason: 'Novo amigo' },
    join_group:     { xp: 'join_group',     limit: 'join_group',     reason: 'Entrou no grupo' },
    ai_meal:        { xp: 'ai_meal',        limit: 'ai',             reason: 'Análise com IA' },
    ai_weekly:      { xp: 'ai_weekly',      limit: 'ai',             reason: 'Relatório semanal IA' },
    ai_plan:        { xp: 'ai_plan',        limit: 'ai',             reason: 'Plano nutricional analisado' }
  };
  // Único ponto de entrada das ações antigas. Retorna true se concedeu XP.
  ECON.awardAction = async function (key, reasonOverride) {
    const a = ECON.ACTIONS[key];
    if (!a) return false;
    const amount = ECON.XP[a.xp] || 0;
    return ECON.awardXP(amount, reasonOverride || a.reason, a.limit);
  };

  function bumpLimit(actionType) {
    if (state.limits.date !== today()) state.limits = { date: today(), counts: {} };
    state.limits.counts[actionType] = (state.limits.counts[actionType] || 0) + 1;
    save();
  }
  ECON.canEarnReward = function (actionType) {
    const lim = ECON.XP_LIMITS[actionType];
    if (lim == null) return true; // sem limite
    if (state.limits.date !== today()) return true;
    return (state.limits.counts[actionType] || 0) < lim;
  };

  /* ---------- NÍVEIS (FASE 4) — curva progressiva ---------- */
  ECON.xpRequiredForLevel = (level) => Math.floor(150 * Math.pow(Math.max(1, level), 1.45));
  ECON.levelFromXp = function (xp) {
    let lvl = 1;
    while (xp >= ECON.xpRequiredForLevel(lvl + 1) && lvl < 999) lvl++;
    return lvl;
  };
  ECON.levelInfo = function (xp) {
    xp = Math.max(0, xp || 0);
    const lvl = ECON.levelFromXp(xp);
    const cur = ECON.xpRequiredForLevel(lvl);
    const next = ECON.xpRequiredForLevel(lvl + 1);
    return { level: lvl, cur, next, into: xp - cur, need: next - cur, pct: Math.min(100, Math.round(((xp - cur) / (next - cur)) * 100)), toNext: Math.max(0, next - xp) };
  };

  /* ---------- TRANSAÇÕES / HISTÓRICO (V3.3: reversíveis) ---------- */
  // metadata pode conter { actionType, action_type, action_id, reversible } que
  // são promovidos a campos de 1ª classe da transação (para reversão).
  function logTxn(kind, type, amount, reason, metadata) {
    metadata = metadata || null;
    const m = metadata || {};
    const tx = {
      id: uid(), kind, type, amount, reason: reason || '',
      action_type: m.action_type || m.actionType || null,
      action_id: m.action_id || null,
      reversible: !!m.reversible,
      reversed: false, reversed_at: null, reversal_reason: null,
      metadata: metadata, created_at: new Date().toISOString()
    };
    state.txns.unshift(tx);
    if (state.txns.length > 400) state.txns.length = 400;
    save();
    try { if (window.DB && DB.logEconomy) DB.logEconomy(tx).catch(() => {}); } catch (e) {}
    return tx;
  }
  ECON.getRewardHistory = () => state.txns.slice(0, 100);

  // procura a transação de XP de uma ação específica (para reverter/idempotência)
  ECON.getRewardForAction = function (actionType, actionId) {
    if (!actionId) return null;
    return state.txns.find(t => t.kind === 'xp' && t.reversible && !t.reversed && t.action_type === actionType && t.action_id === actionId) || null;
  };
  // existe QUALQUER recompensa (reversível ou não) ainda válida para esta ação?
  ECON.hasReward = function (actionType, actionId) {
    if (!actionId) return false;
    return state.txns.some(t => t.kind === 'xp' && !t.reversed && t.action_type === actionType && t.action_id === actionId);
  };

  /* ---------- AWARD / SPEND (FASES 3,5,19,20) ---------- */
  // XP: respeita limite anti-abuso por actionType; usa GAME.addXP (perfil + modal de nível)
  // opts: { action_type, action_id, reversible } para suportar reversão (V3.3)
  ECON.awardXP = async function (amount, reason, actionType, opts) {
    opts = opts || {};
    amount = Math.max(0, Math.round(amount || 0));
    if (!amount) return false;
    if (actionType && !ECON.canEarnReward(actionType)) return false;
    if (actionType) bumpLimit(actionType);
    try { if (window.GAME && GAME.addXP) await GAME.addXP(amount, reason); } catch (e) {}
    logTxn('xp', 'earn', amount, reason, {
      actionType: actionType || null,
      action_type: opts.action_type || actionType || null,
      action_id: opts.action_id || null,
      reversible: !!opts.reversible
    });
    return true;
  };
  // Remove XP do perfil (NUNCA abaixo de 0) e registra transação negativa.
  ECON.removeXP = async function (amount, reason, opts) {
    opts = opts || {};
    amount = Math.max(0, Math.round(amount || 0));
    if (!amount) return false;
    const p = window.DB && DB.getProfile && DB.getProfile();
    if (!p) return false;
    const cur = Math.max(0, p.xp || 0);
    const newXp = Math.max(0, cur - amount);
    const removed = cur - newXp; // pode ser menor por causa do clamp em 0
    if (removed <= 0) return false;
    try {
      const patch = { xp: newXp };
      if (window.GAME && GAME.levelFromXp) patch.level = GAME.levelFromXp(newXp);
      if (window.DB && DB.updateProfile) await DB.updateProfile(patch);
    } catch (e) {}
    logTxn('xp', 'remove', -removed, reason, { action_type: opts.action_type || null, action_id: opts.action_id || null });
    try { if (window.UI && UI.toast && !opts.silent) UI.toast(`-${removed} XP`, ''); } catch (e) {}
    return true;
  };
  // Reverte a recompensa de uma ação (descurtir, apagar post/comentário...).
  ECON.reverseReward = async function (actionType, actionId, reason) {
    const tx = ECON.getRewardForAction(actionType, actionId);
    if (!tx) return false;
    tx.reversed = true; tx.reversed_at = new Date().toISOString(); tx.reversal_reason = reason || 'Ação revertida'; save();
    await ECON.removeXP(tx.amount, reason || 'Recompensa revertida', { action_type: actionType, action_id: actionId });
    try { if (window.DB && DB.reverseEconomy) DB.reverseEconomy({ id: tx.id, action_type: actionType, action_id: actionId, reason: reason || '' }).catch(() => {}); } catch (e) {}
    return true;
  };
  // Concede XP de uma ação REVERSÍVEL e idempotente por action_id (não paga 2x).
  ECON.awardActionReversible = async function (key, actionId, reasonOverride) {
    const a = ECON.ACTIONS[key]; if (!a) return false;
    if (actionId && ECON.hasReward(a.xp, actionId)) return false; // já pago e não revertido
    const amount = ECON.XP[a.xp] || 0;
    return ECON.awardXP(amount, reasonOverride || a.reason, a.limit, { action_type: a.xp, action_id: actionId, reversible: true });
  };
  // Concede XP UMA ÚNICA vez por action_id (não reversível: ex. entrar num grupo).
  ECON.awardActionOnce = async function (key, actionId, reasonOverride) {
    const a = ECON.ACTIONS[key]; if (!a) return false;
    if (actionId && ECON.hasReward(a.xp, actionId)) return false;
    const amount = ECON.XP[a.xp] || 0;
    return ECON.awardXP(amount, reasonOverride || a.reason, a.limit, { action_type: a.xp, action_id: actionId, reversible: false });
  };
  ECON.awardCoins = async function (amount, reason, opts) {
    amount = Math.max(0, Math.round(amount || 0));
    if (!amount) return false;
    const bypassCap = opts && opts.bypassCap; // baús/conquistas
    if (!bypassCap) {
      if (state.coinsDay.date !== today()) state.coinsDay = { date: today(), total: 0 };
      if (state.coinsDay.total >= ECON.COIN_DAILY_CAP) return false;
      amount = Math.min(amount, ECON.COIN_DAILY_CAP - state.coinsDay.total);
      state.coinsDay.total += amount; save();
    }
    try { if (window.GAME && GAME.addCoins) await GAME.addCoins(amount); } catch (e) {}
    logTxn('coins', (opts && opts.type) || 'earn', amount, reason, null);
    return true;
  };
  ECON.balance = () => { const p = window.DB && DB.getProfile && DB.getProfile(); return p ? (p.coins || 0) : 0; };
  ECON.spendCoins = async function (amount, reason, metadata) {
    amount = Math.max(0, Math.round(amount || 0));
    const bal = ECON.balance();
    if (amount <= 0) return { ok: false, error: 'Valor inválido.' };
    if (bal < amount) return { ok: false, error: 'Saldo insuficiente de moedas.' };
    try { if (window.DB && DB.updateProfile) await DB.updateProfile({ coins: Math.max(0, bal - amount) }); } catch (e) {}
    logTxn('coins', 'spend', -amount, reason, metadata || null);
    return { ok: true };
  };

  /* ---------- PRESENTE DIÁRIO (FASE 11) ---------- */
  ECON.dailyAvailable = () => !(state.daily.date === today() && state.daily.claimed);
  ECON.dailyPreview = function () {
    const p = window.DB && DB.getProfile && DB.getProfile();
    const s = p ? (p.streak_days || 0) : 0;
    if (s >= 100) return { chest: 'legendary', label: 'Baú lendário' };
    if (s >= 30) return { chest: 'epic', label: 'Baú épico' };
    if (s >= 14) return { chest: 'rare', label: 'Baú raro' };
    if (s >= 7) return { chest: 'common', label: 'Baú comum' };
    if (s >= 3) return { coins: 10, xp: 40, label: '10 moedas + 40 XP' };
    return { coins: 5, xp: 20, label: '5 moedas + 20 XP' };
  };
  ECON.claimDailyReward = async function () {
    if (!ECON.dailyAvailable()) return { ok: false, error: 'Você já abriu o presente de hoje.' };
    const r = ECON.dailyPreview();
    if (window.DB && DB.claimDailyRewardRemote) {
      const rr = await DB.claimDailyRewardRemote(today(), r);
      if (!rr.ok) return rr;
    }
    state.daily = { date: today(), claimed: true }; save();
    let result;
    if (r.chest) { result = await ECON.openChest(r.chest, 'Presente diário'); result.chest = r.chest; }
    else {
      await ECON.awardXP(r.xp, 'Presente diário');
      await ECON.awardCoins(r.coins, 'Presente diário', { bypassCap: true, type: 'bonus' });
      result = { xp: r.xp, coins: r.coins };
    }
    return { ok: true, reward: result };
  };

  /* ---------- BAÚS (FASE 12) ---------- */
  ECON.CHESTS = {
    common: { name: 'Baú comum', emoji: '📦', coins: [5, 20], xp: [20, 80], itemChance: 0.10, itemPool: [{ type: 'badge', key: 'consistente', rarity: 'comum' }] },
    rare: { name: 'Baú raro', emoji: '🎁', coins: [20, 60], xp: [80, 200], itemChance: 0.25, itemPool: [{ type: 'profile_frame', key: 'bronze', rarity: 'raro' }] },
    epic: { name: 'Baú épico', emoji: '💎', coins: [60, 150], xp: [200, 500], itemChance: 0.5, itemPool: [{ type: 'theme', key: 'dark_premium', rarity: 'épico' }, { type: 'badge', key: 'epico', rarity: 'épico' }] },
    legendary: { name: 'Baú lendário', emoji: '👑', coins: [150, 500], xp: [500, 1500], itemChance: 1, itemPool: [{ type: 'profile_frame', key: 'dourada', rarity: 'lendário' }, { type: 'title', key: 'monstro_ofensiva', rarity: 'lendário' }] }
  };
  ECON.openChest = async function (type, reason) {
    const c = ECON.CHESTS[type] || ECON.CHESTS.common;
    const coins = rint(c.coins[0], c.coins[1]);
    const xp = rint(c.xp[0], c.xp[1]);
    await ECON.awardCoins(coins, reason || c.name, { bypassCap: true, type: 'chest' });
    await ECON.awardXP(xp, reason || c.name);
    let item = null;
    if (Math.random() < c.itemChance && c.itemPool.length) {
      item = c.itemPool[rint(0, c.itemPool.length - 1)];
      ECON.addInventory(item.type, item.key, { rarity: item.rarity, fromChest: type });
    }
    return { coins, xp, item, emoji: c.emoji, name: c.name };
  };

  /* ---------- LOJA (FASES 6,7) ---------- */
  ECON.SHOP = [
    { key: 'streak_freeze', type: 'streak_freeze', title: 'Congelamento de ofensiva', desc: 'Protege 1 dia perdido automaticamente.', price: 80, rarity: 'comum', emoji: '❄️' },
    { key: 'streak_restore', type: 'streak_restore', title: 'Recuperar ofensiva', desc: 'Recupera ofensiva quebrada (até 24h).', price: 150, rarity: 'raro', emoji: '🔥' },
    { key: 'streak_restore_premium', type: 'streak_restore', title: 'Recuperação premium', desc: 'Recupera ofensiva quebrada (até 72h).', price: 300, rarity: 'épico', emoji: '🔥', premium: true },
    { key: 'frame_bronze', type: 'profile_frame', title: 'Moldura bronze', desc: 'Moldura de perfil bronze.', price: 120, rarity: 'comum', emoji: '🥉' },
    { key: 'frame_prata', type: 'profile_frame', title: 'Moldura prata', desc: 'Moldura de perfil prata.', price: 250, rarity: 'raro', emoji: '🥈' },
    { key: 'frame_dourada', type: 'profile_frame', title: 'Moldura dourada', desc: 'Moldura de perfil dourada.', price: 500, rarity: 'lendário', emoji: '🥇' },
    { key: 'theme_dark', type: 'theme', title: 'Tema escuro premium', desc: 'Desbloqueia o tema escuro premium.', price: 400, rarity: 'épico', emoji: '🌙' },
    { key: 'badge_consistente', type: 'badge', title: 'Badge "Consistente"', desc: 'Badge de consistência.', price: 200, rarity: 'raro', emoji: '🏅' },
    { key: 'title_monstro', type: 'title', title: 'Título "Monstro da Ofensiva"', desc: 'Título exibido no perfil.', price: 350, rarity: 'épico', emoji: '🔥' },
    { key: 'booster_xp2x', type: 'booster', title: 'Booster XP 2x (1h)', desc: 'Dobra o XP por 1 hora.', price: 200, rarity: 'raro', emoji: '⚡' },
    { key: 'booster_mission', type: 'booster', title: 'Booster de missão diária', desc: 'Recompensa extra nas missões do dia.', price: 120, rarity: 'comum', emoji: '🎯' }
  ];
  ECON.shopItem = (key) => ECON.SHOP.find(i => i.key === key);
  ECON.owns = (key) => state.inventory.some(i => i.item_key === key);
  ECON.buyShopItem = async function (key) {
    const it = ECON.shopItem(key);
    if (!it) return { ok: false, error: 'Item não encontrado.' };
    // itens visuais únicos não podem ser comprados 2x
    const unique = ['profile_frame', 'theme', 'badge', 'title'].includes(it.type);
    if (unique && ECON.owns(key)) return { ok: false, error: 'Você já possui este item.' };
    const r = await ECON.spendCoins(it.price, 'Compra: ' + it.title, { item_key: key });
    if (!r.ok) return r;
    ECON.addInventory(it.type, it.key, { rarity: it.rarity, title: it.title, premium: it.premium });
    return { ok: true, item: it };
  };

  /* ---------- INVENTÁRIO (FASE 8) ---------- */
  ECON.addInventory = function (item_type, item_key, metadata) {
    const ex = state.inventory.find(i => i.item_type === item_type && i.item_key === item_key && ['streak_freeze', 'streak_restore', 'booster'].includes(item_type));
    if (ex) { ex.quantity = (ex.quantity || 1) + 1; }
    else state.inventory.push({ id: uid(), item_type, item_key, quantity: 1, active: false, metadata: metadata || null, created_at: new Date().toISOString() });
    save();
    try { if (window.DB && DB.addInventoryItem) DB.addInventoryItem({ item_type, item_key, metadata }).catch(() => {}); } catch (e) {}
  };
  ECON.getInventory = () => state.inventory.slice();
  ECON.countItem = (item_type, item_key) => { const i = state.inventory.find(x => x.item_type === item_type && (!item_key || x.item_key === item_key)); return i ? (i.quantity || 1) : 0; };
  ECON.useInventoryItem = async function (id) {
    const it = state.inventory.find(i => i.id === id);
    if (!it) return { ok: false, error: 'Item não encontrado.' };
    if (['profile_frame', 'badge', 'title', 'theme'].includes(it.item_type)) {
      // ativar cosmético (desativa os do mesmo tipo)
      state.inventory.forEach(x => { if (x.item_type === it.item_type) x.active = false; });
      it.active = true; save();
      try { if (window.DB && DB.setInventoryActive) await DB.setInventoryActive(id, true, it); } catch (e) {}
      if (it.item_type === 'theme' && window.App && App.applyTheme) App.applyTheme('dark');
      return { ok: true, activated: true };
    }
    if (it.item_type === 'booster') {
      state.booster = { key: it.item_key, until: Date.now() + 3600000 };
      it.quantity = Math.max(0, (it.quantity || 1) - 1);
      if (it.quantity === 0) state.inventory = state.inventory.filter(x => x.id !== id);
      save();
      try { if (window.DB && DB.consumeInventoryItem) await DB.consumeInventoryItem(id, it); } catch (e) {}
      return { ok: true, boosted: true };
    }
    if (it.item_type === 'streak_freeze') { return ECON.applyStreakFreeze(); }
    if (it.item_type === 'streak_restore') { return ECON.restoreStreak('normal'); }
    return { ok: false, error: 'Item não utilizável.' };
  };

  /* ---------- OFENSIVA: CONGELAR / RECUPERAR (FASES 9,10) ---------- */
  ECON.hasFreeze = () => ECON.countItem('streak_freeze') > 0;
  ECON.applyStreakFreeze = async function () {
    if (!ECON.hasFreeze()) return { ok: false, error: 'Você não tem congelamento.' };
    const fi = state.inventory.find(i => i.item_type === 'streak_freeze');
    fi.quantity = Math.max(0, (fi.quantity || 1) - 1);
    if (fi.quantity === 0) state.inventory = state.inventory.filter(x => x.id !== fi.id);
    save();
    try { if (window.DB && DB.consumeInventoryItem) await DB.consumeInventoryItem(fi.id, fi); } catch (e) {}
    logTxn('coins', 'streak_freeze', 0, 'Congelamento usado', null);
    return { ok: true, message: 'Seu congelamento protegeu sua ofensiva.' };
  };
  // janela de recuperação: normal 24h, premium 72h (a lógica real de "quebrou" fica no db.js V3.1)
  ECON.restoreStreak = async function (type) {
    const cost = type === 'premium' ? 300 : 150;
    const r = await ECON.spendCoins(cost, 'Recuperação de ofensiva (' + (type || 'normal') + ')');
    if (!r.ok) return r;
    logTxn('coins', 'streak_restore', 0, 'Ofensiva recuperada', { type });
    try { if (window.DB && DB.restoreStreak) await DB.restoreStreak(type); }
    catch (e) {
      try { if (window.GAME && GAME.addCoins) await GAME.addCoins(cost); } catch (_) {}
      return { ok: false, error: e.message || 'Não foi possível recuperar a ofensiva.' };
    }
    return { ok: true, message: 'Ofensiva recuperada! 🔥' };
  };

  /* ---------- INTEGRAÇÃO DIÁRIA (moedas por consistência) ---------- */
  // Chamar 1x ao concluir ações do dia (idempotente por dia via flags)
  ECON.grantDailyConsistency = async function () {
    if (!window.DB || !DB.getProfile || !DB.getProfile()) return;
    const flags = JSON.parse(localStorage.getItem('strivon:econ:dayflags') || '{}');
    if (flags.date !== today()) { flags.date = today(); flags.given = {}; }
    const c = DB.getCheckin ? DB.getCheckin() : null;
    const meals = DB.getMeals ? DB.getMeals() : [];
    const give = async (k, cond, amount, reason) => { if (cond && !flags.given[k]) { flags.given[k] = true; await ECON.awardCoins(amount, reason); } };
    if (c) {
      const goals = (window.GAME && GAME.calcGoals) ? GAME.calcGoals(DB.getProfile()) : null;
      const allGoals = !!goals && (c.total_protein >= goals.protein) && (c.total_kcal >= goals.kcal);
      await give('keep_streak', (window.GAME && GAME.dayKept && GAME.dayKept(today())), ECON.COINS.keep_streak, 'Ofensiva mantida');
      await give('diet', meals.length >= 3, ECON.COINS.complete_diet, 'Dieta do dia completa');
      await give('workout', c.went_to_gym, ECON.COINS.complete_workout, 'Treino do dia');
      await give('all_goals', allGoals, ECON.COINS.all_goals, 'Todas as metas batidas');
    }
    localStorage.setItem('strivon:econ:dayflags', JSON.stringify(flags));
  };

  ECON._reset = function () { state = blank(); save(); };
  window.ECON = ECON;
})();
