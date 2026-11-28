/* ============================================================
   Strivon V3 — Tela e fluxos da Strivon AI
   Sobrescreve Screens.ai e adiciona Flows de IA. Carrega após
   screens.js/app.js/ai.js.
   ============================================================ */
(function () {
  const esc = (s) => UI.esc(s);
  const SC = window.SC;
  const AIUI = { msgs: [], daily: null, busy: false };
  window.AIUI = AIUI;

  const CONF = { low: ['Estimativa', 'var(--ink-3)'], medium: ['Confiança média', 'var(--orange-d)'], high: ['Confiança alta', 'var(--green-d)'] };

  function aiCard(d, title) {
    if (!d) return '';
    if (!d.success) return `<div class="card mb12" style="border-color:var(--red)"><b class="small" style="color:var(--red)">⚠️ ${esc(d.error || 'Não consegui analisar agora.')}</b></div>`;
    const c = CONF[d.confidence] || CONF.low;
    const list = (arr, ic) => (arr && arr.length) ? `<div class="mt8">${arr.map(x => `<div class="row gap8 small" style="align-items:flex-start"><span>${ic}</span><span class="grow">${esc(x)}</span></div>`).join('')}</div>` : '';
    return `<div class="ai-result-card mb12">
      ${title ? `<div class="ai-tag">⚡ ${esc(title)}</div>` : ''}
      ${d.summary ? `<p class="ai-summary">${esc(d.summary)}</p>` : ''}
      ${list(d.insights, '•')}
      ${list(d.recommendations, '✅')}
      ${list(d.warnings, '⚠️')}
      ${d.next_action ? `<div class="ai-next mt8">👉 ${esc(d.next_action)}</div>` : ''}
      ${d.confidence ? `<div class="tiny dim mt8" style="color:${c[1]}">${c[0]}</div>` : ''}
    </div>`;
  }

  const SUGGESTIONS = [
    'O que falta na minha dieta hoje?',
    'Como foi minha semana?',
    'O que devo melhorar?',
    'Me motive para treinar hoje.'
  ];

  Screens.ai = () => {
    const p = DB.getProfile();
    return `<div class="screen">
      ${SC.subHeader('FitLevup AI', '⚡')}
      <div class="ai-hero mb16">
        <div class="row gap10"><span style="font-size:30px">⚡</span><div><b style="font-size:17px">FitLevup AI</b><div class="small" style="opacity:.95">Sua inteligência de dieta, treino e consistência</div></div></div>
      </div>

      <div class="section-title" style="margin-top:4px">Análise do dia</div>
      ${AIUI.daily ? aiCard(AIUI.daily, 'Insight do dia') : `<button class="btn mb12" onclick="Flows.aiDaily()">Gerar análise do dia</button>`}

      <div class="row gap8 mb12">
        <button class="btn secondary grow" onclick="Flows.aiWeekly()">📊 Relatório semanal</button>
        <button class="btn secondary grow" onclick="Flows.aiBody()">📈 Evolução</button>
      </div>

      <div class="section-title">Conversar</div>
      <div class="row gap8 wrap mb12">
        ${SUGGESTIONS.map(s => `<button class="chip" onclick="Flows.aiAsk('${esc(s).replace(/'/g, "\\'")}')">${esc(s)}</button>`).join('')}
      </div>
      <div id="ai-thread">${AIUI.msgs.map(renderMsg).join('')}${AIUI.busy ? `<div class="ai-bubble ai"><span class="btn-spin" style="border-color:rgba(20,194,101,.3);border-top-color:var(--green)"></span> Analisando seus dados...</div>` : ''}</div>

      <div class="row gap8 mt12">
        <input class="input grow" id="ai-input" placeholder="Pergunte à FitLevup AI..." onkeydown="if(event.key==='Enter')Flows.aiSend()">
        <button class="btn" style="width:auto;padding:14px 18px" onclick="Flows.aiSend()">Enviar</button>
      </div>
      <p class="tiny dim center mt12">A FitLevup AI dá orientações gerais e não substitui nutricionista, médico ou personal.</p>
    </div>`;
  };

  function renderMsg(m) {
    if (m.role === 'user') return `<div class="ai-bubble user">${esc(m.text)}</div>`;
    return aiCard(m.data);
  }

  Flows.aiSend = function () {
    const el = document.getElementById('ai-input');
    const text = (el && el.value || '').trim();
    if (!text) return;
    Flows.aiAsk(text);
  };
  Flows.aiAsk = async function (text) {
    if (AIUI.busy) return;
    AIUI.msgs.push({ role: 'user', text });
    AIUI.busy = true; App.refresh();
    const data = await AI.askStrivonAI(text);
    AIUI.busy = false;
    AIUI.msgs.push({ role: 'ai', data });
    App.refresh();
    setTimeout(() => { const t = document.getElementById('ai-thread'); if (t) t.scrollIntoView({ block: 'end' }); }, 30);
  };
  Flows.aiDaily = async function () {
    if (AIUI.busy) return;
    AIUI.busy = true; UI.showLoader('Analisando seus dados...');
    AIUI.daily = await AI.generateDailyNutritionInsight(true);
    AIUI.busy = false; UI.hideLoader(); App.refresh();
  };
  Flows.aiWeekly = async function () {
    UI.showLoader('Gerando relatório da semana...');
    const d = await AI.generateWeeklyReport();
    UI.hideLoader();
    UI.modal(`<div>${aiCard(d, 'Relatório semanal') || ''}<button class="btn secondary mt8" onclick="UI.closeModal()">Fechar</button></div>`);
  };
  Flows.aiBody = async function () {
    UI.showLoader('Analisando sua evolução...');
    const d = await AI.analyzeBodyProgress();
    UI.hideLoader();
    UI.modal(`<div>${aiCard(d, 'Evolução corporal') || ''}<button class="btn secondary mt8" onclick="UI.closeModal()">Fechar</button></div>`);
  };
  // análise de refeição (usada na Dieta) e estimativa por foto
  Flows.aiMeal = async function (meal) {
    UI.showLoader('Analisando refeição...');
    const d = await AI.analyzeMeal(meal || {});
    UI.hideLoader();
    UI.modal(`<div>${aiCard(d, 'Análise da refeição') || ''}<button class="btn secondary mt8" onclick="UI.closeModal()">Fechar</button></div>`);
  };

  window.AICard = aiCard; // reutilizável em outras telas
})();
