/* ============================================================
   Strivon V3.2 — Camada de dados de TREINO (WK)
   Self-contained: persiste em localStorage e espelha no Supabase
   via hooks DB.* SE existirem (o Codex implementa). Mesmo padrão do
   economy.js. Recompensas SEMPRE via ECON (XP/moedas + limites + histórico).

   Modelo (espelha as tabelas):
     plans[]            workout_plans
     days[]             workout_plan_days
     exercises[]        workout_exercises
     sessions[]         workout_sessions
     sessionEx[]        workout_session_exercises
     sets[]             workout_sets
     progress[]         exercise_progress
   ============================================================ */
(function () {
  const WK = {};
  const KEY = 'strivon:wk:v1';

  function blank() {
    return { plans: [], days: [], exercises: [], sessions: [], sessionEx: [], sets: [], progress: [], activeSessionId: null };
  }
  function load() { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return blank(); } }
  let state = load();
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

  // hidratação remota opcional (Codex pode expor DB.getWorkoutState())
  if (window.DB && DB.getWorkoutState) {
    try { const r = DB.getWorkoutState(); if (r) { state = Object.assign(blank(), state, r); save(); } } catch (e) {}
  }

  const uid = () => (crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 3 | 8);
    return v.toString(16);
  }));
  const now = () => new Date().toISOString();
  const today = () => (window.DB && DB.today) ? DB.today() : new Date().toISOString().slice(0, 10);
  const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  WK.WEEKDAYS = WEEKDAYS;
  function uidUser() { return (window.DB && DB.currentUserId) ? DB.currentUserId() : 'local'; }
  // espelho remoto best-effort
  const pendingMirrors = new Set();
  function mirror(fn, payload) {
    try {
      if (!window.DB || !DB[fn]) return null;
      const p = DB[fn](payload);
      if (p && p.then) {
        pendingMirrors.add(p);
        p.catch(() => {}).finally(() => pendingMirrors.delete(p));
      }
      return p;
    } catch (e) {}
    return null;
  }
  WK.flushRemote = async function (timeoutMs) {
    const list = Array.from(pendingMirrors);
    if (!list.length) return true;
    const work = Promise.allSettled(list);
    if (!timeoutMs) { await work; return true; }
    return Promise.race([
      work.then(() => true),
      new Promise(resolve => setTimeout(() => resolve(false), timeoutMs))
    ]);
  };

  /* ============================================================
     PLANOS / FICHAS
     ============================================================ */
  WK.getPlans = () => state.plans.slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  WK.getActivePlan = () => state.plans.find(p => p.active) || null;
  WK.getPlan = (id) => state.plans.find(p => p.id === id) || null;

  WK.createPlan = function (data) {
    // desativa os outros (uma ficha ativa por vez)
    if (data.active !== false) state.plans.forEach(p => p.active = false);
    const plan = {
      id: uid('plan_'), user_id: uidUser(),
      title: data.title || 'Minha ficha', goal: data.goal || '', level: data.level || '',
      days_per_week: data.days_per_week || (data.days ? data.days.length : 0),
      source: data.source || 'manual', raw_file_url: data.raw_file_url || null,
      ai_extracted: !!data.ai_extracted, active: data.active !== false,
      mode: (data.mode === 'simplificado' ? 'simplificado' : 'completo'), // padrão da ficha
      created_at: now(), updated_at: now()
    };
    state.plans.push(plan);
    // dias + exercícios aninhados (se vierem)
    (data.days || []).forEach((d, di) => {
      const day = WK._addDay(plan.id, { day_index: di, title: d.title || ('Treino ' + String.fromCharCode(65 + di)), focus: d.focus || '', suggested_weekday: d.suggested_weekday || '', mode: d.mode || null }, true);
      (d.exercises || []).forEach((ex, xi) => WK._addExercise(day.id, Object.assign({ order_index: xi }, ex), true));
    });
    save();
    mirror('saveWorkoutPlan', plan);
    WK.getDays(plan.id).forEach(d => {
      mirror('saveWorkoutDay', d);
      WK.getExercises(d.id).forEach(ex => mirror('saveWorkoutExercise', ex));
    });
    try { if (window.GAME && GAME.checkAchievement) GAME.checkAchievement('first_plan'); } catch (e) {}
    return plan;
  };
  WK.setActivePlan = function (id) {
    state.plans.forEach(p => p.active = (p.id === id));
    save(); mirror('setActiveWorkoutPlan', { id });
  };
  WK.deletePlan = function (id) {
    const dayIds = state.days.filter(d => d.workout_plan_id === id).map(d => d.id);
    state.exercises = state.exercises.filter(e => !dayIds.includes(e.workout_plan_day_id));
    state.days = state.days.filter(d => d.workout_plan_id !== id);
    state.plans = state.plans.filter(p => p.id !== id);
    if (state.plans.length && !state.plans.some(p => p.active)) state.plans[0].active = true;
    save(); mirror('deleteWorkoutPlan', { id });
  };
  WK.updatePlan = function (id, patch) {
    const p = WK.getPlan(id); if (!p) return;
    Object.assign(p, patch, { updated_at: now() }); save(); mirror('saveWorkoutPlan', p);
  };

  /* ---------- dias ---------- */
  WK._addDay = function (planId, data, noSave) {
    const day = {
      id: uid('day_'), user_id: uidUser(), workout_plan_id: planId,
      day_index: data.day_index != null ? data.day_index : state.days.filter(d => d.workout_plan_id === planId).length,
      title: data.title || 'Treino', focus: data.focus || '', suggested_weekday: data.suggested_weekday || '',
      mode: data.mode || null, // null = herda o modo da ficha
      created_at: now()
    };
    state.days.push(day); if (!noSave) { save(); mirror('saveWorkoutDay', day); }
    return day;
  };
  WK.addDay = (planId, data) => WK._addDay(planId, data);
  WK.getDays = (planId) => state.days.filter(d => d.workout_plan_id === planId).sort((a, b) => a.day_index - b.day_index);
  WK.getDay = (id) => state.days.find(d => d.id === id) || null;
  // modo efetivo do dia: override do dia, senão o padrão da ficha ('completo'/'simplificado')
  WK.dayMode = function (dayId) {
    const d = WK.getDay(dayId); if (!d) return 'completo';
    if (d.mode === 'completo' || d.mode === 'simplificado') return d.mode;
    const plan = WK.getPlan(d.workout_plan_id);
    return (plan && plan.mode === 'simplificado') ? 'simplificado' : 'completo';
  };
  WK.planMode = function (planId) { const p = WK.getPlan(planId); return (p && p.mode === 'simplificado') ? 'simplificado' : 'completo'; };
  WK.updateDay = function (id, patch) { const d = WK.getDay(id); if (d) { Object.assign(d, patch); save(); mirror('saveWorkoutDay', d); } };
  WK.deleteDay = function (id) {
    state.exercises = state.exercises.filter(e => e.workout_plan_day_id !== id);
    state.days = state.days.filter(d => d.id !== id); save(); mirror('deleteWorkoutDay', { id });
  };

  /* ---------- exercícios da ficha ---------- */
  WK._addExercise = function (dayId, data, noSave) {
    const resolved = (window.EXLIB && EXLIB.resolve) ? EXLIB.resolve(data.exercise_name, data.muscle_group) : null;
    const ex = {
      id: uid('ex_'), user_id: uidUser(), workout_plan_day_id: dayId,
      exercise_name: data.exercise_name || 'Exercício',
      muscle_group: data.muscle_group || (resolved && resolved.muscle_group) || 'Outros',
      sets: data.sets != null ? data.sets : 3,
      reps: data.reps != null ? String(data.reps) : '10-12',
      rest_seconds: data.rest_seconds != null ? data.rest_seconds : 60,
      notes: data.notes || '',
      order_index: data.order_index != null ? data.order_index : state.exercises.filter(e => e.workout_plan_day_id === dayId).length,
      exercise_key: resolved ? resolved.exercise_key : null,
      gif_url: resolved ? resolved.gif_url : (window.EXLIB ? EXLIB.PLACEHOLDER : ''),
      gif_status: resolved ? resolved.gif_status : 'missing',
      instructions: data.instructions || (resolved ? resolved.instructions : ''),
      created_at: now()
    };
    state.exercises.push(ex);
    if (!noSave) { save(); mirror('saveWorkoutExercise', ex); }
    // se a IA trouxe exercício desconhecido, marca p/ revisão de GIF (Codex grava em exercise_library)
    if (resolved && !resolved.matched) mirror('reportMissingExercise', { exercise_name: ex.exercise_name, exercise_key: ex.exercise_key, muscle_group: ex.muscle_group });
    return ex;
  };
  WK.addExercise = (dayId, data) => WK._addExercise(dayId, data);
  WK.getExercises = (dayId) => state.exercises.filter(e => e.workout_plan_day_id === dayId).sort((a, b) => a.order_index - b.order_index);
  WK.getExercise = (id) => state.exercises.find(e => e.id === id) || null;
  WK.updateExercise = function (id, patch) { const e = WK.getExercise(id); if (e) { Object.assign(e, patch); save(); mirror('saveWorkoutExercise', e); } };
  WK.deleteExercise = function (id) { state.exercises = state.exercises.filter(e => e.id !== id); save(); mirror('deleteWorkoutExercise', { id }); };
  WK.duplicateExercise = function (id) {
    const e = WK.getExercise(id); if (!e) return;
    WK._addExercise(e.workout_plan_day_id, Object.assign({}, e, { order_index: state.exercises.filter(x => x.workout_plan_day_id === e.workout_plan_day_id).length }));
  };
  WK.moveExercise = function (id, dir) {
    const e = WK.getExercise(id); if (!e) return;
    const list = WK.getExercises(e.workout_plan_day_id);
    const i = list.findIndex(x => x.id === id);
    const j = i + dir; if (j < 0 || j >= list.length) return;
    const a = list[i], b = list[j];
    const tmp = a.order_index; a.order_index = b.order_index; b.order_index = tmp;
    save(); mirror('saveWorkoutExercise', a); mirror('saveWorkoutExercise', b);
  };

  /* ---------- treino do dia sugerido ---------- */
  WK.todaysDay = function () {
    const plan = WK.getActivePlan(); if (!plan) return null;
    const days = WK.getDays(plan.id); if (!days.length) return null;
    const wd = WEEKDAYS[new Date().getDay()];
    // 1) por dia da semana sugerido
    const byWeekday = days.find(d => (d.suggested_weekday || '').toLowerCase().includes(wd));
    if (byWeekday) return byWeekday;
    // 2) próximo na rotação após a última sessão concluída
    const lastDone = state.sessions.filter(s => s.completed && s.workout_plan_day_id).sort((a, b) => (b.finished_at || '').localeCompare(a.finished_at || ''))[0];
    if (lastDone) {
      const idx = days.findIndex(d => d.id === lastDone.workout_plan_day_id);
      if (idx >= 0) return days[(idx + 1) % days.length];
    }
    return days[0];
  };
  WK.estimateMinutes = function (dayId) {
    const exs = WK.getExercises(dayId);
    // ~ (séries * (descanso + 40s de execução)) somado / 60
    let s = 0; exs.forEach(e => { s += (e.sets || 3) * ((e.rest_seconds || 60) + 40); });
    return Math.max(10, Math.round(s / 60));
  };

  /* ============================================================
     SESSÃO (treino executado)
     ============================================================ */
  WK.getActiveSession = () => state.activeSessionId ? state.sessions.find(s => s.id === state.activeSessionId) : null;
  WK.startSession = function (dayId) {
    // se já houver sessão ativa do mesmo dia hoje, retoma
    const existing = state.sessions.find(s => !s.completed && s.workout_plan_day_id === dayId && s.date === today());
    if (existing) { state.activeSessionId = existing.id; save(); return existing; }
    const day = WK.getDay(dayId);
    const session = {
      id: uid('sess_'), user_id: uidUser(), workout_plan_day_id: dayId, date: today(),
      title: day ? day.title : 'Treino', mode: WK.dayMode(dayId), started_at: now(), finished_at: null,
      duration_minutes: 0, completed: false, total_volume: 0, xp_earned: 0, coins_earned: 0, notes: '',
      created_at: now()
    };
    state.sessions.push(session);
    const sessionExercises = [];
    // copia os exercícios da ficha para a sessão
    WK.getExercises(dayId).forEach((ex, i) => {
      const sx = {
        id: uid('sx_'), user_id: uidUser(), workout_session_id: session.id, workout_exercise_id: ex.id,
        exercise_name: ex.exercise_name, muscle_group: ex.muscle_group, completed: false, order_index: i, created_at: now()
      };
      state.sessionEx.push(sx);
      sessionExercises.push(sx);
    });
    state.activeSessionId = session.id;
    save(); mirror('saveWorkoutSession', session);
    sessionExercises.forEach(sx => mirror('saveWorkoutSessionExercise', sx));
    return session;
  };
  WK.getSession = (id) => state.sessions.find(s => s.id === id) || null;
  WK.getSessionExercises = (sessionId) => state.sessionEx.filter(x => x.workout_session_id === sessionId).sort((a, b) => a.order_index - b.order_index);
  WK.getSessionExercise = (id) => state.sessionEx.find(x => x.id === id) || null;
  WK.getSets = (sessionExId) => state.sets.filter(s => s.workout_session_exercise_id === sessionExId).sort((a, b) => a.set_number - b.set_number);

  // última carga usada num exercício (por nome) antes de hoje
  WK.lastWeightFor = function (exerciseName, includeToday) {
    const key = (window.EXLIB ? EXLIB.normalizeExerciseName(exerciseName) : exerciseName);
    const rows = state.progress
      .filter(p => (window.EXLIB ? EXLIB.normalizeExerciseName(p.exercise_name) : p.exercise_name) === key)
      .filter(p => includeToday ? true : (p.date || '') < today())
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return rows.length ? rows[0].best_weight : null;
  };

  WK.logSet = function (sessionExId, data) {
    const sx = WK.getSessionExercise(sessionExId); if (!sx) return null;
    const reps = Math.max(0, parseInt(data.reps) || 0);
    const weight = Math.max(0, parseFloat(data.weight) || 0);
    const setNumber = data.set_number || (WK.getSets(sessionExId).length + 1);
    let row = state.sets.find(s => s.workout_session_exercise_id === sessionExId && s.set_number === setNumber);
    if (row) { Object.assign(row, { reps, weight, perceived_effort: data.perceived_effort || null, completed: true }); }
    else {
      row = { id: uid('set_'), user_id: uidUser(), workout_session_exercise_id: sessionExId, set_number: setNumber, reps, weight, perceived_effort: data.perceived_effort || null, completed: true, created_at: now() };
      state.sets.push(row);
    }
    save(); mirror('saveWorkoutSet', row);
    return row;
  };
  WK.exerciseVolume = (sessionExId) => WK.getSets(sessionExId).reduce((t, s) => t + (s.reps * s.weight), 0);

  WK.completeExercise = function (sessionExId) {
    const sx = WK.getSessionExercise(sessionExId); if (!sx) return;
    sx.completed = true; save(); mirror('saveWorkoutSessionExercise', sx);
    WK._updateProgress(sx);
  };

  // atualiza exercise_progress (agregado por exercício/dia) + detecta PR
  WK._updateProgress = function (sx) {
    const sets = WK.getSets(sx.id).filter(s => s.completed && s.weight > 0);
    if (!sets.length) return { pr: false };
    const bestWeight = Math.max.apply(null, sets.map(s => s.weight));
    const bestReps = Math.max.apply(null, sets.map(s => s.reps));
    const volume = sets.reduce((t, s) => t + s.reps * s.weight, 0);
    // 1RM estimado (Epley) com a melhor série em carga
    const top = sets.slice().sort((a, b) => b.weight - a.weight)[0];
    const e1rm = Math.round(top.weight * (1 + top.reps / 30));
    const prevBest = WK.lastWeightFor(sx.exercise_name);
    const isPR = prevBest == null ? false : bestWeight > prevBest;
    const row = {
      id: uid('prog_'), user_id: uidUser(), exercise_name: sx.exercise_name, date: today(),
      best_weight: bestWeight, best_reps: bestReps, total_volume: volume, estimated_1rm: e1rm,
      workout_session_id: sx.workout_session_id, created_at: now()
    };
    // um registro por exercício/dia (substitui se já existir hoje)
    state.progress = state.progress.filter(p => !(p.exercise_name === sx.exercise_name && p.date === today()));
    state.progress.push(row);
    save(); mirror('saveExerciseProgress', row);
    return { pr: isPR, prevBest, bestWeight, delta: prevBest == null ? null : +(bestWeight - prevBest).toFixed(1) };
  };

  // conclui o treino → calcula totais, recompensas via ECON, conquistas
  WK.completeSession = async function (sessionId) {
    const s = WK.getSession(sessionId); if (!s || s.completed) return null;
    // é o primeiro treino concluído hoje? (define se entra a moeda diária de treino)
    const firstWorkoutToday = !state.sessions.some(x => x.completed && x.date === today() && x.id !== sessionId);
    const sxs = WK.getSessionExercises(sessionId);
    // garante progresso atualizado de cada exercício com séries
    let totalVolume = 0, prs = [];
    sxs.forEach(sx => {
      const vol = WK.exerciseVolume(sx.id); totalVolume += vol;
      if (vol > 0 && !sx.completed) { sx.completed = true; }
      const r = WK._updateProgress(sx);
      if (r && r.pr && r.delta > 0) prs.push({ name: sx.exercise_name, delta: r.delta, weight: r.bestWeight });
    });
    s.finished_at = now();
    s.duration_minutes = Math.max(1, Math.round((new Date(s.finished_at) - new Date(s.started_at)) / 60000));
    s.total_volume = Math.round(totalVolume);
    s.completed = true;
    const setsDone = sxs.reduce((t, sx) => t + WK.getSets(sx.id).filter(x => x.completed).length, 0);
    const exDone = sxs.filter(sx => sx.completed).length;

    // marca check-in do dia como "foi à academia" ANTES das moedas diárias
    try { if (window.DB && DB.updateCheckin) await DB.updateCheckin(today(), { went_to_gym: true }); } catch (e) {}

    /* ---------- recompensas (SEMPRE via ECON) ---------- */
    let xp = 0, coins = 0;
    if (window.ECON) {
      // base de treino (respeita limite anti-abuso 'workout': 2/dia)
      if (await ECON.awardAction('workout')) xp += (ECON.XP.workout || 80);
      // bônus por volume (limitado, sem farm: 1 XP / 200kg, teto 60)
      const volBonus = Math.min(60, Math.floor(totalVolume / 200));
      if (volBonus > 0 && await ECON.awardXP(volBonus, 'Volume de treino')) xp += volBonus;
      // PR de carga → XP extra
      if (prs.length && await ECON.awardXP(40, 'Recorde de carga (PR)')) xp += 40;
      // moedas: deixa a camada diária (idempotente 1x/dia) dar 'complete_workout' — sem duplicar
      try { if (ECON.grantDailyConsistency) await ECON.grantDailyConsistency(); } catch (e) {}
      if (firstWorkoutToday) coins = ECON.COINS.complete_workout || 10;
    }
    s.xp_earned = xp; s.coins_earned = coins;
    save(); mirror('saveWorkoutSession', s);
    state.activeSessionId = null; save();

    try { if (window.GAME && GAME.afterAction) await GAME.afterAction(); } catch (e) {}

    // conquistas de treino
    try {
      if (window.GAME && GAME.checkAchievement) {
        const total = WK.countCompletedSessions();
        await GAME.checkAchievement('first_workout');
        await GAME.checkAchievement('first_workout_done');
        if (total >= 10) await GAME.checkAchievement('workouts_10');
        if (total >= 50) await GAME.checkAchievement('workouts_50');
        if (total >= 100) await GAME.checkAchievement('workouts_100');
        if (prs.length) await GAME.checkAchievement('first_pr');
        const totalPRs = WK.countPRs();
        if (totalPRs >= 10) await GAME.checkAchievement('prs_10');
        const lifted = WK.totalVolumeAllTime();
        if (lifted >= 10000) await GAME.checkAchievement('volume_10k');
        if (lifted >= 100000) await GAME.checkAchievement('volume_100k');
        if (lifted >= 1000000) await GAME.checkAchievement('volume_1m');
      }
    } catch (e) {}

    return { session: s, totalVolume: s.total_volume, duration: s.duration_minutes, setsDone, exDone, prs, xp, coins };
  };

  WK.cancelSession = function (sessionId) {
    const s = WK.getSession(sessionId); if (!s || s.completed) return;
    const sxIds = WK.getSessionExercises(sessionId).map(x => x.id);
    state.sets = state.sets.filter(x => !sxIds.includes(x.workout_session_exercise_id));
    state.sessionEx = state.sessionEx.filter(x => x.workout_session_id !== sessionId);
    state.sessions = state.sessions.filter(x => x.id !== sessionId);
    if (state.activeSessionId === sessionId) state.activeSessionId = null;
    save(); mirror('deleteWorkoutSession', { id: sessionId });
  };

  /* ============================================================
     HISTÓRICO / RELATÓRIOS / PROGRESSÃO
     ============================================================ */
  WK.history = () => state.sessions.filter(s => s.completed).sort((a, b) => (b.finished_at || '').localeCompare(a.finished_at || ''));
  WK.countCompletedSessions = () => state.sessions.filter(s => s.completed).length;
  WK.totalVolumeAllTime = () => state.sessions.filter(s => s.completed).reduce((t, s) => t + (s.total_volume || 0), 0);
  WK.countPRs = function () {
    // conta progressos que superaram o anterior do mesmo exercício
    const byEx = {};
    let count = 0;
    state.progress.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).forEach(p => {
      const k = (window.EXLIB ? EXLIB.normalizeExerciseName(p.exercise_name) : p.exercise_name);
      if (byEx[k] != null && p.best_weight > byEx[k]) count++;
      if (byEx[k] == null || p.best_weight > byEx[k]) byEx[k] = p.best_weight;
    });
    return count;
  };

  // evolução por exercício: primeiro, último, melhor, delta
  WK.exerciseProgressList = function () {
    const byEx = {};
    state.progress.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).forEach(p => {
      const k = (window.EXLIB ? EXLIB.normalizeExerciseName(p.exercise_name) : p.exercise_name);
      if (!byEx[k]) byEx[k] = { name: p.exercise_name, points: [] };
      byEx[k].points.push({ date: p.date, weight: p.best_weight, reps: p.best_reps, volume: p.total_volume, e1rm: p.estimated_1rm });
    });
    return Object.values(byEx).map(e => {
      const pts = e.points;
      const first = pts[0], last = pts[pts.length - 1];
      const best = pts.reduce((m, x) => x.weight > m ? x.weight : m, 0);
      return {
        name: e.name, points: pts, first, last, best,
        deltaFromFirst: +(last.weight - first.weight).toFixed(1),
        deltaFromPrev: pts.length >= 2 ? +(last.weight - pts[pts.length - 2].weight).toFixed(1) : 0,
        sessions: pts.length
      };
    }).sort((a, b) => b.deltaFromFirst - a.deltaFromFirst);
  };
  WK.exerciseProgress = function (exerciseName) {
    const k = (window.EXLIB ? EXLIB.normalizeExerciseName(exerciseName) : exerciseName);
    return WK.exerciseProgressList().find(e => (window.EXLIB ? EXLIB.normalizeExerciseName(e.name) : e.name) === k) || null;
  };

  // relatório semanal
  WK.weeklyReport = function () {
    const start = new Date(); start.setDate(start.getDate() - start.getDay());
    const startStr = today() && (window.DB && DB.today) ? DB.today(start) : start.toISOString().slice(0, 10);
    const inWeek = (d) => (d || '') >= startStr;
    const weekSessions = WK.history().filter(s => inWeek(s.date));
    const weekVolume = weekSessions.reduce((t, s) => t + (s.total_volume || 0), 0);
    const progress = WK.exerciseProgressList();
    const bestEvolution = progress.filter(p => p.deltaFromFirst > 0)[0] || null;
    const stalled = progress.filter(p => p.sessions >= 2 && p.deltaFromFirst <= 0).map(p => p.name);
    // exercício mais consistente (mais sessões registradas)
    const mostConsistent = progress.slice().sort((a, b) => b.sessions - a.sessions)[0] || null;
    return {
      workoutsThisWeek: weekSessions.length,
      weekVolume: Math.round(weekVolume),
      bestEvolution, stalled, mostConsistent,
      totalSessions: WK.countCompletedSessions(),
      totalVolume: WK.totalVolumeAllTime(),
      prs: WK.countPRs()
    };
  };

  // contexto p/ IA coach (sem dados sensíveis)
  WK.coachContext = function () {
    const plan = WK.getActivePlan();
    const r = WK.weeklyReport();
    const last = WK.history()[0];
    const daysSinceLast = last && last.date ? Math.round((new Date(today()) - new Date(last.date)) / 86400000) : null;
    return {
      has_plan: !!plan, plan_title: plan ? plan.title : null, plan_goal: plan ? plan.goal : null,
      days_per_week: plan ? plan.days_per_week : null,
      workouts_week: r.workoutsThisWeek, week_volume: r.weekVolume, total_sessions: r.totalSessions,
      days_since_last: daysSinceLast,
      best_evolution: r.bestEvolution ? { name: r.bestEvolution.name, delta: r.bestEvolution.deltaFromFirst } : null,
      stalled: r.stalled.slice(0, 3)
    };
  };

  /* ---------- métricas p/ missões (V3.2) ---------- */
  WK.completedToday = () => state.sessions.some(s => s.completed && s.date === today());
  WK.setsLoggedToday = function () {
    const todaySessions = state.sessions.filter(s => s.date === today()).map(s => s.id);
    const sxIds = state.sessionEx.filter(x => todaySessions.includes(x.workout_session_id)).map(x => x.id);
    // exercícios distintos com ao menos 1 série concluída hoje
    const withSets = new Set();
    state.sets.filter(s => s.completed && sxIds.includes(s.workout_session_exercise_id)).forEach(s => withSets.add(s.workout_session_exercise_id));
    return withSets.size;
  };
  WK.beatPrToday = function () {
    return state.progress.some(p => {
      if (p.date !== today()) return false;
      const k = (window.EXLIB ? EXLIB.normalizeExerciseName(p.exercise_name) : p.exercise_name);
      const prior = state.progress.filter(x => x.date < today() && (window.EXLIB ? EXLIB.normalizeExerciseName(x.exercise_name) : x.exercise_name) === k);
      const priorBest = prior.length ? Math.max.apply(null, prior.map(x => x.best_weight)) : null;
      return priorBest != null && p.best_weight > priorBest;
    });
  };
  WK.weekPlanCompletion = function () {
    const plan = WK.getActivePlan(); if (!plan || !plan.days_per_week) return 0;
    const start = new Date(); start.setDate(start.getDate() - start.getDay());
    const startStr = (window.DB && DB.today) ? DB.today(start) : start.toISOString().slice(0, 10);
    const done = state.sessions.filter(s => s.completed && (s.date || '') >= startStr).length;
    return Math.min(100, Math.round((done / plan.days_per_week) * 100));
  };

  WK._reset = function () { state = blank(); save(); };
  WK.hydrateRemote = function (remote) {
    if (!remote) return;
    const local = state || blank();
    const me = uidUser();
    const keys = ['plans', 'days', 'exercises', 'sessions', 'sessionEx', 'sets', 'progress'];
    const next = blank();
    function belongs(row) {
      return !row || !row.user_id || row.user_id === me || row.user_id === 'local';
    }
    function mergeRows(key) {
      const map = {};
      (local[key] || []).filter(belongs).forEach(row => {
        if (row && row.id) map[row.id] = Object.assign({}, row, row.user_id === 'local' ? { user_id: me } : {});
      });
      (remote[key] || []).filter(belongs).forEach(row => { if (row && row.id) map[row.id] = Object.assign({}, map[row.id] || {}, row); });
      next[key] = Object.values(map);
    }
    keys.forEach(mergeRows);
    const todayStr = today();
    const active = next.sessions
      .filter(s => !s.completed && s.date === todayStr)
      .sort((a, b) => (b.started_at || b.created_at || '').localeCompare(a.started_at || a.created_at || ''))[0];
    next.activeSessionId = (remote.activeSessionId && next.sessions.some(s => s.id === remote.activeSessionId))
      ? remote.activeSessionId
      : (active ? active.id : (local.activeSessionId && next.sessions.some(s => s.id === local.activeSessionId) ? local.activeSessionId : null));
    state = next;
    save();
    try {
      if (!window.DB) return;
      const remoteIds = {};
      keys.forEach(key => { remoteIds[key] = new Set((remote[key] || []).map(row => row && row.id).filter(Boolean)); });
      next.plans.filter(row => !remoteIds.plans.has(row.id)).forEach(row => mirror('saveWorkoutPlan', row));
      next.days.filter(row => !remoteIds.days.has(row.id)).forEach(row => mirror('saveWorkoutDay', row));
      next.exercises.filter(row => !remoteIds.exercises.has(row.id)).forEach(row => mirror('saveWorkoutExercise', row));
      next.sessions.filter(row => !remoteIds.sessions.has(row.id)).forEach(row => mirror('saveWorkoutSession', row));
      next.sessionEx.filter(row => !remoteIds.sessionEx.has(row.id)).forEach(row => mirror('saveWorkoutSessionExercise', row));
      next.sets.filter(row => !remoteIds.sets.has(row.id)).forEach(row => mirror('saveWorkoutSet', row));
      next.progress.filter(row => !remoteIds.progress.has(row.id)).forEach(row => mirror('saveExerciseProgress', row));
    } catch (e) {}
  };
  WK._state = () => state;
  window.WK = WK;
})();
