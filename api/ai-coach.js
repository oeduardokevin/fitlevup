const { run, readBody, guard } = require('./_openai');

// Coach de consistência: mensagem curta + próxima ação + urgência.
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  const userPrompt = [
    'Aja como um coach de consistência. Mensagem curta e direta.',
    'Ofensiva: ' + (b.streak || 0) + ' dias | Dias sem treinar: ' + (b.days_no_workout ?? '—') + '.',
    'Macros recentes: ' + JSON.stringify(b.macros || {}) + ' | Missões: ' + JSON.stringify(b.missions || {}),
    'Histórico recente: ' + JSON.stringify(b.history || {}),
    'Em "summary" a mensagem do coach. Em "next_action" a próxima ação recomendada. Use "confidence" como urgência: low|medium|high.'
  ].join('\n');
  return run(req, res, { type: 'coach', userPrompt });
};
