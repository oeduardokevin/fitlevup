/* ============================================================
   Strivon — Cliente Supabase
   ------------------------------------------------------------
   Cria um único cliente Supabase e expõe em window.sb.
   Lê as chaves de js/config.js (window.STRIVON_CONFIG).
   Se as chaves estiverem vazias, window.sb fica null e o app
   continua em modo local (localStorage).

   Carregue ANTES de js/db.js no index.html, depois do script
   UMD do supabase-js (que define window.supabase).
   ============================================================ */
(function () {
  const cfg = window.STRIVON_CONFIG || {};
  const ok = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  window.sb = ok
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      })
    : null;
  window.STRIVON_SUPABASE_READY = ok;
})();

/* ------------------------------------------------------------
   Variante ES Module (para quando o app migrar para type="module"):

   import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'
   import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js'
   export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
   ------------------------------------------------------------ */
