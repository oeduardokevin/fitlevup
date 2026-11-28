/* ============================================================
   Strivon V3.2 — Geração de ficha pré-montada por IA
   Usa objetivo + frequência + nível. Devolve ficha editável.
   ============================================================ */
const { callOpenAI, checkUsage, readBody, guard } = require('./_openai');

const PLAN_SCHEMA = `Responda SOMENTE com JSON válido no formato:
{"title":"","goal":"","level":"","days_per_week":0,"days":[{"title":"Treino A","focus":"","suggested_weekday":"","exercises":[{"exercise_name":"","muscle_group":"","sets":0,"reps":"8-12","rest_seconds":60,"notes":""}]}]}`;

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const b = await readBody(req);
  if (!process.env.OPENAI_API_KEY) {
    return res.status(200).json({ success: false, error: 'IA não configurada. Adicione a OPENAI_API_KEY nas variáveis de ambiente da Vercel.' });
  }
  const usage = await checkUsage(req);
  if (!usage.ok) return res.status(200).json({ success: false, error: usage.error });
  const days = Math.min(6, Math.max(2, parseInt(b.days_per_week) || 4));
  const userText = [
    `Monte uma ficha de treino de academia segura e equilibrada.`,
    `Objetivo: ${b.goal || 'ganhar massa'}. Nível: ${b.level || 'iniciante'}. Frequência: ${days}x por semana.`,
    `Divida em ${days} dias bem distribuídos (ex.: 3x full body; 4x peito+tríceps / costas+bíceps / pernas / ombro+abdômen; 5x push/pull/legs/upper/lower).`,
    `Use 5-7 exercícios por dia, com exercícios comuns de academia (nomes em português do Brasil).`,
    `Séries 3-4, repetições por objetivo (hipertrofia 8-12, resistência 12-15), descanso 45-90s.`,
    `Não inclua cargas. Não recomende anabolizantes. Não dê conselho médico.`,
    PLAN_SCHEMA
  ].join('\n');
  try {
    const raw = await callOpenAI({
      model: 'gpt-4o-mini', max_tokens: 1600,
      messages: [
        { role: 'system', content: 'Você é a FitLevup AI, treinador virtual. Monta fichas seguras e devolve só JSON.' },
        { role: 'user', content: userText }
      ]
    });
    let data; try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.days) || !data.days.length) {
      return res.status(200).json({ success: false, error: 'Não consegui gerar a ficha agora. Tente novamente.' });
    }
    data.source = 'prebuilt';
    data.days_per_week = data.days_per_week || data.days.length;
    return res.status(200).json({ success: true, data });
  } catch (e) {
    if (e.code === 'NO_KEY') return res.status(200).json({ success: false, error: 'IA não configurada na Vercel.' });
    console.error('Strivon ai-workout-generate', e.message, e.detail || '');
    return res.status(200).json({ success: false, error: 'Não consegui gerar a ficha agora. Tente novamente.' });
  }
};
