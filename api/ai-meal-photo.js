const { run, readBody, guard } = require('./_openai');

// Estima alimentos/macros a partir da FOTO do prato (visão). SEMPRE estimativa.
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  if (!b.photo_url) return res.status(200).json({ success: false, error: 'Foto não enviada.' });
  const userPrompt = [
    'Estime os alimentos e as porções do prato na imagem. É apenas uma ESTIMATIVA.',
    'Contexto da refeição: ' + (b.context || '—') + '.',
    'Itens já informados pelo usuário (se houver): ' + JSON.stringify(b.items || []),
    'Em "recommendations", liste os alimentos prováveis no formato "Alimento ~Xg (~Y kcal)".',
    'No "summary", some a estimativa total (kcal e proteína). Em "warnings", deixe claro que é estimativa e peça para confirmar manualmente. Use "confidence" coerente (geralmente low/medium).'
  ].join('\n');
  return run(req, res, { type: 'meal_photo', userPrompt, imageUrl: b.photo_url });
};
