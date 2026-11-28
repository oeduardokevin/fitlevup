/* ============================================================
   Strivon — UI helpers: render, toast, modais, componentes
   ============================================================ */
(function () {
  const UI = {};
  const $ = (s, el = document) => el.querySelector(s);
  UI.$ = $;
  UI.app = () => document.getElementById('app');

  UI.esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Toast ---------- */
  UI.toast = function (msg, kind = '') {
    const root = document.getElementById('toast-root');
    const t = document.createElement('div');
    t.className = 'toast ' + kind;
    t.textContent = msg;
    root.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s, transform .3s'; t.style.opacity = '0'; t.style.transform = 'translateY(10px)'; }, 1800);
    setTimeout(() => t.remove(), 2150);
  };

  /* ---------- Modal / bottom sheet ---------- */
  // Limpa QUALQUER overlay preso (corrige tela esbranquiçada/backdrop preso)
  UI.cleanupModals = function () {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    document.querySelectorAll('.overlay').forEach((o) => { if (!root || !root.contains(o)) o.remove(); });
    document.body.classList.remove('modal-open');
  };
  UI.closeModal = function () {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    document.body.classList.remove('modal-open');
  };
  UI.sheet = function (innerHTML, { onClose } = {}) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="overlay"><div class="sheet"><div class="grab"></div>${innerHTML}</div></div>`;
    document.body.classList.add('modal-open');
    const overlay = root.querySelector('.overlay');
    const sheet = root.querySelector('.sheet');
    overlay.addEventListener('click', (e) => { if (e.target === overlay) { UI.closeModal(); onClose && onClose(); } });
    UI.enableSheetDrag(sheet, overlay, onClose);
    return sheet;
  };
  // modal compacto e centralizado (não ocupa a tela toda)
  UI.modal = function (innerHTML, { onClose } = {}) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="overlay center"><div class="sheet compact">${innerHTML}</div></div>`;
    document.body.classList.add('modal-open');
    const overlay = root.querySelector('.overlay');
    overlay.addEventListener('click', (e) => { if (e.target === overlay) { UI.closeModal(); onClose && onClose(); } });
    return root.querySelector('.sheet');
  };
  // Arrastar bottom sheet para baixo (touch + mouse). Fecha se passar de 30%.
  UI.enableSheetDrag = function (sheet, overlay, onClose) {
    const handle = sheet.querySelector('.grab');
    if (!handle) return;
    let startY = 0, dy = 0, dragging = false, h = 1;
    const setBg = (a) => { if (overlay) overlay.style.background = `rgba(10,20,15,${a})`; };
    const down = (y) => { dragging = true; startY = y; h = sheet.offsetHeight || 1; sheet.style.transition = 'none'; };
    const move = (y) => {
      if (!dragging) return;
      dy = Math.max(0, y - startY);
      sheet.style.transform = `translateY(${dy}px)`;
      setBg(Math.max(0, 0.55 * (1 - dy / h)));
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      sheet.style.transition = 'transform .22s ease';
      if (dy > h * 0.3) {
        sheet.style.transform = 'translateY(100%)';
        setBg(0);
        setTimeout(() => { UI.closeModal(); onClose && onClose(); }, 200);
      } else {
        sheet.style.transform = 'translateY(0)';
        if (overlay) overlay.style.background = '';
      }
      dy = 0;
    };
    handle.addEventListener('touchstart', (e) => down(e.touches[0].clientY), { passive: true });
    handle.addEventListener('touchmove', (e) => move(e.touches[0].clientY), { passive: true });
    handle.addEventListener('touchend', up);
    handle.addEventListener('mousedown', (e) => {
      e.preventDefault(); down(e.clientY);
      const mm = (ev) => move(ev.clientY);
      const mu = () => { up(); document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); };
      document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu);
    });
  };
  // aliases pedidos no spec
  UI.openBottomSheet = (content, opts) => UI.sheet(content, opts || {});
  UI.closeBottomSheet = () => UI.closeModal();

  /* ---------- Tela de carregamento profissional ---------- */
  const LOADER_LOGO = `<svg viewBox="0 0 24 24" fill="none"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
  UI.showLoader = function (text = 'Carregando...') {
    let el = document.getElementById('app-loader');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-loader';
      el.className = 'app-loader';
      el.innerHTML = `
        <div class="al-bg"></div>
        <div class="al-center">
          <div class="al-logo">${LOADER_LOGO}</div>
          <div class="al-brand">FitLevup</div>
          <div class="al-bar"><span></span></div>
          <div class="al-text">${UI.esc(text)}</div>
        </div>`;
      document.body.appendChild(el);
    } else {
      el.classList.remove('hide');
      const t = el.querySelector('.al-text'); if (t) t.textContent = text;
    }
  };
  UI.hideLoader = function () {
    const el = document.getElementById('app-loader');
    if (!el) return;
    el.classList.add('hide');
    setTimeout(() => { if (el && el.parentNode) el.remove(); }, 420);
  };

  /* ---------- Celebrations ---------- */
  UI.levelUpModal = function (level, reward) {
    UI.confetti();
    UI.modal(`
      <div class="celebrate">
        <div class="big-emoji">🎉</div>
        <h2 class="h2 mt8">Você subiu para o <span class="shine-text">nível ${level}</span>!</h2>
        <p class="muted mt8">Abra seu baú de bônus 🎁</p>
        <div class="reward">
          <div class="reward-chip"><span class="em"><svg viewBox="0 0 24 24" width="26" height="26" style="vertical-align:-5px"><circle cx="12" cy="12" r="10" fill="#ffce3a" stroke="#e0a600" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3c4" stroke-width="1.4"/><path d="M12 7.5v9M9.6 9.4h3.2a1.7 1.7 0 010 3.4H10m0 0h3a1.7 1.7 0 010 3.4H9.6" fill="none" stroke="#b07e00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>+${reward.coins}<span class="tiny dim">moedas</span></div>
          <div class="reward-chip"><span class="em">⚡</span>+${reward.xp}<span class="tiny dim">XP bônus</span></div>
          <div class="reward-chip"><span class="em">❄️</span>+1<span class="tiny dim">congelamento</span></div>
        </div>
        <button class="btn mt20" onclick="UI.closeModal(); App.refresh();">Coletar recompensas</button>
        <button class="btn ghost mt8" onclick="Flows.quickShare('level_up','Subi para o nível ${level} ⚡')">📣 Compartilhar no Feed</button>
      </div>`);
  };
  UI.achievementModal = function (a) {
    UI.confetti();
    UI.modal(`
      <div class="celebrate">
        <div class="big-emoji">${a.icon}</div>
        <span class="pill gold mt8">🏆 Conquista desbloqueada</span>
        <h2 class="h2 mt12">${UI.esc(a.title)}</h2>
        <p class="muted mt8">${UI.esc(a.desc)}</p>
        <div class="reward">
          <div class="reward-chip"><span class="em">⚡</span>+${a.xp}<span class="tiny dim">XP</span></div>
          <div class="reward-chip"><span class="em"><svg viewBox="0 0 24 24" width="26" height="26" style="vertical-align:-5px"><circle cx="12" cy="12" r="10" fill="#ffce3a" stroke="#e0a600" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3c4" stroke-width="1.4"/><path d="M12 7.5v9M9.6 9.4h3.2a1.7 1.7 0 010 3.4H10m0 0h3a1.7 1.7 0 010 3.4H9.6" fill="none" stroke="#b07e00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>+${a.coins}<span class="tiny dim">moedas</span></div>
        </div>
        <button class="btn mt20" onclick="UI.closeModal(); App.refresh();">Continuar</button>
        <button class="btn ghost mt8" onclick="Flows.quickShare('achievement','Conquista desbloqueada: ${UI.esc(a.title)} 🏆')">📣 Compartilhar no Feed</button>
      </div>`);
  };
  UI.chestModal = function () {
    UI.confetti();
    const coins = 30, xp = 50;
    if (window.ECON) { ECON.awardCoins(coins, 'Baú', { bypassCap: true, type: 'chest' }); ECON.awardXP(xp, 'Baú'); }
    else { GAME.addCoins(coins); GAME.addXP(xp, false); }
    UI.modal(`
      <div class="celebrate">
        <div class="big-emoji" style="animation:float 2s infinite">🎁</div>
        <h2 class="h2 mt8">Baú aberto!</h2>
        <div class="reward">
          <div class="reward-chip"><span class="em"><svg viewBox="0 0 24 24" width="26" height="26" style="vertical-align:-5px"><circle cx="12" cy="12" r="10" fill="#ffce3a" stroke="#e0a600" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3c4" stroke-width="1.4"/><path d="M12 7.5v9M9.6 9.4h3.2a1.7 1.7 0 010 3.4H10m0 0h3a1.7 1.7 0 010 3.4H9.6" fill="none" stroke="#b07e00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>+${coins}</div>
          <div class="reward-chip"><span class="em">⚡</span>+${xp}</div>
          <div class="reward-chip"><span class="em">❄️</span>+1</div>
        </div>
        <button class="btn mt20" onclick="UI.closeModal(); App.refresh();">Que massa!</button>
      </div>`);
  };

  /* ---------- Confetti (Web Animations API, com fallback) ---------- */
  UI.confetti = function () {
    const colors = ['#14c265', '#ff7a1a', '#2d7dff', '#7b5cff', '#ffc12b', '#ff4d5e'];
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:300;overflow:hidden';
    for (let i = 0; i < 40; i++) {
      const c = document.createElement('div');
      const sz = 6 + Math.random() * 8;
      c.style.cssText = `position:absolute;top:-20px;left:${Math.random() * 100}%;width:${sz}px;height:${sz}px;background:${colors[i % colors.length]};border-radius:${Math.random() > .5 ? '50%' : '2px'};opacity:.9;transform:rotate(${Math.random() * 360}deg)`;
      wrap.appendChild(c);
      if (typeof c.animate !== 'function') continue;
      const dur = 1.4 + Math.random() * 1.2;
      c.animate([
        { transform: `translateY(0) rotate(0)`, opacity: 1 },
        { transform: `translateY(100vh) rotate(${360 + Math.random() * 360}deg)`, opacity: 0 }
      ], { duration: dur * 1000, easing: 'cubic-bezier(.3,.6,.4,1)' });
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 2800);
  };

  /* ---------- Small components ---------- */
  UI.progressBar = function (value, max, cls = '') {
    const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
    const over = value > max;
    return `<div class="bar ${cls} ${over ? 'over' : ''}"><span style="width:${pct}%"></span></div>`;
  };
  UI.ring = function (pct, color = 'var(--green)', sub = 'consistência') {
    const r = 54, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return `<div class="ring-wrap">
      <svg viewBox="0 0 132 132" width="132" height="132">
        <circle cx="66" cy="66" r="${r}" fill="none" stroke="var(--card-2)" stroke-width="13"/>
        <circle cx="66" cy="66" r="${r}" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round"
          stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 66 66)"
          style="transition:stroke-dashoffset .8s cubic-bezier(.2,.9,.3,1)"/>
      </svg>
      <div class="pct"><b>${pct}%</b><span class="tiny dim">${sub}</span></div>
    </div>`;
  };
  // simple SVG line chart for weight
  UI.lineChart = function (points, { color = 'var(--green)', unit = 'kg' } = {}) {
    if (!points.length) return `<div class="empty-state"><div class="e">📉</div>Sem dados de peso ainda.<br><span class="small">Registre seu peso para começar.</span></div>`;
    if (points.length === 1) return `<div class="empty-state" style="padding:24px"><div class="h1" style="color:${color}">${points[0].v}${unit}</div><div class="small">Registre seu peso em outro dia para ver o gráfico de evolução 📈</div></div>`;
    const W = 320, H = 150, pad = 28;
    const xs = points.map((_, i) => pad + (i * (W - pad * 2)) / Math.max(1, points.length - 1));
    const vals = points.map(p => p.v);
    const min = Math.min(...vals), max = Math.max(...vals);
    const span = (max - min) || 1;
    const ys = vals.map(v => H - pad - ((v - min) / span) * (H - pad * 2));
    const d = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join(' ');
    const area = `${d} L${xs[xs.length - 1].toFixed(1)} ${H - pad} L${xs[0].toFixed(1)} ${H - pad} Z`;
    const dots = xs.map((x, i) => `<circle cx="${x.toFixed(1)}" cy="${ys[i].toFixed(1)}" r="3.5" fill="${color}"/>`).join('');
    return `<svg class="line-chart" viewBox="0 0 ${W} ${H}">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity=".25"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </linearGradient></defs>
      <path d="${area}" fill="url(#g)"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots}
      <text x="${pad}" y="14" font-size="11" fill="var(--ink-3)" font-weight="700">${max}${unit}</text>
      <text x="${pad}" y="${H - 6}" font-size="11" fill="var(--ink-3)" font-weight="700">${min}${unit}</text>
    </svg>`;
  };

  /* ---------- Photo capture helper ---------- */
  UI.readImage = function (file, maxSize = 720) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          const scale = Math.min(1, maxSize / Math.max(width, height));
          width = Math.round(width * scale); height = Math.round(height * scale);
          const cv = document.createElement('canvas'); cv.width = width; cv.height = height;
          cv.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(cv.toDataURL('image/jpeg', 0.8));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  /* ---------- Animated fire (emoji real, só animado) ---------- */
  UI.fire = function (size = 56) {
    return `<span class="fire" style="font-size:${size}px;line-height:1">🔥</span>`;
  };

  /* ---------- Coin icon (SVG — emoji 🪙 não renderiza em todo sistema) ---------- */
  UI.COIN = `<svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px;flex:0 0 auto"><circle cx="12" cy="12" r="10" fill="#ffce3a" stroke="#e0a600" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3c4" stroke-width="1.4"/><path d="M12 7.5v9M9.6 9.4h3.2a1.7 1.7 0 010 3.4H10m0 0h3a1.7 1.7 0 010 3.4H9.6" fill="none" stroke="#b07e00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  UI.coinTag = (n) => `<span style="display:inline-flex;align-items:center;gap:4px">${UI.COIN}${n}</span>`;

  /* ---------- Stat pills padronizados (ofensiva / XP / moedas) ---------- */
  UI.STAT = {
    streak: { ic: '🔥', cls: 'orange', label: 'Ofensiva', text: 'Sua sequência de dias ativos. Mantenha registrando treino, refeição, peso ou foto de evolução todo dia.' },
    xp: { ic: '⚡', cls: 'violet', label: 'XP', text: 'XP aumenta seu nível. Você ganha ao treinar, registrar refeições, completar missões e interagir no feed.' },
    coins: { ic: 'COIN', cls: 'gold', label: 'Moedas', text: 'Moedas servem para recuperar ou proteger sua ofensiva e, em breve, liberar recompensas.' }
  };
  UI.statIcon = (type) => (type === 'coins' ? UI.COIN : (UI.STAT[type] ? UI.STAT[type].ic : ''));
  // pílula reutilizável
  UI.statPill = (type, value, onclick) => {
    const m = UI.STAT[type] || { ic: '', cls: '' };
    return `<span class="pill ${m.cls}"${onclick ? ` onclick="${onclick}" style="cursor:pointer"` : ''}>${UI.statIcon(type)} ${UI.numBR(value)}</span>`;
  };
  // tooltip/mini modal explicando o ícone
  UI.COIN_BIG = `<svg viewBox="0 0 24 24" width="48" height="48"><circle cx="12" cy="12" r="10" fill="#ffce3a" stroke="#e0a600" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3c4" stroke-width="1.4"/><path d="M12 7.5v9M9.6 9.4h3.2a1.7 1.7 0 010 3.4H10m0 0h3a1.7 1.7 0 010 3.4H9.6" fill="none" stroke="#b07e00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  UI.statInfo = (type) => {
    const m = UI.STAT[type]; if (!m) return;
    const bigIcon = type === 'coins' ? UI.COIN_BIG : `<span style="font-size:46px">${m.ic}</span>`;
    UI.modal(`<div class="center">
      <div class="big-emoji" style="font-size:46px;line-height:1">${bigIcon}</div>
      <h3 class="h3 mt8">${m.label}</h3>
      <p class="muted small mt8" style="line-height:1.45">${m.text}</p>
      <button class="btn mt16" onclick="UI.closeModal()">Entendi</button>
    </div>`);
  };

  /* ---------- Formatação brasileira (pt-BR) ---------- */
  // inteiro com separador de milhar: 14500 -> "14.500"
  UI.numBR = (n) => { const v = Number(n); return isFinite(v) ? v.toLocaleString('pt-BR') : '–'; };
  // decimal com vírgula: 78.5 -> "78,5"
  UI.decBR = (n, dec = 1) => {
    const v = Number(n);
    if (!isFinite(v)) return '–';
    return v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: dec });
  };
  // telefone brasileiro: dígitos -> "(11) 91234-5678" / "(11) 1234-5678"
  UI.maskPhone = (value) => {
    let d = String(value || '').replace(/\D/g, '').slice(0, 11);
    if (d.length === 0) return '';
    if (d.length <= 2) return '(' + d;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  };

  window.UI = UI;
})();
/* Strivon UI module — end of file. Componentes reutilizáveis: toast, sheet,
   modais de celebração (level up, conquista, baú), confetti, barras de
   progresso, anel de consistência, gráfico de peso e captura de imagem. */

