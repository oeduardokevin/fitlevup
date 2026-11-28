/* ============================================================
   Strivon — App: router, navegação, bootstrap e fluxos
   ============================================================ */
(function () {
  const App = {};
  const Flows = window.Flows;

  // abas da barra inferior (somente emoji) — V1.5: Feed entra; Evolução/Ranking viram cards
  const TABS = [
    { id: 'home', label: 'Início', ic: '🏠', screen: 'home' },
    { id: 'diet', label: 'Dieta', ic: '🥗', screen: 'diet' },
    { id: 'gym', label: 'Academia', ic: '🏋️', screen: 'gym' },
    { id: 'feed', label: 'Feed', ic: '📣', screen: 'feed' },
    { id: 'profile', label: 'Perfil', ic: '👤', screen: 'profile' }
  ];
  // telas internas (sem barra), acessíveis via openTab
  const SUB = ['evolution', 'ranking', 'missions', 'achievements', 'ai', 'plan', 'calendar', 'friends', 'groups', 'group', 'publicProfile', 'notifsettings', 'admin', 'shop', 'inventory', 'rewardHistory', 'workoutSession', 'workoutProgress', 'workoutReport', 'planEditor', 'myEvolution'];

  let route = 'splash';     // splash|login|signup|onboarding|app
  let tab = 'home';         // aba/tela atual quando route==app
  let navStack = [];
  const INVITE_KEY = 'strivon:pending_invite';

  /* ---------- Theme ---------- */
  const AUTH_ROUTES = ['splash', 'login', 'signup', 'resume'];
  App.theme = () => document.documentElement.getAttribute('data-theme') || 'light';
  // cor da barra do celular (status bar / atalho PWA) — segue a tela atual
  App.syncBarColor = () => {
    const m = document.querySelector('meta[name=theme-color]');
    if (!m) return;
    const color = AUTH_ROUTES.includes(route) ? '#16c268'         // topo do gradiente da marca
      : (App.theme() === 'dark' ? '#0e1411' : '#14c265');
    m.setAttribute('content', color);
  };
  App.applyTheme = (t) => {
    document.documentElement.setAttribute('data-theme', t);
    App.syncBarColor();
  };
  App.toggleTheme = async () => {
    const t = App.theme() === 'dark' ? 'light' : 'dark';
    App.applyTheme(t);
    localStorage.setItem('strivon:theme', t);
    if (DB.getProfile()) await DB.updateProfile({ theme: t });
    App.refresh();
  };

  /* ---------- Navigation ---------- */
  App.go = (r, t) => { if (window.UI) UI.cleanupModals(); route = r; if (t) tab = t; navStack = []; App.render(); window.scrollTo(0, 0); };
  App.openTab = (t) => {
    if (SUB.includes(t) || TABS.find(x => x.id === t)) { if (window.UI) UI.cleanupModals(); navStack.push(tab); tab = t; App.render(); document.querySelector('.screen')?.scrollTo(0, 0); }
  };
  App.back = () => { if (window.UI) UI.cleanupModals(); tab = navStack.pop() || 'home'; App.render(); };
  App.refresh = () => { if (route === 'app') App.render(); };
  App.renderRaw = (html) => { UI.app().innerHTML = html; bindForms(); };

  App.logout = () => {
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:50px">👋</div><h3 class="h3 mt8">Sair da conta?</h3><div class="row gap10 mt20"><button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button><button class="btn grow" style="background:var(--red);box-shadow:0 5px 0 #d63a4a" onclick="DB.signOut();UI.closeModal();App.go('splash')">Sair</button></div></div>`);
  };
  App.confirmDeleteAccount = () => {
    UI.modal(`<div class="center">
      <div class="big-emoji" style="font-size:50px">⚠️</div>
      <h3 class="h3 mt8">Excluir sua conta?</h3>
      <p class="muted small mt8">Sua conta será excluída permanentemente, junto com seus dados de cadastro e progresso. Para ter acesso novamente, você precisará criar outra conta.</p>
      <div class="row gap10 mt20">
        <button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button>
        <button class="btn grow" style="background:var(--red);box-shadow:0 5px 0 #d63a4a" onclick="App.deleteAccount()">Confirmar exclusão</button>
      </div>
    </div>`);
  };
  App.deleteAccount = async () => {
    const btn = document.querySelector('.modal .btn[onclick="App.deleteAccount()"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Excluindo...'; }
    try {
      await DB.deleteAccount();
      UI.closeModal();
      UI.toast('Conta excluída permanentemente.');
      App.go('splash');
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'Confirmar exclusão'; }
      UI.toast(e.message || 'Não consegui excluir sua conta agora.');
    }
  };
  App.forgotPassword = () => {
    UI.sheet(`
      <h3 class="h3 mb8">Recuperar senha</h3>
      <p class="muted small mb16">Informe seu email para receber o link de recuperação.</p>
      <div class="field"><label>Email</label><input class="input" id="reset-email" type="email" autocomplete="email" placeholder="voce@email.com" autofocus></div>
      <button class="btn" onclick="App.sendResetPassword()">Enviar link</button>
    `);
  };
  App.sendResetPassword = async () => {
    const email = (document.getElementById('reset-email')?.value || '').trim();
    try {
      await DB.resetPassword(email);
      UI.closeModal();
      UI.toast('Enviamos o link de recuperação.');
    } catch (err) {
      UI.toast(err.message);
    }
  };

  /* ---------- Render ---------- */
  App.render = function () {
    App.syncBarColor();
    if (route !== 'app') {
      UI.app().innerHTML = Screens[route] ? Screens[route]() : Screens.splash();
      bindForms();
      return;
    }
    const screenFn = Screens[tab] || Screens.home;
    const isSub = SUB.includes(tab);
    UI.app().innerHTML = screenFn() + (isSub ? '' : bottomNav());
    bindForms();
    if (!isSub) requestAnimationFrame(App.positionNavGlass);
  };

  function bottomNav() {
    return `<nav class="bottom-nav">
      <div class="nav-glass"><div class="blob"></div></div>
      ${TABS.map(t =>
      `<button class="nav-item ${tab === t.id ? 'active' : ''}" onclick="App.openTabReset('${t.id}')" aria-label="${t.label}"><span class="ic">${t.ic}</span></button>`
    ).join('')}</nav>`;
  }
  // Posiciona o droplet liquid-glass na aba ativa, animando a partir da anterior
  App.positionNavGlass = function () {
    const nav = document.querySelector('.bottom-nav');
    if (!nav) return;
    const glass = nav.querySelector('.nav-glass');
    const items = [...nav.querySelectorAll('.nav-item')];
    const activeIdx = items.findIndex(i => i.classList.contains('active'));
    if (!glass || activeIdx < 0) return;
    const target = items[activeIdx];
    const prevIdx = (App._navIndex == null) ? activeIdx : Math.min(App._navIndex, items.length - 1);
    const from = items[prevIdx] || target;
    // posição inicial (sem transição) = aba anterior
    glass.style.transition = 'none';
    glass.style.width = from.offsetWidth + 'px';
    glass.style.transform = `translateX(${from.offsetLeft}px)`;
    glass.getBoundingClientRect(); // força reflow
    // anima para a aba ativa
    glass.style.transition = '';
    glass.style.width = target.offsetWidth + 'px';
    glass.style.transform = `translateX(${target.offsetLeft}px)`;
    if (prevIdx !== activeIdx) {
      glass.classList.remove('go');
      void glass.offsetWidth;
      glass.classList.add('go');
    }
    App._navIndex = activeIdx;
  };
  App.openTabReset = (t) => { navStack = []; tab = t; App.render(); document.querySelector('.screen')?.scrollTo(0, 0); };
  App.captureInvite = function () {
    const params = new URLSearchParams(location.search || '');
    // novo formato curto: ?i=f&u=...  /  ?i=g&g=...   (compatível com o antigo ?invite=friend|group)
    const raw = params.get('i') || params.get('invite') || '';
    const type = (raw === 'f' || raw === 'friend') ? 'friend' : (raw === 'g' || raw === 'group') ? 'group' : null;
    if (!type) return null;
    const invite = type === 'friend'
      ? { type, user_id: params.get('u') || '' }
      : { type, group_id: params.get('g') || '' };
    if ((invite.user_id || invite.group_id)) localStorage.setItem(INVITE_KEY, JSON.stringify(invite));
    if (history.replaceState) history.replaceState({}, document.title, location.pathname + location.hash);
    return invite;
  };
  App.consumePendingInvite = function () {
    let invite = null;
    try { invite = JSON.parse(localStorage.getItem(INVITE_KEY) || 'null'); } catch (e) {}
    if (!invite || !DB.getProfile()) return;
    localStorage.removeItem(INVITE_KEY);
    setTimeout(() => { if (Flows.openInvite) Flows.openInvite(invite); }, 250);
  };

  /* ---------- Form binding ---------- */
  function bindForms() {
    const login = document.getElementById('login-form');
    if (login) login.onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(login);
      UI.showLoader('Entrando...');
      try { await DB.signIn({ email: f.get('email'), password: f.get('password') });
        afterAuth();
      } catch (err) { UI.toast(err.message); }
      finally { UI.hideLoader(); }
    };
    const signup = document.getElementById('signup-form');
    if (signup) signup.onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(signup);
      UI.showLoader('Criando sua conta...');
      try {
        await DB.signUp({ name: f.get('name'), phone: f.get('phone'), email: f.get('email'), password: f.get('password') });
        Flows.onbStep = 0; App.go('onboarding');
      } catch (err) { UI.toast(err.message); }
      finally { UI.hideLoader(); }
    };
  }
  function afterAuth() {
    const p = DB.getProfile();
    if (p && p.theme) App.applyTheme(p.theme);
    if (!p || !p.onboarded) {
      // retomar cadastro de onde parou, se houver progresso salvo
      const prog = (Flows.loadOnbProgress && Flows.loadOnbProgress());
      if (prog && prog.step > 0) App.go('resume');
      else { Flows.onbStep = 0; App.go('onboarding'); }
    } else { App.go('app', 'home'); App.consumePendingInvite(); }
  }

  /* ======================================================================
     FLOWS — sheets de registro
     ====================================================================== */
  function validateImageFile(file) {
    if (!file) return false;
    if (!/^image\/(jpeg|jpg|png|webp)$/.test(file.type || '')) { UI.toast('Use JPG, PNG ou WebP.'); return false; }
    if (file.size > 5 * 1024 * 1024) { UI.toast('Imagem com no máximo 5MB.'); return false; }
    return true;
  }
  // estado temporário do builder de refeição
  let mealDraft = { meal_type: 'almoco', photo_url: '', items: [] };

  Flows.addMeal = function () {
    mealDraft = { meal_type: 'almoco', photo_url: '', items: [] };
    renderMealSheet();
  };
  function renderMealSheet() {
    const totals = mealDraft.items.reduce((a, it) => ({ k: a.k + it.kcal, p: a.p + it.protein, c: a.c + it.carbs, f: a.f + it.fat }), { k: 0, p: 0, c: 0, f: 0 });
    UI.sheet(`
      <h3 class="h3 mb12">Registrar refeição</h3>
      <label class="small bold" style="color:var(--ink-2);margin-left:4px">Tipo</label>
      <div class="row gap8 wrap mt8 mb16">
        ${window.MEAL_TYPES.map(t => `<button class="chip ${mealDraft.meal_type === t.id ? 'active' : ''}" onclick="Flows.mealType('${t.id}')">${t.emoji} ${t.label}</button>`).join('')}
      </div>
      <label class="small bold" style="color:var(--ink-2);margin-left:4px">Foto do prato</label>
      <div class="mt8 mb16">
        ${mealDraft.photo_url ? `<div class="upload-card"><img class="photo-preview" src="${mealDraft.photo_url}"><div class="row gap8 mt8"><label class="btn secondary grow">Trocar<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.mealPhoto(this)"></label><button class="btn ghost grow" onclick="Flows.removeMealPhoto()">Remover</button></div></div>` : `<label class="upload-card photo-drop tap">📷 Toque para adicionar foto<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.mealPhoto(this)"></label>`}
      </div>
      <label class="small bold" style="color:var(--ink-2);margin-left:4px">Alimentos</label>
      <div class="mt8 mb12">
        ${mealDraft.items.length ? mealDraft.items.map((it, i) => `<div class="row between small mb8"><span>${UI.esc(it.food_name)} · ${it.weight_grams}g</span><span class="muted">${it.kcal} kcal <button onclick="Flows.removeItem(${i})" style="color:var(--red);font-weight:900;margin-left:6px">✕</button></span></div>`).join('') : '<div class="dim small">Nenhum item ainda.</div>'}
      </div>
      <button class="btn secondary mb16" onclick="Flows.pickFood()">+ Adicionar alimento</button>
      <div class="card flat mb16">
        <div class="macros">
          <div class="macro kcal"><div class="v">${Math.round(totals.k)}</div><div class="k">kcal</div></div>
          <div class="macro p"><div class="v">${Math.round(totals.p)}</div><div class="k">prot</div></div>
          <div class="macro c"><div class="v">${Math.round(totals.c)}</div><div class="k">carb</div></div>
          <div class="macro f"><div class="v">${Math.round(totals.f)}</div><div class="k">gord</div></div>
        </div>
      </div>
      <button class="btn" onclick="Flows.saveMeal()" ${mealDraft.items.length ? '' : 'disabled'}>Salvar refeição</button>
    `);
  }
  Flows.mealType = (t) => { mealDraft.meal_type = t; renderMealSheet(); };
  Flows.mealPhoto = async (input) => { if (validateImageFile(input.files[0])) { mealDraft.photo_url = await UI.readImage(input.files[0]); renderMealSheet(); } };
  Flows.removeMealPhoto = () => { mealDraft.photo_url = ''; renderMealSheet(); };
  Flows.removeItem = (i) => { mealDraft.items.splice(i, 1); renderMealSheet(); };
  Flows.pickFood = function () {
    UI.sheet(`
      <h3 class="h3 mb12">Escolher alimento</h3>
      <input class="input mb12" id="food-search" placeholder="🔍 Buscar alimento..." oninput="Flows.filterFood(this.value)">
      <div id="food-list" style="max-height:50vh;overflow-y:auto">${foodListHTML(window.FOOD_DB)}</div>
    `);
  };
  function foodListHTML(list) {
    return list.map(f => `<button class="lrow mb8 tap" style="width:100%" onclick='Flows.chooseFood(${JSON.stringify(f).replace(/'/g, "&#39;")})'><div class="thumb">${f.emoji}</div><div class="grow" style="text-align:left"><b class="small">${UI.esc(f.name)}</b><div class="tiny muted">${f.kcal} kcal · P${f.protein} C${f.carbs} G${f.fat} /100g</div></div><span style="color:var(--green-d);font-size:20px">+</span></button>`).join('');
  }
  Flows.filterFood = (q) => {
    q = q.toLowerCase();
    const list = window.FOOD_DB.filter(f => f.name.toLowerCase().includes(q));
    document.getElementById('food-list').innerHTML = foodListHTML(list);
  };
  Flows.chooseFood = function (f) {
    UI.sheet(`
      <h3 class="h3 mb8">${f.emoji} ${UI.esc(f.name)}</h3>
      <p class="muted small mb16">Informe o peso consumido (em gramas).</p>
      <div class="field"><label>Peso (g)</label><input class="input" id="food-weight" inputmode="numeric" value="100" autofocus></div>
      <div id="food-calc" class="card flat mb16"></div>
      <button class="btn" onclick="Flows.confirmFood(${JSON.stringify(f).replace(/'/g, "&#39;").replace(/"/g, '&quot;')})">Adicionar ao prato</button>
    `);
    const calc = () => {
      const g = parseFloat(document.getElementById('food-weight').value) || 0;
      const r = g / 100;
      document.getElementById('food-calc').innerHTML = `<div class="macros"><div class="macro kcal"><div class="v">${Math.round(f.kcal * r)}</div><div class="k">kcal</div></div><div class="macro p"><div class="v">${(f.protein * r).toFixed(1)}</div><div class="k">prot</div></div><div class="macro c"><div class="v">${(f.carbs * r).toFixed(1)}</div><div class="k">carb</div></div><div class="macro f"><div class="v">${(f.fat * r).toFixed(1)}</div><div class="k">gord</div></div></div>`;
    };
    setTimeout(() => { const el = document.getElementById('food-weight'); el.oninput = calc; calc(); }, 30);
  };
  Flows.confirmFood = function (f) {
    const g = parseFloat(document.getElementById('food-weight').value) || 0;
    if (g <= 0) return UI.toast('Informe o peso');
    const r = g / 100;
    mealDraft.items.push({
      food_name: f.name, weight_grams: g,
      kcal: Math.round(f.kcal * r), protein: +(f.protein * r).toFixed(1),
      carbs: +(f.carbs * r).toFixed(1), fat: +(f.fat * r).toFixed(1)
    });
    renderMealSheet();
  };
  Flows.saveMeal = async function () {
    if (!mealDraft.items.length) return;
    const type = window.MEAL_TYPES.find(t => t.id === mealDraft.meal_type);
    await DB.addMeal({ meal_type: mealDraft.meal_type, meal_name: type.label, photo_url: mealDraft.photo_url, items: mealDraft.items });
    UI.closeModal();
    await ECON.awardAction('meal');
    if (mealDraft.photo_url) await ECON.awardAction('meal_photo');
    if (mealDraft.items && mealDraft.items.length) await ECON.awardAction('meal_items');
    const meals = DB.getMeals();
    if (meals.length >= 3) await ECON.awardAction('all_meals');
    const goals = GAME.calcGoals(DB.getProfile());
    const c = DB.getCheckin();
    if (c.total_protein >= goals.protein) await ECON.awardAction('protein_goal');
    if (c.total_kcal >= goals.kcal) await ECON.awardAction('kcal_goal');
    await GAME.afterAction();
    App.refresh();
    Flows.sharePrompt('meal', 'Refeição registrada hoje 🍽️', mealDraft.photo_url || '');
  };

  /* ---- Workout ---- */
  let workoutDraft = { photo_url: '' };
  Flows.addWorkout = function () {
    workoutDraft = { photo_url: '' };
    UI.sheet(`
      <h3 class="h3 mb12">Registrar treino</h3>
      <div class="field"><label>Nome do treino</label><input class="input" id="w-name" placeholder="Treino de peito 💪"></div>
      <div class="field"><label>Duração (minutos)</label><input class="input" id="w-dur" inputmode="numeric" value="60"></div>
      <div class="field"><label>Observações / exercícios</label><textarea class="input" id="w-notes" placeholder="Supino, crucifixo, tríceps..."></textarea></div>
      <label class="small bold" style="color:var(--ink-2);margin-left:4px">Foto na academia (vale mais XP!)</label>
      <div class="mt8 mb16" id="w-photo-wrap"><label class="upload-card photo-drop tap">📷 Adicionar foto<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.workoutPhoto(this)"></label></div>
      <button class="btn orange" onclick="Flows.saveWorkout()">Concluir treino</button>
    `);
  };
  Flows.workoutPhoto = async (input) => {
    if (validateImageFile(input.files[0])) { workoutDraft.photo_url = await UI.readImage(input.files[0]); document.getElementById('w-photo-wrap').innerHTML = `<div class="upload-card"><img class="photo-preview" src="${workoutDraft.photo_url}"><div class="row gap8 mt8"><label class="btn secondary grow">Trocar<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.workoutPhoto(this)"></label><button class="btn ghost grow" onclick="Flows.removeWorkoutPhoto()">Remover</button></div></div>`; }
  };
  Flows.removeWorkoutPhoto = function () { workoutDraft.photo_url = ''; const el = document.getElementById('w-photo-wrap'); if (el) el.innerHTML = `<label class="upload-card photo-drop tap">📷 Adicionar foto<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.workoutPhoto(this)"></label>`; };
  Flows.saveWorkout = async function () {
    const name = document.getElementById('w-name').value.trim() || 'Treino';
    const dur = parseInt(document.getElementById('w-dur').value) || 0;
    const notes = document.getElementById('w-notes').value.trim();
    await DB.addWorkout({ workout_name: name, duration_minutes: dur, notes, photo_url: workoutDraft.photo_url });
    UI.closeModal();
    await ECON.awardAction('workout');
    if (workoutDraft.photo_url) await ECON.awardAction('workout_photo');
    await GAME.afterAction();
    App.refresh();
    const wphoto = workoutDraft.photo_url;
    Flows.sharePrompt('workout', 'Treino concluído hoje 💪', wphoto);
  };

  /* ---- Photo ---- */
  let photoDraft = { photo_url: '' };
  Flows.addPhoto = function () {
    photoDraft = { photo_url: '' };
    const p = DB.getProfile();
    UI.sheet(`
      <h3 class="h3 mb12">Foto de evolução</h3>
      <div class="mb16" id="p-photo-wrap"><label class="upload-card photo-drop tap">📸 Toque para adicionar foto<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.evoPhoto(this)"></label></div>
      <div class="field"><label>Peso do dia (kg) — opcional</label><input class="input" id="p-weight" inputmode="decimal" value="${p.current_weight || ''}"></div>
      <div class="field"><label>Nota — opcional</label><input class="input" id="p-note" placeholder="Me sentindo forte! 💪"></div>
      <button class="btn" onclick="Flows.savePhoto()">Salvar foto</button>
    `);
  };
  Flows.evoPhoto = async (input) => {
    if (validateImageFile(input.files[0])) { photoDraft.photo_url = await UI.readImage(input.files[0]); document.getElementById('p-photo-wrap').innerHTML = `<div class="upload-card"><img class="photo-preview" src="${photoDraft.photo_url}"><div class="row gap8 mt8"><label class="btn secondary grow">Trocar<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.evoPhoto(this)"></label><button class="btn ghost grow" onclick="Flows.removeEvoPhoto()">Remover</button></div></div>`; }
  };
  Flows.removeEvoPhoto = function () { photoDraft.photo_url = ''; const el = document.getElementById('p-photo-wrap'); if (el) el.innerHTML = `<label class="upload-card photo-drop tap">📸 Toque para adicionar foto<input type="file" accept="image/*" capture="environment" hidden onchange="Flows.evoPhoto(this)"></label>`; };
  Flows.savePhoto = async function () {
    if (!photoDraft.photo_url) return UI.toast('Adicione uma foto');
    const weight = parseFloat(document.getElementById('p-weight').value) || null;
    const note = document.getElementById('p-note').value.trim();
    await DB.addPhoto({ photo_url: photoDraft.photo_url, weight, note });
    if (weight) await DB.updateProfile({ current_weight: weight });
    UI.closeModal();
    await ECON.awardAction('progress_photo');
    if (weight) await ECON.awardAction('weigh');
    await GAME.afterAction();
    App.refresh();
    const photo = photoDraft.photo_url;
    Flows.sharePrompt('progress', 'Nova foto de evolução registrada 📸', photo);
  };

  /* ---- Weight ---- */
  function parseWeightInput(v) { return Number(String(v || '').replace(',', '.')); }
  function fmtWeightDiff(diff) { if (diff == null) return '—'; return (diff > 0 ? '+' : '') + UI.decBR(diff) + ' kg'; }
  function weightDeltaClass(diff) { return diff == null || Math.abs(diff) < 0.05 ? '' : (diff < 0 ? 'green' : 'orange'); }
  Flows.addWeight = function (date) {
    date = date || DB.today();
    const p = DB.getProfile();
    const row = DB.getWeightByDate ? DB.getWeightByDate(date) : null;
    UI.sheet(`
      <h3 class="h3 mb4">Registre seu peso de hoje</h3>
      <p class="muted small mb16">Acompanhe pequenas mudanças todos os dias.</p>
      <div class="field"><label>Peso atual (kg)</label><input class="input" id="weight-in" inputmode="decimal" value="${row ? UI.decBR(row.weight) : (p.current_weight || '')}" autofocus></div>
      <div class="field"><label>Data</label><input class="input" id="weight-date" type="date" value="${date}"></div>
      <div class="field"><label>Observação — opcional</label><input class="input" id="weight-note" value="${UI.esc(row && row.note || '')}" placeholder="Ex: pesei ao acordar"></div>
      <div class="row gap10 mt12">
        <button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button>
        <button class="btn grow" onclick="Flows.saveWeight()">Salvar peso</button>
      </div>
    `);
  };
  Flows.saveWeight = async function () {
    const date = (document.getElementById('weight-date') || {}).value || DB.today();
    const w = parseWeightInput((document.getElementById('weight-in') || {}).value);
    const note = ((document.getElementById('weight-note') || {}).value || '').trim();
    if (!Number.isFinite(w) || w < 25 || w > 350) return UI.toast('Informe um peso entre 25 e 350 kg.');
    const res = await DB.saveDailyWeight({ date, weight: w, note, source: 'diet_tab' });
    UI.closeModal();
    let xp = false;
    if (window.ECON) {
      if (ECON.awardActionOnce) xp = await ECON.awardActionOnce('weigh', 'weigh:' + date, 'Pesagem diária');
      else if ((!ECON.canEarnReward || ECON.canEarnReward('weigh')) && ECON.awardXP) xp = await ECON.awardXP(20, 'Pesagem diária', 'weigh');
      if (xp && ECON.awardCoins) await ECON.awardCoins(2, 'Pesagem diária', { type: 'weight' });
    }
    await GAME.afterAction();
    App.refresh();
    UI.toast(res && res.created ? 'Seu primeiro registro foi salvo.' : 'Peso atualizado com sucesso.');
    if (xp) UI.toast('Você ganhou +20 XP por registrar seu peso hoje.', 'xp');
  };
  Flows.weightHistory = function (range) {
    range = range || Screens._weightRange || '30'; Screens._weightRange = range;
    const labels = { '7': 'Últimos 7 dias', '30': 'Últimos 30 dias', '90': 'Últimos 90 dias', '365': '1 ano', all: 'Tudo' };
    const st = DB.getWeightStats(range);
    const logs = st.logs || [];
    const desc = st.first ? `<div class="card tight mb12"><div class="small muted">${labels[range]}</div><div class="h3 mt4">${UI.decBR(st.first.weight)} kg → ${UI.decBR(st.last.weight)} kg</div><div class="pill ${weightDeltaClass(st.diff)} mt8">${fmtWeightDiff(st.diff)} no período</div><div class="row gap8 wrap tiny muted mt10"><span>Maior: ${UI.decBR(st.max)} kg</span><span>Menor: ${UI.decBR(st.min)} kg</span><span>Média: ${UI.decBR(st.avg)} kg</span></div></div>` : '';
    UI.sheet(`
      <h3 class="h3 mb12">Histórico de peso</h3>
      <div class="seg mb12">${[['7','7 dias'],['30','30 dias'],['90','90 dias'],['365','1 ano'],['all','Tudo']].map(([v,l]) => `<button class="${range===v?'on':''}" onclick="Flows.weightHistory('${v}')">${l}</button>`).join('')}</div>
      ${desc}
      <div class="card tight mb12">${logs.length ? UI.lineChart(logs.map(w => ({ v: w.weight, d: w.date }))) : '<div class="empty-state"><div class="e">⚖️</div>Sem registros neste período.</div>'}</div>
      <div class="col gap8">${logs.slice().reverse().map(w => { const prev = DB.getPreviousWeight(w.date); const diff = prev ? +(w.weight - prev.weight).toFixed(1) : null; return `<button class="lrow tap" onclick="Flows.weightDayDetail('${w.date}')"><div class="thumb">⚖️</div><div class="grow" style="text-align:left"><b>${w.date === DB.today() ? 'Hoje' : new Date(w.date + 'T12:00').toLocaleDateString('pt-BR', { weekday:'short', day:'2-digit', month:'2-digit' })}</b><div class="tiny muted">${UI.decBR(w.weight)} kg</div></div><span class="pill ${weightDeltaClass(diff)}">${diff == null ? '—' : fmtWeightDiff(diff)}</span></button>`; }).join('') || '<div class="empty-state"><div class="e">⚖️</div>Registre seu peso para começar.</div>'}</div>
      <button class="btn mt16" onclick="Flows.addWeight()">Registrar peso</button>
    `);
  };
  Flows.weightDayDetail = function (date) {
    const row = DB.getWeightByDate(date); if (!row) return UI.toast('Sem peso neste dia.');
    const prev = DB.getPreviousWeight(date);
    const logs = DB.getWeightLogs('all');
    const next = logs.find(w => w.date > date) || null;
    const dPrev = prev ? +(row.weight - prev.weight).toFixed(1) : null;
    const dNext = next ? +(next.weight - row.weight).toFixed(1) : null;
    UI.sheet(`
      <h3 class="h3 mb8">Comparação do dia</h3>
      <div class="card tight mb12"><div class="small muted">${new Date(date + 'T12:00').toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric' })}</div><div class="h2 mt4">${UI.decBR(row.weight)} kg</div>${row.note ? `<div class="small muted mt6">${UI.esc(row.note)}</div>` : ''}</div>
      <div class="col gap8 mb12">
        <div class="lrow"><div class="thumb">↩️</div><div class="grow"><b>Dia anterior</b><div class="tiny muted">${prev ? prev.date : 'Sem registro anterior'}</div></div><span class="pill">${prev ? UI.decBR(prev.weight)+' kg' : '—'}</span></div>
        <div class="lrow"><div class="thumb">Δ</div><div class="grow"><b>Anterior → atual</b></div><span class="pill ${weightDeltaClass(dPrev)}">${fmtWeightDiff(dPrev)}</span></div>
        <div class="lrow"><div class="thumb">↪️</div><div class="grow"><b>Próximo dia</b><div class="tiny muted">${next ? next.date : 'Ainda não existe registro depois desse dia.'}</div></div><span class="pill">${next ? UI.decBR(next.weight)+' kg' : '—'}</span></div>
        <div class="lrow"><div class="thumb">Δ</div><div class="grow"><b>Atual → próximo</b></div><span class="pill ${weightDeltaClass(dNext)}">${fmtWeightDiff(dNext)}</span></div>
      </div>
      <div class="row gap10"><button class="btn secondary grow" onclick="Flows.addWeight('${date}')">Editar</button><button class="btn ghost grow" style="color:var(--red)" onclick="Flows.deleteWeightLog('${row.id}')">Excluir</button></div>
    `);
  };
  Flows.deleteWeightLog = async function (id) {
    await DB.deleteWeightLog(id);
    UI.closeModal(); App.refresh(); UI.toast('Registro de peso removido.');
  };

  /* ---- Edit profile / goals ---- */
  Flows.editProfile = function () {
    const p = DB.getProfile();
    avatarDraft = null;
    UI.sheet(`
      <h3 class="h3 mb12">Editar perfil</h3>
      <div class="field"><label>Nome</label><input class="input" id="e-name" value="${UI.esc(p.name)}"></div>
      <div class="field"><label>Telefone</label><input class="input" id="e-phone" value="${UI.esc(p.phone || '')}"></div>
      <div class="field"><label>Avatar</label><div id="e-avatar-wrap" class="upload-card">${p.avatar_url ? `<img class="photo-preview" style="aspect-ratio:1;max-width:120px" src="${p.avatar_url}">` : ''}<label class="btn secondary mt8">📷 Trocar foto<input type="file" accept="image/*" hidden onchange="Flows.avatarPick(this)"></label></div></div>
      <button class="btn" onclick="Flows.saveProfile()">Salvar</button>
    `);
  };
  let avatarDraft = null;
  let avatarCrop = { src: '', zoom: 1, x: 0, y: 0, dragging: false, sx: 0, sy: 0, box: 240 };
  // abre o seletor de arquivo a partir do Perfil (tocar na foto)
  Flows.changeAvatar = function () {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    inp.onchange = () => Flows.avatarPick(inp);
    document.body.appendChild(inp); inp.click();
    setTimeout(() => inp.remove(), 1000);
  };
  Flows.avatarPick = async (input) => {
    const file = input.files[0];
    if (!validateImageFile(file)) return;
    const src = await UI.readImage(file, 900);
    avatarCrop = { src, zoom: 1, x: 0, y: 0, dragging: false, sx: 0, sy: 0, box: 240 };
    UI.modal(`
      <div class="center">
        <h3 class="h3 mb4">Ajustar foto</h3>
        <p class="muted small mb12">Arraste para posicionar e use o controle para dar zoom.</p>
        <div class="avatar-cropper" id="avatar-cropper">
          <img id="avatar-crop-img" src="${src}" draggable="false">
        </div>
        <input class="input mt12" type="range" min="1" max="3" step="0.02" value="1" oninput="Flows.avatarZoom(this.value)">
        <div class="row gap10 mt16">
          <button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button>
          <button class="btn grow" onclick="Flows.avatarCropSave()">Salvar foto</button>
        </div>
      </div>`);
    setTimeout(Flows.avatarCropBind, 50);
  };
  function clampCrop() {
    const max = avatarCrop.box * (avatarCrop.zoom - 1) / 2; // não deixa a imagem sair da moldura
    avatarCrop.x = Math.max(-max, Math.min(max, avatarCrop.x));
    avatarCrop.y = Math.max(-max, Math.min(max, avatarCrop.y));
  }
  Flows.avatarZoom = (v) => { avatarCrop.zoom = parseFloat(v) || 1; clampCrop(); Flows.avatarCropRender(); };
  Flows.avatarCropRender = () => {
    const img = document.getElementById('avatar-crop-img');
    if (img) img.style.transform = `translate(${avatarCrop.x}px, ${avatarCrop.y}px) scale(${avatarCrop.zoom})`;
  };
  Flows.avatarCropBind = () => {
    const box = document.getElementById('avatar-cropper');
    if (!box) return;
    avatarCrop.box = box.offsetWidth || 240;
    const start = (e) => { avatarCrop.dragging = true; const p = e.touches ? e.touches[0] : e; avatarCrop.sx = p.clientX - avatarCrop.x; avatarCrop.sy = p.clientY - avatarCrop.y; };
    const move = (e) => { if (!avatarCrop.dragging) return; const p = e.touches ? e.touches[0] : e; avatarCrop.x = p.clientX - avatarCrop.sx; avatarCrop.y = p.clientY - avatarCrop.sy; clampCrop(); Flows.avatarCropRender(); e.preventDefault(); };
    const end = () => { avatarCrop.dragging = false; };
    box.addEventListener('mousedown', start); box.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('mousemove', move); window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('mouseup', end); window.addEventListener('touchend', end);
  };
  // Salvar a prévia aplica a foto de perfil DIRETO (corrige bug de não atualizar)
  Flows.avatarCropSave = async () => {
    const img = document.getElementById('avatar-crop-img');
    if (!img) return;
    const size = 420, B = avatarCrop.box || 240, ratio = size / B;
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const base = Math.max(size / iw, size / ih) * avatarCrop.zoom;
    const w = iw * base, h = ih * base;
    ctx.drawImage(img, (size - w) / 2 + avatarCrop.x * ratio, (size - h) / 2 + avatarCrop.y * ratio, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    UI.closeModal();
    UI.showLoader('Salvando foto...');
    try {
      await DB.updateProfile({ avatar_url: dataUrl });
      UI.toast('Foto de perfil atualizada ✅');
    } catch (e) {
      try { const pr = DB.getProfile(); if (pr) pr.avatar_url = dataUrl; } catch (_) {}
      UI.toast('Foto salva neste aparelho');
    }
    avatarDraft = null;
    UI.hideLoader();
    if (App.refresh) App.refresh();
  };
  Flows.saveProfile = async function () {
    const patch = { name: document.getElementById('e-name').value.trim(), phone: document.getElementById('e-phone').value.trim() };
    if (avatarDraft) { patch.avatar_url = avatarDraft; avatarDraft = null; }
    await DB.updateProfile(patch);
    UI.closeModal(); App.refresh(); UI.toast('Perfil atualizado ✅');
  };
  Flows.editGoals = function () {
    const p = DB.getProfile();
    const g = GAME.calcGoals(p);
    UI.sheet(`
      <h3 class="h3 mb8">Configurar metas</h3>
      <p class="muted small mb16">Ajuste seu objetivo e dados. As metas são recalculadas automaticamente.</p>
      <div class="field"><label>Objetivo</label>
        <select class="input" id="g-goal">
          ${[['ganhar', 'Ganhar massa'], ['perder', 'Perder gordura'], ['manter', 'Manter peso'], ['saude', 'Melhorar saúde'], ['performance', 'Performance']].map(([v, l]) => `<option value="${v}" ${p.goal === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select></div>
      <div class="row gap10">
        <div class="field grow"><label>Peso (kg)</label><input class="input" id="g-weight" inputmode="decimal" value="${p.current_weight || ''}"></div>
        <div class="field grow"><label>Meta (kg)</label><input class="input" id="g-target" inputmode="decimal" value="${p.target_weight || ''}"></div>
      </div>
      <div class="field"><label>Treinos por semana</label><input class="input" id="g-freq" inputmode="numeric" value="${p.training_frequency || 4}"></div>
      <button class="btn" onclick="Flows.saveGoals()">Salvar metas</button>
    `);
  };
  Flows.saveGoals = async function () {
    await DB.updateProfile({
      goal: document.getElementById('g-goal').value,
      current_weight: parseFloat(document.getElementById('g-weight').value) || null,
      target_weight: parseFloat(document.getElementById('g-target').value) || null,
      training_frequency: parseInt(document.getElementById('g-freq').value) || 4
    });
    UI.closeModal(); App.refresh(); UI.toast('Metas atualizadas 🎯');
  };

  /* ---- Plan upload (mock IA) ---- */
  Flows.uploadPlan = function () {
    UI.sheet(`
      <h3 class="h3 mb8">📋 Laudo nutricional</h3>
      <p class="muted small mb16">A IA extrai automaticamente refeições, horários e metas do seu plano. Aceita PDF, imagem ou texto colado.</p>
      <label class="photo-drop tap mb12" style="display:block">📎 Anexar arquivo (PDF/imagem)<input type="file" accept=".pdf,image/*" hidden onchange="Flows.simulatePlan(this)"></label>
      <textarea class="input mb12" id="plan-text" placeholder="...ou cole o texto do seu plano aqui"></textarea>
      <button class="btn" onclick="Flows.simulatePlan()">Salvar / extrair ✨</button>
      <p class="tiny dim center mt12">Plano salvo. A análise inteligente será melhorada nas próximas versões.</p>
    `);
  };
  Flows.editPlanGoals = function () {
    const g = GAME.calcGoals(DB.getProfile());
    const plan = DB.getPlan() || {};
    const v = (k) => plan[k] != null ? plan[k] : g[k];
    UI.sheet(`
      <h3 class="h3 mb12">Editar metas</h3>
      <div class="row gap10">
        <div class="field grow"><label>Calorias</label><input class="input" id="pg-kcal" inputmode="numeric" value="${v('kcal')}"></div>
        <div class="field grow"><label>Proteína (g)</label><input class="input" id="pg-prot" inputmode="numeric" value="${v('protein')}"></div>
      </div>
      <div class="row gap10">
        <div class="field grow"><label>Carbo (g)</label><input class="input" id="pg-carb" inputmode="numeric" value="${v('carbs')}"></div>
        <div class="field grow"><label>Gordura (g)</label><input class="input" id="pg-fat" inputmode="numeric" value="${v('fat')}"></div>
      </div>
      <button class="btn" onclick="Flows.savePlanGoals()">Salvar metas</button>
    `);
  };
  Flows.savePlanGoals = async function () {
    await DB.savePlan({
      kcal: parseInt(document.getElementById('pg-kcal').value) || null,
      protein: parseInt(document.getElementById('pg-prot').value) || null,
      carbs: parseInt(document.getElementById('pg-carb').value) || null,
      fat: parseInt(document.getElementById('pg-fat').value) || null
    });
    UI.closeModal(); App.refresh(); UI.toast('Metas salvas 🎯');
  };
  Flows.deletePlan = function () {
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:46px">🗑️</div><h3 class="h3 mt8">Excluir plano?</h3><div class="row gap10 mt20"><button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button><button class="btn grow" style="background:var(--red);box-shadow:0 5px 0 #d63a4a" onclick="Flows.doDeletePlan()">Excluir</button></div></div>`);
  };
  Flows.doDeletePlan = async function () { await DB.deletePlan(); UI.closeModal(); App.refresh(); UI.toast('Plano excluído'); };
  Flows.simulatePlan = async function (input) {
    const file = input && input.files ? input.files[0] : null;
    UI.closeModal();
    UI.toast('🤖 IA analisando o laudo...');
    setTimeout(async () => {
      const p = DB.getProfile();
      const g = GAME.calcGoals(p);
      await DB.savePlan({
        kcal: g.kcal, protein: g.protein, carbs: g.carbs, fat: g.fat,
        meals: [
          { name: 'Café da manhã', time: '07:00', foods: 'Ovos, aveia, banana', emoji: '🌅' },
          { name: 'Lanche', time: '10:00', foods: 'Whey, fruta', emoji: '🍎' },
          { name: 'Almoço', time: '13:00', foods: 'Arroz, frango, salada', emoji: '🍽️' },
          { name: 'Pré-treino', time: '16:00', foods: 'Batata doce, frango', emoji: '⚡' },
          { name: 'Jantar', time: '20:00', foods: 'Carne, legumes', emoji: '🌙' }
        ],
        file
      });
      App.openTab('plan'); UI.toast('Plano extraído com sucesso! ✅');
    }, 1200);
  };

  /* ---- Missions / achievements ---- */
  Flows.claim = async function (id) {
    const mission = GAME.evalMissions().find(m => m.id === id);
    const ok = await GAME.claimMission(id);
    if (ok) {
      UI.confetti(); App.refresh();
      if (mission && mission.period === 'weekly') Flows.sharePrompt('mission', 'Completei minha missão semanal 🎯', '');
    }
  };
  Flows.achInfo = function (id, unlocked) {
    const a = DB.ACHIEVEMENTS.find(x => x.id === id);
    UI.modal(`<div class="celebrate"><div class="big-emoji" style="${unlocked ? '' : 'filter:grayscale(1);opacity:.5'}">${a.icon}</div><h3 class="h2 mt8">${UI.esc(a.title)}</h3><p class="muted mt8">${UI.esc(a.desc)}</p><div class="reward"><div class="reward-chip"><span class="em">⚡</span>+${a.xp}</div><div class="reward-chip"><span class="em"><svg viewBox="0 0 24 24" width="26" height="26" style="vertical-align:-5px"><circle cx="12" cy="12" r="10" fill="#ffce3a" stroke="#e0a600" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3c4" stroke-width="1.4"/><path d="M12 7.5v9M9.6 9.4h3.2a1.7 1.7 0 010 3.4H10m0 0h3a1.7 1.7 0 010 3.4H9.6" fill="none" stroke="#b07e00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>+${a.coins}</div></div><p class="${unlocked ? 'pill green' : 'pill'} mt16" style="${unlocked ? '' : 'background:var(--card-2);color:var(--ink-3)'}">${unlocked ? '✓ Desbloqueada' : '🔒 Bloqueada'}</p><button class="btn secondary mt16" onclick="UI.closeModal()">Fechar</button></div>`);
  };

  /* ---- Day detail (calendar) ---- */
  Flows.dayDetail = function (ds) {
    const c = DB.getCheckin(ds);
    const meals = DB.getMeals(ds);
    const workouts = DB.getWorkouts(ds);
    const photos = DB.getPhotos().filter(p => p.date === ds);
    const goals = GAME.calcGoals(DB.getProfile());
    const wc = DB.getWeightComparison ? DB.getWeightComparison(ds) : { difference: null };
    UI.sheet(`
      <h3 class="h3 mb12">${new Date(ds + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
      ${c ? `<div class="macros mb16">
        <div class="macro kcal"><div class="v">${c.total_kcal}</div><div class="k">kcal</div></div>
        <div class="macro p"><div class="v">${c.total_protein}</div><div class="k">prot</div></div>
        <div class="macro c"><div class="v">${c.total_carbs}</div><div class="k">carb</div></div>
        <div class="macro f"><div class="v">${c.total_fat}</div><div class="k">gord</div></div>
      </div>` : ''}
      <div class="col gap8 mb12">
        <div class="lrow"><div class="thumb">⚖️</div><div class="grow"><b>Peso</b><div class="tiny muted">${wc.difference == null ? 'Sem comparação' : ((wc.difference > 0 ? '+' : '') + UI.decBR(wc.difference) + ' kg vs anterior')}</div></div><span class="${c && c.body_weight ? 'pill green' : 'pill'}">${c && c.body_weight ? UI.decBR(c.body_weight) + ' kg' : '—'}</span></div>
        <div class="lrow"><div class="thumb">🏋️</div><div class="grow"><b>Treino</b></div><span class="${c && c.went_to_gym ? 'pill green' : 'pill'}">${workouts.length ? '✓ ' + workouts.length : '—'}</span></div>
        <div class="lrow"><div class="thumb">🍽️</div><div class="grow"><b>Refeições</b></div><span class="${meals.length ? 'pill green' : 'pill'}">${meals.length || '—'}</span></div>
        <div class="lrow"><div class="thumb">📸</div><div class="grow"><b>Foto</b></div><span class="${photos.length ? 'pill green' : 'pill'}">${photos.length ? '✓' : '—'}</span></div>
      </div>
      ${photos.length ? `<img class="photo-preview mb12" src="${photos[0].photo_url}">` : ''}
      <button class="btn secondary" onclick="UI.closeModal()">Fechar</button>
    `);
  };

  Flows.notifications = function () {
    UI.sheet(`
      <h3 class="h3 mb12">🔔 Notificações</h3>
      <p class="muted small mb16">Lembretes inteligentes para manter sua ofensiva.</p>
      ${[['Hora da refeição', '🍽️'], ['Hora de treinar', '🏋️'], ['Pesagem diária', '⚖️'], ['Ofensiva acabando', '🔥'], ['Meta de proteína', '🥩'], ['Baú disponível', '🎁']].map(([l, e]) => `<div class="lrow mb8"><div class="thumb">${e}</div><b class="grow">${l}</b><div style="width:44px;height:26px;background:var(--green);border-radius:999px;position:relative"><div style="position:absolute;right:3px;top:3px;width:20px;height:20px;background:#fff;border-radius:50%"></div></div></div>`).join('')}
      <p class="tiny dim center mt12">Estrutura pronta. Push notifications serão ativadas com o backend.</p>
      <button class="btn secondary mt12" onclick="UI.closeModal()">Fechar</button>
    `);
  };
  Flows.confirmDeleteMeal = function (id) {
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:50px">🗑️</div><h3 class="h3 mt8">Excluir refeição?</h3><div class="row gap10 mt20"><button class="btn secondary grow" onclick="UI.closeModal()">Cancelar</button><button class="btn grow" style="background:var(--red);box-shadow:0 5px 0 #d63a4a" onclick="Flows.doDeleteMeal('${id}')">Excluir</button></div></div>`);
  };
  Flows.doDeleteMeal = async function (id) { await DB.deleteMeal(id); UI.closeModal(); App.refresh(); };

  /* ---------- Boot ---------- */
  App.boot = async function () {
    App.captureInvite();
    const savedTheme = localStorage.getItem('strivon:theme') || 'light';
    App.applyTheme(savedTheme);
    if (window.UI) UI.showLoader('Carregando...');
    let logged = false;
    try { logged = await DB.init(); } catch (e) { console.warn('boot:', e); }
    setTimeout(() => { if (window.UI) UI.hideLoader(); }, 350);
    if (logged && DB.getProfile()) {
      const p = DB.getProfile();
      if (p.theme) App.applyTheme(p.theme);
      if (!p.onboarded) {
        const prog = (Flows.loadOnbProgress && Flows.loadOnbProgress());
        if (prog && prog.step > 0) App.go('resume');
        else { Flows.onbStep = 0; App.go('onboarding'); }
      }
      else { try { await GAME.updateStreak(); } catch (e) {} App.go('app', 'home'); App.consumePendingInvite(); }
    } else {
      App.go('splash');
    }
  };

  window.App = App;
  let _rz;
  window.addEventListener('resize', () => { clearTimeout(_rz); _rz = setTimeout(() => { const i = App._navIndex; App._navIndex = i; App.positionNavGlass(); }, 120); });
  document.addEventListener('DOMContentLoaded', App.boot);
  if (document.readyState !== 'loading') App.boot();
})();



