-- ============================================================
-- STRIVON V2 — Schema completo do Supabase (Postgres + RLS)
-- Cole TODO este arquivo em: Supabase -> SQL Editor -> New query -> Run.
-- Idempotente: pode rodar mais de uma vez sem erro.
-- Depois rode supabase/storage.sql para criar os buckets de imagem.
-- ============================================================

-- Extensões
create extension if not exists "pgcrypto";   -- gen_random_uuid()

-- ============================================================
-- TABELAS
-- ============================================================

-- Perfil do usuário (1 por conta) + flags de privacidade
create table if not exists public.users_profile (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text,
  phone text,
  email text,
  avatar_url text,
  goal text,
  current_weight numeric,
  target_weight numeric,
  height numeric,
  age integer,
  gender text,
  training_frequency integer,
  level integer default 1,
  xp integer default 0,
  coins integer default 0,
  streak_days integer default 0,
  best_streak integer default 0,
  onboarded boolean default false,
  theme text default 'light',
  profile_public boolean default true,
  show_streak boolean default true,
  show_xp boolean default true,
  show_progress_photos boolean default true,
  allow_friend_requests boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  body_weight numeric,
  body_weight_note text,
  body_weight_source text default 'diet_tab',
  went_to_gym boolean default false,
  completed_diet boolean default false,
  uploaded_progress_photo boolean default false,
  total_kcal numeric default 0,
  total_protein numeric default 0,
  total_carbs numeric default 0,
  total_fat numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, date)
);
alter table public.daily_checkins add column if not exists body_weight_note text;
alter table public.daily_checkins add column if not exists body_weight_source text default 'diet_tab';
alter table public.daily_checkins add column if not exists updated_at timestamptz default now();

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  meal_type text,
  meal_name text,
  photo_url text,
  total_kcal numeric default 0,
  total_protein numeric default 0,
  total_carbs numeric default 0,
  total_fat numeric default 0,
  completed boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  food_name text,
  weight_grams numeric,
  kcal numeric,
  protein numeric,
  carbs numeric,
  fat numeric,
  created_at timestamptz default now()
);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  workout_name text,
  duration_minutes integer,
  completed boolean default true,
  photo_url text,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  photo_url text,
  note text,
  weight numeric,
  visibility text default 'private',   -- V3.3: private | feed | group (privado por padrão)
  shared_post_id uuid,                  -- post criado se o usuário compartilhou
  created_at timestamptz default now()
);
-- V3.3: garante as colunas mesmo em bancos já criados
alter table public.progress_photos add column if not exists visibility text default 'private';
alter table public.progress_photos add column if not exists shared_post_id uuid;

-- Catálogos (somente leitura para usuários). 'code' liga aos ids usados no app.
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  title text,
  description text,
  icon text,
  xp_reward integer default 0,
  coins_reward integer default 0,
  condition_type text,
  created_at timestamptz default now()
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id uuid references public.achievements(id) on delete cascade,
  achievement_code text,
  unlocked_at timestamptz default now()
);

create table if not exists public.missions (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  title text,
  description text,
  type text,
  target integer,
  xp_reward integer default 0,
  coins_reward integer default 0,
  period text,
  created_at timestamptz default now()
);

create table if not exists public.user_missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mission_id uuid references public.missions(id) on delete cascade,
  mission_code text,
  progress integer default 0,
  completed boolean default false,
  completed_at timestamptz
);

create table if not exists public.nutrition_plan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  raw_text text,
  extracted_data jsonb,
  daily_kcal numeric,
  daily_protein numeric,
  daily_carbs numeric,
  daily_fat numeric,
  created_at timestamptz default now()
);

-- ---------- SOCIAL ----------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text,
  text text,
  photo_url text,
  related_id uuid,
  date date,
  likes_count integer default 0,
  comments_count integer default 0,
  created_at timestamptz default now()
);

create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  text text,
  created_at timestamptz default now()
);

create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_user_id uuid not null references auth.users(id) on delete cascade,
  status text default 'accepted',
  created_at timestamptz default now(),
  unique (user_id, friend_user_id)
);

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references auth.users(id) on delete cascade,
  to_user_id uuid not null references auth.users(id) on delete cascade,
  status text default 'pending',
  created_at timestamptz default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text,
  description text,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  photo_url text,
  created_at timestamptz default now()
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text default 'member',
  joined_at timestamptz default now(),
  unique (group_id, user_id)
);

create table if not exists public.group_challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text,
  description text,
  type text,
  target integer,
  start_date date,
  end_date date,
  xp_reward integer default 0,
  coins_reward integer default 0,
  created_at timestamptz default now()
);

create table if not exists public.challenge_progress (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.group_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  progress integer default 0,
  completed boolean default false,
  completed_at timestamptz,
  unique (challenge_id, user_id)
);

-- ============================================================
-- ÍNDICES
-- ============================================================
create index if not exists idx_checkins_user_date on public.daily_checkins(user_id, date);
create index if not exists idx_meals_user_date on public.meals(user_id, date);
create index if not exists idx_meal_items_meal on public.meal_items(meal_id);
create index if not exists idx_workouts_user_date on public.workouts(user_id, date);
create index if not exists idx_photos_user on public.progress_photos(user_id, date);
create index if not exists idx_posts_created on public.posts(created_at desc);
create index if not exists idx_posts_user on public.posts(user_id);
create index if not exists idx_likes_post on public.post_likes(post_id);
create index if not exists idx_comments_post on public.post_comments(post_id);
create index if not exists idx_friends_user on public.friends(user_id);
create index if not exists idx_freq_to on public.friend_requests(to_user_id);
create index if not exists idx_members_group on public.group_members(group_id);
create index if not exists idx_members_user on public.group_members(user_id);
create index if not exists idx_challenges_group on public.group_challenges(group_id);

-- ============================================================
-- CONTADORES DE POSTS
-- Mantem likes_count/comments_count coerentes sem exigir que quem curte ou
-- comenta tenha permissao de update no post de outro usuario.
-- ============================================================
create or replace function public.refresh_post_counts(target_post_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.posts p
     set likes_count = (select count(*) from public.post_likes l where l.post_id = target_post_id),
         comments_count = (select count(*) from public.post_comments c where c.post_id = target_post_id)
   where p.id = target_post_id;
end $$;

create or replace function public.handle_post_like_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_post_counts(coalesce(new.post_id, old.post_id));
  return coalesce(new, old);
end $$;

create or replace function public.handle_post_comment_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_post_counts(coalesce(new.post_id, old.post_id));
  return coalesce(new, old);
end $$;

drop trigger if exists trg_post_like_count on public.post_likes;
create trigger trg_post_like_count
  after insert or delete on public.post_likes
  for each row execute function public.handle_post_like_count();

drop trigger if exists trg_post_comment_count on public.post_comments;
create trigger trg_post_comment_count
  after insert or delete on public.post_comments
  for each row execute function public.handle_post_comment_count();

-- ============================================================
-- RLS — Row Level Security
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array[
    'users_profile','daily_checkins','meals','meal_items','workouts','progress_photos',
    'achievements','user_achievements','missions','user_missions','nutrition_plan',
    'posts','post_likes','post_comments','friends','friend_requests',
    'groups','group_members','group_challenges','challenge_progress'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end $$;

-- helper: dono é auth.uid()
-- ---------- Tabelas privadas (dono total, sem leitura pública) ----------
do $$
declare t text;
begin
  foreach t in array array[
    'users_profile','daily_checkins','meals','meal_items','workouts',
    'progress_photos','nutrition_plan','user_achievements','user_missions'
  ] loop
    execute format('drop policy if exists "own_all" on public.%I;', t);
    execute format($f$create policy "own_all" on public.%I
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);$f$, t);
  end loop;
end $$;

-- ---------- Catálogos (leitura para autenticados) ----------
drop policy if exists "read_achievements" on public.achievements;
create policy "read_achievements" on public.achievements for select to authenticated using (true);
drop policy if exists "read_missions" on public.missions;
create policy "read_missions" on public.missions for select to authenticated using (true);

-- ---------- POSTS ----------
drop policy if exists "posts_read" on public.posts;
create policy "posts_read" on public.posts for select to authenticated using (true);
drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own" on public.posts for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own" on public.posts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own" on public.posts for delete using (auth.uid() = user_id);

-- curtidas: feed lê todas; usuário cria/remove as próprias
drop policy if exists "likes_read" on public.post_likes;
create policy "likes_read" on public.post_likes for select to authenticated using (true);
drop policy if exists "likes_insert_own" on public.post_likes;
create policy "likes_insert_own" on public.post_likes for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "likes_delete_own" on public.post_likes;
create policy "likes_delete_own" on public.post_likes for delete using (auth.uid() = user_id);

-- comentários: feed lê todos; usuário cria/edita/remove os próprios
drop policy if exists "comments_read" on public.post_comments;
create policy "comments_read" on public.post_comments for select to authenticated using (true);
drop policy if exists "comments_insert_own" on public.post_comments;
create policy "comments_insert_own" on public.post_comments for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "comments_delete_own" on public.post_comments;
create policy "comments_delete_own" on public.post_comments for delete using (auth.uid() = user_id);

-- ---------- AMIGOS ----------
drop policy if exists "friends_read" on public.friends;
create policy "friends_read" on public.friends for select using (auth.uid() = user_id or auth.uid() = friend_user_id);
drop policy if exists "friends_insert_own" on public.friends;
create policy "friends_insert_own" on public.friends for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "friends_delete_own" on public.friends;
create policy "friends_delete_own" on public.friends for delete using (auth.uid() = user_id);

drop policy if exists "freq_read" on public.friend_requests;
create policy "freq_read" on public.friend_requests for select using (auth.uid() = from_user_id or auth.uid() = to_user_id);
drop policy if exists "freq_insert" on public.friend_requests;
create policy "freq_insert" on public.friend_requests for insert to authenticated with check (auth.uid() = from_user_id);
-- somente o destinatário aceita/recusa (atualiza)
drop policy if exists "freq_update_to" on public.friend_requests;
create policy "freq_update_to" on public.friend_requests for update using (auth.uid() = to_user_id) with check (auth.uid() = to_user_id);

-- ---------- GRUPOS ----------
drop policy if exists "groups_read" on public.groups;
create policy "groups_read" on public.groups for select to authenticated using (true);
drop policy if exists "groups_insert_owner" on public.groups;
create policy "groups_insert_owner" on public.groups for insert to authenticated with check (auth.uid() = owner_user_id);
drop policy if exists "groups_update_owner" on public.groups;
create policy "groups_update_owner" on public.groups for update using (auth.uid() = owner_user_id) with check (auth.uid() = owner_user_id);
drop policy if exists "groups_delete_owner" on public.groups;
create policy "groups_delete_owner" on public.groups for delete using (auth.uid() = owner_user_id);

drop policy if exists "members_read" on public.group_members;
create policy "members_read" on public.group_members for select to authenticated using (true);
drop policy if exists "members_join_self" on public.group_members;
create policy "members_join_self" on public.group_members for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "members_leave_self" on public.group_members;
create policy "members_leave_self" on public.group_members for delete using (auth.uid() = user_id);

drop policy if exists "challenges_read" on public.group_challenges;
create policy "challenges_read" on public.group_challenges for select to authenticated using (true);
-- só membros do grupo criam desafios
drop policy if exists "challenges_insert_member" on public.group_challenges;
create policy "challenges_insert_member" on public.group_challenges for insert to authenticated
  with check (exists (select 1 from public.group_members m where m.group_id = group_id and m.user_id = auth.uid()));

-- progresso de desafio é individual
drop policy if exists "cp_own" on public.challenge_progress;
create policy "cp_own" on public.challenge_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- PERFIL PÚBLICO (view) — expõe SÓ campos públicos, respeitando flags.
-- Nunca expõe email, telefone, peso ou dieta.
-- A view roda com os privilégios do dono (postgres), contornando o
-- RLS owner-only da tabela base apenas para os campos seguros abaixo.
-- ============================================================
alter table public.users_profile add column if not exists handle text;
create or replace view public.profiles_public as
  select
    user_id,
    name,
    avatar_url,
    handle,
    level,
    case when show_xp     then xp           else null end as xp,
    case when show_streak then streak_days  else null end as streak_days,
    case when show_streak then best_streak  else null end as best_streak,
    profile_public
  from public.users_profile
  where profile_public = true;

grant select on public.profiles_public to authenticated, anon;

-- ============================================================
-- TRIGGER: cria users_profile automaticamente ao criar a conta.
-- (Pega nome/telefone do metadata enviado no signUp.)
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users_profile (user_id, name, phone, email)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
          new.raw_user_meta_data->>'phone',
          new.email)
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- SEED de catálogo (idempotente por 'code')
-- ============================================================
insert into public.achievements (code, title, description, icon, xp_reward, coins_reward, condition_type) values
  ('first_workout','Primeiro treino','Registre seu primeiro treino','🏋️',100,20,'workouts>=1'),
  ('streak_7','7 dias de ofensiva','Mantenha 7 dias seguidos','🔥',200,40,'streak>=7'),
  ('streak_30','30 dias de ofensiva','Mantenha 30 dias seguidos','🔥',600,120,'streak>=30'),
  ('streak_100','100 dias de ofensiva','Mantenha 100 dias seguidos','💯',2000,400,'streak>=100'),
  ('first_photo','Primeira foto','Envie sua primeira foto de evolução','📸',80,15,'photos>=1'),
  ('first_weigh','Primeira pesagem','Registre seu peso pela 1ª vez','⚖️',60,10,'weigh>=1'),
  ('meals_50','50 refeições','Registre 50 refeições','🍽️',300,60,'meals>=50'),
  ('meals_100','100 refeições','Registre 100 refeições','🍱',600,120,'meals>=100'),
  ('protein_goal','Meta de proteína','Bata a meta de proteína do dia','🥩',120,25,'protein_goal'),
  ('first_month','Primeiro mês','Complete seu primeiro mês','🗓️',500,100,'days>=30'),
  ('workouts_100','100 treinos','Registre 100 treinos','🦾',1500,300,'workouts>=100'),
  ('level_5','Nível 5','Alcance o nível 5','⭐',200,50,'level>=5')
on conflict (code) do nothing;

insert into public.missions (code, title, description, type, target, xp_reward, coins_reward, period) values
  ('d_weigh','Registre seu peso hoje','Pesagem diária','weigh',1,100,20,'daily'),
  ('d_meals3','Registre 3 refeições','Alimentação em dia','meals',3,150,30,'daily'),
  ('d_gymphoto','Envie foto na academia','Prova de treino','gymphoto',1,120,25,'daily'),
  ('d_protein','Bata a proteína do dia','Atinja sua meta','protein',1,160,30,'daily'),
  ('w_train4','Treine 4x na semana','Consistência semanal','workouts',4,400,80,'weekly'),
  ('w_weigh5','Pese-se em 5 dias','Acompanhe o peso','weighdays',5,300,60,'weekly'),
  ('s_streak30','30 dias de ofensiva','Missão especial','streak',30,800,160,'special')
on conflict (code) do nothing;

-- ============================================================
-- V2.1 — Notificações, denúncias, admin e plano nutricional (arquivo)
-- ============================================================

-- Coluna de admin no perfil
alter table public.users_profile add column if not exists is_admin boolean default false;

create or replace function public.current_user_is_admin()
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.users_profile
    where user_id = auth.uid() and is_admin = true
  );
$$;

-- Plano nutricional: arquivo enviado + timestamps
alter table public.nutrition_plan add column if not exists plan_file_url text;
alter table public.nutrition_plan add column if not exists plan_file_type text;
alter table public.nutrition_plan add column if not exists uploaded_at timestamptz;
alter table public.nutrition_plan add column if not exists updated_at timestamptz default now();

-- Preferências de notificação (1 por usuário)
create table if not exists public.notification_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  notifications_enabled boolean default false,
  permission text default 'default',
  workout_enabled boolean default true,
  workout_time text default '18:00',
  meals_enabled boolean default true,
  meal_times jsonb default '["08:00","12:30","20:00"]'::jsonb,
  weight_enabled boolean default true,
  weight_time text default '07:30',
  streak_enabled boolean default true,
  protein_enabled boolean default true,
  missions_enabled boolean default true,
  rewards_enabled boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.notification_settings add column if not exists permission text default 'default';

-- Denúncias (moderação)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid references auth.users(id) on delete set null,
  target_type text,            -- 'post' | 'user'
  target_id uuid,
  reason text,
  status text default 'pending', -- 'pending' | 'reviewed' | 'hidden'
  created_at timestamptz default now()
);

-- Ocultar post (moderação) — admin pode esconder do feed
alter table public.posts add column if not exists hidden boolean default false;

-- ---------- RLS V2.1 ----------
alter table public.notification_settings enable row level security;
drop policy if exists "notif_own" on public.notification_settings;
create policy "notif_own" on public.notification_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Admin pode contar/ler tabelas privadas para o painel sem liberar dados a usuários comuns.
do $$
declare t text;
begin
  foreach t in array array[
    'users_profile','daily_checkins','meals','meal_items','workouts',
    'progress_photos','nutrition_plan','user_achievements','user_missions',
    'notification_settings'
  ] loop
    execute format('drop policy if exists "admin_select" on public.%I;', t);
    execute format($f$create policy "admin_select" on public.%I
      for select to authenticated using (public.current_user_is_admin());$f$, t);
  end loop;
end $$;

alter table public.reports enable row level security;
-- qualquer autenticado pode criar denúncia (como denunciante)
drop policy if exists "reports_insert" on public.reports;
create policy "reports_insert" on public.reports
  for insert to authenticated with check (auth.uid() = reporter_user_id);
-- denunciante vê as próprias; admin vê todas
drop policy if exists "reports_read" on public.reports;
create policy "reports_read" on public.reports for select to authenticated using (
  auth.uid() = reporter_user_id
  or public.current_user_is_admin()
);
-- só admin atualiza status
drop policy if exists "reports_update_admin" on public.reports;
create policy "reports_update_admin" on public.reports for update to authenticated using (
  public.current_user_is_admin()
) with check (
  public.current_user_is_admin()
);

-- Recria leitura de posts para esconder posts moderados de usuários comuns.
drop policy if exists "posts_read" on public.posts;
create policy "posts_read" on public.posts for select to authenticated using (
  hidden is not true
  or auth.uid() = user_id
  or public.current_user_is_admin()
);

-- Admin pode ocultar/editar qualquer post (além do dono)
drop policy if exists "posts_admin_update" on public.posts;
create policy "posts_admin_update" on public.posts for update to authenticated using (
  public.current_user_is_admin()
);

-- ============================================================
-- V2.2 — Grupos (ofensiva) e visibilidade de posts
-- ============================================================
alter table public.groups add column if not exists group_streak_days integer default 0;
alter table public.groups add column if not exists best_group_streak integer default 0;
alter table public.groups add column if not exists last_group_activity_date date;

alter table public.posts add column if not exists visibility text default 'public'; -- public | friends | group
alter table public.posts add column if not exists group_id uuid references public.groups(id) on delete set null;
create index if not exists idx_posts_group on public.posts(group_id);

create or replace function public.touch_group_activity(target_group_id uuid)
returns public.groups language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  today date := current_date;
begin
  if not exists (
    select 1 from public.group_members m
    where m.group_id = target_group_id and m.user_id = auth.uid()
  ) then
    raise exception 'not a group member';
  end if;

  update public.groups
     set group_streak_days = case
           when last_group_activity_date = today then group_streak_days
           when last_group_activity_date = today - interval '1 day' then coalesce(group_streak_days, 0) + 1
           else 1
         end,
         best_group_streak = greatest(
           coalesce(best_group_streak, 0),
           case
             when last_group_activity_date = today then coalesce(group_streak_days, 0)
             when last_group_activity_date = today - interval '1 day' then coalesce(group_streak_days, 0) + 1
             else 1
           end
         ),
         last_group_activity_date = today
   where id = target_group_id
   returning * into g;

  return g;
end $$;

grant execute on function public.touch_group_activity(uuid) to authenticated;

-- V2.2: leitura de posts respeita visibilidade, amizades e grupos.
drop policy if exists "posts_read" on public.posts;
create policy "posts_read" on public.posts for select to authenticated using (
  hidden is not true
  and (
    visibility is null
    or visibility = 'public'
    or auth.uid() = user_id
    or public.current_user_is_admin()
    or (
      visibility = 'friends'
      and exists (
        select 1 from public.friends f
        where f.user_id = auth.uid()
          and f.friend_user_id = posts.user_id
          and f.status = 'accepted'
      )
    )
    or (
      visibility = 'group'
      and group_id is not null
      and exists (
        select 1 from public.group_members m
        where m.group_id = posts.group_id
          and m.user_id = auth.uid()
      )
    )
  )
);

-- ============================================================
-- V2.3 — Identificador (#handle), grupos abertos/fechados + convites
-- ============================================================
-- # único do usuário (ex.: "eduardo#4821") para identificar e convidar
alter table public.users_profile add column if not exists handle text;
create unique index if not exists uq_profile_handle on public.users_profile(lower(handle)) where handle is not null;

-- Grupos: aberto/fechado + senha (para fechados) + # do grupo
alter table public.groups add column if not exists privacy text default 'open';   -- open | closed
alter table public.groups add column if not exists join_password text;             -- usado só quando privacy='closed'
alter table public.groups add column if not exists handle text;
create unique index if not exists uq_group_handle on public.groups(lower(handle)) where handle is not null;

-- Expor handle no perfil público (derruba/recria para permitir inserir coluna no meio)
drop view if exists public.profiles_public;
create view public.profiles_public as
  select
    user_id, name, avatar_url, handle, level,
    case when show_xp     then xp           else null end as xp,
    case when show_streak then streak_days  else null end as streak_days,
    case when show_streak then best_streak  else null end as best_streak,
    profile_public
  from public.users_profile
  where profile_public = true;
grant select on public.profiles_public to authenticated, anon;

-- Listagem pública de grupos sem vazar join_password.
drop view if exists public.groups_public;
create view public.groups_public as
  select
    id, name, description, owner_user_id, photo_url, privacy, handle,
    group_streak_days, best_group_streak, last_group_activity_date, created_at
  from public.groups;
grant select on public.groups_public to authenticated, anon;

-- Entrar em grupo aberto/fechado conferindo senha no servidor.
create or replace function public.join_group(target_group_id uuid, join_code text default null)
returns public.group_members language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  m public.group_members;
begin
  select * into g from public.groups where id = target_group_id;
  if not found then
    raise exception 'group not found';
  end if;

  if g.privacy = 'closed' and coalesce(g.join_password, '') <> coalesce(join_code, '') then
    raise exception 'invalid group password';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (target_group_id, auth.uid(), 'member')
  on conflict (group_id, user_id) do update set joined_at = public.group_members.joined_at
  returning * into m;

  return m;
end $$;

grant execute on function public.join_group(uuid, text) to authenticated;

-- Aceitar convite por link cria a amizade nos dois sentidos sem liberar insert amplo via RLS.
create or replace function public.add_friend(target_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if target_user_id is null or target_user_id = auth.uid() then
    return;
  end if;

  insert into public.friends (user_id, friend_user_id, status)
  values (auth.uid(), target_user_id, 'accepted')
  on conflict (user_id, friend_user_id) do update set status = 'accepted';

  insert into public.friends (user_id, friend_user_id, status)
  values (target_user_id, auth.uid(), 'accepted')
  on conflict (user_id, friend_user_id) do update set status = 'accepted';
end $$;

grant execute on function public.add_friend(uuid) to authenticated;

-- ============================================================
-- V3 — IA (histórico, preferências e uso)
-- ============================================================
create table if not exists public.ai_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text,
  input_summary text,
  output jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_ai_logs_user on public.ai_logs(user_id, created_at desc);

create table if not exists public.ai_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  tone text default 'motivador',
  goal_focus text,
  allow_ai_photo_analysis boolean default true,
  allow_ai_weekly_report boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  usage_count integer default 0,
  unique (user_id, date)
);

alter table public.ai_logs enable row level security;
drop policy if exists "ai_logs_own" on public.ai_logs;
create policy "ai_logs_own" on public.ai_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.ai_preferences enable row level security;
drop policy if exists "ai_prefs_own" on public.ai_preferences;
create policy "ai_prefs_own" on public.ai_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.ai_usage enable row level security;
drop policy if exists "ai_usage_own" on public.ai_usage;
create policy "ai_usage_own" on public.ai_usage for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- V3.1 — Economia: XP, moedas, loja, inventário, baús, níveis
-- ============================================================
create table if not exists public.user_wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text,                 -- earn | spend | refund | bonus | chest | streak_restore | streak_freeze
  amount integer,
  reason text,
  metadata jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_wallet_user on public.user_wallet_transactions(user_id, created_at desc);

create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer,
  reason text,
  metadata jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_xptx_user on public.xp_transactions(user_id, created_at desc);

-- V3.3: transações reversíveis (XP em curtir/descurtir, apagar post/comentário...)
alter table public.xp_transactions add column if not exists action_type text;
alter table public.xp_transactions add column if not exists action_id text;
alter table public.xp_transactions add column if not exists reversible boolean default false;
alter table public.xp_transactions add column if not exists reversed boolean default false;
alter table public.xp_transactions add column if not exists reversed_at timestamptz;
alter table public.xp_transactions add column if not exists reversal_reason text;
alter table public.user_wallet_transactions add column if not exists action_type text;
alter table public.user_wallet_transactions add column if not exists action_id text;
alter table public.user_wallet_transactions add column if not exists reversible boolean default false;
alter table public.user_wallet_transactions add column if not exists reversed boolean default false;
alter table public.user_wallet_transactions add column if not exists reversed_at timestamptz;
alter table public.user_wallet_transactions add column if not exists reversal_reason text;
-- evita pagar XP 2x pela mesma ação reversível (ex.: curtida)
create unique index if not exists uq_xptx_action on public.xp_transactions(user_id, action_type, action_id) where action_id is not null and reversed = false;
create unique index if not exists uq_wallettx_action on public.user_wallet_transactions(user_id, action_type, action_id) where action_id is not null and reversed = false;

update public.users_profile
   set xp = greatest(coalesce(xp, 0), 0),
       coins = greatest(coalesce(coins, 0), 0);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'users_profile_xp_nonnegative'
      and conrelid = 'public.users_profile'::regclass
  ) then
    alter table public.users_profile
      add constraint users_profile_xp_nonnegative check (xp >= 0);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'users_profile_coins_nonnegative'
      and conrelid = 'public.users_profile'::regclass
  ) then
    alter table public.users_profile
      add constraint users_profile_coins_nonnegative check (coins >= 0);
  end if;
end $$;

create or replace function public.v33_daily_action_count(
  target_user_id uuid,
  target_action_type text
) returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
    from public.xp_transactions
   where user_id = target_user_id
     and action_type = target_action_type
     and amount > 0
     and coalesce(reversed, false) = false
     and created_at >= date_trunc('day', now());
$$;

create or replace function public.handle_like_received_xp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_author uuid;
  action text;
  original_tx public.xp_transactions%rowtype;
begin
  if tg_op = 'INSERT' then
    select user_id into post_author from public.posts where id = new.post_id;
    if post_author is null or post_author = new.user_id then
      return new;
    end if;

    action := 'post_like_recv:' || new.post_id::text || ':' || new.user_id::text;
    if public.v33_daily_action_count(post_author, 'like_received') < 30 then
      insert into public.xp_transactions (
        id, user_id, amount, reason, metadata, action_type, action_id,
        reversible, reversed, created_at
      ) values (
        gen_random_uuid(), post_author, 2, 'Curtida recebida',
        jsonb_build_object('post_id', new.post_id, 'liker_id', new.user_id),
        'like_received', action, true, false, now()
      )
      on conflict do nothing;

      if found then
        update public.users_profile
           set xp = greatest(coalesce(xp, 0) + 2, 0)
         where user_id = post_author;
      end if;
    end if;
    return new;
  end if;

  select user_id into post_author from public.posts where id = old.post_id;
  if post_author is null or post_author = old.user_id then
    return old;
  end if;

  action := 'post_like_recv:' || old.post_id::text || ':' || old.user_id::text;
  select * into original_tx
    from public.xp_transactions
   where user_id = post_author
     and action_type = 'like_received'
     and action_id = action
     and coalesce(reversed, false) = false
   order by created_at desc
   limit 1;

  if original_tx.id is not null then
    update public.xp_transactions
       set reversed = true,
           reversed_at = now(),
           reversal_reason = 'Curtida removida'
     where id = original_tx.id;

    insert into public.xp_transactions (
      id, user_id, amount, reason, metadata, action_type, action_id,
      reversible, reversed, created_at
    ) values (
      gen_random_uuid(), post_author, -greatest(coalesce(original_tx.amount, 0), 0),
      'Curtida removida',
      jsonb_build_object('reversal_of', original_tx.id, 'post_id', old.post_id, 'liker_id', old.user_id),
      'like_received', action || ':reversal:' || original_tx.id::text,
      false, false, now()
    );

    update public.users_profile
       set xp = greatest(coalesce(xp, 0) - greatest(coalesce(original_tx.amount, 0), 0), 0)
     where user_id = post_author;
  end if;
  return old;
end;
$$;

drop trigger if exists trg_post_like_received_xp on public.post_likes;
create trigger trg_post_like_received_xp
  after insert or delete on public.post_likes
  for each row execute function public.handle_like_received_xp();

create table if not exists public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text,            -- streak_freeze | streak_restore | profile_frame | badge | theme | title | chest | booster
  item_key text,
  quantity integer default 1,
  active boolean default false,
  metadata jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_inv_user on public.user_inventory(user_id);

create table if not exists public.shop_items (
  id uuid primary key default gen_random_uuid(),
  item_type text,
  item_key text unique,
  title text,
  description text,
  price_coins integer,
  rarity text,               -- comum | raro | épico | lendário
  available boolean default true,
  metadata jsonb,
  created_at timestamptz default now()
);

create table if not exists public.daily_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date,
  claimed boolean default false,
  xp_reward integer default 0,
  coins_reward integer default 0,
  chest_reward text,
  created_at timestamptz default now(),
  unique (user_id, date)
);

create table if not exists public.streak_protection (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  protection_type text,      -- freeze | restore
  quantity integer default 0,
  updated_at timestamptz default now(),
  unique (user_id, protection_type)
);

create table if not exists public.level_rewards (
  id uuid primary key default gen_random_uuid(),
  level integer unique,
  xp_required integer,
  coins_reward integer default 0,
  chest_type text,
  title_reward text,
  badge_reward text,
  created_at timestamptz default now()
);

-- RLS V3.1
alter table public.user_wallet_transactions enable row level security;
drop policy if exists "wallet_own" on public.user_wallet_transactions;
create policy "wallet_own" on public.user_wallet_transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.xp_transactions enable row level security;
drop policy if exists "xptx_own" on public.xp_transactions;
create policy "xptx_own" on public.xp_transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.user_inventory enable row level security;
drop policy if exists "inv_own" on public.user_inventory;
create policy "inv_own" on public.user_inventory for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.daily_rewards enable row level security;
drop policy if exists "daily_own" on public.daily_rewards;
create policy "daily_own" on public.daily_rewards for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.streak_protection enable row level security;
drop policy if exists "prot_own" on public.streak_protection;
create policy "prot_own" on public.streak_protection for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- catálogos: leitura para autenticados
alter table public.shop_items enable row level security;
drop policy if exists "shop_read" on public.shop_items;
create policy "shop_read" on public.shop_items for select to authenticated using (true);

alter table public.level_rewards enable row level security;
drop policy if exists "levelrw_read" on public.level_rewards;
create policy "levelrw_read" on public.level_rewards for select to authenticated using (true);

-- Seed da loja (espelha js/economy.js > ECON.SHOP)
insert into public.shop_items (item_type, item_key, title, description, price_coins, rarity) values
  ('streak_freeze','streak_freeze','Congelamento de ofensiva','Protege 1 dia perdido.',80,'comum'),
  ('streak_restore','streak_restore','Recuperar ofensiva','Recupera ofensiva quebrada (até 24h).',150,'raro'),
  ('streak_restore','streak_restore_premium','Recuperação premium','Recupera ofensiva (até 72h).',300,'épico'),
  ('profile_frame','frame_bronze','Moldura bronze','Moldura de perfil bronze.',120,'comum'),
  ('profile_frame','frame_prata','Moldura prata','Moldura de perfil prata.',250,'raro'),
  ('profile_frame','frame_dourada','Moldura dourada','Moldura de perfil dourada.',500,'lendário'),
  ('theme','theme_dark','Tema escuro premium','Desbloqueia o tema escuro.',400,'épico'),
  ('badge','badge_consistente','Badge "Consistente"','Badge de consistência.',200,'raro'),
  ('title','title_monstro','Título "Monstro da Ofensiva"','Título do perfil.',350,'épico'),
  ('booster','booster_xp2x','Booster XP 2x (1h)','Dobra o XP por 1 hora.',200,'raro'),
  ('booster','booster_mission','Booster de missão diária','Recompensa extra nas missões.',120,'comum')
on conflict (item_key) do nothing;

-- ============================================================
-- V3.2 — TREINOS INTELIGENTES (fichas, sessões, séries, progressão)
-- Idempotente. RLS por usuário; exercise_library legível por autenticados.
-- ============================================================

create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  goal text,
  level text,
  days_per_week integer,
  source text default 'manual',           -- manual | ai_imported | prebuilt
  mode text default 'completo',           -- completo | simplificado (padrão da ficha)
  raw_file_url text,
  ai_extracted boolean default false,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.workout_plan_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_plan_id uuid not null references public.workout_plans(id) on delete cascade,
  day_index integer,
  title text,
  focus text,
  suggested_weekday text,
  mode text,                              -- null = herda o modo da ficha; completo | simplificado
  created_at timestamptz default now()
);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_plan_day_id uuid not null references public.workout_plan_days(id) on delete cascade,
  exercise_name text,
  muscle_group text,
  sets integer,
  reps text,                              -- texto: "8-12", "10", "até a falha"
  rest_seconds integer,
  notes text,
  order_index integer,
  exercise_key text,
  gif_url text,
  instructions text,
  created_at timestamptz default now()
);

create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_plan_day_id uuid references public.workout_plan_days(id),
  date date,
  title text,
  mode text default 'completo',           -- completo | simplificado (modo no momento do treino)
  started_at timestamptz,
  finished_at timestamptz,
  duration_minutes integer,
  completed boolean default false,
  total_volume numeric default 0,
  xp_earned integer default 0,
  coins_earned integer default 0,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.workout_session_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_session_id uuid not null references public.workout_sessions(id) on delete cascade,
  workout_exercise_id uuid references public.workout_exercises(id),
  exercise_name text,
  muscle_group text,
  completed boolean default false,
  order_index integer,
  created_at timestamptz default now()
);

create table if not exists public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_session_exercise_id uuid not null references public.workout_session_exercises(id) on delete cascade,
  set_number integer,
  reps integer,
  weight numeric check (weight >= 0),
  perceived_effort integer,
  completed boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.exercise_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_name text,
  date date,
  best_weight numeric,
  best_reps integer,
  total_volume numeric,
  estimated_1rm numeric,
  workout_session_id uuid references public.workout_sessions(id),
  created_at timestamptz default now()
);

-- Biblioteca global de exercícios (catálogo) + metadados de GIF/licença
create table if not exists public.exercise_library (
  id uuid primary key default gen_random_uuid(),
  exercise_key text unique,
  exercise_name text,
  muscle_group text,
  equipment text,
  gif_url text,
  gif_status text default 'placeholder',  -- available | missing | placeholder | needs_review
  gif_license text,
  gif_source_url text,
  gif_author text,
  gif_requires_attribution boolean default false,
  instructions text,
  common_mistakes text,
  difficulty text,
  created_at timestamptz default now()
);

alter table public.workout_plans
  add column if not exists mode text default 'completo';
alter table public.workout_plan_days
  add column if not exists mode text;
alter table public.workout_sessions
  add column if not exists mode text default 'completo';

create index if not exists idx_wk_days_plan on public.workout_plan_days(workout_plan_id);
create index if not exists idx_wk_ex_day on public.workout_exercises(workout_plan_day_id);
create index if not exists idx_wk_sess_user_date on public.workout_sessions(user_id, date);
create index if not exists idx_wk_sx_session on public.workout_session_exercises(workout_session_id);
create index if not exists idx_wk_sets_sx on public.workout_sets(workout_session_exercise_id);
create index if not exists idx_wk_prog_user_ex on public.exercise_progress(user_id, exercise_name);

alter table public.workout_sessions
  drop constraint if exists workout_sessions_workout_plan_day_id_fkey;
alter table public.workout_sessions
  add constraint workout_sessions_workout_plan_day_id_fkey
  foreign key (workout_plan_day_id) references public.workout_plan_days(id) on delete set null;

alter table public.workout_session_exercises
  drop constraint if exists workout_session_exercises_workout_exercise_id_fkey;
alter table public.workout_session_exercises
  add constraint workout_session_exercises_workout_exercise_id_fkey
  foreign key (workout_exercise_id) references public.workout_exercises(id) on delete set null;

alter table public.exercise_progress
  drop constraint if exists exercise_progress_workout_session_id_fkey;
alter table public.exercise_progress
  add constraint exercise_progress_workout_session_id_fkey
  foreign key (workout_session_id) references public.workout_sessions(id) on delete set null;

-- RLS: liga em todas e cria a policy de dono (own_all) nas tabelas privadas
do $$
declare t text;
begin
  foreach t in array array[
    'workout_plans','workout_plan_days','workout_exercises','workout_sessions',
    'workout_session_exercises','workout_sets','exercise_progress','exercise_library'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;

  foreach t in array array[
    'workout_plans','workout_plan_days','workout_exercises','workout_sessions',
    'workout_session_exercises','workout_sets','exercise_progress'
  ] loop
    execute format('drop policy if exists "own_all" on public.%I;', t);
    execute format($f$create policy "own_all" on public.%I
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);$f$, t);
  end loop;
end $$;

-- exercise_library é catálogo: leitura para autenticados; escrita só service_role (backend)
drop policy if exists "read_exercise_library" on public.exercise_library;
create policy "read_exercise_library" on public.exercise_library for select to authenticated using (true);

drop function if exists public.report_missing_exercise(text, text, text);
create or replace function public.report_missing_exercise(
  p_exercise_name text,
  p_exercise_key text,
  p_muscle_group text default 'Outros'
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  insert into public.exercise_library (
    exercise_key, exercise_name, muscle_group, gif_status, created_at
  ) values (
    nullif(p_exercise_key, ''),
    nullif(p_exercise_name, ''),
    coalesce(nullif(p_muscle_group, ''), 'Outros'),
    'missing',
    now()
  )
  on conflict (exercise_key) do update set
    exercise_name = coalesce(excluded.exercise_name, public.exercise_library.exercise_name),
    muscle_group = coalesce(excluded.muscle_group, public.exercise_library.muscle_group),
    gif_status = case
      when public.exercise_library.gif_status in ('available', 'placeholder') then public.exercise_library.gif_status
      else 'missing'
    end;
end;
$$;

grant execute on function public.report_missing_exercise(text, text, text) to authenticated;

-- ============================================================
-- BUCKET de fichas de treino (criar no painel ou via storage.sql):
--   workout-plans  →  workout-plans/{user_id}/{plan_id}
--   policies: dono lê/escreve seu próprio prefixo (auth.uid() = primeira pasta).
-- ============================================================


-- BEGIN EXERCISE_LIBRARY_SEED
-- FitLevup/Strivon — seed idempotente da biblioteca de exercícios com GIFs
-- Fonte dos GIFs: yuhonas/free-exercise-db (The Unlicense / Public Domain).
-- Gerado a partir de js/exerciseLibrary.js. Não usa service_role no frontend.

insert into public.exercise_library (
  exercise_key, exercise_name, muscle_group, equipment, gif_url, gif_status,
  gif_license, gif_source_url, gif_author, gif_requires_attribution,
  instructions, common_mistakes, difficulty
) values
  ('supino-reto', 'Supino reto', 'Peito', 'Barra', 'assets/exercises/gifs/peito/supino-reto.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deite no banco com os pés firmes no chão.
Pegada um pouco mais aberta que os ombros.
Desça a barra até próximo ao peito com controle.
Empurre para cima sem tirar os ombros do banco.', 'Quicar a barra no peito.
Levantar os quadris do banco.
Cotovelos abrindo demais (90°).', 'intermediario'),
  ('supino-inclinado', 'Supino inclinado', 'Peito', 'Halteres', 'assets/exercises/gifs/peito/supino-inclinado.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste o banco a 30-45°.
Segure os halteres na linha do peito alto.
Empurre para cima até quase estender.
Desça controlando a fase negativa.', 'Inclinação alta demais vira ombro.
Descer rápido sem controle.', 'intermediario'),
  ('supino-declinado', 'Supino declinado', 'Peito', 'Barra', 'assets/exercises/gifs/peito/supino-declinado.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Banco declinado, pés presos.
Desça a barra até a base do peito.
Empurre de volta com controle.', 'Amplitude muito curta.
Travar respiração por muito tempo.', 'intermediario'),
  ('crucifixo', 'Crucifixo', 'Peito', 'Halteres', 'assets/exercises/gifs/peito/crucifixo.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deite com halteres acima do peito.
Abra os braços em arco com leve flexão de cotovelo.
Sinta o alongamento e volte juntando.', 'Flexionar muito o cotovelo (vira supino).
Usar carga alta demais.', 'iniciante'),
  ('crucifixo-maquina', 'Crucifixo máquina (voador)', 'Peito', 'Máquina', 'assets/exercises/gifs/peito/crucifixo-maquina.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste o assento na altura do peito.
Junte os braços à frente contraindo o peito.
Volte controlando.', 'Soltar a carga de volta.
Encolher os ombros.', 'iniciante'),
  ('crossover', 'Crossover na polia', 'Peito', 'Polia', 'assets/exercises/gifs/peito/crossover.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Polias altas, um pé à frente.
Puxe os cabos cruzando à frente do corpo.
Contraia e retorne devagar.', 'Usar impulso do tronco.
Amplitude curta.', 'intermediario'),
  ('flexao', 'Flexão de braço', 'Peito', 'Peso corporal', 'assets/exercises/gifs/peito/flexao.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Mãos na largura dos ombros.
Corpo reto, desça até o peito quase tocar o chão.
Empurre de volta.', 'Quadril caindo ou subindo.
Amplitude parcial.', 'iniciante'),
  ('puxada-alta', 'Puxada alta (pulldown)', 'Costas', 'Polia', 'assets/exercises/gifs/costas/puxada-alta.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pegada aberta na barra.
Puxe até a parte alta do peito.
Aperte as escápulas e volte controlando.', 'Puxar atrás da nuca.
Balançar o tronco.', 'iniciante'),
  ('remada-baixa', 'Remada baixa', 'Costas', 'Polia', 'assets/exercises/gifs/costas/remada-baixa.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, costas retas.
Puxe o cabo até o abdômen.
Aperte as costas e volte.', 'Curvar a lombar.
Usar só os braços.', 'iniciante'),
  ('remada-curvada', 'Remada curvada', 'Costas', 'Barra', 'assets/exercises/gifs/costas/remada-curvada.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Tronco inclinado ~45°, lombar neutra.
Puxe a barra até o abdômen.
Desça controlando.', 'Arredondar a lombar.
Levantar o tronco no movimento.', 'intermediario'),
  ('remada-serrote', 'Remada serrote (unilateral)', 'Costas', 'Halter', 'assets/exercises/gifs/costas/remada-serrote.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Apoie joelho e mão no banco.
Puxe o halter até a cintura.
Desça alongando.', 'Girar o tronco.
Puxar com o bíceps só.', 'iniciante'),
  ('barra-fixa', 'Barra fixa', 'Costas', 'Peso corporal', 'assets/exercises/gifs/costas/barra-fixa.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pegada pronada aberta.
Puxe até o queixo passar a barra.
Desça controlando até estender.', 'Balançar (kipping) sem querer.
Amplitude parcial.', 'avancado'),
  ('levantamento-terra', 'Levantamento terra', 'Costas', 'Barra', 'assets/exercises/gifs/costas/levantamento-terra.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pés na largura do quadril, barra junto à canela.
Lombar neutra, peito aberto.
Suba empurrando o chão e estendendo quadril.
Desça controlando.', 'Arredondar a lombar.
Barra longe do corpo.', 'avancado'),
  ('agachamento-livre', 'Agachamento livre', 'Pernas', 'Barra', 'assets/exercises/gifs/pernas/agachamento-livre.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Barra no trapézio, pés na largura dos ombros.
Desça empurrando o quadril para trás.
Desça até coxas paralelas.
Suba empurrando o chão.', 'Joelhos colapsando para dentro.
Calcanhar saindo do chão.
Lombar arredondando.', 'intermediario'),
  ('leg-press', 'Leg press 45°', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/leg-press.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pés na plataforma na largura dos ombros.
Desça flexionando até ~90°.
Empurre sem travar os joelhos.', 'Tirar o quadril do apoio.
Travar os joelhos no topo.', 'iniciante'),
  ('hack-squat', 'Hack squat', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/hack-squat.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Costas apoiadas no encosto.
Desça controlando até ~90°.
Suba empurrando os calcanhares.', 'Descer pouco.
Joelho para dentro.', 'intermediario'),
  ('cadeira-extensora', 'Cadeira extensora', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/cadeira-extensora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste o apoio acima do tornozelo.
Estenda as pernas contraindo o quadríceps.
Volte controlando.', 'Usar impulso.
Soltar a carga na volta.', 'iniciante'),
  ('mesa-flexora', 'Mesa flexora', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/mesa-flexora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deitado, apoio nos tornozelos.
Flexione os joelhos puxando os calcanhares.
Volte controlando.', 'Levantar o quadril.
Amplitude curta.', 'iniciante'),
  ('cadeira-flexora', 'Cadeira flexora', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/cadeira-flexora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, apoio atrás dos tornozelos.
Flexione os joelhos.
Volte controlando.', 'Usar impulso.
Descolar as costas.', 'iniciante'),
  ('stiff', 'Stiff', 'Pernas', 'Barra', 'assets/exercises/gifs/pernas/stiff.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pernas semi-estendidas.
Desça a barra rente às pernas empurrando o quadril.
Suba contraindo o posterior.', 'Arredondar a lombar.
Flexionar muito os joelhos.', 'intermediario'),
  ('avanco', 'Avanço (afundo)', 'Pernas', 'Halteres', 'assets/exercises/gifs/pernas/avanco.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Passo à frente, tronco ereto.
Desça até o joelho de trás quase tocar.
Volte empurrando o calcanhar da frente.', 'Joelho passando muito da ponta do pé.
Tronco inclinado.', 'intermediario'),
  ('bulgaro', 'Agachamento búlgaro', 'Pernas', 'Halteres', 'assets/exercises/gifs/pernas/bulgaro.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pé de trás apoiado no banco.
Desça flexionando a perna da frente.
Suba empurrando o calcanhar.', 'Inclinar demais o tronco.
Base muito curta.', 'avancado'),
  ('panturrilha-pe', 'Panturrilha em pé', 'Panturrilha', 'Máquina', 'assets/exercises/gifs/panturrilha/panturrilha-pe.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ponta dos pés no apoio.
Suba na ponta dos pés ao máximo.
Desça alongando.', 'Amplitude curta.
Movimento rápido sem contração.', 'iniciante'),
  ('panturrilha-sentado', 'Panturrilha sentado', 'Panturrilha', 'Máquina', 'assets/exercises/gifs/panturrilha/panturrilha-sentado.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Joelhos sob o apoio.
Eleve os calcanhares contraindo.
Desça alongando.', 'Pouca amplitude.
Apoio mal posicionado.', 'iniciante'),
  ('elevacao-pelvica', 'Elevação pélvica (hip thrust)', 'Glúteos', 'Barra', 'assets/exercises/gifs/gluteos/elevacao-pelvica.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Costas apoiadas no banco, barra no quadril.
Eleve o quadril contraindo os glúteos.
Desça controlando.', 'Hiperextender a lombar.
Amplitude curta.', 'intermediario'),
  ('gluteo-polia', 'Glúteo na polia (coice)', 'Glúteos', 'Polia', 'assets/exercises/gifs/gluteos/gluteo-polia.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Tornozeleira na polia baixa.
Estenda a perna para trás contraindo o glúteo.
Volte controlando.', 'Arquear a lombar.
Usar impulso.', 'iniciante'),
  ('abdutora', 'Cadeira abdutora', 'Glúteos', 'Máquina', 'assets/exercises/gifs/gluteos/abdutora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, joelhos nos apoios.
Abra as pernas contra a resistência.
Volte controlando.', 'Inclinar o tronco para forçar.
Movimento muito rápido.', 'iniciante'),
  ('adutora', 'Cadeira adutora', 'Pernas', 'Máquina', 'assets/exercises/gifs/pernas/adutora.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, joelhos abertos nos apoios.
Feche as pernas contra a resistência.
Volte controlando.', 'Amplitude exagerada.
Soltar a carga.', 'iniciante'),
  ('desenvolvimento', 'Desenvolvimento', 'Ombro', 'Halteres', 'assets/exercises/gifs/ombros/desenvolvimento.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado, halteres na altura dos ombros.
Empurre para cima até quase estender.
Desça controlando.', 'Arquear a lombar.
Descer pouco.', 'intermediario'),
  ('elevacao-lateral', 'Elevação lateral', 'Ombro', 'Halteres', 'assets/exercises/gifs/ombros/elevacao-lateral.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Halteres ao lado do corpo.
Eleve até a linha dos ombros.
Desça controlando.', 'Usar impulso.
Subir acima dos ombros encolhendo o trapézio.', 'iniciante'),
  ('elevacao-frontal', 'Elevação frontal', 'Ombro', 'Halteres', 'assets/exercises/gifs/ombros/elevacao-frontal.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Halteres à frente das coxas.
Eleve à frente até a altura dos ombros.
Desça controlando.', 'Balançar o tronco.
Subir alto demais.', 'iniciante'),
  ('remada-alta', 'Remada alta', 'Ombro', 'Barra', 'assets/exercises/gifs/ombros/remada-alta.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pegada fechada na barra.
Puxe a barra até a altura do peito alto.
Desça controlando.', 'Subir os cotovelos muito acima dos ombros.
Usar impulso.', 'intermediario'),
  ('crucifixo-invertido', 'Crucifixo invertido', 'Ombro', 'Halteres', 'assets/exercises/gifs/ombros/crucifixo-invertido.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Tronco inclinado à frente.
Abra os braços para trás contraindo o posterior do ombro.
Volte controlando.', 'Usar trapézio.
Carga alta demais.', 'iniciante'),
  ('face-pull', 'Face pull', 'Ombro', 'Polia', 'assets/exercises/gifs/ombros/face-pull.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Polia na altura do rosto, corda.
Puxe a corda em direção ao rosto abrindo os cotovelos.
Volte controlando.', 'Puxar muito baixo.
Usar carga excessiva.', 'iniciante'),
  ('rosca-direta', 'Rosca direta', 'Bíceps', 'Barra', 'assets/exercises/gifs/biceps/rosca-direta.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Cotovelos junto ao corpo.
Flexione a barra até a contração máxima.
Desça controlando.', 'Balançar o tronco.
Mover os cotovelos para frente.', 'iniciante'),
  ('rosca-alternada', 'Rosca alternada', 'Bíceps', 'Halteres', 'assets/exercises/gifs/biceps/rosca-alternada.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Halteres ao lado do corpo.
Flexione um braço por vez.
Desça controlando.', 'Impulso de ombro.
Soltar na volta.', 'iniciante'),
  ('rosca-martelo', 'Rosca martelo', 'Bíceps', 'Halteres', 'assets/exercises/gifs/biceps/rosca-martelo.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pegada neutra (polegar para cima).
Flexione mantendo a pegada neutra.
Desça controlando.', 'Girar o punho.
Usar impulso.', 'iniciante'),
  ('rosca-scott', 'Rosca scott', 'Bíceps', 'Máquina', 'assets/exercises/gifs/biceps/rosca-scott.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Braços apoiados no banco scott.
Flexione até a contração.
Desça sem estender totalmente de forma brusca.', 'Estender com solavanco.
Tirar os braços do apoio.', 'iniciante'),
  ('rosca-concentrada', 'Rosca concentrada', 'Bíceps', 'Halter', 'assets/exercises/gifs/biceps/rosca-concentrada.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Cotovelo apoiado na coxa.
Flexione concentrando no bíceps.
Desça controlando.', 'Usar o ombro.
Movimento rápido.', 'iniciante'),
  ('triceps-pulley', 'Tríceps pulley', 'Tríceps', 'Polia', 'assets/exercises/gifs/triceps/triceps-pulley.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Cotovelos junto ao corpo.
Estenda os braços para baixo.
Volte controlando até 90°.', 'Abrir os cotovelos.
Inclinar o tronco para forçar.', 'iniciante'),
  ('triceps-testa', 'Tríceps testa', 'Tríceps', 'Barra', 'assets/exercises/gifs/triceps/triceps-testa.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deitado, barra acima da testa.
Flexione os cotovelos descendo a barra.
Estenda de volta.', 'Mover os cotovelos.
Descer rápido demais.', 'intermediario'),
  ('triceps-frances', 'Tríceps francês', 'Tríceps', 'Halter', 'assets/exercises/gifs/triceps/triceps-frances.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Halter acima da cabeça.
Desça atrás da nuca flexionando os cotovelos.
Estenda de volta.', 'Abrir os cotovelos.
Arquear a lombar.', 'intermediario'),
  ('mergulho', 'Mergulho (paralelas)', 'Tríceps', 'Peso corporal', 'assets/exercises/gifs/triceps/mergulho.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Apoie nas paralelas, corpo ereto.
Desça flexionando os cotovelos.
Empurre de volta.', 'Descer demais (estresse no ombro).
Balançar o corpo.', 'avancado'),
  ('prancha', 'Prancha', 'Abdômen', 'Peso corporal', 'assets/exercises/gifs/abdomen/prancha.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Apoie antebraços e pontas dos pés.
Mantenha o corpo reto e o abdômen contraído.
Segure o tempo alvo.', 'Quadril caindo.
Elevar demais o quadril.', 'iniciante'),
  ('abdominal-crunch', 'Abdominal crunch', 'Abdômen', 'Peso corporal', 'assets/exercises/gifs/abdomen/abdominal-crunch.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deitado, joelhos flexionados.
Eleve o tronco contraindo o abdômen.
Desça controlando.', 'Puxar o pescoço.
Usar impulso.', 'iniciante'),
  ('abdominal-infra', 'Abdominal infra (elevação de pernas)', 'Abdômen', 'Peso corporal', 'assets/exercises/gifs/abdomen/abdominal-infra.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Deitado, pernas estendidas.
Eleve as pernas contraindo o baixo abdômen.
Desça sem tocar o chão.', 'Arquear a lombar.
Usar impulso.', 'iniciante'),
  ('obliquo', 'Abdominal oblíquo', 'Abdômen', 'Peso corporal', 'assets/exercises/gifs/abdomen/obliquo.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Sentado ou deitado, gire o tronco.
Toque alternando os lados.
Controle o movimento.', 'Girar só os braços.
Velocidade sem controle.', 'iniciante'),
  ('esteira', 'Esteira', 'Cardio', 'Esteira', 'assets/exercises/gifs/cardio/esteira.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste velocidade e inclinação.
Mantenha postura ereta.
Controle a respiração.', 'Segurar a barra o tempo todo.
Passada exagerada.', 'iniciante'),
  ('bike', 'Bike ergométrica', 'Cardio', 'Bicicleta', 'assets/exercises/gifs/cardio/bike.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Ajuste o banco na altura do quadril.
Pedale em ritmo constante.
Mantenha o tronco estável.', 'Banco baixo demais.
Pedalar só com a ponta do pé.', 'iniciante'),
  ('eliptico', 'Elíptico', 'Cardio', 'Elíptico', 'assets/exercises/gifs/cardio/eliptico.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Pés nas plataformas, mãos nas alças.
Mova braços e pernas em ritmo.
Mantenha postura ereta.', 'Apoiar todo o peso nas mãos.
Cadência irregular.', 'iniciante'),
  ('corda', 'Pular corda', 'Cardio', 'Corda', 'assets/exercises/gifs/cardio/corda.gif', 'available', 'The Unlicense / Public Domain', 'https://github.com/yuhonas/free-exercise-db', 'yuhonas/free-exercise-db', false, 'Saltos baixos na ponta dos pés.
Gire a corda com os punhos.
Mantenha ritmo constante.', 'Saltos muito altos.
Braços abertos demais.', 'intermediario')
on conflict (exercise_key) do update set
  exercise_name = excluded.exercise_name,
  muscle_group = excluded.muscle_group,
  equipment = excluded.equipment,
  gif_url = excluded.gif_url,
  gif_status = excluded.gif_status,
  gif_license = excluded.gif_license,
  gif_source_url = excluded.gif_source_url,
  gif_author = excluded.gif_author,
  gif_requires_attribution = excluded.gif_requires_attribution,
  instructions = excluded.instructions,
  common_mistakes = excluded.common_mistakes,
  difficulty = excluded.difficulty;
-- END EXERCISE_LIBRARY_SEED

-- Fim do schema. Agora rode supabase/storage.sql.

-- ============================================================
-- Exclusão permanente da própria conta
-- Chamado pelo frontend autenticado. Não requer service_role no app.
-- ============================================================
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not_authenticated';
  end if;

  delete from public.reports
   where reporter_user_id = me
      or target_id = me;

  delete from public.friend_requests
   where from_user_id = me or to_user_id = me;
  delete from public.friends
   where user_id = me or friend_user_id = me;

  delete from public.post_likes where user_id = me;
  delete from public.post_comments where user_id = me;
  delete from public.posts where user_id = me;

  delete from public.challenge_progress where user_id = me;
  delete from public.group_members where user_id = me;
  delete from public.groups where owner_user_id = me;

  delete from public.workout_sets where user_id = me;
  delete from public.workout_session_exercises where user_id = me;
  delete from public.exercise_progress where user_id = me;
  delete from public.workout_sessions where user_id = me;
  delete from public.workout_exercises where user_id = me;
  delete from public.workout_plan_days where user_id = me;
  delete from public.workout_plans where user_id = me;

  delete from public.meal_items where user_id = me;
  delete from public.meals where user_id = me;
  delete from public.workouts where user_id = me;
  delete from public.progress_photos where user_id = me;
  delete from public.daily_checkins where user_id = me;
  delete from public.nutrition_plan where user_id = me;

  delete from public.notification_settings where user_id = me;
  delete from public.user_achievements where user_id = me;
  delete from public.user_missions where user_id = me;
  delete from public.user_inventory where user_id = me;
  delete from public.daily_rewards where user_id = me;
  delete from public.streak_protection where user_id = me;
  delete from public.user_wallet_transactions where user_id = me;
  delete from public.xp_transactions where user_id = me;

  delete from public.users_profile where user_id = me;
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- Fim do schema. Agora rode supabase/storage.sql.
