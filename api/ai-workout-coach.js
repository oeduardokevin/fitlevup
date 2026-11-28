/* ============================================================
   Strivon V3.2 — Coach de treino por IA
   Analisa ficha, frequência, cargas e evolução. Sem conselho médico.
   ============================================================ */
const { readBody, guard, run } = require('./_openai');

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  const c = b.context || b || {};
  const userPrompt = [
    'Aja como um coach de musculação prático e motivador. Mensagem curta e direta.',
    'Ficha ativa: ' + (c.has_plan ? `${c.plan_title || 'sim'} (objetivo: ${c.plan_goal || '—'}, ${c.days_per_week || '—'}x/semana)` : 'nenhuma'),
    'Treinos nesta semana: ' + (c.workouts_week ?? 0) + ' | Volume da semana: ' + (c.week_volume ?? 0) + ' kg | Total de treinos: ' + (c.total_sessions ?? 0) + '.',
    'Dias desde o último treino: ' + (c.days_since_last ?? '—') + '.',
    c.best_evolution ? ('Melhor evolução: ' + c.best_evolution.name + ' +' + c.best_evolution.delta + ' kg.') : 'Sem evolução de carga registrada ainda.',
    (c.stalled && c.stalled.length) ? ('Exercícios estagnados: ' + c.stalled.join(', ') + '.') : '',
    'Em "summary" dê um feedback curto + uma sugestão de progressão de carga. Em "next_action" recomende o próximo treino/foco. Se houver muitos dias sem treinar um grupo, alerte com gentileza. Não dê conselho médico.'
  ].join('\n');
  return run(req, res, { type: 'workout_coach', userPrompt });
};
