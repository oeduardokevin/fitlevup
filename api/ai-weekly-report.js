const { run, readBody, guard } = require('./_openai');

// Relatório da semana: pontos fortes, a melhorar e recomendação.
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  const userPrompt = [
    'Gere um relatório semanal do usuário, motivador e prático.',
    'Treinos: ' + JSON.stringify(b.workouts || {}),
    'Refeições/macros: ' + JSON.stringify(b.nutrition || {}),
    'Pesagens: ' + JSON.stringify(b.weights || []),
    'Ofensiva: ' + (b.streak || 0) + ' | Missões: ' + JSON.stringify(b.missions || {}) + ' | XP: ' + (b.xp || 0),
    'Em "summary" faça o resumo da semana. Em "insights" os pontos positivos. Em "recommendations" os pontos a melhorar + a missão recomendada da próxima semana. Em "next_action" uma mensagem motivacional curta.'
  ].join('\n');
  return run(req, res, { type: 'weekly_report', userPrompt });
};
