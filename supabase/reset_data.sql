-- ============================================================
-- STRIVON — APAGAR todos os dados de teste (perfis, grupos, posts...)
-- ⚠️ DESTRUTIVO. Rode no SQL Editor do Supabase só quando quiser zerar.
-- Mantém o schema/tabelas; apaga apenas o conteúdo.
-- ============================================================

-- 1) Conteúdo do app (ordem segura graças ao ON DELETE CASCADE)
truncate table
  public.challenge_progress,
  public.group_challenges,
  public.group_members,
  public.groups,
  public.friend_requests,
  public.friends,
  public.post_comments,
  public.post_likes,
  public.posts,
  public.reports,
  public.notification_settings,
  public.nutrition_plan,
  public.user_missions,
  public.user_achievements,
  public.progress_photos,
  public.meal_items,
  public.meals,
  public.daily_checkins,
  public.users_profile
  restart identity cascade;

-- 2) (OPCIONAL) Apagar também as CONTAS de auth (logins de teste).
--    Descomente para remover todos os usuários do Authentication.
-- delete from auth.users;

-- 3) (OPCIONAL) Limpar arquivos dos buckets de Storage você faz pelo
--    painel (Storage -> selecionar bucket -> apagar), ou via API admin.

-- Pronto: app zerado. No app, cada usuário também pode limpar o cache
-- local com:  localStorage.clear()  no console do navegador.
