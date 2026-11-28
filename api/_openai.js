/* ============================================================
   Strivon V3 — Helper compartilhado das rotas serverless (Vercel)
   A chave OPENAI_API_KEY vem SÓ de process.env (nunca do frontend).
   CommonJS para rodar como Vercel Serverless Function (Node 18+).
   ============================================================ */

// Regras de segurança da IA (system prompt base)
const SYSTEM = [
  'Você é a FitLevup AI, assistente de fitness, nutrição e consistência do app FitLevup.',
  'Responda SEMPRE em português do Brasil, de forma curta, direta, útil e motivadora.',
  'NUNCA faça diagnóstico médico. Não substitui nutricionista, médico ou personal trainer.',
  'Não recomende dietas extremas, jejum extremo, nem uso de anabolizantes/substâncias.',
  'Não prometa resultados. Não estime percentual de gordura com certeza.',
  'Toda análise por foto é ESTIMATIVA — deixe isso claro e peça confirmação manual.',
  'Para dados importantes, recomende confirmar com um profissional.',
  'Responda SOMENTE com um objeto JSON válido, sem texto fora do JSON.'
].join(' ');

// formato de saída padronizado pedido a todas as rotas
const JSON_SHAPE = `Responda no formato JSON:
{"success":true,"type":"<tipo>","summary":"resumo curto","insights":["..."],"recommendations":["..."],"warnings":["..."],"next_action":"ação recomendada curta","confidence":"low|medium|high"}`;

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://fhsgsviwfaaqsbutferk.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_iADu2M4FTWL2Q6x-afRy0g_11se3A8a';
const DAILY_LIMIT = 10;

async function callOpenAI({ messages, model = 'gpt-4o-mini', max_tokens = 700, json = true }) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) { const e = new Error('NO_KEY'); e.code = 'NO_KEY'; throw e; }
  const body = { model, messages, temperature: 0.6, max_tokens };
  if (json) body.response_format = { type: 'json_object' };
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body)
  });
  if (!r.ok) {
    const t = await r.text().catch(() => '');
    const e = new Error('OPENAI_' + r.status);
    e.detail = t.slice(0, 300);
    throw e;
  }
  const data = await r.json();
  return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
}

function bearer(req) {
  const h = req.headers && (req.headers.authorization || req.headers.Authorization);
  return h && /^Bearer\s+/.test(h) ? h.replace(/^Bearer\s+/i, '').trim() : '';
}

async function supabaseJson(path, token, opts = {}) {
  const r = await fetch(SUPABASE_URL + path, {
    ...opts,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(opts.headers || {})
    }
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (!r.ok) {
    const e = new Error('SUPABASE_' + r.status);
    e.detail = typeof data === 'string' ? data : JSON.stringify(data || {});
    throw e;
  }
  return data;
}

async function checkUsage(req) {
  const token = bearer(req);
  if (!token) return { ok: true, tracked: false };
  try {
    const user = await supabaseJson('/auth/v1/user', token);
    const userId = user && user.id;
    if (!userId) return { ok: true, tracked: false };
    const date = new Date().toISOString().slice(0, 10);
    const rows = await supabaseJson(`/rest/v1/ai_usage?user_id=eq.${userId}&date=eq.${date}&select=id,usage_count`, token);
    const current = rows && rows[0] ? Number(rows[0].usage_count || 0) : 0;
    if (current >= DAILY_LIMIT) return { ok: false, error: `Limite diário de IA atingido (${DAILY_LIMIT}). Volte amanhã 🙂` };
    const body = JSON.stringify({ user_id: userId, date, usage_count: current + 1 });
    await supabaseJson('/rest/v1/ai_usage?on_conflict=user_id,date', token, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body
    });
    return { ok: true, tracked: true };
  } catch (e) {
    console.warn('Strivon AI usage limit skipped:', e.message);
    return { ok: true, tracked: false };
  }
}

// monta as mensagens, chama a IA e devolve JSON padronizado
async function run(reqOrRes, resOrOpts, maybeOpts) {
  const req = maybeOpts ? reqOrRes : null;
  const res = maybeOpts ? resOrOpts : reqOrRes;
  const { type, userPrompt, imageUrl, model } = maybeOpts || resOrOpts;
  const content = imageUrl
    ? [{ type: 'text', text: userPrompt + '\n\n' + JSON_SHAPE }, { type: 'image_url', image_url: { url: imageUrl } }]
    : userPrompt + '\n\n' + JSON_SHAPE;
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(200).json({ success: false, error: 'IA não configurada. Adicione a OPENAI_API_KEY nas variáveis de ambiente da Vercel.' });
    }
    const usage = await checkUsage(req || {});
    if (!usage.ok) return res.status(200).json({ success: false, error: usage.error });
    const raw = await callOpenAI({
      model: model || 'gpt-4o-mini',
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content }]
    });
    let out;
    try { out = JSON.parse(raw); } catch (e) { out = { success: true, type, summary: raw, insights: [], recommendations: [], warnings: [], next_action: '', confidence: 'low' }; }
    out.success = out.success !== false;
    out.type = out.type || type;
    return res.status(200).json(out);
  } catch (e) {
    if (e.code === 'NO_KEY') {
      return res.status(200).json({ success: false, error: 'IA não configurada. Adicione a OPENAI_API_KEY nas variáveis de ambiente da Vercel.' });
    }
    console.error('Strivon AI', type, e.message, e.detail || '');
    return res.status(200).json({ success: false, error: 'Não consegui analisar agora. Tente novamente em instantes.' });
  }
}

function readBody(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    if (typeof req.body === 'string') { try { return resolve(JSON.parse(req.body)); } catch (e) { return resolve({}); } }
    let d = '';
    req.on('data', (c) => { d += c; });
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

function guard(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ success: false, error: 'Método não permitido.' }); return false; }
  return true;
}

module.exports = { SYSTEM, JSON_SHAPE, callOpenAI, checkUsage, run, readBody, guard };
