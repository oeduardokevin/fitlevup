/* ============================================================
   Strivon — Telas e fluxos
   Screens.* retornam HTML. Flows.* abrem sheets/ações.
   ============================================================ */
(function () {
  const esc = (s) => UI.esc(s);
  const Screens = {};
  const Flows = {};

  const LOGO = `<svg viewBox="0 0 24 24" fill="none"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

  // fundo animado compartilhado das telas de auth (auras + emojis subindo)
  const AUTH_DECOR = `
    <div class="aura a1"></div><div class="aura a2"></div><div class="aura a3"></div>
    <span class="floaty" style="left:10%;animation-duration:11s;animation-delay:0s">🔥</span>
    <span class="floaty" style="left:30%;animation-duration:14s;animation-delay:3s">💪</span>
    <span class="floaty" style="left:55%;animation-duration:12s;animation-delay:6s">🥗</span>
    <span class="floaty" style="left:78%;animation-duration:13s;animation-delay:2s">⚡</span>
    <span class="floaty" style="left:88%;animation-duration:15s;animation-delay:8s">🏋️</span>`;

  /* ============================ SPLASH ============================ */
  Screens.splash = () => `
    <div class="auth">${AUTH_DECOR}<div class="auth-inner">
      <div class="center-block stagger" style="text-align:center">
        <div class="logo-glass">${LOGO}</div>
        <h1 class="brand mt20" style="font-size:50px">FitLevup</h1>
        <p class="slogan">Sua evolução começa hoje.</p>
        <div class="auth-features mt16">
          <span>🔥 Ofensiva</span><span>💪 Treinos</span><span>🥗 Dieta</span><span>⚡ IA</span>
        </div>
        <div class="auth-dots mt16"><i class="on"></i><i></i><i></i></div>
      </div>
      <div class="col gap12 stagger">
        <button class="btn onbrand" onclick="App.go('signup')">Começar agora</button>
        <button class="btn glass" onclick="App.go('login')">Já tenho conta</button>
      </div>
    </div></div>`;

  /* ============================ LOGIN ============================ */
  Screens.login = () => `
    <div class="auth">${AUTH_DECOR}<div class="auth-inner">
      <button class="back" onclick="App.go('splash')">← Voltar</button>
      <div class="center-block stagger" style="text-align:center">
        <div class="logo-glass" style="width:78px;height:78px;border-radius:24px">${LOGO}</div>
        <h2 class="brand mt16" style="font-size:30px">Bem-vindo de volta</h2>
        <p class="slogan" style="font-size:14px;margin-top:4px">Continue de onde parou 💪</p>
        <form id="login-form" class="auth-card mt20" style="text-align:left">
          <div class="field"><label>📧 Email</label><input class="input" type="email" name="email" autocomplete="email" required placeholder="voce@email.com"></div>
          <div class="field"><label>🔒 Senha</label><input class="input" type="password" name="password" required placeholder="••••••••"></div>
          <button class="btn" type="submit">Entrar</button>
          <button type="button" class="btn ghost mt8" onclick="App.forgotPassword()">Esqueci minha senha</button>
        </form>
      </div>
      <button class="btn glass" onclick="App.go('signup')">Criar conta nova</button>
    </div></div>`;

  /* ============================ SIGNUP ============================ */
  Screens.signup = () => `
    <div class="auth">${AUTH_DECOR}<div class="auth-inner">
      <button class="back" onclick="App.go('splash')">← Voltar</button>
      <div class="center-block stagger">
        <h2 class="brand" style="font-size:32px;text-align:left;margin-top:16px">Criar conta</h2>
        <p class="slogan" style="font-size:14px;text-align:left;margin-top:4px">Leva menos de um minuto ⚡</p>
        <form id="signup-form" class="auth-card mt16" style="text-align:left">
          <div class="field"><label>🙂 Nome</label><input class="input" name="name" required placeholder="Seu nome" autocomplete="name"></div>
          <div class="field"><label>📱 Telefone</label><input class="input" name="phone" type="tel" inputmode="numeric" maxlength="16" required placeholder="(11) 91234-5678" oninput="this.value=UI.maskPhone(this.value)"></div>
          <div class="field"><label>📧 Email</label><input class="input" name="email" type="email" required placeholder="voce@email.com" autocomplete="email"></div>
          <div class="field"><label>🔒 Senha</label><input class="input" name="password" type="password" required minlength="6" placeholder="mínimo 6 caracteres"></div>
          <button class="btn" type="submit">Criar conta</button>
        </form>
      </div>
      <button class="btn glass" onclick="App.go('login')">Já tenho conta</button>
    </div></div>`;

  /* ============================ ONBOARDING ============================ */
  const ONB = {
    goal: '', current_weight: '', height: '', age: '', gender: '', training_frequency: 4, target_weight: '', level: ''
  };
  Screens.onboarding = () => { Flows.onbStep = Flows.onbStep || 0; return Flows.renderOnb(); };

  // ---- Progresso do onboarding (retomar de onde parou) ----
  function onbKey() { return 'strivon:onb:' + ((DB.currentUserId && DB.currentUserId()) || 'anon'); }
  function saveOnbProgress() { try { localStorage.setItem(onbKey(), JSON.stringify({ step: Flows.onbStep || 0, onb: ONB })); } catch (e) {} }
  function clearOnbProgress() { try { localStorage.removeItem(onbKey()); } catch (e) {} }
  function loadOnbProgress() {
    try {
      const raw = localStorage.getItem(onbKey()); if (!raw) return null;
      const d = JSON.parse(raw); if (!d || typeof d.step !== 'number') return null;
      Object.assign(ONB, d.onb || {});
      Flows.onbStep = d.step;
      return d;
    } catch (e) { return null; }
  }
  Flows.loadOnbProgress = loadOnbProgress;
  Flows.clearOnbProgress = clearOnbProgress;

  // Tela "Vamos continuar seu cadastro"
  Screens.resume = () => {
    const p = DB.getProfile && DB.getProfile();
    const name = p && p.name ? esc(p.name.split(' ')[0]) : '';
    const labels = ['Objetivo', 'Seus dados', 'Rotina', 'Nutrição', 'Permissões'];
    const step = Flows.onbStep || 0;
    return `<div class="auth"><div class="auth-inner">
      <div class="center-block" style="text-align:center">
        <div class="logo-glass">${LOGO}</div>
        <h2 class="brand mt16" style="font-size:30px">Vamos continuar${name ? ', ' + name : ''}! 👋</h2>
        <p class="slogan" style="font-size:15px">Seu cadastro ficou pela metade. Você parou em <b>${labels[step] || 'configuração'}</b>.</p>
      </div>
      <div class="col gap12">
        <button class="btn onbrand" onclick="Flows.doResumeOnb()">Continuar de onde parei</button>
        <button class="btn glass" onclick="Flows.restartOnb()">Recomeçar</button>
      </div>
    </div></div>`;
  };
  Flows.doResumeOnb = function () { App.go('onboarding'); };
  Flows.restartOnb = function () { clearOnbProgress(); Flows.onbStep = 0; for (const k in ONB) ONB[k] = (k === 'training_frequency' ? 4 : ''); App.go('onboarding'); };

  Flows.renderOnb = function () {
    const steps = [
      // 0 objetivo
      () => `
        <h2 class="h1">Qual é o seu objetivo?</h2>
        <p class="muted mb16">Vamos personalizar suas metas.</p>
        <div class="col gap10">
          ${[['ganhar', '💪', 'Ganhar massa'], ['perder', '🔥', 'Perder gordura'], ['manter', '⚖️', 'Manter peso'], ['saude', '❤️', 'Melhorar saúde'], ['performance', '⚡', 'Performance']]
          .map(([v, e, l]) => `<button class="lrow tap ${ONB.goal === v ? 'sel-row' : ''}" onclick="Flows.onbSet('goal','${v}')" style="${ONB.goal === v ? 'border-color:var(--green);background:var(--green-soft)' : ''}"><div class="thumb">${e}</div><b class="grow">${l}</b>${ONB.goal === v ? '<span style="color:var(--green-d);font-size:20px">✓</span>' : ''}</button>`).join('')}
        </div>`,
      // 1 dados físicos
      () => `
        <h2 class="h1">Sobre você</h2>
        <p class="muted mb16">Para calcular suas metas.</p>
        <div class="row gap10">
          <div class="field grow"><label>Peso atual (kg)</label><input class="input" id="onb-weight" inputmode="decimal" value="${ONB.current_weight}" placeholder="75"></div>
          <div class="field grow"><label>Altura (cm)</label><input class="input" id="onb-height" inputmode="numeric" value="${ONB.height}" placeholder="175"></div>
        </div>
        <div class="row gap10">
          <div class="field grow"><label>Idade</label><input class="input" id="onb-age" inputmode="numeric" value="${ONB.age}" placeholder="28"></div>
          <div class="field grow"><label>Meta de peso (kg)</label><input class="input" id="onb-target" inputmode="decimal" value="${ONB.target_weight}" placeholder="80"></div>
        </div>
        <label class="small bold mb8" style="margin-left:4px;color:var(--ink-2)">Sexo</label>
        <div class="row gap8 mb16">
          ${[['M', 'Masculino'], ['F', 'Feminino']].map(([v, l]) => `<button class="chip ${ONB.gender === v ? 'active' : ''} grow" onclick="Flows.onbSet('gender','${v}')">${l}</button>`).join('')}
        </div>`,
      // 2 frequência + nível
      () => `
        <h2 class="h1">Sua rotina</h2>
        <p class="muted mb16">Quantos treinos por semana?</p>
        <div class="row gap8 wrap mb16">
          ${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="chip ${ONB.training_frequency === n ? 'active' : ''}" onclick="Flows.onbSet('training_frequency',${n})">${n}x</button>`).join('')}
        </div>
        <label class="small bold mb8" style="margin-left:4px;color:var(--ink-2)">Seu nível</label>
        <div class="col gap10">
          ${[['iniciante', '🌱', 'Iniciante'], ['intermediario', '🔆', 'Intermediário'], ['avancado', '🏆', 'Avançado']]
          .map(([v, e, l]) => `<button class="lrow tap" onclick="Flows.onbSet('level','${v}')" style="${ONB.level === v ? 'border-color:var(--green);background:var(--green-soft)' : ''}"><div class="thumb">${e}</div><b class="grow">${l}</b>${ONB.level === v ? '<span style="color:var(--green-d);font-size:20px">✓</span>' : ''}</button>`).join('')}
        </div>`,
      // 3 plano nutricional (laudo)
      () => `
        <h2 class="h1">Plano nutricional</h2>
        <p class="muted mb16">Tem um laudo do nutricionista? A IA extrai suas metas e refeições automaticamente. <b>Opcional</b> — dá pra anexar depois no perfil.</p>
        ${ONB.plan ? `
          <div class="card" style="border-color:var(--green)">
            <div class="row gap12"><span style="font-size:32px">✅</span><div><b>Laudo anexado!</b><div class="small muted">${ONB.plan.kcal} kcal · ${ONB.plan.protein}g proteína · ${ONB.plan.meals.length} refeições</div></div></div>
          </div>
          <button class="btn ghost mt8" onclick="Flows.onbClearPlan()">Remover laudo</button>
        ` : `
          <label class="photo-drop tap mb12" style="display:block">📎 Anexar laudo (PDF ou imagem)<input type="file" accept=".pdf,image/*" hidden onchange="Flows.onbAttachPlan(this)"></label>
          <button class="btn secondary" onclick="Flows.onbAttachPlan()">✨ Simular extração da IA</button>
        `}`,
      // 4 permissões + primeira missão
      () => {
        const permRow = (k, ic, label, sub, defOn) => {
          const on = ONB[k] === undefined ? defOn : ONB[k];
          return `<div class="lrow mb8"><div class="thumb">${ic}</div><div class="grow"><b class="small">${label}</b><div class="tiny muted">${sub}</div></div><button class="toggle ${on ? 'on' : ''}" onclick="Flows.onbTogglePerm('${k}','${defOn ? 1 : 0}',this)"><span></span></button></div>`;
        };
        return `
        <h2 class="h1">Quase lá! 🎉</h2>
        <p class="muted mb16">Personalize sua experiência. Você pode mudar tudo depois no Perfil.</p>
        ${permRow('permNotif', '🔔', 'Ativar notificações', 'Lembretes para manter a ofensiva', false)}
        ${permRow('permPublic', '🌐', 'Perfil público', 'Aparecer para outros atletas', true)}
        ${permRow('permRanking', '🏆', 'Ranking global', 'Competir com a comunidade', true)}
        <div class="card mt16" style="background:var(--green-soft);border-color:var(--green)">
          <b>🎯 Primeira missão</b>
          <p class="small muted" style="margin:6px 0 0">Registre seu peso ou sua primeira refeição e ganhe <b>+50 XP</b> e <b>+10 moedas</b>!</p>
        </div>`;
      }
    ];
    const i = Flows.onbStep;
    const total = steps.length;
    return `<div class="screen no-nav">
      <div class="bar thin mb16"><span style="width:${((i + 1) / total) * 100}%"></span></div>
      ${steps[i]()}
      <div style="height:24px"></div>
      <div class="row gap10">
        ${i > 0 ? `<button class="btn secondary" style="flex:0 0 40%" onclick="Flows.onbBack()">Voltar</button>` : ''}
        <button class="btn grow" id="onb-next-btn" onclick="Flows.onbNext()">${i === total - 1 ? 'Concluir' : 'Continuar'}</button>
      </div>
    </div>`;
  };
  Flows.onbSet = function (k, v) { ONB[k] = v; saveOnbProgress(); App.renderRaw(Flows.renderOnb()); };
  Flows.onbSaveInputs = function () {
    const g = (id) => { const el = document.getElementById(id); return el ? el.value : undefined; };
    if (g('onb-weight') !== undefined) {
      ONB.current_weight = g('onb-weight'); ONB.height = g('onb-height');
      ONB.age = g('onb-age'); ONB.target_weight = g('onb-target');
    }
  };
  Flows.onbBack = function () { Flows.onbSaveInputs(); Flows.onbStep--; saveOnbProgress(); App.renderRaw(Flows.renderOnb()); };
  Flows.onbNext = async function () {
    Flows.onbSaveInputs();
    if (Flows.onbStep === 0 && !ONB.goal) return UI.toast('Escolha um objetivo');
    if (Flows.onbStep === 2 && !ONB.level) return UI.toast('Escolha seu nível');
    if (Flows.onbStep < 4) { Flows.onbStep++; saveOnbProgress(); return App.renderRaw(Flows.renderOnb()); }

    // ---- Finalizar (último passo) ----
    const btn = document.getElementById('onb-next-btn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="btn-spin"></span> Salvando...'; }
    // nível de treino (string) NÃO vai para a coluna inteira "level": guardamos à parte
    try { localStorage.setItem('strivon:training_level', ONB.level || ''); } catch (e) {}
    const patch = {
      goal: ONB.goal,
      current_weight: parseFloat(ONB.current_weight) || null,
      target_weight: parseFloat(ONB.target_weight) || null,
      height: parseFloat(ONB.height) || null,
      age: parseInt(ONB.age) || null,
      gender: ONB.gender,
      training_frequency: ONB.training_frequency,
      onboarded: true,
      privacy: {
        public: ONB.permPublic !== false,
        allowRequests: ONB.permPublic !== false,
        showXp: ONB.permRanking !== false,
        showStreak: true, showPhotos: true
      }
    };
    try {
      await DB.updateProfile(patch);
      if (ONB.plan) { try { await DB.savePlan(ONB.plan); } catch (e) {} }
      await ECON.awardXP(50, 'Onboarding concluído'); await ECON.awardCoins(10, 'Onboarding concluído', { bypassCap: true, type: 'bonus' });
    } catch (e) {
      // Não deixa o usuário preso: marca como concluído localmente e segue.
      try { const pr = DB.getProfile(); if (pr) pr.onboarded = true; } catch (_) {}
      UI.toast('Salvo neste aparelho. Sincronizamos quando der ✅');
    }
    if (ONB.permNotif && window.Notify) { try { await Notify.requestNotificationPermission(); } catch (e) {} }
    clearOnbProgress();
    UI.toast('Tudo pronto! Bora começar 🚀');
    App.go('app', 'home');
  };
  Flows.onbAttachPlan = function (input) {
    const file = input && input.files ? input.files[0] : null;
    const tmp = { goal: ONB.goal, current_weight: parseFloat(ONB.current_weight) || 70, height: parseFloat(ONB.height) || 170, age: parseInt(ONB.age) || 30, gender: ONB.gender, training_frequency: ONB.training_frequency || 4 };
    const g = GAME.calcGoals(tmp);
    ONB.plan = {
      kcal: g.kcal, protein: g.protein, carbs: g.carbs, fat: g.fat,
      file,
      meals: [
        { name: 'Café da manhã', time: '07:00', foods: 'Ovos, aveia, banana', emoji: '🌅' },
        { name: 'Lanche', time: '10:00', foods: 'Whey, fruta', emoji: '🍎' },
        { name: 'Almoço', time: '13:00', foods: 'Arroz, frango, salada', emoji: '🍽️' },
        { name: 'Pré-treino', time: '16:00', foods: 'Batata doce, frango', emoji: '⚡' },
        { name: 'Jantar', time: '20:00', foods: 'Carne, legumes', emoji: '🌙' }
      ]
    };
    UI.toast('🤖 Laudo analisado com sucesso!');
    App.renderRaw(Flows.renderOnb());
  };
  Flows.onbClearPlan = function () { ONB.plan = null; App.renderRaw(Flows.renderOnb()); };
  Flows.onbTogglePerm = function (key, defOn, btn) {
    const cur = ONB[key] === undefined ? (defOn === '1') : ONB[key];
    ONB[key] = !cur;
    btn.classList.toggle('on', ONB[key]);
    saveOnbProgress();
  };

  /* ============================ HOME ============================ */
  Screens.home = () => {
    const p = DB.getProfile();
    const goals = GAME.calcGoals(p);
    const c = DB.ensureCheckin();
    const lp = GAME.levelProgress(p.xp);
    const score = GAME.consistencyScore();
    const ai = GAME.aiInsights()[0];
    const meals = DB.getMeals();
    const tl = GAME.timeLeftToday();
    const missions = GAME.evalMissions().filter(m => m.period === 'daily');
    const nextMeal = WML.nextMeal(meals);

    return `<div class="screen">
      ${topbar(p)}
      <div class="streak-hero row between mb16 tap" onclick="App.openTab('calendar')">
        <div>
          <div class="small bold" style="opacity:.9">OFENSIVA ATUAL</div>
          <div class="row gap8" style="align-items:baseline"><span class="num">${p.streak_days}</span><span class="bold">dias</span></div>
          <div class="small" style="opacity:.9;margin-top:4px">⏳ ${tl.label} para garantir hoje</div>
        </div>
        ${UI.fire(44)}
      </div>

      ${(window.EconUI ? (ECON.grantDailyConsistency(), EconUI.homeCards()) : '')}
      ${(window.Notify ? Notify.pendingNudges() : []).map(n => `<div class="nudge-card tap"${n.action ? ` onclick="${n.action}"` : ''}><span class="ni">${n.ic}</span><b class="grow">${esc(n.text)}</b><span class="nudge-arrow">›</span></div>`).join('')}
      ${!DB.getPlan() ? `<div class="plan-cta tap mt8" onclick="App.openTab('plan')"><b>📋 Envie seu plano nutricional</b><div class="small">Para deixar seus cálculos de metas mais precisos.</div></div>` : ''}

      <div class="card mb16 tap" onclick="App.openTab('calendar')">
        <div class="row between">
          <div>${UI.ring(score, score >= 70 ? 'var(--green)' : score >= 40 ? 'var(--orange)' : 'var(--red)')}</div>
          <div class="grow" style="padding-left:14px">
            <div class="h3">Consistência de hoje</div>
            <p class="muted small">${score >= 70 ? 'Você está voando! 🚀' : score >= 40 ? 'Bom ritmo, continue!' : 'Bora dar o primeiro passo do dia.'}</p>
            <div class="row gap6 wrap mt8">
              <span class="pill ${c.went_to_gym ? 'green' : ''}" style="${c.went_to_gym ? '' : 'background:var(--card-2);color:var(--ink-3)'}">🏋️ Treino</span>
              <span class="pill ${meals.length >= 3 ? 'green' : ''}" style="${meals.length >= 3 ? '' : 'background:var(--card-2);color:var(--ink-3)'}">🍽️ Dieta</span>
              <span class="pill ${c.body_weight != null ? 'green' : ''}" style="${c.body_weight != null ? '' : 'background:var(--card-2);color:var(--ink-3)'}">⚖️ Peso</span>
            </div>
          </div>
        </div>
      </div>

      <div class="ai-card mb16 tap" onclick="App.openTab('ai')">
        <span class="badge">🤖 IA Nutricionista</span>
        <p style="font-weight:800;font-size:16px;margin:10px 0 0">${esc(ai.text)}</p>
      </div>

      <div class="section-title">Ações rápidas</div>
      <div class="quick-grid mb8">
        <button class="quick" onclick="Flows.addMeal()"><div class="qic" style="background:var(--green-soft)">🍽️</div>Registrar refeição</button>
        <button class="quick" onclick="Flows.addWorkout()"><div class="qic" style="background:var(--orange-soft)">🏋️</div>Registrar treino</button>
        <button class="quick" onclick="Flows.registerShape()"><div class="qic" style="background:var(--violet-soft)">📸</div>Registrar shape</button>
      </div>

      <div class="section-title">Explorar</div>
      <div class="quick-grid mb8">
        <button class="quick" onclick="App.openTab('evolution')"><div class="qic" style="background:var(--violet-soft)">📈</div>Evolução</button>
        <button class="quick" onclick="App.openTab('ranking')"><div class="qic" style="background:var(--gold-soft)">🏆</div>Ranking</button>
        <button class="quick" onclick="App.openTab('missions')"><div class="qic" style="background:var(--green-soft)">🎯</div>Missões</button>
        <button class="quick" onclick="App.openTab('achievements')"><div class="qic" style="background:var(--gold-soft)">🏅</div>Conquistas</button>
        <button class="quick" onclick="App.openTab('groups')"><div class="qic" style="background:var(--orange-soft)">👥</div>Grupos</button>
        <button class="quick" onclick="App.openTab('ai')"><div class="qic" style="background:var(--violet-soft)">⚡</div>FitLevup AI</button>
        <button class="quick" onclick="App.openTab('shop')"><div class="qic" style="background:var(--gold-soft)">🛒</div>Loja</button>
        <button class="quick" onclick="App.openTab('inventory')"><div class="qic" style="background:var(--green-soft)">🎒</div>Inventário</button>
        <button class="quick" onclick="App.openTab('rewardHistory')"><div class="qic" style="background:var(--card-2)">🧾</div>Histórico</button>
        <button class="quick" onclick="App.openTab('calendar')"><div class="qic" style="background:var(--card-2)">🗓️</div>Calendário</button>
      </div>

      <div class="section-title">Resumo do dia</div>
      <div class="card mb12 tap" onclick="App.openTab('diet')">
        ${macroRow('Calorias', c.total_kcal, goals.kcal, 'kcal', '', 'kcal')}
        ${macroRow('Proteína', c.total_protein, goals.protein, 'g', 'blue', 'p')}
        ${macroRow('Carboidrato', c.total_carbs, goals.carbs, 'g', 'orange', 'c')}
        ${macroRow('Gordura', c.total_fat, goals.fat, 'g', 'violet', 'f')}
      </div>

      <div class="lrow mb12 tap" onclick="App.openTab('diet')">
        <div class="thumb">${nextMeal.emoji}</div>
        <div class="grow"><div class="bold">Próxima refeição</div><div class="small muted">${nextMeal.label}</div></div>
        <span style="font-size:20px;color:var(--ink-3)">→</span>
      </div>

      <div class="section-title">Missões do dia</div>
      ${missions.map(m => missionRow(m, true)).join('')}
      <button class="btn ghost mt8" onclick="App.openTab('missions')">Ver todas as missões</button>
    </div>`;
  };

  function weightPillClass(diff, goal) {
    if (diff == null || Math.abs(diff) < 0.05) return 'violet';
    if ((goal === 'ganhar' && diff > 0) || (goal === 'perder' && diff < 0)) return 'green';
    return 'orange';
  }
  function signedKg(diff) { return diff == null ? '—' : `${diff > 0 ? '+' : ''}${UI.decBR(diff)} kg`; }
  function yesterdayStr() { const d = new Date(DB.today() + 'T12:00'); d.setDate(d.getDate() - 1); return DB.today(d); }
  function weightDietCard() {
    const p = DB.getProfile();
    const today = DB.getTodayWeight ? DB.getTodayWeight() : null;
    const y = DB.getWeightByDate ? DB.getWeightByDate(yesterdayStr()) : null;
    const prev = DB.getPreviousWeight ? DB.getPreviousWeight(DB.today()) : null;
    const base = y || prev;
    const diff = today && base ? +(today.weight - base.weight).toFixed(1) : null;
    const dir = diff == null ? 'none' : (Math.abs(diff) < 0.05 ? 'same' : diff > 0 ? 'up' : 'down');
    const label = dir === 'up' ? 'subiu' : dir === 'down' ? 'desceu' : dir === 'same' ? 'manteve' : 'sem comparação';
    if (!today) return `<div class="card mb16"><div class="row between mb8"><div><div class="section-title" style="margin:0">Peso de hoje</div><div class="h3 mt6">Ainda não registrado</div></div><div class="thumb">⚖️</div></div><p class="muted small mb12">Registre seu peso para acompanhar sua evolução.</p><button class="btn" onclick="Flows.addWeight()">Registrar peso</button></div>`;
    return `<div class="card mb16"><div class="row between mb8"><div><div class="section-title" style="margin:0">Peso de hoje</div><div class="h2 mt4">${UI.decBR(today.weight)} kg</div></div><div class="thumb">⚖️</div></div><div class="small muted">${y ? `Ontem: ${UI.decBR(y.weight)} kg` : 'Primeiro registro da semana. Continue registrando todos os dias.'}</div>${base ? `<div class="pill ${weightPillClass(diff, p.goal)} mt10">${signedKg(diff)} desde ${y ? 'ontem' : 'a última pesagem'} · ${label}</div>` : ''}<div class="row gap10 mt14"><button class="btn sm grow" onclick="Flows.addWeight()">Registrar peso</button><button class="btn secondary sm grow" onclick="Flows.weightHistory('30')">Ver histórico</button></div></div>`;
  }
  function weightDietInsight(p) {
    const c = DB.getWeightComparison ? DB.getWeightComparison(DB.today()) : { difference: null };
    let text = 'Registre seu peso por alguns dias para o FitLevup mostrar sua tendência.';
    if (c.difference != null) {
      const d = signedKg(c.difference);
      if (p.goal === 'ganhar') text = `Seu peso ${c.difference > 0 ? 'subiu' : c.difference < 0 ? 'caiu' : 'manteve'} ${d} desde a última pesagem. Continue acompanhando a média semanal.`;
      else if (p.goal === 'perder') text = `Seu peso ${c.difference < 0 ? 'caiu' : c.difference > 0 ? 'subiu' : 'manteve'} ${d} desde a última pesagem. Evite analisar apenas um dia; veja a tendência semanal.`;
      else text = `Seu peso variou ${d} desde a última pesagem. O peso varia naturalmente; acompanhe a média semanal.`;
    }
    return `<div class="ai-card mb16 tap" onclick="App.openTab('ai')"><span class="badge">🤖 Insight de peso</span><p style="font-weight:800;font-size:15px;margin:10px 0 0">${esc(text)}</p></div>`;
  }
  function profileWeightSummary() {
    const st = DB.getWeightStats ? DB.getWeightStats('7') : null;
    const last = st && st.last;
    return `<div class="card flat mb12"><div class="row between"><div><div class="muted small">Peso atual</div><b>${last ? UI.decBR(last.weight) + ' kg' : '—'}</b></div><div style="text-align:right"><div class="muted small">Variação 7 dias</div><span class="pill ${st && st.diff != null ? weightPillClass(st.diff, DB.getProfile().goal) : ''}">${st && st.diff != null ? signedKg(st.diff) : '—'}</span></div></div></div>`;
  }
  /* ============================ DIET ============================ */
  Screens.diet = () => {
    const p = DB.getProfile();
    const goals = GAME.calcGoals(p);
    const c = DB.ensureCheckin();
    const meals = DB.getMeals();
    return `<div class="screen">
      ${topbar(p, 'Dieta')}
      <div class="card mb16">
        <div class="h3 mb12">Metas de hoje</div>
        ${macroRow('Calorias', c.total_kcal, goals.kcal, 'kcal', '', 'kcal')}
        ${macroRow('Proteína', c.total_protein, goals.protein, 'g', 'blue', 'p')}
        ${macroRow('Carboidrato', c.total_carbs, goals.carbs, 'g', 'orange', 'c')}
        ${macroRow('Gordura', c.total_fat, goals.fat, 'g', 'violet', 'f')}
      </div>
      ${weightDietCard()}
      ${weightDietInsight(p)}
      <div class="row between mb12"><div class="section-title" style="margin:0">Refeições de hoje</div>
        <button class="btn sm" style="width:auto" onclick="Flows.addMeal()">+ Adicionar</button></div>
      ${meals.length ? meals.map(mealCard).join('') : `<div class="empty-state"><div class="e">🍽️</div>Nenhuma refeição registrada.<br>Toque em <b>Adicionar</b> para começar!</div>`}
      <button class="btn ghost mt16" onclick="App.openTab('plan')">📋 Ver meu plano nutricional</button>
    </div>`;
  };

  /* ============================ GYM ============================ */
  Screens.gym = () => {
    const p = DB.getProfile();
    const c = DB.ensureCheckin();
    const tl = GAME.timeLeftToday();
    const workouts = DB.getWorkouts();
    const todayW = DB.getWorkouts(DB.today());
    return `<div class="screen">
      ${topbar(p, 'Academia')}
      <div class="card mb16" style="background:linear-gradient(135deg,var(--orange),#ff5252);color:#fff;border:none">
        <div class="small bold" style="opacity:.9">⏳ OFENSIVA DE HOJE</div>
        <div class="h2" style="color:#fff;margin-top:4px">Você tem ${tl.label}</div>
        <p class="small" style="opacity:.95;margin:6px 0 0">para concluir sua ação do dia. Treino e foto valem mais!</p>
      </div>
      ${todayW.length ? `<div class="card mb16" style="border-color:var(--green)"><div class="row gap8"><span style="font-size:24px">✅</span><b>Treino de hoje registrado!</b></div></div>` : ''}
      <button class="btn orange mb8" onclick="Flows.addWorkout()">🏋️ Registrar treino de hoje</button>
      <div class="section-title">Histórico de treinos</div>
      ${workouts.length ? workouts.map(workoutCard).join('') : `<div class="empty-state"><div class="e">🏋️</div>Nenhum treino ainda.<br>Registre seu primeiro!</div>`}
    </div>`;
  };

  /* ============================ EVOLUTION ============================ */
  Screens._evoTab = 'fotos';
  Screens.evolution = () => {
    const p = DB.getProfile();
    const photos = DB.getPhotos();
    const checkins = DB.allCheckins().filter(c => c.body_weight != null);
    const points = checkins.map(c => ({ v: c.body_weight, d: c.date }));
    const tab = Screens._evoTab;
    return `<div class="screen">
      ${subHeader('Evolução', '📈')}
      <div class="row gap10 mb16">
        <button class="btn sm grow" onclick="Flows.addWeight()">⚖️ Registrar peso</button>
        <button class="btn sm grow orange" onclick="Flows.registerShape()">📸 Registrar shape</button>
      </div>
      <button class="btn secondary sm mb16" onclick="App.openTab('myEvolution')">🔒 Abrir minha evolução privada</button>
      <div class="seg mb16">
        ${['fotos', 'peso', 'comparar'].map(t => `<button class="${tab === t ? 'on' : ''}" onclick="Screens._evoTab='${t}';App.refresh()">${t === 'fotos' ? 'Fotos' : t === 'peso' ? 'Peso' : 'Comparar'}</button>`).join('')}
      </div>
      ${tab === 'peso' ? `
        <div class="card mb16">
          <div class="row between mb8"><b>Evolução do peso</b>${points.length ? `<span class="pill green">${UI.decBR(points[points.length - 1].v)} kg</span>` : ''}</div>
          ${UI.lineChart(points)}
        </div>` : ''}
      ${tab === 'fotos' ? (photos.length ? `
        <div class="carousel mb16">
          ${photos.map(ph => `<div class="slide card tight"><img src="${ph.photo_url}" alt=""><div class="small bold mt8">${fmtDate(ph.date)}</div>${ph.weight ? `<span class="pill green">${UI.decBR(ph.weight)} kg</span>` : ''}${ph.note ? `<div class="tiny muted mt8">${esc(ph.note)}</div>` : ''}</div>`).join('')}
        </div>` : `<div class="empty-state"><div class="e">📸</div>Nenhuma foto ainda.<br>Registre sua primeira foto de evolução!</div>`) : ''}
      ${tab === 'comparar' ? compareView(photos) : ''}
    </div>`;
  };

  function compareView(photos) {
    if (photos.length < 2) return `<div class="empty-state"><div class="e">🔀</div>Você precisa de pelo menos<br>2 fotos para comparar.</div>`;
    const first = photos[0], last = photos[photos.length - 1];
    const days = Math.round((new Date(last.date) - new Date(first.date)) / 86400000);
    const dw = (first.weight && last.weight) ? +(last.weight - first.weight).toFixed(1) : null;
    return `<div class="card">
      <div class="row gap10">
        <div class="grow center"><img src="${first.photo_url}" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:14px"><div class="small bold mt8">Antes</div><div class="tiny muted">${fmtDate(first.date)}</div>${first.weight ? `<div class="pill green mt8">${UI.decBR(first.weight)} kg</div>` : ''}</div>
        <div class="grow center"><img src="${last.photo_url}" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:14px"><div class="small bold mt8">Agora</div><div class="tiny muted">${fmtDate(last.date)}</div>${last.weight ? `<div class="pill green mt8">${UI.decBR(last.weight)} kg</div>` : ''}</div>
      </div>
      <div class="divider"></div>
      <div class="stats-row">
        <div class="stat"><div class="big">${days}</div><div class="lbl">dias</div></div>
        <div class="stat"><div class="big">${photos.length}</div><div class="lbl">fotos</div></div>
        <div class="stat"><div class="big">${dw != null ? (dw > 0 ? '+' : '') + dw : '–'}</div><div class="lbl">kg</div></div>
      </div>
    </div>`;
  }

  /* ============================ PROFILE ============================ */
  Screens.profile = () => {
    const p = DB.getProfile();
    const lp = GAME.levelProgress(p.xp);
    const goalLabel = { ganhar: 'Ganhar massa', perder: 'Perder gordura', manter: 'Manter peso', saude: 'Melhorar saúde', performance: 'Performance' }[p.goal] || '—';
    return `<div class="screen">
      ${topbar(p, 'Perfil')}
      <div class="card center mb16">
        <div class="avatar lg avatar-edit tap" style="margin:0 auto 10px" onclick="Flows.changeAvatar()">${p.avatar_url ? `<img src="${p.avatar_url}">` : '🏆'}<span class="avatar-cam">📷</span></div>
        <h2 class="h2">${esc(p.name)}</h2>
        ${p.handle ? `<button class="pill mt8" onclick="Flows.copyHandle('${esc(p.handle)}')">${esc(p.handle)} ⧉</button>` : ''}
        <p class="muted small">${esc(p.email)}</p>
        <div class="row gap8 mb8 mt12" style="justify-content:center">
          <span class="pill violet">⚡ Nível ${p.level}</span>
          <span class="pill orange">🔥 ${p.streak_days} dias</span>
          <span class="pill gold">${UI.COIN} ${p.coins}</span>
        </div>
        <div class="bar violet thin mt8"><span style="width:${lp.pct}%"></span></div>
        <div class="tiny dim mt8">${UI.numBR(p.xp)} XP · faltam ${UI.numBR(lp.toNext)} para o nível ${lp.lvl + 1}</div>
      </div>

      <div class="stats-row mb8">
        <div class="stat"><div class="big">${DB.countWorkouts()}</div><div class="lbl">treinos</div></div>
        <div class="stat"><div class="big">${DB.countMeals()}</div><div class="lbl">refeições</div></div>
        <div class="stat"><div class="big">${DB.countPhotos()}</div><div class="lbl">fotos</div></div>
      </div>
      <div class="stats-row mb16">
        <div class="stat"><div class="big">${p.current_weight != null ? UI.decBR(p.current_weight) : '–'}</div><div class="lbl">peso kg</div></div>
        <div class="stat"><div class="big">${p.target_weight != null ? UI.decBR(p.target_weight) : '–'}</div><div class="lbl">meta kg</div></div>
        <div class="stat"><div class="big">${p.best_streak}</div><div class="lbl">recorde</div></div>
      </div>

      <div class="card flat mb12"><div class="row between"><span class="muted">Objetivo</span><b>${goalLabel}</b></div></div>
      ${profileWeightSummary()}

      <div class="section-title">Social</div>
      <div class="col gap8">
        ${cfgRow('🤝', 'Amigos', "App.openTab('friends')")}
        ${cfgRow('👥', 'Grupos', "App.openTab('groups')")}
        ${cfgRow('🌐', 'Ver meu perfil público', "App.openProfile(DB.getProfile().user_id)")}
        ${cfgRow('🔒', 'Privacidade', "Flows.editPrivacy()")}
      </div>

      <div class="section-title">Configurações</div>
      <div class="col gap8">
        ${cfgRow('✏️', 'Editar perfil', "Flows.editProfile()")}
        ${cfgRow('📈', 'Minha evolução corporal', "App.openTab('myEvolution')")}
        ${cfgRow('🎯', 'Configurar metas', "Flows.editGoals()")}
        ${cfgRow('📋', 'Plano nutricional', "App.openTab('plan')")}
        ${cfgRow('🏆', 'Conquistas', "App.openTab('achievements')")}
        ${cfgRow(App.theme() === 'dark' ? '☀️' : '🌙', 'Modo ' + (App.theme() === 'dark' ? 'claro' : 'escuro'), "App.toggleTheme()")}
        ${cfgRow('🔔', 'Notificações', "App.openTab('notifsettings')")}
        ${(p.is_admin || localStorage.getItem('strivon:dev_admin') === '1') ? cfgRow('🛠️', 'Painel admin', "App.openTab('admin')") : ''}
        ${cfgRow('🚪', 'Sair', "App.logout()")}
      </div>
      <div class="section-title">Conta</div>
      <div class="col gap8">
        <button class="lrow tap" onclick="App.confirmDeleteAccount()" style="border-color:rgba(255,77,97,.35);background:rgba(255,77,97,.08)">
          <div class="thumb" style="width:42px;height:42px;font-size:20px;background:rgba(255,77,97,.14);color:var(--red)">🗑️</div>
          <b class="grow" style="text-align:left;color:var(--red)">Excluir conta</b>
          <span style="color:var(--red);font-size:20px">›</span>
        </button>
      </div>
      <div class="center dim tiny mt20">FitLevup · Suba de nível no seu corpo</div>
    </div>`;
  };

  /* ============================ RANKING ============================ */
  Screens._rankTab = 'global';
  Screens.ranking = () => {
    const p = DB.getProfile();
    const me = { name: p.name, avatar: p.avatar_url ? 'me' : '🏅', level: p.level, xp: p.xp, streak: p.streak_days, workouts: DB.countWorkouts(), me: true, avatar_url: p.avatar_url };
    let list = [...DB.MOCK_RANKING, me];
    const tab = Screens._rankTab;
    if (tab === 'friends') list = list.filter(x => x.me || ['João', 'Marina', 'Lucas'].includes(x.name));
    list.sort((a, b) => b.xp - a.xp);
    return `<div class="screen">
      ${topbar(p, 'Ranking')}
      <div class="seg mb16">
        ${[['global', 'Global'], ['friends', 'Amigos'], ['week', 'Semana']].map(([v, l]) => `<button class="${tab === v ? 'on' : ''}" onclick="Screens._rankTab='${v}';App.refresh()">${l}</button>`).join('')}
      </div>
      ${list.map((u, i) => `
        <div class="rank-row ${u.me ? 'me' : ''} ${i < 3 ? 'top' + (i + 1) : ''}">
          <div class="rank-pos">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</div>
          <div class="avatar">${u.avatar_url ? `<img src="${u.avatar_url}">` : (u.avatar === 'me' ? '🏅' : u.avatar)}</div>
          <div class="grow"><b>${esc(u.name)}${u.me ? ' (você)' : ''}</b><div class="small muted">Nível ${u.level} · 🔥 ${u.streak}d</div></div>
          <div class="center"><b style="color:var(--violet)">${u.xp.toLocaleString('pt-BR')}</b><div class="tiny dim">XP</div></div>
        </div>`).join('')}
    </div>`;
  };

  /* ============================ MISSIONS ============================ */
  Screens.missions = () => {
    const p = DB.getProfile();
    const all = GAME.evalMissions();
    const groups = [['daily', 'Diárias', '☀️'], ['weekly', 'Semanais', '📅'], ['special', 'Especiais', '⭐']];
    return `<div class="screen">
      ${subHeader('Missões', '🎯')}
      ${groups.map(([per, lbl, ic]) => {
      const ms = all.filter(m => m.period === per);
      return `<div class="section-title">${ic} ${lbl}</div>${ms.map(m => missionRow(m, false)).join('')}`;
    }).join('')}
    </div>`;
  };

  /* ============================ ACHIEVEMENTS ============================ */
  Screens.achievements = () => {
    const p = DB.getProfile();
    const un = DB.unlockedAchievements();
    const list = DB.ACHIEVEMENTS;
    const count = un.length;
    return `<div class="screen">
      ${subHeader('Conquistas', '🏆')}
      <div class="card flat center mb16"><b>${count} de ${list.length}</b> conquistas desbloqueadas
        ${UI.progressBar(count, list.length, 'violet')}</div>
      <div class="ach-grid">
        ${list.map(a => {
      const u = un.includes(a.id);
      return `<div class="ach ${u ? 'un' : ''} tap" onclick="Flows.achInfo('${a.id}',${u})"><div class="ai">${a.icon}</div><div class="an">${esc(a.title)}</div>${u ? '<div class="tiny" style="color:var(--green-d);font-weight:900;margin-top:4px">✓</div>' : '<div class="tiny dim mt8">🔒</div>'}</div>`;
    }).join('')}
      </div>
    </div>`;
  };

  /* ============================ AI NUTRITIONIST ============================ */
  Screens.ai = () => {
    const p = DB.getProfile();
    const insights = GAME.aiInsights();
    const tones = { good: 'var(--green-soft)', warn: 'var(--orange-soft)', info: 'var(--card-2)', tip: 'var(--violet-soft)' };
    return `<div class="screen">
      ${subHeader('IA Nutricionista', '🤖')}
      <div class="ai-card mb16">
        <span class="badge">🤖 Análise de hoje</span>
        <p style="font-weight:800;font-size:15px;margin:10px 0 0">Analisei seus registros de hoje. Veja meus insights abaixo 👇</p>
      </div>
      ${insights.map(ins => `<div class="lrow mb12" style="background:${tones[ins.tone] || 'var(--card-2)'}"><div class="thumb" style="background:rgba(255,255,255,.5)">${ins.icon}</div><div class="grow bold small">${esc(ins.text)}</div></div>`).join('')}
      <div class="card mt8">
        <div class="h3 mb8">📋 Laudo nutricional</div>
        <p class="muted small mb12">Anexe o plano do seu nutricionista. A IA vai extrair refeições, horários e metas. (Demonstração com dados de exemplo.)</p>
        <button class="btn secondary" onclick="Flows.uploadPlan()">Anexar / simular laudo</button>
      </div>
      <div class="tiny dim center mt16">IA em modo demonstração · estrutura pronta para integrar OpenAI.</div>
    </div>`;
  };

  /* ============================ PLAN ============================ */
  Screens.plan = () => {
    const p = DB.getProfile();
    const plan = DB.getPlan();
    const goals = GAME.calcGoals(p);
    return `<div class="screen">
      ${subHeader('Meu Plano', '📋')}
      <div class="card mb16">
        <div class="h3 mb12">Metas diárias</div>
        <div class="macros">
          <div class="macro kcal"><div class="v">${goals.kcal}</div><div class="k">kcal</div></div>
          <div class="macro p"><div class="v">${goals.protein}</div><div class="k">prot</div></div>
          <div class="macro c"><div class="v">${goals.carbs}</div><div class="k">carb</div></div>
          <div class="macro f"><div class="v">${goals.fat}</div><div class="k">gord</div></div>
        </div>
      </div>
      <div class="row gap10 mb16">
        <button class="btn sm grow" onclick="Flows.editPlanGoals()">✏️ Editar metas</button>
        <button class="btn sm grow secondary" onclick="Flows.uploadPlan()">${plan ? '🔄 Substituir' : '📎 Anexar plano'}</button>
      </div>
      ${plan && plan.meals ? `
        <div class="section-title">Refeições sugeridas</div>
        ${plan.meals.map(m => `<div class="lrow mb12"><div class="thumb">${m.emoji || '🍽️'}</div><div class="grow"><b>${esc(m.name)}</b><div class="small muted">${esc(m.time)} · ${esc(m.foods)}</div></div></div>`).join('')}
        <button class="btn ghost mt8" style="color:var(--red)" onclick="Flows.deletePlan()">Excluir plano</button>
      ` : `<div class="empty-state"><div class="e">📋</div>Nenhum plano anexado ainda.<br>Anexe seu laudo (PDF, imagem ou texto) ou edite as metas manualmente.</div>`}
    </div>`;
  };

  /* ============================ CALENDAR ============================ */
  Screens._calMonth = null;
  Screens.calendar = () => {
    const p = DB.getProfile();
    const now = Screens._calMonth ? new Date(Screens._calMonth) : new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const monthName = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    let cells = '';
    for (let i = 0; i < first; i++) cells += `<div class="cal-cell empty"></div>`;
    for (let d = 1; d <= days; d++) {
      const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const c = DB.getCheckin(ds);
      const meals = DB.getMeals(ds);
      const ess = GAME.essentialActions(ds);
      let cls = '';
      if (ess >= 3 || (c && c.went_to_gym && meals.length >= 3)) cls = 'full';
      else if (ess >= 1) cls = 'partial';
      const isToday = ds === DB.today();
      let dots = '';
      if (c) {
        if (c.went_to_gym) dots += `<i style="background:var(--violet)"></i>`;
        if (c.uploaded_progress_photo) dots += `<i style="background:var(--blue)"></i>`;
        if (meals.length) dots += `<i style="background:var(--green)"></i>`;
        if (c.body_weight != null) dots += `<i style="background:var(--violet)"></i>`;
      }
      cells += `<div class="cal-cell ${cls} ${isToday ? 'today' : ''} tap" onclick="Flows.dayDetail('${ds}')">${d}<div class="dots">${dots}</div></div>`;
    }
    return `<div class="screen">
      ${subHeader('Calendário', '🗓️')}
      <div class="card">
        <div class="row between mb12">
          <button class="icon-btn" onclick="Screens.calNav(-1)">‹</button>
          <b style="text-transform:capitalize">${monthName}</b>
          <button class="icon-btn" onclick="Screens.calNav(1)">›</button>
        </div>
        <div class="cal-head">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
      </div>
      <div class="card flat mt16">
        <div class="small bold mb8">Legenda</div>
        <div class="row gap12 wrap small">
          <span class="row gap6"><i style="width:12px;height:12px;border-radius:4px;background:var(--green-soft);display:block"></i>Completo</span>
          <span class="row gap6"><i style="width:12px;height:12px;border-radius:4px;background:var(--gold-soft);display:block"></i>Parcial</span>
          <span class="row gap6"><i style="width:8px;height:8px;border-radius:50%;background:var(--violet);display:block"></i>Treino</span>
          <span class="row gap6"><i style="width:8px;height:8px;border-radius:50%;background:var(--blue);display:block"></i>Foto</span>
          <span class="row gap6"><i style="width:8px;height:8px;border-radius:50%;background:var(--green);display:block"></i>Dieta</span>
          <span class="row gap6"><i style="width:8px;height:8px;border-radius:50%;background:var(--violet);display:block"></i>Peso</span>
        </div>
      </div>
    </div>`;
  };
  Screens.calNav = function (dir) {
    const base = Screens._calMonth ? new Date(Screens._calMonth) : new Date();
    base.setMonth(base.getMonth() + dir);
    Screens._calMonth = base.toISOString();
    App.refresh();
  };

  /* ======================================================================
     SHARED COMPONENTS
     ====================================================================== */
  function hudBar(p) {
    return `<div class="hud">
      <span class="hud-item tap" style="color:var(--orange-d)" onclick="UI.statInfo('streak')">🔥 ${p.streak_days}</span>
      <span class="hud-item tap" style="color:var(--violet)" onclick="UI.statInfo('xp')">⚡ ${UI.numBR(p.xp)}</span>
      <span class="hud-item tap" style="color:#b8860b" onclick="UI.statInfo('coins')">${UI.COIN} ${p.coins}</span>
    </div>`;
  }
  function topbar(p, title) {
    const first = (p.name || '').split(' ')[0] || '';
    const cap = first ? first.charAt(0).toUpperCase() + first.slice(1) : 'Atleta';
    const greet = title ? esc(title) : `${esc(cap)} <span class="wave">👋</span>`;
    return `<div class="topbar">
      <div class="row gap10" style="min-width:0">
        <div class="avatar tap" onclick="App.openTab('profile')">${p.avatar_url ? `<img src="${p.avatar_url}">` : (p.name || 'S')[0].toUpperCase()}</div>
        <div class="greet greet-1">${greet}</div>
      </div>
      ${hudBar(p)}
    </div>`;
  }
  function subHeader(title, ic) {
    return `<div class="topbar"><div class="row gap10"><button class="icon-btn" onclick="App.back()">←</button><div class="greet">${ic} ${title}</div></div></div>`;
  }
  function macroRow(label, val, goal, unit, cls, mk) {
    const over = val > goal;
    return `<div class="mb12">
      <div class="row between small mb8"><span class="bold">${label}</span><span class="${over ? '' : 'muted'}" style="${over ? 'color:var(--red);font-weight:800' : ''}">${Math.round(val)} / ${goal} ${unit}</span></div>
      ${UI.progressBar(val, goal, cls)}
    </div>`;
  }
  function mealCard(m) {
    const type = (window.MEAL_TYPES.find(t => t.id === m.meal_type) || { label: m.meal_type, emoji: '🍽️' });
    const items = DB.getMealItems(m.id);
    return `<div class="card mb12">
      <div class="row gap12 mb8">
        <div class="thumb" style="width:54px;height:54px;border-radius:14px;display:grid;place-items:center;font-size:26px;background:var(--card-2);overflow:hidden">${m.photo_url ? `<img src="${m.photo_url}" style="width:100%;height:100%;object-fit:cover">` : type.emoji}</div>
        <div class="grow"><b>${esc(type.label)}</b><div class="small muted">${items.length} ${items.length === 1 ? 'item' : 'itens'} · ${m.total_kcal} kcal</div></div>
        <button class="icon-btn" onclick="Flows.confirmDeleteMeal('${m.id}')" style="width:36px;height:36px;font-size:16px">🗑️</button>
      </div>
      <div class="macros">
        <div class="macro kcal"><div class="v">${m.total_kcal}</div><div class="k">kcal</div></div>
        <div class="macro p"><div class="v">${Math.round(m.total_protein)}</div><div class="k">prot</div></div>
        <div class="macro c"><div class="v">${Math.round(m.total_carbs)}</div><div class="k">carb</div></div>
        <div class="macro f"><div class="v">${Math.round(m.total_fat)}</div><div class="k">gord</div></div>
      </div>
      ${items.length ? `<div class="divider"></div>${items.map(it => `<div class="row between small"><span>${esc(it.food_name)}</span><span class="muted">${it.weight_grams}g · ${it.kcal} kcal</span></div>`).join('')}` : ''}
    </div>`;
  }
  function workoutCard(w) {
    return `<div class="lrow mb12">
      <div class="thumb">${w.photo_url ? `<img src="${w.photo_url}">` : '🏋️'}</div>
      <div class="grow"><b>${esc(w.workout_name)}</b><div class="small muted">${fmtDate(w.date)} · ${w.duration_minutes} min</div>${w.notes ? `<div class="tiny dim">${esc(w.notes)}</div>` : ''}</div>
      <span class="pill green">✓</span>
    </div>`;
  }
  function missionRow(m, compact) {
    const pct = Math.round((m.progress / m.target) * 100);
    return `<div class="card tight mb8">
      <div class="row between mb8"><b class="small">${esc(m.title)}</b>${m.claimed ? '<span class="pill green">✓ Resgatado</span>' : m.completed ? `<button class="btn sm" style="width:auto;box-shadow:0 3px 0 var(--green-d)" onclick="Flows.claim('${m.id}')">Resgatar</button>` : `<span class="pill violet">⚡${m.xp}</span>`}</div>
      <div class="row gap8"><div class="grow">${UI.progressBar(m.progress, m.target, 'violet')}</div><span class="tiny dim">${m.progress}/${m.target}</span></div>
    </div>`;
  }
  function cfgRow(ic, label, onclick) {
    return `<button class="lrow tap" onclick="${onclick}"><div class="thumb" style="width:42px;height:42px;font-size:20px">${ic}</div><b class="grow" style="text-align:left">${label}</b><span style="color:var(--ink-3);font-size:20px">›</span></button>`;
  }
  function fmtDate(ds) {
    const [y, m, d] = ds.split('-');
    if (ds === DB.today()) return 'Hoje';
    return `${d}/${m}`;
  }

  // helper p/ próxima refeição sugerida
  const WML = {
    nextMeal(meals) {
      const done = meals.map(m => m.meal_type);
      const order = window.MEAL_TYPES;
      const h = new Date().getHours();
      const next = order.find(t => !done.includes(t.id)) || order[0];
      return next;
    }
  };

  window.Screens = Screens;
  window.Flows = Flows;
  window.fmtDate = fmtDate;
  // helpers compartilhados com o módulo social (js/social.js)
  window.SC = { topbar, subHeader, fmtDate };
})();

