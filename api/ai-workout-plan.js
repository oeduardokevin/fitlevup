/* ============================================================
   Strivon V3.2 — Leitura de ficha de treino por IA (foto/PDF/texto)
   Retorna JSON estruturado da ficha. NÃO inventa: se não conseguir
   ler, devolve days:[] + error para o app pedir revisão manual.
   ============================================================ */
const { callOpenAI, checkUsage, readBody, guard } = require('./_openai');

const PLAN_SCHEMA = `Responda SOMENTE com um objeto JSON válido, sem texto fora dele, no formato:
{"title":"","goal":"","level":"iniciante|intermediario|avancado","days_per_week":0,"days":[{"title":"Treino A","focus":"","suggested_weekday":"","exercises":[{"exercise_name":"","muscle_group":"","sets":0,"reps":"8-12","rest_seconds":60,"notes":""}]}]}
Regras: extraia EXATAMENTE o que está na ficha. NÃO invente exercícios, séries ou cargas.
"reps" é texto (pode ser "8-12", "10", "até a falha"). Se a imagem/PDF estiver ilegível ou não for uma ficha de treino, responda {"days":[],"error":"Não consegui ler a ficha com clareza. Tente uma foto mais nítida ou crie manualmente."}.`;

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  if (!process.env.OPENAI_API_KEY) {
    return res.status(200).json({ success: false, error: 'IA não configurada. Adicione a OPENAI_API_KEY nas variáveis de ambiente da Vercel.' });
  }
  const usage = await checkUsage(req);
  if (!usage.ok) return res.status(200).json({ success: false, error: usage.error });
  // aceita várias imagens (páginas de PDF renderizadas no app) ou uma foto
  let imgs = Array.isArray(b.images) ? b.images.filter(Boolean) : [];
  if (!imgs.length && b.photo_url) imgs = [b.photo_url];
  imgs = imgs.slice(0, 4); // limita páginas/imagens por chamada
  const userText = [
    'Extraia a ficha de treino abaixo (do texto e/ou das imagens) e estruture em JSON.',
    imgs.length > 1 ? ('As imagens são páginas da MESMA ficha, na ordem. Junte tudo em uma ficha só.') : '',
    b.text ? ('Texto da ficha: ' + String(b.text).slice(0, 4000)) : (imgs.length ? 'Sem texto — use as imagens.' : ''),
    b.user ? ('Contexto do usuário: ' + JSON.stringify(b.user).slice(0, 500)) : '',
    PLAN_SCHEMA
  ].filter(Boolean).join('\n');
  const content = imgs.length
    ? [{ type: 'text', text: userText }].concat(imgs.map(u => ({ type: 'image_url', image_url: { url: u } })))
    : userText;
  try {
    const raw = await callOpenAI({
      model: 'gpt-4o-mini', max_tokens: 1800,
      messages: [
        { role: 'system', content: 'Você é a FitLevup AI. Lê fichas de treino e devolve JSON estruturado. Nunca inventa dados. Responde só JSON.' },
        { role: 'user', content }
      ]
    });
    let data; try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.days) || !data.days.length) {
      return res.status(200).json({ success: false, error: (data && data.error) || 'Não consegui ler a ficha. Tente outra foto ou crie manualmente.' });
    }
    data.source = 'ai_imported';
    return res.status(200).json({ success: true, data });
  } catch (e) {
    if (e.code === 'NO_KEY') return res.status(200).json({ success: false, error: 'IA não configurada na Vercel.' });
    console.error('Strivon ai-workout-plan', e.message, e.detail || '');
    return res.status(200).json({ success: false, error: 'Não consegui ler a ficha agora. Tente novamente.' });
  }
};
