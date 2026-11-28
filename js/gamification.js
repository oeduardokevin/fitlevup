/* ============================================================
   Strivon — Lógica de gamificação e metas
   Funções reutilizáveis (FASE 16). Disparam toasts/modais via UI.
   ============================================================ */
(function () {
  const G = {};

  /* ---------- Gateway da economia (FASE 2/3) ----------
     XP/moedas SEMPRE passam por ECON quando disponível (limites + histórico).
     G.addXP/G.addCoins continuam como primitivos de escrita no perfil, usados
     internamente por ECON.awardXP/awardCoins. Estes wrappers garantem que
     recompensas de sistema (conquista/missão/nível) também sejam registradas. */
  let _leveling = false; // guarda anti-recursão no level-up
  async function econXP(amount, reason) {
    if (window.ECON && ECON.awardXP) return ECON.awardXP(amount, reason); // sem actionType = sem limite
    return G.addXP(amount, reason);
  }
  async function econCoins(amount, reason, type) {
    if (window.ECON && ECON.awardCoins) return ECON.awardCoins(amount, reason, { bypassCap: true, type: type || 'bonus' });
    return G.addCoins(amount);
  }

  /* ---------- Metas nutricionais a partir do perfil ---------- */
  // Mifflin-St Jeor + fator de atividade + ajuste por objetivo.
  G.calcGoals = function (p) {
    if (!p) return { kcal: 2000, protein: 140, carbs: 220, fat: 60 };
    const plan = DB.getPlan();
    if (plan && plan.kcal) {
      return { kcal: plan.kcal, protein: plan.protein, carbs: plan.carbs, fat: plan.fat };
    }
    const w = p.current_weight || 70, h = p.height || 170, a = p.age || 30;
    let bmr = 10 * w + 6.25 * h - 5 * a + (p.gender === 'F' ? -161 : 5);
    const freq = p.training_frequency || 3;
    const act = freq >= 6 ? 1.725 : freq >= 4 ? 1.55 : freq >= 2 ? 1.375 : 1.2;
    let kcal = bmr * act;
    if (p.goal === 'perder') kcal -= 400;
    else if (p.goal === 'ganhar') kcal += 350;
    kcal = Math.round(kcal / 10) * 10;
    const proteinPerKg = p.goal === 'ganhar' ? 2.0 : p.goal === 'perder' ? 2.2 : 1.8;
    const protein = Math.round(w * proteinPerKg);
    const fat = Math.round((kcal * 0.25) / 9);
    const carbs = Math.round((kcal - protein * 4 - fat * 9) / 4);
    return { kcal, protein, carbs: Math.max(carbs, 0), fat };
  };

  /* ---------- Níveis ---------- */
  G.levelFromXp = function (xp) {
    const L = DB.LEVELS;
    let lvl = 1;
    for (let i = 0; i < L.length; i++) if (xp >= L[i]) lvl = i + 1;
    return lvl;
  };
  G.levelProgress = function (xp) {
    const L = DB.LEVELS;
    const lvl = G.levelFromXp(xp);
    const cur = L[lvl - 1] ?? 0;
    const next = L[lvl] ?? (cur + 2000);
    return { lvl, cur, next, pct: Math.min(100, Math.round(((xp - cur) / (next - cur)) * 100)), toNext: Math.max(0, next - xp) };
  };

  /* ---------- XP / Moedas ---------- */
  G.addXP = async function (amount, reason) {
    const p = DB.getProfile(); if (!p) return;
    const before = G.levelFromXp(p.xp);
    await DB.updateProfile({ xp: p.xp + amount });
    if (amount > 0 && reason !== false) UI.toast(`+${amount} XP${reason ? ' · ' + reason : ''}`, 'xp');
    const after = G.levelFromXp(p.xp + amount);
    if (after > before) await G.handleLevelUp(after);
    return p.xp + amount;
  };
  G.addCoins = async function (amount, silent) {
    const p = DB.getProfile(); if (!p) return;
    await DB.updateProfile({ coins: p.coins + amount });
    if (amount > 0 && !silent) UI.toast(`+${amount} moedas`, 'coin');
  };

  G.handleLevelUp = async function (newLevel) {
    if (_leveling) return; // evita recursão (econXP->addXP->handleLevelUp)
    _leveling = true;
    try {
      await DB.updateProfile({ level: newLevel });
      const coins = 50 + newLevel * 10;
      const xpBonus = 100;
      await econCoins(coins, 'Subiu de nível', 'levelup');
      await econXP(xpBonus, 'Bônus de nível');
      if (newLevel >= 5) await G.checkAchievement('level_5');
      UI.levelUpModal(newLevel, { coins, xp: xpBonus });
    } finally { _leveling = false; }
  };

  /* ---------- Ofensiva (streak) ---------- */
  // Conta como dia válido se >= 2 ações essenciais. Treino/foto de academia valem mais.
  G.essentialActions = function (date) {
    const c = DB.getCheckin(date);
    if (!c) return 0;
    let n = 0;
    if (c.went_to_gym) n++;
    if (c.body_weight != null) n++;
    if (c.uploaded_progress_photo) n++;
    if (DB.getMeals(date).length > 0) n++;
    return n;
  };
  G.dayKept = function (date) { return G.essentialActions(date) >= 2; };

  G.updateStreak = async function () {
    const p = DB.getProfile(); if (!p) return;
    // recomputa streak a partir do histórico (robusto)
    const today = DB.today();
    let streak = 0;
    let d = new Date();
    // se hoje ainda não fechou, começa de ontem mas mantém o valor de hoje
    for (let i = 0; i < 400; i++) {
      const ds = DB.today(d);
      if (G.dayKept(ds)) { streak++; d.setDate(d.getDate() - 1); }
      else if (ds === today) { d.setDate(d.getDate() - 1); } // hoje incompleto não quebra ainda
      else break;
    }
    const best = Math.max(p.best_streak || 0, streak);
    await DB.updateProfile({ streak_days: streak, best_streak: best });
    if (streak >= 7) await G.checkAchievement('streak_7');
    if (streak >= 30) await G.checkAchievement('streak_30');
    if (streak >= 100) await G.checkAchievement('streak_100');
    return streak;
  };

  // tempo restante até meia-noite
  G.timeLeftToday = function () {
    const now = new Date();
    const end = new Date(now); end.setHours(24, 0, 0, 0);
    const ms = end - now;
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    return { h, m, label: `${h}h${String(m).padStart(2, '0')}min` };
  };

  /* ---------- Score de consistência (0–100) ---------- */
  G.consistencyScore = function (date = DB.today()) {
    const c = DB.getCheckin(date);
    const meals = DB.getMeals(date);
    const goals = G.calcGoals(DB.getProfile());
    let score = 0;
    if (c && c.went_to_gym) score += 25;                          // treino
    if (meals.length >= 3) score += 20; else score += meals.length * 6; // refeições
    if (c && c.total_protein >= goals.protein * 0.9) score += 20; // meta proteína
    if (c && c.body_weight != null) score += 15;                 // pesagem
    if (c && c.uploaded_progress_photo) score += 10;             // foto
    score += 10;                                                 // uso diário do app
    return Math.min(100, Math.round(score));
  };

  /* ---------- Conquistas ---------- */
  G.checkAchievement = async function (id) {
    const a = await DB.unlock(id);
    if (a) {
      await econXP(a.xp, 'Conquista: ' + a.title);
      await econCoins(a.coins, 'Conquista: ' + a.title, 'achievement');
      UI.achievementModal(a);
    }
    return a;
  };
  // varredura geral de conquistas baseadas em contadores
  G.scanAchievements = async function () {
    const meals = DB.countMeals(), workouts = DB.countWorkouts(), photos = DB.countPhotos();
    const p = DB.getProfile();
    if (workouts >= 1) await G.checkAchievement('first_workout');
    if (workouts >= 100) await G.checkAchievement('workouts_100');
    if (photos >= 1) await G.checkAchievement('first_photo');
    if (meals >= 50) await G.checkAchievement('meals_50');
    if (meals >= 100) await G.checkAchievement('meals_100');
    const weightDays = DB.allCheckins().filter(c => c.body_weight != null).map(c => c.date).sort();
    const anyWeigh = weightDays.length > 0;
    if (anyWeigh) await G.checkAchievement('first_weigh');
    let weightStreak = 0, bestWeightStreak = 0, prevWeightDate = null;
    weightDays.forEach(ds => {
      const d = new Date(ds + 'T12:00');
      const ok = prevWeightDate && ((d - prevWeightDate) / 86400000 === 1);
      weightStreak = ok ? weightStreak + 1 : 1;
      bestWeightStreak = Math.max(bestWeightStreak, weightStreak);
      prevWeightDate = d;
    });
    if (bestWeightStreak >= 7) await G.checkAchievement('weigh_7');
    const goals = G.calcGoals(p);
    const c = DB.getCheckin(DB.today());
    if (c && c.total_protein >= goals.protein) await G.checkAchievement('protein_goal');
  };

  /* ---------- Missões ---------- */
  G.evalMissions = function () {
    const today = DB.today();
    const c = DB.getCheckin(today);
    const goals = G.calcGoals(DB.getProfile());
    const checkins = DB.allCheckins();
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const inWeek = (d) => new Date(d) >= new Date(DB.today(weekStart));
    const p = DB.getProfile();

    return DB.MISSIONS.map(m => {
      let progress = 0;
      switch (m.type) {
        case 'weigh': progress = (c && c.body_weight != null) ? 1 : 0; break;
        case 'meals': progress = DB.getMeals(today).length; break;
        case 'gymphoto': progress = DB.getWorkouts(today).some(w => w.photo_url) ? 1 : 0; break;
        case 'protein': progress = (c && c.total_protein >= goals.protein) ? 1 : 0; break;
        case 'workouts': progress = checkins.filter(x => inWeek(x.date) && x.went_to_gym).length; break;
        case 'weighdays': progress = checkins.filter(x => inWeek(x.date) && x.body_weight != null).length; break;
        case 'streak': progress = p ? p.streak_days : 0; break;
        /* ---- V3.2: missões de treino (via WK) ---- */
        case 'workout_today': progress = (window.WK && WK.completedToday()) ? 1 : 0; break;
        case 'loads3': progress = (window.WK && WK.setsLoggedToday) ? WK.setsLoggedToday() : 0; break;
        case 'beatpr': progress = (window.WK && WK.beatPrToday && WK.beatPrToday()) ? 1 : 0; break;
        case 'plan_week': progress = (window.WK && WK.weekPlanCompletion) ? WK.weekPlanCompletion() : 0; break;
      }
      const completed = progress >= m.target;
      const st = DB.getMissionState(m.id);
      const claimed = st && st.completed;
      return { ...m, progress: Math.min(progress, m.target), completed, claimed };
    });
  };
  G.claimMission = async function (mission_id) {
    const list = G.evalMissions();
    const m = list.find(x => x.id === mission_id);
    if (!m || !m.completed || m.claimed) return false;
    await DB.setMissionState(mission_id, { progress: m.target, completed: true, completed_at: new Date().toISOString() });
    // Missão é evento único (gate por claimed) — sem limite diário.
    await econXP(m.xp, 'Missão: ' + (m.title || m.id));
    await econCoins(m.coins, 'Missão: ' + (m.title || m.id), 'mission');
    return true;
  };

  /* ---------- IA Nutricionista (mock — pronto p/ OpenAI) ---------- */
  // Estrutura isolada: troque o corpo por uma chamada à API mantendo a assinatura.
  G.aiInsights = function () {
    const p = DB.getProfile();
    const goals = G.calcGoals(p);
    const today = DB.today();
    const c = DB.getCheckin(today);
    const meals = DB.getMeals(today);
    const out = [];
    const kcal = c ? c.total_kcal : 0, prot = c ? c.total_protein : 0;

    const proteinLeft = goals.protein - prot;
    if (proteinLeft > 5) out.push({ icon: '🥩', text: `Hoje ainda faltam ${Math.round(proteinLeft)}g de proteína para sua meta.`, tone: 'warn' });
    else out.push({ icon: '✅', text: `Você bateu a meta de proteína de hoje (${goals.protein}g). Excelente!`, tone: 'good' });

    if (kcal >= goals.kcal) out.push({ icon: '🔥', text: `Você atingiu sua meta de calorias (${goals.kcal} kcal).`, tone: 'good' });
    else out.push({ icon: '🍽️', text: `Faltam ${Math.round(goals.kcal - kcal)} kcal para sua meta de hoje.`, tone: 'info' });

    if (meals.length === 0) out.push({ icon: '⏰', text: 'Você ainda não registrou nenhuma refeição hoje. Que tal começar?', tone: 'warn' });
    else if (meals.length < 3) out.push({ icon: '🍎', text: `Você registrou ${meals.length} refeição(ões). Registre as principais para um dia completo.`, tone: 'info' });

    // variação de peso: sempre cautelosa, sem diagnóstico
    if (DB.getWeightTrend && DB.getWeightComparison) {
      const wc = DB.getWeightComparison(today);
      const wt = DB.getWeightTrend();
      if (wc.difference != null) {
        const diff = wc.difference;
        const avg = wt.avg7 != null ? ` Média dos últimos 7 dias: ${UI.decBR(wt.avg7)} kg.` : '';
        out.push({ icon: diff > 0 ? '📈' : diff < 0 ? '📉' : '⚖️', text: `Seu peso variou ${diff > 0 ? '+' : ''}${UI.decBR(diff)} kg desde a última pesagem. O mais importante é acompanhar a tendência semanal.${avg}`, tone: 'info' });
      } else {
        out.push({ icon: '⚖️', text: 'Registre seu peso por alguns dias para o FitLevup mostrar sua tendência.', tone: 'tip' });
      }
    }
    // ceia não registrada
    const ceia = meals.some(m => m.meal_type === 'ceia');
    if (!ceia && new Date().getHours() >= 20) out.push({ icon: '🌃', text: 'Você ainda não registrou a ceia hoje.', tone: 'info' });

    if (proteinLeft > 5) out.push({ icon: '💡', text: 'Para bater sua meta hoje, priorize uma refeição rica em proteína (frango, ovos ou whey).', tone: 'tip' });
    return out;
  };

  /* ---------- Pós-ação: roda tudo ---------- */
  G.afterAction = async function () {
    await G.updateStreak();
    await G.scanAchievements();
  };

  window.GAME = G;
})();


