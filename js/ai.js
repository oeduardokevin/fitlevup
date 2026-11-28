/* ============================================================
   Strivon V3 — Bridge da IA (frontend)
   Chama as rotas serverless /api/* (a chave OpenAI fica SÓ no backend).
   Cooldown de 30s entre chamadas manuais + limite diário.
   ============================================================ */
(function () {
  const AI = {};
  const COOLDOWN = 30000;     // 30s entre chamadas manuais
  const DAILY_LIMIT = 10;     // plano grátis
  let lastCall = 0;

  const today = () => new Date().toISOString().slice(0, 10);
  function usage() {
    try { return JSON.parse(localStorage.getItem('strivon:ai:usage') || '{}'); } catch (e) { return {}; }
  }
  function bumpUsage() {
    const u = usage(); const d = today();
    u[d] = (u[d] === undefined || u._d !== d ? 0 : u[d]) + 1; u._d = d;
    // mantém só hoje
    localStorage.setItem('strivon:ai:usage', JSON.stringify({ _d: d, [d]: (u[d] || 1) }));
  }
  function usedToday() { const u = usage(); return u._d === today() ? (u[today()] || 0) : 0; }

  AI.canCall = function (manual) {
    if (usedToday() >= DAILY_LIMIT) return { ok: false, error: `Limite diário de IA atingido (${DAILY_LIMIT}). Volte amanhã 🙂` };
    if (manual && Date.now() - lastCall < COOLDOWN) {
      const s = Math.ceil((COOLDOWN - (Date.now() - lastCall)) / 1000);
      return { ok: false, error: `Aguarde ${s}s antes de pedir outra análise.` };
    }
    return { ok: true };
  };

  async function call(route, payload, { manual = true, type = route } = {}) {
    const chk = AI.canCall(manual);
    if (!chk.ok) return { success: false, error: chk.error };
    if (manual) lastCall = Date.now();
    let data;
    try {
      let auth = '';
      try {
        if (window.sb && sb.auth) {
          const s = await sb.auth.getSession();
          auth = s && s.data && s.data.session ? s.data.session.access_token : '';
        }
      } catch (e) {}
      const r = await fetch('/api/' + route, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) },
        body: JSON.stringify(payload || {})
      });
      data = await r.json();
    } catch (e) {
      return { success: false, error: 'Sem conexão com a IA. Tente novamente em instantes.' };
    }
    if (data && data.success) {
      bumpUsage();
      // histórico no Supabase (se o db.js V3 expuser logAI)
      try { if (window.DB && DB.logAI) DB.logAI(type, (payload && payload.summary) || '', data); } catch (e) {}
      // XP por uso da IA via camada de economia (limite anti-abuso 'ai': 3/dia)
      try {
        if (window.ECON && ECON.awardAction) {
          if (type === 'weekly_report') await ECON.awardAction('ai_weekly');
          else if (type === 'plan_extraction') await ECON.awardAction('ai_plan');
          else if (type === 'meal_analysis' || type === 'meal_photo') await ECON.awardAction('ai_meal');
        }
      } catch (e) {}
    }
    return data || { success: false, error: 'Resposta inválida da IA.' };
  }
  AI._call = call;

  /* ---------- contexto do usuário ---------- */
  function ctx() {
    const p = (window.DB && DB.getProfile) ? DB.getProfile() : null;
    const goals = (window.GAME && GAME.calcGoals && p) ? GAME.calcGoals(p) : null;
    const c = (window.DB && DB.getCheckin) ? DB.getCheckin() : null;
    const wt = (window.DB && DB.getWeightTrend) ? DB.getWeightTrend() : {};
    const wc = (window.DB && DB.getWeightComparison) ? DB.getWeightComparison() : {};
    return {
      goal: p && p.goal, weight: p && p.current_weight, level: p && p.level,
      streak: p && p.streak_days, xp: p && p.xp,
      goals, totals: c ? { kcal: c.total_kcal, protein: c.total_protein, carbs: c.total_carbs, fat: c.total_fat } : {},
      weight_tracking: {
        today: wt.today ? wt.today.weight : null,
        yesterday_or_previous: wt.previous ? wt.previous.weight : null,
        difference: wc.difference == null ? null : wc.difference,
        average_7d: wt.avg7 == null ? null : wt.avg7,
        trend_30d: wt.trend30 == null ? null : wt.trend30,
        note: 'Use linguagem cautelosa e não médica; priorize tendência semanal em vez de variação diária.'
      }
    };
  }

  /* ---------- funções públicas ---------- */
  AI.analyzeNutritionPlan = (planData) => call('ai-plan', { text: planData && planData.text, user: ctx(), goals: ctx().goals }, { type: 'plan_extraction' });

  AI.analyzeMeal = (mealData) => {
    const c = ctx();
    return call('ai-nutrition', { goal: c.goal, weight: c.weight, goals: c.goals, totals: c.totals, meals: [mealData] }, { type: 'meal_analysis' });
  };

  AI.analyzeMealPhoto = (photoUrl, context) => call('ai-meal-photo', { photo_url: photoUrl, context: context || '', items: [] }, { type: 'meal_photo' });

  AI.generateDailyNutritionInsight = (manual = false) => {
    const c = ctx();
    const meals = (window.DB && DB.getMeals) ? DB.getMeals() : [];
    return call('ai-nutrition', { goal: c.goal, weight: c.weight, goals: c.goals, totals: c.totals, meals }, { manual, type: 'nutrition_insight' });
  };

  AI.generateWeeklyReport = () => {
    const p = (window.DB && DB.getProfile) ? DB.getProfile() : {};
    const checkins = (window.DB && DB.allCheckins) ? DB.allCheckins().slice(-7) : [];
    return call('ai-weekly-report', {
      workouts: { count: (window.DB && DB.countWorkouts) ? DB.countWorkouts() : 0 },
      nutrition: { days: checkins.map(c => ({ kcal: c.total_kcal, protein: c.total_protein })) },
      weights: checkins.filter(c => c.body_weight != null).map(c => ({ d: c.date, w: c.body_weight })),
      streak: p.streak_days, xp: p.xp, missions: {}
    }, { type: 'weekly_report' });
  };

  AI.analyzeBodyProgress = () => {
    const photos = (window.DB && DB.getPhotos) ? DB.getPhotos() : [];
    const first = photos[0], last = photos[photos.length - 1];
    const p = (window.DB && DB.getProfile) ? DB.getProfile() : {};
    return call('ai-body-progress', {
      weight_start: first && first.weight, date_start: first && first.date,
      weight_now: (last && last.weight) || p.current_weight, date_now: last && last.date,
      photo_now: last && last.photo_url
    }, { type: 'body_progress' });
  };

  AI.generateCoachMessage = (manual = false) => {
    const p = (window.DB && DB.getProfile) ? DB.getProfile() : {};
    return call('ai-coach', { streak: p.streak_days, macros: ctx().totals, missions: {}, history: {} }, { manual, type: 'coach' });
  };

  AI.askStrivonAI = (message, context) => call('ai-chat', { message, context: context || ctx() }, { type: 'chat' });

  /* ---------- V3.2: treinos ---------- */
  AI.importWorkoutPlan = (data) => call('ai-workout-plan', { images: (data && data.images) || [], photo_url: data && data.photo_url, text: data && data.text, user: ctx() }, { type: 'workout_plan_import' });
  AI.generateWorkoutPlan = (opts) => {
    const c = ctx();
    return call('ai-workout-generate', { goal: (opts && opts.goal) || c.goal, days_per_week: opts && opts.days_per_week, level: opts && opts.level }, { type: 'workout_plan_generate' });
  };
  AI.workoutCoach = () => call('ai-workout-coach', { context: (window.WK && WK.coachContext) ? WK.coachContext() : {} }, { type: 'workout_coach' });

  window.AI = AI;
})();
