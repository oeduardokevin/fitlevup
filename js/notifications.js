/* ============================================================
   Strivon V2.1 — Notificações (PWA)
   Usa Notification API + Service Worker para lembretes locais.
   Preferências em localStorage (pronto para espelhar no Supabase
   na tabela notification_settings).

   Limitação honesta: PWA estático não tem push server, então os
   lembretes agendados disparam enquanto o app/aba está aberto.
   Há fallback visual dentro do app (pendingNudges) para quando
   notificações não estão disponíveis.
   ============================================================ */
(function () {
  const KEY = 'strivon:notif:v1';
  const Notify = {};
  const timers = {};

  const DEFAULTS = {
    notifications_enabled: false,
    permission: 'default',           // default | granted | denied
    workout_enabled: true, workout_time: '18:00',
    meals_enabled: true, meal_times: ['08:00', '12:30', '20:00'],
    weight_enabled: true, weight_time: '07:30',
    streak_enabled: true,
    protein_enabled: true,
    missions_enabled: true,
    rewards_enabled: true
  };

  Notify.supported = () => ('Notification' in window);

  Notify.getNotificationSettings = function () {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  };
  Notify.updateNotificationSettings = async function (patch) {
    const s = Object.assign(Notify.getNotificationSettings(), patch);
    localStorage.setItem(KEY, JSON.stringify(s));
    // pronto p/ Supabase: se houver sessão, o db.js (V2) pode espelhar em notification_settings
    if (window.DB && DB.saveNotificationSettings) { try { await DB.saveNotificationSettings(s); } catch (e) {} }
    Notify.rescheduleAll();
    return s;
  };

  Notify.requestNotificationPermission = async function () {
    if (!Notify.supported()) {
      UI && UI.toast && UI.toast('Seu navegador não suporta notificações 😕');
      return 'unsupported';
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      try { perm = await Notification.requestPermission(); } catch (e) { perm = Notification.permission; }
    }
    await Notify.updateNotificationSettings({ permission: perm, notifications_enabled: perm === 'granted' });
    if (perm === 'granted') {
      Notify.sendLocalNotification('FitLevup 🔥', 'Tudo pronto! Vou te lembrar de treinar, comer e manter sua ofensiva. Bora? 💪', { tag: 'welcome' });
    } else if (perm === 'denied') {
      UI && UI.toast && UI.toast('Notificações bloqueadas. Ative nas configurações do navegador.');
    }
    return perm;
  };

  Notify.sendLocalNotification = async function (title, body, opts = {}) {
    if (!Notify.supported() || Notification.permission !== 'granted') return false;
    const options = {
      body,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      vibrate: [90, 50, 90],
      renotify: true,
      tag: opts.tag || 'strivon',
      data: { url: '.' },
      ...opts
    };
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) { reg.showNotification(title, options); return true; }
      }
      new Notification(title, options);
      return true;
    } catch (e) { return false; }
  };

  // próximo horário (Date) para um "HH:MM" — hoje, ou amanhã se já passou
  function nextAt(hhmm) {
    const [h, m] = (hhmm || '08:00').split(':').map(Number);
    const now = new Date();
    const t = new Date(); t.setHours(h, m || 0, 0, 0);
    if (t <= now) t.setDate(t.getDate() + 1);
    return t;
  }
  function arm(key, hhmm, title, body) {
    if (timers[key]) clearTimeout(timers[key]);
    const ms = nextAt(hhmm) - Date.now();
    if (ms < 0 || ms > 24 * 3600 * 1000) return;
    timers[key] = setTimeout(() => {
      Notify.sendLocalNotification(title, body);
      arm(key, hhmm, title, body); // reagenda p/ amanhã
    }, ms);
  }

  Notify.scheduleLocalReminder = function (type, time) {
    const s = Notify.getNotificationSettings();
    if (!s.notifications_enabled || Notification.permission !== 'granted') return;
    const map = {
      workout: ['🏋️ Hora de treinar', 'Bora pra academia! Mantenha sua ofensiva.'],
      weight: ['⚖️ Pesagem do dia', 'Você ainda não registrou seu peso hoje.'],
      meal: ['🍽️ Hora da refeição', 'Está na hora de registrar sua refeição.']
    };
    const [title, body] = map[type] || ['FitLevup', 'Lembrete'];
    arm(type + (time || ''), time, title, body);
  };
  Notify.cancelReminder = function (type) {
    Object.keys(timers).forEach(k => { if (k.startsWith(type)) { clearTimeout(timers[k]); delete timers[k]; } });
  };

  Notify.rescheduleAll = function () {
    Object.keys(timers).forEach(k => clearTimeout(timers[k]));
    const s = Notify.getNotificationSettings();
    if (!s.notifications_enabled || !Notify.supported() || Notification.permission !== 'granted') return;
    if (s.workout_enabled) Notify.scheduleLocalReminder('workout', s.workout_time);
    if (s.weight_enabled) Notify.scheduleLocalReminder('weight', s.weight_time);
    if (s.meals_enabled) (s.meal_times || []).forEach((t, i) => arm('meal' + i, t, '🍽️ Hora da refeição', 'Está na hora de registrar sua refeição.'));
  };

  /* Fallback dentro do app: nudges para a Home quando faltam ações.
     Não depende de permissão de notificação. */
  Notify.pendingNudges = function () {
    const out = [];
    try {
      if (!window.DB || !DB.getProfile || !DB.getProfile()) return out;
      const c = DB.getCheckin ? DB.getCheckin() : null;
      const meals = DB.getMeals ? DB.getMeals() : [];
      const goals = (window.GAME && GAME.calcGoals) ? GAME.calcGoals(DB.getProfile()) : null;
      if (!c || c.body_weight == null) out.push({ ic: '⚖️', text: 'Você ainda não registrou seu peso hoje.', action: 'Flows.addWeight()' });
      if (meals.length === 0) out.push({ ic: '🍽️', text: 'Registre sua primeira refeição do dia.', action: 'Flows.addMeal()' });
      if (goals && c && c.total_protein < goals.protein) {
        const left = Math.round(goals.protein - (c ? c.total_protein : 0));
        if (left > 5) out.push({ ic: '🥩', text: `Faltam ${left}g de proteína para bater sua meta.`, action: "App.openTab('diet')" });
      }
      const tl = (window.GAME && GAME.timeLeftToday) ? GAME.timeLeftToday() : null;
      if (tl && tl.h < 6 && (!c || GAME.essentialActions(DB.today()) < 2)) {
        out.push({ ic: '🔥', text: `Sua ofensiva acaba em ${tl.label}. Conclua uma ação!`, action: "App.openTab('gym')" });
      }
    } catch (e) {}
    return out.slice(0, 3);
  };

  // re-agenda quando a aba volta a ficar visível
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Notify.rescheduleAll(); });
  window.addEventListener('load', () => { try { Notify.rescheduleAll(); } catch (e) {} });

  window.Notify = Notify;
})();
