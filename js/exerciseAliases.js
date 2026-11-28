/* ============================================================
   Strivon V3.2 — Aliases de exercícios
   Mapa de variações de nome → chave canônica (exercise_key).
   Usado pelo resolver de GIF/biblioteca para casar fichas
   importadas (IA/foto/PDF) com a biblioteca padrão.
   Sempre minúsculo, sem acento, com hífens (saída de normalizeExerciseName).
   ============================================================ */
(function () {
  const EXERCISE_ALIASES = {
    /* ---- Peito ---- */
    'supino-reto-com-barra': 'supino-reto',
    'supino-barra': 'supino-reto',
    'supino-reto-barra': 'supino-reto',
    'bench-press': 'supino-reto',
    'supino-inclinado-com-halteres': 'supino-inclinado',
    'supino-inclinado-halter': 'supino-inclinado',
    'supino-inclinado-com-barra': 'supino-inclinado',
    'incline-bench-press': 'supino-inclinado',
    'supino-declinado-barra': 'supino-declinado',
    'decline-bench-press': 'supino-declinado',
    'crucifixo-reto': 'crucifixo',
    'crucifixo-com-halteres': 'crucifixo',
    'voador': 'crucifixo-maquina',
    'peck-deck': 'crucifixo-maquina',
    'cross-over': 'crossover',
    'crossover-polia': 'crossover',
    'flexao-de-braco': 'flexao',
    'push-up': 'flexao',

    /* ---- Costas ---- */
    'puxada-frente': 'puxada-alta',
    'puxada-alta-frente': 'puxada-alta',
    'pulley-frente': 'puxada-alta',
    'lat-pulldown': 'puxada-alta',
    'pulldown': 'puxada-alta',
    'remada-baixa-polia': 'remada-baixa',
    'remada-sentada': 'remada-baixa',
    'seated-row': 'remada-baixa',
    'remada-curvada-barra': 'remada-curvada',
    'barbell-row': 'remada-curvada',
    'remada-unilateral': 'remada-serrote',
    'remada-halter': 'remada-serrote',
    'dumbbell-row': 'remada-serrote',
    'barra-fixa': 'barra-fixa',
    'pull-up': 'barra-fixa',
    'chin-up': 'barra-fixa',
    'levantamento-terra': 'levantamento-terra',
    'deadlift': 'levantamento-terra',
    'terra': 'levantamento-terra',

    /* ---- Pernas ---- */
    'agachamento': 'agachamento-livre',
    'agachamento-com-barra': 'agachamento-livre',
    'agachamento-barra': 'agachamento-livre',
    'squat': 'agachamento-livre',
    'back-squat': 'agachamento-livre',
    'leg-press-45': 'leg-press',
    'cadeira-extensora-maquina': 'cadeira-extensora',
    'extensora': 'cadeira-extensora',
    'leg-extension': 'cadeira-extensora',
    'mesa-flexora': 'mesa-flexora',
    'flexora-deitado': 'mesa-flexora',
    'leg-curl': 'mesa-flexora',
    'cadeira-flexora': 'cadeira-flexora',
    'stiff-barra': 'stiff',
    'romanian-deadlift': 'stiff',
    'afundo': 'avanco',
    'lunge': 'avanco',
    'passada': 'avanco',
    'agachamento-bulgaro': 'bulgaro',
    'bulgarian-split-squat': 'bulgaro',
    'panturrilha-em-pe': 'panturrilha-pe',
    'standing-calf-raise': 'panturrilha-pe',
    'panturrilha-sentado': 'panturrilha-sentado',
    'hack': 'hack-squat',
    'agachamento-hack': 'hack-squat',

    /* ---- Glúteos / Posterior ---- */
    'elevacao-pelvica': 'elevacao-pelvica',
    'hip-thrust': 'elevacao-pelvica',
    'gluteo-na-polia': 'gluteo-polia',
    'coice': 'gluteo-polia',
    'cadeira-abdutora': 'abdutora',
    'cadeira-adutora': 'adutora',

    /* ---- Ombro ---- */
    'desenvolvimento-com-halteres': 'desenvolvimento',
    'desenvolvimento-militar': 'desenvolvimento',
    'shoulder-press': 'desenvolvimento',
    'overhead-press': 'desenvolvimento',
    'elevacao-lateral-halteres': 'elevacao-lateral',
    'lateral-raise': 'elevacao-lateral',
    'elevacao-frontal-halteres': 'elevacao-frontal',
    'front-raise': 'elevacao-frontal',
    'remada-alta-barra': 'remada-alta',
    'upright-row': 'remada-alta',
    'crucifixo-inverso': 'crucifixo-invertido',
    'face-pull': 'face-pull',

    /* ---- Bíceps ---- */
    'rosca-direta-barra': 'rosca-direta',
    'barbell-curl': 'rosca-direta',
    'rosca-alternada-halteres': 'rosca-alternada',
    'dumbbell-curl': 'rosca-alternada',
    'rosca-martelo-halteres': 'rosca-martelo',
    'hammer-curl': 'rosca-martelo',
    'rosca-scott-maquina': 'rosca-scott',
    'preacher-curl': 'rosca-scott',
    'rosca-concentrada-halter': 'rosca-concentrada',

    /* ---- Tríceps ---- */
    'triceps-na-polia': 'triceps-pulley',
    'triceps-corda': 'triceps-pulley',
    'pushdown': 'triceps-pulley',
    'triceps-testa-barra': 'triceps-testa',
    'skull-crusher': 'triceps-testa',
    'triceps-frances': 'triceps-frances',
    'triceps-banco': 'mergulho',
    'dips': 'mergulho',
    'paralelas': 'mergulho',

    /* ---- Abdômen ---- */
    'prancha-abdominal': 'prancha',
    'plank': 'prancha',
    'abdominal-supra': 'abdominal-crunch',
    'crunch': 'abdominal-crunch',
    'abdominal-infra': 'abdominal-infra',
    'elevacao-de-pernas': 'abdominal-infra',
    'leg-raise': 'abdominal-infra',
    'abdominal-obliquo': 'obliquo',
    'russian-twist': 'obliquo',

    /* ---- Cardio ---- */
    'esteira-corrida': 'esteira',
    'treadmill': 'esteira',
    'bicicleta-ergometrica': 'bike',
    'bike-ergometrica': 'bike',
    'eliptico-cardio': 'eliptico',
    'pular-corda': 'corda',
    'jump-rope': 'corda'
  };

  window.EXERCISE_ALIASES = EXERCISE_ALIASES;
})();
