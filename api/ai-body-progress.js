const { run, readBody, guard } = require('./_openai');

// Evolução corporal: comparação CAUTELOSA (sem diagnóstico, sem % gordura).
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  const userPrompt = [
    'Compare a evolução corporal do usuário de forma CAUTELOSA e motivadora.',
    'Peso inicial: ' + (b.weight_start || '—') + ' kg em ' + (b.date_start || '—') + '.',
    'Peso atual: ' + (b.weight_now || '—') + ' kg em ' + (b.date_now || '—') + '.',
    b.photo_now ? 'Há fotos antes/depois anexadas (a primeira imagem é a inicial quando enviada).' : 'Sem fotos — analise pelos números.',
    'Em "summary" descreva mudanças aparentes com cautela. Em "warnings" deixe claro que NÃO é diagnóstico e que não estima percentual de gordura. Em "recommendations" dê uma recomendação prática.'
  ].join('\n');
  // Visão usa a foto atual (se enviada). A inicial pode ir no texto/contexto.
  return run(req, res, { type: 'body_progress', userPrompt, imageUrl: b.photo_now || undefined });
};
