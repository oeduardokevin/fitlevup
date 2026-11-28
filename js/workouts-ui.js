/* ============================================================
   Strivon V3.2 — UI da ACADEMIA (Treinos Inteligentes)
   Tela Academia evoluída + ficha (manual/IA/pré-montada) + execução
   + modal de exercício (GIF/placeholder + registro de carga) +
   conclusão + progressão de carga + relatório + coach IA.
   Registra em window.Screens / window.Flows. Recompensas via WK→ECON.
   ============================================================ */
(function () {
  const esc = (s) => UI.esc(s);
  const SC = window.SC;
  const Flows = window.Flows;
  const fmt = (n) => UI.numBR(Math.round(n || 0));

  /* ---------- GIF / placeholder ---------- */
  function gifBlock(ex) {
    const ph = `<div class="ex-gif-ph"${ex && ex.gif_status === 'available' && ex.gif_url ? ' style="display:none"' : ''}>🏋️<span>Demonstração visual em breve. Siga o passo a passo abaixo.</span></div>`;
    if (ex && ex.gif_status === 'available' && ex.gif_url) {
      // se o GIF falhar ao carregar, mostra o placeholder irmão (sem quebrar)
      return `<div class="ex-gif"><img src="${esc(ex.gif_url)}" alt="${esc(ex.exercise_name)}" onerror="this.style.display='none';var ph=this.parentNode.querySelector('.ex-gif-ph');if(ph)ph.style.display='flex'">${ph}</div>`;
    }
    return `<div class="ex-gif">${ph}</div>`;
  }

  /* ============================================================
     TELA ACADEMIA
     ============================================================ */
  Screens.gym = () => {
    const p = DB.getProfile();
    const tl = GAME.timeLeftToday();
    const plan = WK.getActivePlan();
    const active = WK.getActiveSession();
    return `<div class="screen">
      ${SC.topbar(p, 'Academia')}
      <div class="card mb16" style="background:linear-gradient(135deg,var(--orange),#ff5252);color:#fff;border:none">
        <div class="small bold" style="opacity:.9">⏳ OFENSIVA DE HOJE</div>
        <div class="h2" style="color:#fff;margin-top:4px">Você tem ${tl.label}</div>
        <p class="small" style="opacity:.95;margin:6px 0 0">para concluir sua ação do dia. Treino vale XP e moedas!</p>
      </div>
      ${active ? resumeCard(active) : ''}
      <div class="row gap8 mb16">
        <button class="btn secondary grow sm" onclick="Flows.registerShape()">📸 Registrar shape</button>
        <button class="btn secondary grow sm" onclick="App.openTab('myEvolution')">📈 Minha evolução</button>
      </div>
      ${plan ? activePlanView(plan) : emptyView()}
    </div>`;
  };

  function resumeCard(s) {
    const sxs = WK.getSessionExercises(s.id);
    const done = sxs.filter(x => x.completed).length;
    return `<div class="card mb16" style="border-color:var(--orange)">
      <div class="row between"><b>▶️ Treino em andamento</b><span class="pill orange">${done}/${sxs.length}</span></div>
      <div class="small muted mt4">${esc(s.title)}</div>
      <button class="btn orange mt12" onclick="App.openTab('workoutSession')">Retomar treino</button>
    </div>`;
  }

  function emptyView() {
    const hist = WK.history();
    return `<div class="card center mb16" style="padding:26px">
        <div class="big-emoji" style="font-size:46px">🏋️</div>
        <h3 class="h3 mt8">Você ainda não tem uma ficha de treino</h3>
        <p class="muted small mt6">Monte sua ficha e o FitLevup te guia exercício por exercício, com carga e evolução.</p>
        <div class="col gap10 mt16">
          <button class="btn" onclick="Flows.importPlanSheet()">📷 Enviar ficha (foto/PDF)</button>
          <button class="btn secondary" onclick="Flows.manualPlanStart()">✍️ Criar manualmente</button>
          <button class="btn secondary" onclick="Flows.generatePlanSheet()">🤖 Gerar treino com IA</button>
        </div>
      </div>
      ${hist.length ? historySection(hist) : ''}`;
  }

  function activePlanView(plan) {
    const day = WK.todaysDay();
    const days = WK.getDays(plan.id);
    const hist = WK.history();
    const movers = WK.exerciseProgressList().filter(e => e.deltaFromFirst !== 0).slice(0, 3);
    return `
      ${day ? todayCard(day) : ''}
      <div class="row between mb8">
        <div class="section-title" style="margin:0">Sua ficha: ${esc(plan.title)}</div>
        <button class="pill" onclick="Flows.openPlanMenu()">⚙️ Gerenciar</button>
      </div>
      <div class="card tight mb16">
        ${days.map(d => `<div class="row between wk-dayrow" onclick="Flows.previewDay('${d.id}')">
          <div><b class="small">${esc(d.title)}</b><div class="tiny muted">${esc(d.focus || '')} · ${WK.getExercises(d.id).length} ex${d.suggested_weekday ? ' · ' + esc(d.suggested_weekday) : ''}</div></div>
          <span class="tiny dim">${d.id === (day && day.id) ? '★ hoje' : '›'}</span>
        </div>`).join('')}
      </div>
      <div class="row gap10 mb16">
        <button class="btn secondary grow sm" onclick="App.openTab('workoutProgress')">📈 Evolução de carga</button>
        <button class="btn secondary grow sm" onclick="App.openTab('workoutReport')">📊 Relatório</button>
      </div>
      ${movers.length ? `<div class="section-title">Evolução recente</div>
        <div class="card tight mb16">${movers.map(moverRow).join('')}</div>` : ''}
      ${hist.length ? historySection(hist) : ''}`;
  }

  function todayCard(day) {
    const exs = WK.getExercises(day.id);
    const min = WK.estimateMinutes(day.id);
    const simple = WK.dayMode(day.id) === 'simplificado';
    return `<div class="card mb16" style="border:2px solid var(--orange)">
      <div class="small bold" style="color:var(--orange)">🔥 TREINO DE HOJE</div>
      <div class="h3 mt4">${esc(day.title)}</div>
      <div class="small muted">${esc(day.focus || '')}</div>
      <div class="row gap8 mt8"><span class="pill">${exs.length} exercícios</span><span class="pill">≈ ${min} min</span><span class="pill">${simple ? 'Simplificado' : 'Completo'}</span></div>
      <button class="btn orange mt12" onclick="Flows.beginWorkout('${day.id}')">▶️ Começar treino</button>
    </div>`;
  }

  function moverRow(e) {
    const up = e.deltaFromFirst > 0;
    return `<div class="row between wk-dayrow">
      <b class="small">${esc(e.name)}</b>
      <span class="pill ${up ? 'green' : ''}">${up ? '+' : ''}${e.deltaFromFirst} kg</span>
    </div>`;
  }

  function historySection(hist) {
    return `<div class="section-title">Histórico de treinos</div>
      ${hist.slice(0, 8).map(s => `<div class="card tight mb8 row between">
        <div><b class="small">${esc(s.title)}</b><div class="tiny muted">${SC.fmtDate(s.date)} · ${s.duration_minutes} min · ${fmt(s.total_volume)} kg</div></div>
        <span class="pill">${s.xp_earned ? '+' + s.xp_earned + ' XP' : '✓'}</span>
      </div>`).join('')}`;
  }

  /* preview de um dia da ficha (somente leitura) */
  Flows.previewDay = function (dayId) {
    const day = WK.getDay(dayId); if (!day) return;
    const exs = WK.getExercises(dayId);
    UI.sheet(`<h3 class="h3 mb4">${esc(day.title)}</h3><div class="small muted mb12">${esc(day.focus || '')}</div>
      ${exs.map(e => `<div class="row between wk-dayrow"><div><b class="small">${esc(e.exercise_name)}</b><div class="tiny muted">${e.sets}×${esc(e.reps)} · descanso ${e.rest_seconds}s</div></div><span class="tiny dim">${esc(e.muscle_group)}</span></div>`).join('') || '<div class="muted small">Sem exercícios neste dia.</div>'}
      <button class="btn mt16" onclick="Flows.beginWorkout('${dayId}')">▶️ Começar este treino</button>`);
  };

  /* ============================================================
     GERENCIAR FICHA
     ============================================================ */
  Flows.openPlanMenu = function () {
    const plan = WK.getActivePlan();
    const plans = WK.getPlans();
    UI.sheet(`<h3 class="h3 mb12">Ficha de treino</h3>
      <div class="col gap10">
        <button class="btn secondary" onclick="Flows.openPlanEditor('${plan ? plan.id : ''}')">✏️ Editar ficha atual</button>
        <button class="btn secondary" onclick="Flows.importPlanSheet()">📷 Enviar nova ficha (foto/PDF)</button>
        <button class="btn secondary" onclick="Flows.generatePlanSheet()">🤖 Gerar nova com IA</button>
        <button class="btn secondary" onclick="Flows.manualPlanStart()">✍️ Criar nova manualmente</button>
      </div>
      ${plans.length > 1 ? `<div class="section-title mt16">Trocar ficha ativa</div>${plans.map(pl => `<div class="row between wk-dayrow"><b class="small">${esc(pl.title)} ${pl.active ? '★' : ''}</b>${pl.active ? '' : `<button class="pill" onclick="Flows.activatePlan('${pl.id}')">Ativar</button>`}</div>`).join('')}` : ''}
    `);
  };
  Flows.activatePlan = function (id) { WK.setActivePlan(id); UI.closeModal(); App.refresh(); UI.toast('Ficha ativada ✅'); };

  /* ============================================================
     CRIAR FICHA MANUALMENTE
     ============================================================ */
  Flows.manualPlanStart = function () {
    UI.sheet(`<h3 class="h3 mb12">Nova ficha</h3>
      <div class="field"><label>Nome da ficha</label><input class="input" id="pl-title" placeholder="Ex: Hipertrofia 4x"></div>
      <div class="field"><label>Objetivo</label><input class="input" id="pl-goal" placeholder="Ganho de massa, definição..."></div>
      <div class="row gap10">
        <div class="field grow"><label>Nível</label><select class="input" id="pl-level"><option value="iniciante">Iniciante</option><option value="intermediario">Intermediário</option><option value="avancado">Avançado</option></select></div>
        <div class="field grow"><label>Dias/semana</label><input class="input" id="pl-days" inputmode="numeric" value="4"></div>
      </div>
      ${modeField('pl-mode', 'completo', false)}
      <button class="btn" onclick="Flows.createManualPlan()">Criar ficha</button>`);
  };
  Flows.createManualPlan = function () {
    const title = (document.getElementById('pl-title').value || '').trim() || 'Minha ficha';
    const goal = (document.getElementById('pl-goal').value || '').trim();
    const level = document.getElementById('pl-level').value;
    const dpw = parseInt(document.getElementById('pl-days').value) || 0;
    const mode = document.getElementById('pl-mode').value || 'completo';
    const plan = WK.createPlan({ title, goal, level, days_per_week: dpw, source: 'manual', active: true, mode, days: [] });
    UI.closeModal();
    Flows.openPlanEditor(plan.id);
  };

  /* editor de ficha (sub-tela) */
  let editPlanId = null;
  Flows.openPlanEditor = function (id) { editPlanId = id || (WK.getActivePlan() && WK.getActivePlan().id); UI.closeModal(); App.openTab('planEditor'); };
  Screens.planEditor = function () {
    const plan = WK.getPlan(editPlanId);
    if (!plan) return `<div class="screen">${SC.subHeader('Editar ficha', '✏️')}${UI.errorState ? UI.errorState('Ficha não encontrada.') : '<div class="empty-state">Ficha não encontrada.</div>'}</div>`;
    const days = WK.getDays(plan.id);
    return `<div class="screen">
      ${SC.subHeader('Editar ficha', '✏️')}
      <div class="card mb12"><b>${esc(plan.title)}</b><div class="tiny muted">${esc(plan.goal || '')} · ${days.length} dia(s)</div></div>
      ${days.map(d => `<div class="card tight mb12">
        <div class="row between"><b class="small">${esc(d.title)}</b><div class="row gap8"><button class="pill" onclick="Flows.editDay('${d.id}')">✏️</button><button class="pill" onclick="Flows.removeDay('${d.id}')">🗑️</button></div></div>
        <div class="tiny muted mb8">${esc(d.focus || '')}</div>
        ${WK.getExercises(d.id).map(e => exEditRow(e)).join('') || '<div class="tiny dim">Nenhum exercício ainda.</div>'}
        <button class="btn secondary sm mt8" onclick="Flows.addExerciseSheet('${d.id}')">+ Adicionar exercício</button>
      </div>`).join('')}
      <button class="btn secondary mb8" onclick="Flows.addDaySheet()">+ Adicionar dia de treino</button>
      <button class="btn" onclick="Flows.finishPlanEdit()">Salvar e ativar ficha ✅</button>
    </div>`;
  };
  function exEditRow(e) {
    return `<div class="row between wk-dayrow">
      <div class="grow"><b class="small">${esc(e.exercise_name)}</b><div class="tiny muted">${e.sets}×${esc(e.reps)} · ${e.rest_seconds}s · ${esc(e.muscle_group)}</div></div>
      <div class="row gap6">
        <button class="pill" onclick="Flows.moveExercise('${e.id}',-1)">↑</button>
        <button class="pill" onclick="Flows.moveExercise('${e.id}',1)">↓</button>
        <button class="pill" onclick="Flows.dupExercise('${e.id}')">⧉</button>
        <button class="pill" onclick="Flows.editExerciseSheet('${e.id}')">✏️</button>
        <button class="pill" onclick="Flows.removeExercise('${e.id}')">🗑️</button>
      </div>
    </div>`;
  }
  Flows.addDaySheet = function () {
    const planMode = WK.planMode(editPlanId);
    UI.sheet(`<h3 class="h3 mb12">Novo dia de treino</h3>
      <div class="field"><label>Título</label><input class="input" id="d-title" placeholder="Treino A"></div>
      <div class="field"><label>Foco muscular</label><input class="input" id="d-focus" placeholder="Peito, Ombro e Tríceps"></div>
      <div class="field"><label>Dia da semana (opcional)</label><select class="input" id="d-wd"><option value="">—</option>${WK.WEEKDAYS.map(w => `<option value="${w}">${w}</option>`).join('')}</select></div>
      ${modeField('d-mode', '', true)}
      <div class="tiny dim mb12">Sem escolher, este dia herda o modo da ficha (atual: <b>${planMode === 'simplificado' ? 'Simplificado' : 'Completo'}</b>).</div>
      <button class="btn" onclick="Flows.saveNewDay()">Adicionar dia</button>`);
  };
  Flows.saveNewDay = function () {
    const title = (document.getElementById('d-title').value || '').trim() || ('Treino ' + String.fromCharCode(65 + WK.getDays(editPlanId).length));
    WK.addDay(editPlanId, { title, focus: (document.getElementById('d-focus').value || '').trim(), suggested_weekday: document.getElementById('d-wd').value, mode: document.getElementById('d-mode').value || null });
    UI.closeModal(); App.refresh();
  };
  Flows.editDay = function (dayId) {
    const d = WK.getDay(dayId); if (!d) return;
    UI.sheet(`<h3 class="h3 mb12">Editar dia</h3>
      <div class="field"><label>Título</label><input class="input" id="d-title" value="${esc(d.title)}"></div>
      <div class="field"><label>Foco muscular</label><input class="input" id="d-focus" value="${esc(d.focus || '')}"></div>
      <div class="field"><label>Dia da semana</label><select class="input" id="d-wd"><option value="">—</option>${WK.WEEKDAYS.map(w => `<option value="${w}" ${d.suggested_weekday === w ? 'selected' : ''}>${w}</option>`).join('')}</select></div>
      ${modeField('d-mode', d.mode || '', true)}
      <button class="btn" onclick="Flows.saveEditDay('${dayId}')">Salvar</button>`);
  };
  Flows.saveEditDay = function (dayId) {
    WK.updateDay(dayId, { title: (document.getElementById('d-title').value || '').trim(), focus: (document.getElementById('d-focus').value || '').trim(), suggested_weekday: document.getElementById('d-wd').value, mode: document.getElementById('d-mode').value || null });
    UI.closeModal(); App.refresh();
  };
  Flows.removeDay = function (dayId) { WK.deleteDay(dayId); App.refresh(); };

  // seletor de modo (completo/simplificado) com explicação. withInherit=dia herda da ficha.
  function modeField(id, value, withInherit) {
    return `<div class="field"><label>Modo de treino</label>
      <select class="input" id="${id}">
        ${withInherit ? `<option value="" ${!value ? 'selected' : ''}>Herdar da ficha</option>` : ''}
        <option value="completo" ${value === 'completo' ? 'selected' : ''}>Completo — registrar séries, reps e carga</option>
        <option value="simplificado" ${value === 'simplificado' ? 'selected' : ''}>Simplificado — só marcar exercícios feitos</option>
      </select>
      <div class="tiny muted mt4"><b>Completo:</b> você anota repetições e carga de cada série e acompanha evolução de carga, recordes e gráficos. <b>Simplificado:</b> você só vê os exercícios do dia e marca como feito (sem anotar carga) — ideal pra quem não quer registrar peso.</div>
    </div>`;
  }

  function exerciseForm(prefill) {
    const e = prefill || {};
    return `<div class="field"><label>Nome do exercício</label><input class="input" id="x-name" list="x-suggest" value="${esc(e.exercise_name || '')}" placeholder="Supino reto" oninput="Flows.suggestGroup()">
      <datalist id="x-suggest">${(window.EXLIB ? EXLIB.list.map(x => `<option value="${esc(x.exercise_name)}">`).join('') : '')}</datalist></div>
      <div class="row gap10">
        <div class="field grow"><label>Grupo muscular</label><input class="input" id="x-group" value="${esc(e.muscle_group || '')}" placeholder="Peito"></div>
        <div class="field grow"><label>Séries</label><input class="input" id="x-sets" inputmode="numeric" value="${e.sets != null ? e.sets : 3}"></div>
      </div>
      <div class="row gap10">
        <div class="field grow"><label>Repetições</label><input class="input" id="x-reps" value="${esc(e.reps != null ? e.reps : '8-12')}" placeholder="8-12"></div>
        <div class="field grow"><label>Descanso (s)</label><input class="input" id="x-rest" inputmode="numeric" value="${e.rest_seconds != null ? e.rest_seconds : 60}"></div>
      </div>
      <div class="field"><label>Observações</label><input class="input" id="x-notes" value="${esc(e.notes || '')}" placeholder="Controle a descida..."></div>`;
  }
  Flows.suggestGroup = function () {
    const nameEl = document.getElementById('x-name'); const grpEl = document.getElementById('x-group');
    if (!nameEl || !grpEl || grpEl.value.trim()) return;
    if (window.EXLIB) { const r = EXLIB.resolve(nameEl.value); if (r && r.matched) grpEl.value = r.muscle_group; }
  };
  Flows.addExerciseSheet = function (dayId) {
    UI.sheet(`<h3 class="h3 mb12">Adicionar exercício</h3>${exerciseForm()}<button class="btn" onclick="Flows.saveExercise('${dayId}')">Adicionar</button>`);
  };
  Flows.saveExercise = function (dayId) {
    const name = (document.getElementById('x-name').value || '').trim(); if (!name) return UI.toast('Informe o exercício');
    WK.addExercise(dayId, {
      exercise_name: name, muscle_group: (document.getElementById('x-group').value || '').trim(),
      sets: parseInt(document.getElementById('x-sets').value) || 3, reps: (document.getElementById('x-reps').value || '').trim() || '10',
      rest_seconds: parseInt(document.getElementById('x-rest').value) || 60, notes: (document.getElementById('x-notes').value || '').trim()
    });
    UI.closeModal(); App.refresh();
  };
  Flows.editExerciseSheet = function (exId) {
    const e = WK.getExercise(exId); if (!e) return;
    UI.sheet(`<h3 class="h3 mb12">Editar exercício</h3>${exerciseForm(e)}<button class="btn" onclick="Flows.saveEditExercise('${exId}')">Salvar</button>`);
  };
  Flows.saveEditExercise = function (exId) {
    WK.updateExercise(exId, {
      exercise_name: (document.getElementById('x-name').value || '').trim(), muscle_group: (document.getElementById('x-group').value || '').trim(),
      sets: parseInt(document.getElementById('x-sets').value) || 3, reps: (document.getElementById('x-reps').value || '').trim() || '10',
      rest_seconds: parseInt(document.getElementById('x-rest').value) || 60, notes: (document.getElementById('x-notes').value || '').trim()
    });
    UI.closeModal(); App.refresh();
  };
  Flows.removeExercise = function (exId) { WK.deleteExercise(exId); App.refresh(); };
  Flows.dupExercise = function (exId) { WK.duplicateExercise(exId); App.refresh(); };
  Flows.moveExercise = function (exId, dir) { WK.moveExercise(exId, dir); App.refresh(); };
  Flows.finishPlanEdit = async function () {
    const plan = WK.getPlan(editPlanId); if (plan) WK.setActivePlan(plan.id);
    if (WK.flushRemote) await WK.flushRemote(2500);
    App.openTabReset ? App.openTabReset('gym') : App.openTab('gym');
    UI.toast('Ficha salva e ativada ✅');
  };

  /* ============================================================
     IMPORTAR FICHA COM IA (foto/PDF)
     ============================================================ */
  Flows.importPlanSheet = function () {
    UI.sheet(`<h3 class="h3 mb8">Enviar ficha</h3>
      <p class="muted small mb12">Envie uma foto ou PDF da sua ficha (qualquer formato). A IA lê e monta os treinos — você revisa antes de salvar.</p>
      <label class="upload-card photo-drop tap mb12">📷 Selecionar foto/PDF da ficha<input type="file" accept="image/*,application/pdf,.pdf" hidden onchange="Flows.planFilePicked(this)"></label>
      <div class="field"><label>Ou cole o texto da ficha</label><textarea class="input" id="plan-text" rows="4" placeholder="Treino A - Peito: Supino reto 4x8-12..."></textarea></div>
      <button class="btn" onclick="Flows.runPlanImport()">🤖 Ler com a IA</button>`);
  };
  let _planFile = { url: '', text: '', file: null, pdfName: '', images: [] };

  // carrega pdf.js sob demanda (CDN cdnjs) só quando o usuário envia um PDF
  let _pdfjsP = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (_pdfjsP) return _pdfjsP;
    _pdfjsP = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.onload = () => {
        try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } catch (e) {}
        resolve(window.pdfjsLib);
      };
      s.onerror = () => { _pdfjsP = null; reject(new Error('pdfjs')); };
      document.head.appendChild(s);
    });
    return _pdfjsP;
  }
  // renderiza as primeiras páginas do PDF em imagens (JPEG) p/ o modelo de visão ler
  async function pdfToImages(file, maxPages) {
    const lib = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await lib.getDocument({ data: buf }).promise;
    const n = Math.min(maxPages || 3, pdf.numPages);
    const imgs = [];
    for (let i = 1; i <= n; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.6 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      imgs.push(canvas.toDataURL('image/jpeg', 0.82));
    }
    return imgs;
  }

  Flows.planFilePicked = async function (input) {
    const f = input.files && input.files[0]; if (!f) return;
    try {
      if (f.size > 12 * 1024 * 1024) return UI.toast('O arquivo precisa ter no máximo 12MB.');
      if (f.type === 'application/pdf') {
        UI.toast('Lendo o PDF...');
        const imgs = await pdfToImages(f, 3);
        if (!imgs.length) throw new Error('vazio');
        _planFile = { url: '', text: '', file: f, pdfName: f.name, images: imgs };
        UI.toast(`PDF anexado (${imgs.length} pág) ✅`);
      } else if (/^image\/(jpeg|jpg|png|webp)$/.test(f.type || '')) {
        const url = await UI.readImage(f);
        _planFile = { url, text: '', file: f, pdfName: '', images: [url] };
        UI.toast('Foto anexada ✅');
      } else { UI.toast('Use PDF, JPG, PNG ou WebP.'); }
    } catch (e) { UI.toast('Não consegui ler o arquivo. Tente uma foto ou cole o texto.'); }
  };
  Flows.runPlanImport = async function () {
    const text = (document.getElementById('plan-text') && document.getElementById('plan-text').value || '').trim();
    const images = (_planFile.images && _planFile.images.length) ? _planFile.images : (_planFile.url ? [_planFile.url] : []);
    if (!text && !images.length) return UI.toast('Envie a ficha (foto/PDF) ou cole o texto');
    if (!window.AI || !AI.importWorkoutPlan) return UI.toast('IA indisponível');
    UI.closeModal();
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:42px">🤖</div><h3 class="h3 mt8">Lendo sua ficha...</h3><p class="muted small mt6">Isso pode levar alguns segundos.</p></div>`);
    const res = await AI.importWorkoutPlan({ images, photo_url: _planFile.url || '', text });
    UI.closeModal();
    if (!res || !res.success || !res.data || !res.data.days || !res.data.days.length) {
      return UI.modal(`<div class="center"><div class="big-emoji" style="font-size:42px">😕</div><h3 class="h3 mt8">Não consegui ler bem</h3><p class="muted small mt6">${esc((res && res.error) || 'A imagem/PDF pode estar com pouca qualidade. Tente outra foto ou crie manualmente.')}</p><button class="btn mt16" onclick="UI.closeModal();Flows.manualPlanStart()">Criar manualmente</button><button class="btn ghost mt8" onclick="UI.closeModal()">Fechar</button></div>`);
    }
    Flows.reviewImportedPlan(res.data);
  };
  // revisão editável antes de salvar
  let _draftPlan = null;
  Flows.reviewImportedPlan = function (data) {
    _draftPlan = data;
    UI.sheet(`<h3 class="h3 mb4">Confira sua ficha</h3><p class="muted small mb12">Revise antes de salvar. Você poderá editar tudo depois.</p>
      <div class="field"><label>Nome</label><input class="input" id="rp-title" value="${esc(data.title || 'Ficha importada')}"></div>
      <div class="card tight mb12">${(data.days || []).map((d, i) => `<div class="wk-dayrow"><b class="small">${esc(d.title || ('Treino ' + String.fromCharCode(65 + i)))}</b> <span class="tiny muted">${esc(d.focus || '')}</span><div class="tiny dim">${(d.exercises || []).map(x => esc(x.exercise_name)).join(', ')}</div></div>`).join('')}</div>
      <div class="tiny dim mb12">${(data.days || []).reduce((t, d) => t + (d.exercises || []).length, 0)} exercícios em ${(data.days || []).length} dia(s). Os GIFs são associados automaticamente quando disponíveis.</div>
      ${modeField('rp-mode', data.mode || 'completo', false)}
      <button class="btn" onclick="Flows.saveImportedPlan()">Salvar e ativar ✅</button>
      <button class="btn ghost mt8" onclick="UI.closeModal()">Cancelar</button>`);
  };
  Flows.saveImportedPlan = async function () {
    if (!_draftPlan) return;
    const title = (document.getElementById('rp-title').value || '').trim() || _draftPlan.title || 'Ficha importada';
    const mode = (document.getElementById('rp-mode') || {}).value || 'completo';
    const file = _planFile.file;
    const plan = WK.createPlan(Object.assign({}, _draftPlan, { title, mode, source: _draftPlan.source || 'ai_imported', ai_extracted: true, raw_file_url: null, active: true }));
    if (file && window.DB && DB.uploadWorkoutPlanFile) {
      try {
        const path = await DB.uploadWorkoutPlanFile(file, plan.id);
        if (path) WK.updatePlan(plan.id, { raw_file_url: path });
      } catch (e) {
        UI.toast(e.message || 'Não consegui salvar o arquivo da ficha.');
      }
    }
    if (WK.flushRemote) await WK.flushRemote(3500);
    _draftPlan = null; _planFile = { url: '', text: '', file: null, pdfName: '', images: [] };
    UI.closeModal();
    Flows.openPlanEditor(plan.id);
    UI.toast('Ficha importada! Revise se quiser ✅');
  };

  /* ============================================================
     GERAR TREINO PRÉ-MONTADO COM IA
     ============================================================ */
  Flows.generatePlanSheet = function () {
    const p = DB.getProfile();
    UI.sheet(`<h3 class="h3 mb8">Gerar treino com IA</h3>
      <p class="muted small mb12">A IA monta uma ficha com base no seu objetivo e frequência. Você revisa antes de salvar.</p>
      <div class="field"><label>Objetivo</label><select class="input" id="g-goal"><option value="ganhar">Ganhar massa</option><option value="perder">Perder gordura</option><option value="manter">Manter / condicionamento</option></select></div>
      <div class="row gap10">
        <div class="field grow"><label>Dias/semana</label><input class="input" id="g-days" inputmode="numeric" value="${p.training_frequency || 4}"></div>
        <div class="field grow"><label>Nível</label><select class="input" id="g-level"><option value="iniciante">Iniciante</option><option value="intermediario">Intermediário</option><option value="avancado">Avançado</option></select></div>
      </div>
      <button class="btn" onclick="Flows.runGeneratePlan()">🤖 Gerar ficha</button>`);
  };
  Flows.runGeneratePlan = async function () {
    const goal = document.getElementById('g-goal').value;
    const days = parseInt(document.getElementById('g-days').value) || 4;
    const level = document.getElementById('g-level').value;
    if (!window.AI || !AI.generateWorkoutPlan) return UI.toast('IA indisponível');
    UI.closeModal();
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:42px">🤖</div><h3 class="h3 mt8">Montando seu treino...</h3></div>`);
    const res = await AI.generateWorkoutPlan({ goal, days_per_week: days, level });
    UI.closeModal();
    if (!res || !res.success || !res.data || !res.data.days || !res.data.days.length) {
      return UI.toast((res && res.error) || 'Não consegui gerar agora. Tente novamente.');
    }
    Flows.reviewImportedPlan(Object.assign({ source: 'prebuilt' }, res.data));
  };

  /* ============================================================
     EXECUÇÃO DO TREINO
     ============================================================ */
  Flows.beginWorkout = async function (dayId) {
    const s = WK.startSession(dayId);
    if (WK.flushRemote) await WK.flushRemote(2500);
    UI.closeModal();
    if (s) App.openTab('workoutSession');
  };
  Screens.workoutSession = function () {
    const s = WK.getActiveSession();
    if (!s) return `<div class="screen">${SC.subHeader('Treino', '🏋️')}<div class="empty-state"><div class="e">🏋️</div>Nenhum treino em andamento.</div></div>`;
    const sxs = WK.getSessionExercises(s.id);
    const done = sxs.filter(x => x.completed).length;
    const pct = sxs.length ? Math.round((done / sxs.length) * 100) : 0;
    const simple = s.mode === 'simplificado';
    return `<div class="screen wk-exec">
      ${SC.subHeader(esc(s.title), '🏋️')}
      <div class="card tight mb12">
        <div class="row between small bold"><span>${done} de ${sxs.length} exercícios</span><span class="pill ${simple ? '' : 'orange'}">${simple ? 'Simplificado' : 'Completo'}</span></div>
        <div class="bar orange mt8"><span style="width:${pct}%"></span></div>
        <div class="tiny dim mt6">${simple ? 'Toque no exercício e marque como feito para avançar.' : 'Toque no exercício para registrar suas séries e carga.'} Você pode fechar o app e retomar de onde parou.</div>
      </div>
      ${sxs.map(sx => sessionExRow(sx, simple)).join('')}
      <div style="height:84px"></div>
      <div class="wk-fixed"><button class="btn orange" onclick="Flows.finishWorkout()">Concluir treino${done < sxs.length ? ` (${done}/${sxs.length})` : ' ✅'}</button></div>
    </div>`;
  };
  function sessionExRow(sx, simple) {
    const ex = WK.getExercise(sx.workout_exercise_id) || {};
    const last = simple ? null : WK.lastWeightFor(sx.exercise_name);
    const sets = WK.getSets(sx.id);
    const logged = sets.filter(s => s.completed).length;
    return `<div class="card tight mb10 ${sx.completed ? 'wk-done' : ''}" onclick="Flows.openExercise('${sx.id}')">
      <div class="row gap12">
        <div class="wk-check">${sx.completed ? '✅' : (logged ? '🟠' : '◻️')}</div>
        <div class="grow">
          <b class="small">${esc(sx.exercise_name)}</b>
          <div class="tiny muted">${ex.sets || 3}×${esc(ex.reps || '—')} · descanso ${ex.rest_seconds || 60}s${last != null ? ` · última: ${fmt(last)} kg` : ''}</div>
          ${(!simple && logged) ? `<div class="tiny dim">${logged} série(s) registrada(s)</div>` : ''}
        </div>
        <span class="tiny dim">${simple ? (sx.completed ? 'feito ✓' : 'abrir ›') : 'abrir ›'}</span>
      </div>
    </div>`;
  }

  // partes comuns do modal (GIF + passo a passo + erros)
  function exerciseInfoHtml(sx, info) {
    return `${gifBlock(info)}
      ${info.gif_requires_attribution && info.gif_author ? `<div class="tiny dim mt4">Crédito: ${esc(info.gif_author)}</div>` : ''}
      <div class="section-title mt12">Passo a passo</div>
      <ol class="wk-steps">${(info.instructions_steps || []).map(s => `<li>${esc(s)}</li>`).join('') || '<li>Execute com controle e boa postura.</li>'}</ol>
      ${(info.common_mistakes && info.common_mistakes.length) ? `<div class="section-title">Erros comuns</div><ul class="wk-mistakes">${info.common_mistakes.map(m => `<li>⚠️ ${esc(m)}</li>`).join('')}</ul>` : ''}`;
  }

  /* ---------- modal do exercício (SIMPLIFICADO) ---------- */
  function openExerciseSimple(sx, ex, info) {
    UI.sheet(`
      <div class="row between" style="align-items:flex-start"><h3 class="h3 mb2" style="flex:1">${esc(sx.exercise_name)}</h3><span class="pill">Simplificado</span></div>
      <div class="small muted mb10">${esc(sx.muscle_group || info.muscle_group || '')}${ex.sets ? ` · ${ex.sets}×${esc(ex.reps || '—')} · descanso ${ex.rest_seconds || 60}s` : ''}</div>
      ${exerciseInfoHtml(sx, info)}
      ${sx.completed ? `<div class="card tight mt12" style="border-color:var(--green)"><b class="small">✅ Exercício já marcado como feito</b></div>` : ''}
      <button class="btn mt12" onclick="Flows.markExerciseDone('${sx.id}')">${sx.completed ? 'Próximo exercício →' : '✓ Marquei como feito'}</button>
    `);
  }
  // marca feito e avança automaticamente para o próximo exercício do dia
  Flows.markExerciseDone = function (sxId) {
    WK.completeExercise(sxId);
    UI.closeModal();
    App.refresh();
    const s = WK.getActiveSession();
    if (!s) return;
    const next = WK.getSessionExercises(s.id).find(x => !x.completed);
    if (next) { UI.toast('Feito! Próximo exercício 💪', 'xp'); setTimeout(() => Flows.openExercise(next.id), 140); }
    else { setTimeout(() => Flows.finishWorkout(), 160); }
  };

  /* ---------- modal do exercício (COMPLETO) ---------- */
  Flows.openExercise = function (sxId) {
    const sx = WK.getSessionExercise(sxId); if (!sx) return;
    const ex = WK.getExercise(sx.workout_exercise_id) || { sets: 3, reps: '10', rest_seconds: 60 };
    const info = (window.EXLIB ? EXLIB.resolve(sx.exercise_name, sx.muscle_group) : { instructions_steps: [], common_mistakes: [], gif_status: 'missing', gif_url: '' });
    const sess = WK.getActiveSession();
    if (sess && sess.mode === 'simplificado') return openExerciseSimple(sx, ex, info);
    const last = WK.lastWeightFor(sx.exercise_name);
    const existing = WK.getSets(sxId);
    const nSets = ex.sets || 3;
    let rows = '';
    for (let i = 1; i <= nSets; i++) {
      const cur = existing.find(s => s.set_number === i) || {};
      rows += `<div class="row gap8 wk-setrow" id="setrow-${sxId}-${i}">
        <div class="wk-setn">${i}</div>
        <input class="input wk-in" id="reps-${sxId}-${i}" inputmode="numeric" placeholder="reps" value="${cur.reps != null ? cur.reps : ''}">
        <input class="input wk-in" id="wt-${sxId}-${i}" inputmode="decimal" placeholder="kg" value="${cur.weight != null ? cur.weight : (last != null ? last : '')}">
        <button class="btn sm ${cur.completed ? 'secondary' : ''}" style="width:auto" onclick="Flows.logSet('${sxId}',${i})">${cur.completed ? '✓' : 'OK'}</button>
      </div>`;
    }
    UI.sheet(`
      <h3 class="h3 mb2">${esc(sx.exercise_name)}</h3>
      <div class="small muted mb10">${esc(sx.muscle_group || info.muscle_group || '')}${info.equipment ? ' · ' + esc(info.equipment) : ''}</div>
      ${gifBlock(info)}
      ${info.gif_requires_attribution && info.gif_author ? `<div class="tiny dim mt4">Crédito: ${esc(info.gif_author)}</div>` : ''}
      <div class="section-title mt12">Passo a passo</div>
      <ol class="wk-steps">${(info.instructions_steps || []).map(s => `<li>${esc(s)}</li>`).join('') || '<li>Execute com controle e boa postura.</li>'}</ol>
      ${(info.common_mistakes && info.common_mistakes.length) ? `<div class="section-title">Erros comuns</div><ul class="wk-mistakes">${info.common_mistakes.map(m => `<li>⚠️ ${esc(m)}</li>`).join('')}</ul>` : ''}
      <div class="section-title">Séries de hoje · ${ex.sets || 3}×${esc(ex.reps || '—')}</div>
      <div class="tiny muted mb8">Informe repetições e carga (kg) de cada série.${last != null ? ` Última carga: ${fmt(last)} kg.` : ''}</div>
      ${rows}
      <div class="field mt10"><label>Esforço percebido (opcional, 1–10)</label><input class="input" id="rpe-${sxId}" inputmode="numeric" placeholder="ex: 8"></div>
      <button class="btn mt8" onclick="Flows.completeExercise('${sxId}')">Concluir exercício ✅</button>
    `);
  };
  Flows.logSet = function (sxId, n) {
    const reps = document.getElementById(`reps-${sxId}-${n}`).value;
    const weight = document.getElementById(`wt-${sxId}-${n}`).value;
    if (!reps && !weight) return UI.toast('Informe reps e carga');
    const rpe = (document.getElementById(`rpe-${sxId}`) || {}).value;
    WK.logSet(sxId, { set_number: n, reps, weight, perceived_effort: parseInt(rpe) || null });
    const btn = document.querySelector(`#setrow-${sxId}-${n} button`);
    if (btn) { btn.textContent = '✓'; btn.classList.add('secondary'); }
    UI.toast('Série registrada', 'xp');
  };
  Flows.completeExercise = function (sxId) {
    const sets = WK.getSets(sxId);
    if (!sets.some(s => s.completed)) return UI.toast('Registre ao menos 1 série');
    WK.completeExercise(sxId);
    UI.closeModal();
    App.refresh();
    UI.toast('Exercício concluído 💪', 'xp');
  };

  /* ---------- conclusão do treino ---------- */
  Flows.finishWorkout = function () {
    const s = WK.getActiveSession(); if (!s) return;
    const sxs = WK.getSessionExercises(s.id);
    const done = sxs.filter(x => x.completed).length;
    if (done < sxs.length) {
      return UI.modal(`<div class="center"><div class="big-emoji" style="font-size:42px">🤔</div><h3 class="h3 mt8">Concluir mesmo assim?</h3><p class="muted small mt6">Você concluiu ${done} de ${sxs.length} exercícios.</p><div class="row gap10 mt20"><button class="btn secondary grow" onclick="UI.closeModal()">Continuar treino</button><button class="btn grow" onclick="Flows.doFinishWorkout()">Concluir</button></div></div>`);
    }
    Flows.doFinishWorkout();
  };
  Flows.doFinishWorkout = async function () {
    const s = WK.getActiveSession(); if (!s) { UI.closeModal(); return; }
    UI.closeModal();
    const r = await WK.completeSession(s.id);
    if (!r) { App.openTabReset('gym'); return; }
    UI.confetti();
    const simple = r.session.mode === 'simplificado';
    const prLine = (!simple && r.prs.length) ? r.prs.map(p => `Evoluiu <b>+${p.delta} kg</b> no ${esc(p.name)}`).join('<br>') : '';
    _lastSession = r.session.id;
    UI.modal(`<div class="celebrate">
      <div class="big-emoji" style="animation:float 2s infinite">💪</div>
      <h2 class="h2 mt8">Treino concluído!</h2>
      <p class="muted small mt6">${esc(r.session.title)} · ${r.duration} min</p>
      <div class="wk-summary mt12">
        ${simple ? '' : `<div class="wk-stat"><div class="v">${fmt(r.totalVolume)}</div><div class="k">kg levantados</div></div>`}
        <div class="wk-stat"><div class="v">${r.exDone}</div><div class="k">exercícios</div></div>
        ${simple ? '' : `<div class="wk-stat"><div class="v">${r.setsDone}</div><div class="k">séries</div></div>`}
      </div>
      ${prLine ? `<div class="card tight mt12" style="border-color:var(--green)"><b class="small">🏆 Recorde!</b><div class="small mt4">${prLine}</div></div>` : ''}
      <div class="reward mt12">
        <div class="reward-chip"><span class="em">⚡</span>+${r.xp}<span class="tiny dim">XP</span></div>
        <div class="reward-chip"><span class="em">${UI.COIN}</span>+${r.coins}</div>
      </div>
      <button class="btn mt16" onclick="UI.closeModal();App.openTabReset('gym')">Continuar</button>
      <button class="btn secondary mt8" onclick="Flows.shareWorkout('${r.session.id}')">📣 Compartilhar treino</button>
    </div>`);
  };

  /* ---------- compartilhar ---------- */
  let _lastSession = null;
  Flows.shareWorkout = function (sessionId) {
    const s = WK.getSession(sessionId) || (window.WK && WK.getSession(_lastSession)); if (!s) return;
    const simple = s.mode === 'simplificado';
    const prog = simple ? null : WK.exerciseProgressList().filter(e => e.deltaFromFirst > 0)[0];
    const evo = prog ? `\nEvoluí +${prog.deltaFromFirst} kg no ${prog.name}` : '';
    const text = simple
      ? `Concluí ${s.title} 💪`
      : `Concluí ${s.title} 💪\nVolume total: ${fmt(s.total_volume)} kg${evo}`;
    const groups = DB.getMyGroups ? DB.getMyGroups() : [];
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:44px">💪</div><h3 class="h3 mt8">Compartilhar treino?</h3>
      <p class="muted small mt8" style="white-space:pre-line">${esc(text)}</p>
      <div class="col gap10 mt20">
        <button class="btn secondary" onclick="UI.closeModal()">Não compartilhar</button>
        <button class="btn" onclick="Flows.doShareWorkout(${JSON.stringify(text).replace(/"/g, '&quot;')},'public')">Feed geral</button>
        ${groups.map(g => `<button class="btn secondary" onclick="Flows.doShareWorkout(${JSON.stringify(text).replace(/"/g, '&quot;')},'group','${g.id}')">Grupo: ${esc(g.name)}</button>`).join('')}
      </div></div>`);
  };
  Flows.doShareWorkout = async function (text, visibility, groupId) {
    try { await DB.createPost({ type: 'workout', text, photo_url: '', visibility: visibility || 'public', group_id: visibility === 'group' ? groupId : null }); } catch (e) {}
    if (window.ECON) { try { await ECON.awardAction(visibility === 'group' ? 'group_post' : 'post'); } catch (e) {} }
    UI.closeModal(); UI.toast('Compartilhado no feed! 🎉'); App.refresh();
  };

  /* ============================================================
     EVOLUÇÃO DE CARGA
     ============================================================ */
  Screens.workoutProgress = function () {
    const list = WK.exerciseProgressList();
    return `<div class="screen">
      ${SC.subHeader('Evolução de carga', '📈')}
      ${list.length ? list.map(progressCard).join('') : `<div class="empty-state"><div class="e">📈</div>Registre treinos com carga para ver sua evolução.</div>`}
    </div>`;
  };
  function progressCard(e) {
    const up = e.deltaFromFirst > 0;
    const max = Math.max.apply(null, e.points.map(p => p.weight)) || 1;
    const bars = e.points.slice(-8).map(p => `<div class="wk-bar" style="height:${Math.max(8, Math.round((p.weight / max) * 56))}px" title="${SC.fmtDate(p.date)}: ${fmt(p.weight)}kg"></div>`).join('');
    return `<div class="card mb12">
      <div class="row between"><b class="small">${esc(e.name)}</b><span class="pill ${up ? 'green' : ''}">${up ? '+' : ''}${e.deltaFromFirst} kg</span></div>
      <div class="wk-chart mt10">${bars}</div>
      <div class="row between tiny muted mt8">
        <span>Início: ${fmt(e.first.weight)} kg</span>
        <span>Atual: ${fmt(e.last.weight)} kg</span>
        <span>Melhor: ${fmt(e.best)} kg</span>
      </div>
    </div>`;
  }

  /* ============================================================
     RELATÓRIO DE TREINO
     ============================================================ */
  Screens.workoutReport = function () {
    const r = WK.weeklyReport();
    return `<div class="screen">
      ${SC.subHeader('Relatório de treino', '📊')}
      <div class="wk-summary mb12">
        <div class="wk-stat"><div class="v">${r.workoutsThisWeek}</div><div class="k">treinos/semana</div></div>
        <div class="wk-stat"><div class="v">${fmt(r.weekVolume)}</div><div class="k">kg na semana</div></div>
        <div class="wk-stat"><div class="v">${r.prs}</div><div class="k">recordes</div></div>
      </div>
      ${r.bestEvolution ? `<div class="card tight mb10"><div class="tiny muted">Melhor evolução</div><b>${esc(r.bestEvolution.name)} +${r.bestEvolution.deltaFromFirst} kg</b></div>` : ''}
      ${r.mostConsistent ? `<div class="card tight mb10"><div class="tiny muted">Exercício mais consistente</div><b>${esc(r.mostConsistent.name)} — ${r.mostConsistent.sessions} treinos</b></div>` : ''}
      <div class="card tight mb10"><div class="tiny muted">Volume total (histórico)</div><b>${fmt(r.totalVolume)} kg em ${r.totalSessions} treinos</b></div>
      ${r.stalled.length ? `<div class="card tight mb10"><div class="tiny muted">Sem evolução recente</div><b>${r.stalled.map(esc).join(', ')}</b></div>` : ''}
      <button class="btn mt8" onclick="Flows.workoutCoach()">🤖 Análise do coach IA</button>
    </div>`;
  };
  Flows.workoutCoach = async function () {
    if (!window.AI || !AI.workoutCoach) return UI.toast('IA indisponível');
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:42px">🤖</div><h3 class="h3 mt8">Analisando seus treinos...</h3></div>`);
    const res = await AI.workoutCoach();
    UI.closeModal();
    if (!res || !res.success) return UI.toast((res && res.error) || 'Não consegui analisar agora.');
    const d = res.data || res;
    UI.modal(`<div class="center"><div class="big-emoji" style="font-size:40px">🤖</div><h3 class="h3 mt8">Coach FitLevup</h3>
      <p class="small mt10" style="text-align:left">${esc(d.summary || d.message || '')}</p>
      ${d.next_action ? `<div class="card tight mt12" style="text-align:left"><b class="small">Próximo passo</b><div class="small mt4">${esc(d.next_action)}</div></div>` : ''}
      <button class="btn mt16" onclick="UI.closeModal()">Entendi</button></div>`);
  };

  window.WKUI = { gifBlock };
})();
