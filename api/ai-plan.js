const { run, readBody, guard } = require('./_openai');

// Lê um plano nutricional (texto) e extrai refeições, horários e metas.
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  const userPrompt = [
    'Extraia e organize o plano nutricional abaixo.',
    'Dados do usuário: ' + JSON.stringify(b.user || {}),
    'Metas atuais (se houver): ' + JSON.stringify(b.goals || {}),
    'Texto do plano:\n"""\n' + String(b.text || '').slice(0, 6000) + '\n"""',
    'No campo "recommendations", devolva uma lista de refeições no formato "Nome (HH:MM): alimentos e quantidades".',
    'No "summary", inclua as metas diárias estimadas: kcal, proteína, carbo e gordura.',
    'Em "insights", coloque observações importantes do plano.'
  ].join('\n');
  return run(req, res, { type: 'plan_extraction', userPrompt });
};
