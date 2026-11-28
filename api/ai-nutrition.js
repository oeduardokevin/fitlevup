const { run, readBody, guard } = require('./_openai');

// Analisa o dia do usuário e diz o que falta. Mensagem curta para card da Home.
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  const userPrompt = [
    'Analise o dia nutricional do usuário e diga objetivamente o que falta.',
    'Objetivo: ' + (b.goal || '—') + ' | Peso atual: ' + (b.weight || '—') + ' kg.',
    'Metas do dia: ' + JSON.stringify(b.goals || {}),
    'Consumido até agora: ' + JSON.stringify(b.totals || {}),
    'Refeições registradas: ' + JSON.stringify(b.meals || []),
    'No "summary" devolva UMA frase curta para o card da Home (ex.: "Faltam 38g de proteína e 420 kcal. Priorize frango, ovos ou iogurte.").',
    'Em "next_action" sugira a próxima refeição. Em "warnings" alerte excessos, se houver.'
  ].join('\n');
  return run(req, res, { type: 'nutrition_insight', userPrompt });
};
