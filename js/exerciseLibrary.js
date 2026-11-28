/* ============================================================
   Strivon V3.2 — Biblioteca global de exercícios + resolver de GIF
   - normalizeExerciseName(name): chave canônica (sem acento, minúsculo, hífen)
   - EXLIB.getExerciseGif(name, group): casa nome→alias→biblioteca→GIF ou placeholder
   - EXLIB.resolve(name, group): entrada completa (instruções, erros, gif)
   - EXLIB.getExercisesMissingGif(): exercícios com gif_status != 'available'
   Regra de ouro: NENHUM exercício pode quebrar por falta de GIF. Os GIFs
   embarcados vêm de fonte livre verificada. Metadados ficam por exercício
   (gif_license, gif_source_url, gif_author, gif_requires_attribution) e em
   assets/exercises/LICENSES.md.
   ============================================================ */
(function () {
  const EXLIB = {};
  const GIF_BASE = 'assets/exercises/gifs/';
  const PLACEHOLDER = 'assets/exercises/gifs/placeholder.gif';
  const GROUP_FOLDER = {
    'Peito': 'peito',
    'Costas': 'costas',
    'Pernas': 'pernas',
    'Glúteos': 'gluteos',
    'Panturrilha': 'panturrilha',
    'Ombro': 'ombros',
    'Bíceps': 'biceps',
    'Tríceps': 'triceps',
    'Abdômen': 'abdomen',
    'Cardio': 'cardio',
    'Outros': 'outros'
  };
  const DEFAULT_GIF_LICENSE = {
    license: 'The Unlicense / Public Domain',
    source_url: 'https://github.com/yuhonas/free-exercise-db',
    author: 'yuhonas/free-exercise-db',
    requires_attribution: false
  };
  EXLIB.GIF_BASE = GIF_BASE;
  EXLIB.PLACEHOLDER = PLACEHOLDER;

  /* ---------- normalização ---------- */
  function normalizeExerciseName(name) {
    return String(name || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '') // remove acentos
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')                     // remove especiais
      .trim()
      .replace(/\s+/g, '-')                             // espaços → hífen
      .replace(/-+/g, '-');
  }
  EXLIB.normalizeExerciseName = normalizeExerciseName;

  function aliasOf(key) {
    const map = window.EXERCISE_ALIASES || {};
    return map[key] || key;
  }

  /* ---------- biblioteca (seed) ----------
     Campos: key, name, group, equip, diff, instr[], mistakes[]
     gif opcional (relativo a GIF_BASE/<pasta>/), lic = metadados de licença.
     Por padrão, todo exercício usa GIF derivado de imagens livres em <grupo>/<key>.gif. */
  const I = (...a) => a;   // helper instruções
  const M = (...a) => a;   // helper erros comuns
  const RAW = [
    /* ===== PEITO ===== */
    { key: 'supino-reto', name: 'Supino reto', group: 'Peito', equip: 'Barra', diff: 'intermediario',
      instr: I('Deite no banco com os pés firmes no chão.', 'Pegada um pouco mais aberta que os ombros.', 'Desça a barra até próximo ao peito com controle.', 'Empurre para cima sem tirar os ombros do banco.'),
      mistakes: M('Quicar a barra no peito.', 'Levantar os quadris do banco.', 'Cotovelos abrindo demais (90°).') },
    { key: 'supino-inclinado', name: 'Supino inclinado', group: 'Peito', equip: 'Halteres', diff: 'intermediario',
      instr: I('Ajuste o banco a 30-45°.', 'Segure os halteres na linha do peito alto.', 'Empurre para cima até quase estender.', 'Desça controlando a fase negativa.'),
      mistakes: M('Inclinação alta demais vira ombro.', 'Descer rápido sem controle.') },
    { key: 'supino-declinado', name: 'Supino declinado', group: 'Peito', equip: 'Barra', diff: 'intermediario',
      instr: I('Banco declinado, pés presos.', 'Desça a barra até a base do peito.', 'Empurre de volta com controle.'),
      mistakes: M('Amplitude muito curta.', 'Travar respiração por muito tempo.') },
    { key: 'crucifixo', name: 'Crucifixo', group: 'Peito', equip: 'Halteres', diff: 'iniciante',
      instr: I('Deite com halteres acima do peito.', 'Abra os braços em arco com leve flexão de cotovelo.', 'Sinta o alongamento e volte juntando.'),
      mistakes: M('Flexionar muito o cotovelo (vira supino).', 'Usar carga alta demais.') },
    { key: 'crucifixo-maquina', name: 'Crucifixo máquina (voador)', group: 'Peito', equip: 'Máquina', diff: 'iniciante',
      instr: I('Ajuste o assento na altura do peito.', 'Junte os braços à frente contraindo o peito.', 'Volte controlando.'),
      mistakes: M('Soltar a carga de volta.', 'Encolher os ombros.') },
    { key: 'crossover', name: 'Crossover na polia', group: 'Peito', equip: 'Polia', diff: 'intermediario',
      instr: I('Polias altas, um pé à frente.', 'Puxe os cabos cruzando à frente do corpo.', 'Contraia e retorne devagar.'),
      mistakes: M('Usar impulso do tronco.', 'Amplitude curta.') },
    { key: 'flexao', name: 'Flexão de braço', group: 'Peito', equip: 'Peso corporal', diff: 'iniciante',
      instr: I('Mãos na largura dos ombros.', 'Corpo reto, desça até o peito quase tocar o chão.', 'Empurre de volta.'),
      mistakes: M('Quadril caindo ou subindo.', 'Amplitude parcial.') },

    /* ===== COSTAS ===== */
    { key: 'puxada-alta', name: 'Puxada alta (pulldown)', group: 'Costas', equip: 'Polia', diff: 'iniciante',
      instr: I('Pegada aberta na barra.', 'Puxe até a parte alta do peito.', 'Aperte as escápulas e volte controlando.'),
      mistakes: M('Puxar atrás da nuca.', 'Balançar o tronco.') },
    { key: 'remada-baixa', name: 'Remada baixa', group: 'Costas', equip: 'Polia', diff: 'iniciante',
      instr: I('Sentado, costas retas.', 'Puxe o cabo até o abdômen.', 'Aperte as costas e volte.'),
      mistakes: M('Curvar a lombar.', 'Usar só os braços.') },
    { key: 'remada-curvada', name: 'Remada curvada', group: 'Costas', equip: 'Barra', diff: 'intermediario',
      instr: I('Tronco inclinado ~45°, lombar neutra.', 'Puxe a barra até o abdômen.', 'Desça controlando.'),
      mistakes: M('Arredondar a lombar.', 'Levantar o tronco no movimento.') },
    { key: 'remada-serrote', name: 'Remada serrote (unilateral)', group: 'Costas', equip: 'Halter', diff: 'iniciante',
      instr: I('Apoie joelho e mão no banco.', 'Puxe o halter até a cintura.', 'Desça alongando.'),
      mistakes: M('Girar o tronco.', 'Puxar com o bíceps só.') },
    { key: 'barra-fixa', name: 'Barra fixa', group: 'Costas', equip: 'Peso corporal', diff: 'avancado',
      instr: I('Pegada pronada aberta.', 'Puxe até o queixo passar a barra.', 'Desça controlando até estender.'),
      mistakes: M('Balançar (kipping) sem querer.', 'Amplitude parcial.') },
    { key: 'levantamento-terra', name: 'Levantamento terra', group: 'Costas', equip: 'Barra', diff: 'avancado',
      instr: I('Pés na largura do quadril, barra junto à canela.', 'Lombar neutra, peito aberto.', 'Suba empurrando o chão e estendendo quadril.', 'Desça controlando.'),
      mistakes: M('Arredondar a lombar.', 'Barra longe do corpo.') },

    /* ===== PERNAS ===== */
    { key: 'agachamento-livre', name: 'Agachamento livre', group: 'Pernas', equip: 'Barra', diff: 'intermediario',
      instr: I('Barra no trapézio, pés na largura dos ombros.', 'Desça empurrando o quadril para trás.', 'Desça até coxas paralelas.', 'Suba empurrando o chão.'),
      mistakes: M('Joelhos colapsando para dentro.', 'Calcanhar saindo do chão.', 'Lombar arredondando.') },
    { key: 'leg-press', name: 'Leg press 45°', group: 'Pernas', equip: 'Máquina', diff: 'iniciante',
      instr: I('Pés na plataforma na largura dos ombros.', 'Desça flexionando até ~90°.', 'Empurre sem travar os joelhos.'),
      mistakes: M('Tirar o quadril do apoio.', 'Travar os joelhos no topo.') },
    { key: 'hack-squat', name: 'Hack squat', group: 'Pernas', equip: 'Máquina', diff: 'intermediario',
      instr: I('Costas apoiadas no encosto.', 'Desça controlando até ~90°.', 'Suba empurrando os calcanhares.'),
      mistakes: M('Descer pouco.', 'Joelho para dentro.') },
    { key: 'cadeira-extensora', name: 'Cadeira extensora', group: 'Pernas', equip: 'Máquina', diff: 'iniciante',
      instr: I('Ajuste o apoio acima do tornozelo.', 'Estenda as pernas contraindo o quadríceps.', 'Volte controlando.'),
      mistakes: M('Usar impulso.', 'Soltar a carga na volta.') },
    { key: 'mesa-flexora', name: 'Mesa flexora', group: 'Pernas', equip: 'Máquina', diff: 'iniciante',
      instr: I('Deitado, apoio nos tornozelos.', 'Flexione os joelhos puxando os calcanhares.', 'Volte controlando.'),
      mistakes: M('Levantar o quadril.', 'Amplitude curta.') },
    { key: 'cadeira-flexora', name: 'Cadeira flexora', group: 'Pernas', equip: 'Máquina', diff: 'iniciante',
      instr: I('Sentado, apoio atrás dos tornozelos.', 'Flexione os joelhos.', 'Volte controlando.'),
      mistakes: M('Usar impulso.', 'Descolar as costas.') },
    { key: 'stiff', name: 'Stiff', group: 'Pernas', equip: 'Barra', diff: 'intermediario',
      instr: I('Pernas semi-estendidas.', 'Desça a barra rente às pernas empurrando o quadril.', 'Suba contraindo o posterior.'),
      mistakes: M('Arredondar a lombar.', 'Flexionar muito os joelhos.') },
    { key: 'avanco', name: 'Avanço (afundo)', group: 'Pernas', equip: 'Halteres', diff: 'intermediario',
      instr: I('Passo à frente, tronco ereto.', 'Desça até o joelho de trás quase tocar.', 'Volte empurrando o calcanhar da frente.'),
      mistakes: M('Joelho passando muito da ponta do pé.', 'Tronco inclinado.') },
    { key: 'bulgaro', name: 'Agachamento búlgaro', group: 'Pernas', equip: 'Halteres', diff: 'avancado',
      instr: I('Pé de trás apoiado no banco.', 'Desça flexionando a perna da frente.', 'Suba empurrando o calcanhar.'),
      mistakes: M('Inclinar demais o tronco.', 'Base muito curta.') },
    { key: 'panturrilha-pe', name: 'Panturrilha em pé', group: 'Panturrilha', equip: 'Máquina', diff: 'iniciante',
      instr: I('Ponta dos pés no apoio.', 'Suba na ponta dos pés ao máximo.', 'Desça alongando.'),
      mistakes: M('Amplitude curta.', 'Movimento rápido sem contração.') },
    { key: 'panturrilha-sentado', name: 'Panturrilha sentado', group: 'Panturrilha', equip: 'Máquina', diff: 'iniciante',
      instr: I('Joelhos sob o apoio.', 'Eleve os calcanhares contraindo.', 'Desça alongando.'),
      mistakes: M('Pouca amplitude.', 'Apoio mal posicionado.') },

    /* ===== GLÚTEOS / POSTERIOR ===== */
    { key: 'elevacao-pelvica', name: 'Elevação pélvica (hip thrust)', group: 'Glúteos', equip: 'Barra', diff: 'intermediario',
      instr: I('Costas apoiadas no banco, barra no quadril.', 'Eleve o quadril contraindo os glúteos.', 'Desça controlando.'),
      mistakes: M('Hiperextender a lombar.', 'Amplitude curta.') },
    { key: 'gluteo-polia', name: 'Glúteo na polia (coice)', group: 'Glúteos', equip: 'Polia', diff: 'iniciante',
      instr: I('Tornozeleira na polia baixa.', 'Estenda a perna para trás contraindo o glúteo.', 'Volte controlando.'),
      mistakes: M('Arquear a lombar.', 'Usar impulso.') },
    { key: 'abdutora', name: 'Cadeira abdutora', group: 'Glúteos', equip: 'Máquina', diff: 'iniciante',
      instr: I('Sentado, joelhos nos apoios.', 'Abra as pernas contra a resistência.', 'Volte controlando.'),
      mistakes: M('Inclinar o tronco para forçar.', 'Movimento muito rápido.') },
    { key: 'adutora', name: 'Cadeira adutora', group: 'Pernas', equip: 'Máquina', diff: 'iniciante',
      instr: I('Sentado, joelhos abertos nos apoios.', 'Feche as pernas contra a resistência.', 'Volte controlando.'),
      mistakes: M('Amplitude exagerada.', 'Soltar a carga.') },

    /* ===== OMBRO ===== */
    { key: 'desenvolvimento', name: 'Desenvolvimento', group: 'Ombro', equip: 'Halteres', diff: 'intermediario',
      instr: I('Sentado, halteres na altura dos ombros.', 'Empurre para cima até quase estender.', 'Desça controlando.'),
      mistakes: M('Arquear a lombar.', 'Descer pouco.') },
    { key: 'elevacao-lateral', name: 'Elevação lateral', group: 'Ombro', equip: 'Halteres', diff: 'iniciante',
      instr: I('Halteres ao lado do corpo.', 'Eleve até a linha dos ombros.', 'Desça controlando.'),
      mistakes: M('Usar impulso.', 'Subir acima dos ombros encolhendo o trapézio.') },
    { key: 'elevacao-frontal', name: 'Elevação frontal', group: 'Ombro', equip: 'Halteres', diff: 'iniciante',
      instr: I('Halteres à frente das coxas.', 'Eleve à frente até a altura dos ombros.', 'Desça controlando.'),
      mistakes: M('Balançar o tronco.', 'Subir alto demais.') },
    { key: 'remada-alta', name: 'Remada alta', group: 'Ombro', equip: 'Barra', diff: 'intermediario',
      instr: I('Pegada fechada na barra.', 'Puxe a barra até a altura do peito alto.', 'Desça controlando.'),
      mistakes: M('Subir os cotovelos muito acima dos ombros.', 'Usar impulso.') },
    { key: 'crucifixo-invertido', name: 'Crucifixo invertido', group: 'Ombro', equip: 'Halteres', diff: 'iniciante',
      instr: I('Tronco inclinado à frente.', 'Abra os braços para trás contraindo o posterior do ombro.', 'Volte controlando.'),
      mistakes: M('Usar trapézio.', 'Carga alta demais.') },
    { key: 'face-pull', name: 'Face pull', group: 'Ombro', equip: 'Polia', diff: 'iniciante',
      instr: I('Polia na altura do rosto, corda.', 'Puxe a corda em direção ao rosto abrindo os cotovelos.', 'Volte controlando.'),
      mistakes: M('Puxar muito baixo.', 'Usar carga excessiva.') },

    /* ===== BÍCEPS ===== */
    { key: 'rosca-direta', name: 'Rosca direta', group: 'Bíceps', equip: 'Barra', diff: 'iniciante',
      instr: I('Cotovelos junto ao corpo.', 'Flexione a barra até a contração máxima.', 'Desça controlando.'),
      mistakes: M('Balançar o tronco.', 'Mover os cotovelos para frente.') },
    { key: 'rosca-alternada', name: 'Rosca alternada', group: 'Bíceps', equip: 'Halteres', diff: 'iniciante',
      instr: I('Halteres ao lado do corpo.', 'Flexione um braço por vez.', 'Desça controlando.'),
      mistakes: M('Impulso de ombro.', 'Soltar na volta.') },
    { key: 'rosca-martelo', name: 'Rosca martelo', group: 'Bíceps', equip: 'Halteres', diff: 'iniciante',
      instr: I('Pegada neutra (polegar para cima).', 'Flexione mantendo a pegada neutra.', 'Desça controlando.'),
      mistakes: M('Girar o punho.', 'Usar impulso.') },
    { key: 'rosca-scott', name: 'Rosca scott', group: 'Bíceps', equip: 'Máquina', diff: 'iniciante',
      instr: I('Braços apoiados no banco scott.', 'Flexione até a contração.', 'Desça sem estender totalmente de forma brusca.'),
      mistakes: M('Estender com solavanco.', 'Tirar os braços do apoio.') },
    { key: 'rosca-concentrada', name: 'Rosca concentrada', group: 'Bíceps', equip: 'Halter', diff: 'iniciante',
      instr: I('Cotovelo apoiado na coxa.', 'Flexione concentrando no bíceps.', 'Desça controlando.'),
      mistakes: M('Usar o ombro.', 'Movimento rápido.') },

    /* ===== TRÍCEPS ===== */
    { key: 'triceps-pulley', name: 'Tríceps pulley', group: 'Tríceps', equip: 'Polia', diff: 'iniciante',
      instr: I('Cotovelos junto ao corpo.', 'Estenda os braços para baixo.', 'Volte controlando até 90°.'),
      mistakes: M('Abrir os cotovelos.', 'Inclinar o tronco para forçar.') },
    { key: 'triceps-testa', name: 'Tríceps testa', group: 'Tríceps', equip: 'Barra', diff: 'intermediario',
      instr: I('Deitado, barra acima da testa.', 'Flexione os cotovelos descendo a barra.', 'Estenda de volta.'),
      mistakes: M('Mover os cotovelos.', 'Descer rápido demais.') },
    { key: 'triceps-frances', name: 'Tríceps francês', group: 'Tríceps', equip: 'Halter', diff: 'intermediario',
      instr: I('Halter acima da cabeça.', 'Desça atrás da nuca flexionando os cotovelos.', 'Estenda de volta.'),
      mistakes: M('Abrir os cotovelos.', 'Arquear a lombar.') },
    { key: 'mergulho', name: 'Mergulho (paralelas)', group: 'Tríceps', equip: 'Peso corporal', diff: 'avancado',
      instr: I('Apoie nas paralelas, corpo ereto.', 'Desça flexionando os cotovelos.', 'Empurre de volta.'),
      mistakes: M('Descer demais (estresse no ombro).', 'Balançar o corpo.') },

    /* ===== ABDÔMEN ===== */
    { key: 'prancha', name: 'Prancha', group: 'Abdômen', equip: 'Peso corporal', diff: 'iniciante',
      instr: I('Apoie antebraços e pontas dos pés.', 'Mantenha o corpo reto e o abdômen contraído.', 'Segure o tempo alvo.'),
      mistakes: M('Quadril caindo.', 'Elevar demais o quadril.') },
    { key: 'abdominal-crunch', name: 'Abdominal crunch', group: 'Abdômen', equip: 'Peso corporal', diff: 'iniciante',
      instr: I('Deitado, joelhos flexionados.', 'Eleve o tronco contraindo o abdômen.', 'Desça controlando.'),
      mistakes: M('Puxar o pescoço.', 'Usar impulso.') },
    { key: 'abdominal-infra', name: 'Abdominal infra (elevação de pernas)', group: 'Abdômen', equip: 'Peso corporal', diff: 'iniciante',
      instr: I('Deitado, pernas estendidas.', 'Eleve as pernas contraindo o baixo abdômen.', 'Desça sem tocar o chão.'),
      mistakes: M('Arquear a lombar.', 'Usar impulso.') },
    { key: 'obliquo', name: 'Abdominal oblíquo', group: 'Abdômen', equip: 'Peso corporal', diff: 'iniciante',
      instr: I('Sentado ou deitado, gire o tronco.', 'Toque alternando os lados.', 'Controle o movimento.'),
      mistakes: M('Girar só os braços.', 'Velocidade sem controle.') },

    /* ===== CARDIO / MOBILIDADE ===== */
    { key: 'esteira', name: 'Esteira', group: 'Cardio', equip: 'Esteira', diff: 'iniciante',
      instr: I('Ajuste velocidade e inclinação.', 'Mantenha postura ereta.', 'Controle a respiração.'),
      mistakes: M('Segurar a barra o tempo todo.', 'Passada exagerada.') },
    { key: 'bike', name: 'Bike ergométrica', group: 'Cardio', equip: 'Bicicleta', diff: 'iniciante',
      instr: I('Ajuste o banco na altura do quadril.', 'Pedale em ritmo constante.', 'Mantenha o tronco estável.'),
      mistakes: M('Banco baixo demais.', 'Pedalar só com a ponta do pé.') },
    { key: 'eliptico', name: 'Elíptico', group: 'Cardio', equip: 'Elíptico', diff: 'iniciante',
      instr: I('Pés nas plataformas, mãos nas alças.', 'Mova braços e pernas em ritmo.', 'Mantenha postura ereta.'),
      mistakes: M('Apoiar todo o peso nas mãos.', 'Cadência irregular.') },
    { key: 'corda', name: 'Pular corda', group: 'Cardio', equip: 'Corda', diff: 'intermediario',
      instr: I('Saltos baixos na ponta dos pés.', 'Gire a corda com os punhos.', 'Mantenha ritmo constante.'),
      mistakes: M('Saltos muito altos.', 'Braços abertos demais.') }
  ];

  // Constrói o índice com defaults de GIF/licença.
  const BY_KEY = {};
  const LIST = RAW.map(function (e) {
    const gifPath = e.gif || `${GROUP_FOLDER[e.group] || 'outros'}/${e.key}.gif`;
    const lic = e.lic || DEFAULT_GIF_LICENSE;
    const item = {
      exercise_key: e.key,
      exercise_name: e.name,
      muscle_group: e.group,
      equipment: e.equip || '',
      difficulty: e.diff || 'iniciante',
      instructions: (e.instr || []).join('\n'),
      instructions_steps: e.instr || [],
      common_mistakes: e.mistakes || [],
      gif_url: GIF_BASE + gifPath,
      gif_status: 'available',
      gif_license: lic.license || null,
      gif_source_url: lic.source_url || null,
      gif_author: lic.author || null,
      gif_requires_attribution: !!lic.requires_attribution
    };
    BY_KEY[e.key] = item;
    return item;
  });
  EXLIB.list = LIST;
  EXLIB.byKey = (k) => BY_KEY[k] || null;
  EXLIB.muscleGroups = ['Peito', 'Costas', 'Pernas', 'Glúteos', 'Panturrilha', 'Ombro', 'Bíceps', 'Tríceps', 'Abdômen', 'Cardio', 'Outros'];

  /* ---------- resolver de GIF ----------
     1) normaliza  2) aplica alias  3) procura na biblioteca
     4) achou → GIF da entrada  5) não achou → placeholder
     Nunca retorna vazio. */
  EXLIB.getExerciseGif = function (exerciseName, muscleGroup) {
    const norm = normalizeExerciseName(exerciseName);
    const key = aliasOf(norm);
    const item = BY_KEY[key];
    if (item && item.gif_status === 'available') {
      return { found: true, gif_url: item.gif_url, exercise_key: key, gif_status: 'available' };
    }
    if (item) {
      return { found: false, gif_url: PLACEHOLDER, exercise_key: key, gif_status: 'placeholder' };
    }
    return { found: false, gif_url: PLACEHOLDER, exercise_key: key || 'exercicio-nao-encontrado', gif_status: 'missing' };
  };

  /* Entrada completa para o modal de execução. Sempre devolve algo utilizável,
     mesmo para exercícios desconhecidos (instruções genéricas + placeholder). */
  EXLIB.resolve = function (exerciseName, muscleGroup) {
    const norm = normalizeExerciseName(exerciseName);
    const key = aliasOf(norm);
    const item = BY_KEY[key];
    const gif = EXLIB.getExerciseGif(exerciseName, muscleGroup);
    if (item) {
      return Object.assign({}, item, { gif_url: gif.gif_url, gif_status: gif.gif_status, matched: true, original_name: exerciseName });
    }
    return {
      exercise_key: key || 'exercicio-nao-encontrado',
      exercise_name: exerciseName,
      muscle_group: muscleGroup || 'Outros',
      equipment: '',
      difficulty: 'iniciante',
      instructions: 'Execute o movimento com controle, mantendo a postura e respirando de forma constante. Ajuste a carga para concluir as repetições com boa técnica.',
      instructions_steps: ['Posicione-se com segurança no aparelho/peso.', 'Execute a fase positiva com controle.', 'Controle a fase negativa (volta).', 'Mantenha a respiração constante.'],
      common_mistakes: ['Usar carga alta demais e perder a técnica.', 'Amplitude de movimento muito curta.'],
      gif_url: gif.gif_url,
      gif_status: gif.gif_status,
      gif_license: null, gif_source_url: null, gif_author: null, gif_requires_attribution: false,
      matched: false, original_name: exerciseName
    };
  };

  // Exercícios sem GIF real (para revisão/administração futura).
  EXLIB.getExercisesMissingGif = function () {
    return LIST.filter(e => e.gif_status !== 'available')
      .map(e => ({ exercise_key: e.exercise_key, exercise_name: e.exercise_name, muscle_group: e.muscle_group, gif_status: e.gif_status }));
  };

  // Busca textual simples para o construtor manual de ficha.
  EXLIB.search = function (q) {
    const n = normalizeExerciseName(q);
    if (!n) return LIST.slice();
    return LIST.filter(e => normalizeExerciseName(e.exercise_name).includes(n) || aliasOf(n) === e.exercise_key);
  };

  window.EXLIB = EXLIB;
})();
