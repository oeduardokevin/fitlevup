-- ============================================================
-- STRIVON V2 — Storage (buckets de imagem + políticas)
-- Rode DEPOIS de schema.sql, no SQL Editor do Supabase.
-- ============================================================
-- Estrutura de pastas esperada pelo app:
--   avatars/{user_id}/avatar.jpg
--   meal-photos/{user_id}/{meal_id}.jpg
--   workout-photos/{user_id}/{workout_id}.jpg
--   progress-photos/{user_id}/{photo_id}.jpg
--   post-photos/{user_id}/{post_id}.jpg
--   group-photos/{group_id}/cover.jpg
-- A 1ª pasta do caminho = dono. Só o dono escreve/edita/apaga.
-- Leitura é pública para buckets sociais. Fotos de evolução (progress-photos)
-- são privadas na V3.3 e usam signed URL só para o dono.
-- ============================================================

-- Buckets (public = leitura pública das imagens)
insert into storage.buckets (id, name, public) values
  ('avatars','avatars',true),
  ('meal-photos','meal-photos',true),
  ('workout-photos','workout-photos',true),
  ('progress-photos','progress-photos',false),
  ('post-photos','post-photos',true),
  ('group-photos','group-photos',true)
on conflict (id) do nothing;

-- Bancos já criados: garantir que evolução corporal seja privada.
update storage.buckets set public = false where id = 'progress-photos';

-- V2.1: plano nutricional é PRIVADO (laudo/dieta) — só o dono lê e escreve.
insert into storage.buckets (id, name, public) values
  ('nutrition-plans','nutrition-plans',false)
on conflict (id) do nothing;

-- V3.2: fichas de treino (foto/PDF enviados pelo usuário) — PRIVADO.
--   workout-plans/{user_id}/{plan_id}
insert into storage.buckets (id, name, public) values
  ('workout-plans','workout-plans',false)
on conflict (id) do nothing;

-- Políticas do bucket workout-plans: só o dono (1ª pasta = user_id) acessa.
drop policy if exists "strivon_workoutplans_all" on storage.objects;
create policy "strivon_workoutplans_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'workout-plans' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'workout-plans' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "strivon_plan_all" on storage.objects;
create policy "strivon_plan_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'nutrition-plans' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'nutrition-plans' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "strivon_progress_private_all" on storage.objects;
create policy "strivon_progress_private_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Leitura pública de todos os buckets do Strivon
drop policy if exists "strivon_public_read" on storage.objects;
create policy "strivon_public_read" on storage.objects
  for select to public
  using (bucket_id in ('avatars','meal-photos','workout-photos','post-photos','group-photos'));

-- Upload: usuário autenticado só na PRÓPRIA pasta ({user_id}/...)
drop policy if exists "strivon_owner_insert" on storage.objects;
create policy "strivon_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars','meal-photos','workout-photos','progress-photos','post-photos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Update: só arquivos da própria pasta
drop policy if exists "strivon_owner_update" on storage.objects;
create policy "strivon_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars','meal-photos','workout-photos','progress-photos','post-photos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Delete: só arquivos da própria pasta
drop policy if exists "strivon_owner_delete" on storage.objects;
create policy "strivon_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars','meal-photos','workout-photos','progress-photos','post-photos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- group-photos: qualquer autenticado pode subir a capa do grupo onde participa.
-- (Controle fino do "dono do grupo" fica no app; a 1ª pasta é o group_id.)
drop policy if exists "strivon_group_insert" on storage.objects;
create policy "strivon_group_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'group-photos');

drop policy if exists "strivon_group_update" on storage.objects;
create policy "strivon_group_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'group-photos');

-- Fim do storage.
