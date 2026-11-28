const { run, readBody, guard } = require('./_openai');

// Chat livre com a Strivon AI (usa o contexto do usuário).
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  const userPrompt = [
    'Responda à pergunta do usuário como a FitLevup AI, curta e útil.',
    'Contexto do usuário: ' + JSON.stringify(b.context || {}),
    'Pergunta: "' + String(b.message || '').slice(0, 800) + '"',
    'Em "summary" coloque a resposta principal (1-3 frases). Em "next_action" sugira um próximo passo, se fizer sentido.'
  ].join('\n');
  return run(req, res, { type: 'chat', userPrompt });
};
