/* ============================================================
   Strivon — Configuração do backend
   ------------------------------------------------------------
   Deixe as duas em branco  -> app roda 100% LOCAL (localStorage),
                               sem login real e sem sincronização.
   Preencha com seu projeto  -> liga Supabase Auth (login/cadastro
                               reais) + sincronização entre aparelhos.

   Onde achar: painel do Supabase -> Project Settings -> API
     • Project URL          => SUPABASE_URL
     • Project API keys: anon public => SUPABASE_ANON_KEY
   (A chave "anon public" pode ficar exposta no front com segurança,
    desde que o RLS esteja ativo — o schema.sql já cuida disso.)
   ============================================================ */
window.STRIVON_CONFIG = {
  SUPABASE_URL: 'https://fhsgsviwfaaqsbutferk.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_iADu2M4FTWL2Q6x-afRy0g_11se3A8a'
};

/* Marca do app (V3.3 — rebrand FitLevup). Use estas constantes em vez de texto fixo. */
window.APP_BRAND = {
  name: 'FitLevup',
  tagline: 'Suba de nível no seu corpo.',
  tagline_short: 'Treine. Pontue. Evolua.',
  url: 'https://fitlevup.vercel.app'
};
