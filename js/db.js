/* ============================================================
   Strivon V2 - Camada de dados
   localStorage fallback + Supabase relacional com cache sincrono.
   ============================================================ */
(function () {
  const KEY = 'strivon:db:v1';
  const SESSION = 'strivon:session';
  const sb = window.sb || null;
  const useSB = !!sb;

  const COLLECTIONS = [
    'users_profile', 'daily_checkins', 'meals', 'meal_items',
    'progress_photos', 'workouts', 'user_achievements', 'user_missions',
    'nutrition_plan', 'friends', 'friend_requests', 'posts', 'post_likes',
    'post_comments', 'groups', 'group_members', 'group_challenges',
    'challenge_progress', 'notification_settings', 'reports',
    'user_inventory', 'daily_rewards', 'user_wallet_transactions',
    'xp_transactions', 'streak_protection',
    'workout_plans', 'workout_plan_days', 'workout_exercises',
    'workout_sessions', 'workout_session_exercises', 'workout_sets',
    'exercise_progress'
  ];

  const ACHIEVEMENTS = [
    { id: 'first_workout', title: 'Primeiro treino', icon: '🏋️', desc: 'Registre seu primeiro treino', xp: 100, coins: 20 },
    { id: 'streak_7', title: '7 dias de ofensiva', icon: '🔥', desc: 'Mantenha 7 dias seguidos', xp: 200, coins: 40 },
    { id: 'streak_30', title: '30 dias de ofensiva', icon: '🔥', desc: 'Mantenha 30 dias seguidos', xp: 600, coins: 120 },
    { id: 'streak_100', title: '100 dias de ofensiva', icon: '💯', desc: 'Mantenha 100 dias seguidos', xp: 2000, coins: 400 },
    { id: 'first_photo', title: 'Primeira foto', icon: '📸', desc: 'Envie sua primeira foto de evolução', xp: 80, coins: 15 },
    { id: 'first_weigh', title: 'Primeira pesagem', icon: '⚖️', desc: 'Registre seu peso pela 1ª vez', xp: 60, coins: 10 },
    { id: 'weigh_7', title: '7 dias de pesagem', icon: '⚖️', desc: 'Registre peso por 7 dias seguidos', xp: 180, coins: 40 },
    { id: 'meals_50', title: '50 refeições', icon: '🍽️', desc: 'Registre 50 refeições', xp: 300, coins: 60 },
    { id: 'meals_100', title: '100 refeições', icon: '🍱', desc: 'Registre 100 refeições', xp: 600, coins: 120 },
    { id: 'protein_goal', title: 'Meta de proteína', icon: '🥩', desc: 'Bata a meta de proteína do dia', xp: 120, coins: 25 },
    { id: 'first_month', title: 'Primeiro mês', icon: '🗓️', desc: 'Complete seu primeiro mês', xp: 500, coins: 100 },
    { id: 'workouts_100', title: '100 treinos', icon: '🦾', desc: 'Registre 100 treinos', xp: 1500, coins: 300 },
    { id: 'level_5', title: 'Nível 5', icon: '⭐', desc: 'Alcance o nível 5', xp: 200, coins: 50 },
    /* ---- V3.2: treinos inteligentes ---- */
    { id: 'first_plan', title: 'Primeira ficha', icon: '📋', desc: 'Cadastre sua primeira ficha de treino', xp: 80, coins: 15 },
    { id: 'first_workout_done', title: 'Primeiro treino completo', icon: '✅', desc: 'Conclua um treino pela ficha', xp: 120, coins: 25 },
    { id: 'workouts_10', title: '10 treinos completos', icon: '💪', desc: 'Conclua 10 treinos', xp: 300, coins: 60 },
    { id: 'workouts_50', title: '50 treinos completos', icon: '🏆', desc: 'Conclua 50 treinos', xp: 800, coins: 160 },
    { id: 'first_pr', title: 'Primeiro recorde de carga', icon: '🥇', desc: 'Bata seu primeiro PR de carga', xp: 150, coins: 30 },
    { id: 'prs_10', title: '10 recordes de carga', icon: '📈', desc: 'Registre 10 PRs de carga', xp: 500, coins: 100 },
    { id: 'volume_10k', title: '10.000 kg', icon: '🏋️', desc: 'Levante 10 mil kg no total', xp: 300, coins: 60 },
    { id: 'volume_100k', title: '100.000 kg', icon: '🦾', desc: 'Levante 100 mil kg no total', xp: 900, coins: 180 },
    { id: 'volume_1m', title: '1 milhão de kg', icon: '👑', desc: 'Levante 1 milhão de kg no total', xp: 3000, coins: 600 }
  ];
  const MISSIONS = [
    { id: 'd_weigh', title: 'Registre seu peso hoje', desc: 'Pesagem diária', type: 'weigh', target: 1, period: 'daily', xp: 100, coins: 20 },
    { id: 'd_meals3', title: 'Registre 3 refeições', desc: 'Alimentação em dia', type: 'meals', target: 3, period: 'daily', xp: 150, coins: 30 },
    { id: 'd_gymphoto', title: 'Envie foto na academia', desc: 'Prova de treino', type: 'gymphoto', target: 1, period: 'daily', xp: 120, coins: 25 },
    { id: 'd_protein', title: 'Bata a proteína do dia', desc: 'Atinja sua meta', type: 'protein', target: 1, period: 'daily', xp: 160, coins: 30 },
    { id: 'd_workout', title: 'Complete o treino de hoje', desc: 'Treino do dia pela ficha', type: 'workout_today', target: 1, period: 'daily', xp: 150, coins: 30 },
    { id: 'd_loads3', title: 'Registre carga em 3 exercícios', desc: 'Anote suas cargas', type: 'loads3', target: 3, period: 'daily', xp: 120, coins: 25 },
    { id: 'd_beatpr', title: 'Bata seu último peso em 1 exercício', desc: 'Supere uma carga anterior', type: 'beatpr', target: 1, period: 'daily', xp: 160, coins: 35 },
    { id: 'w_train4', title: 'Treine 4x na semana', desc: 'Consistência semanal', type: 'workouts', target: 4, period: 'weekly', xp: 400, coins: 80 },
    { id: 'w_plan100', title: 'Complete 100% da ficha da semana', desc: 'Todos os treinos da ficha', type: 'plan_week', target: 100, period: 'weekly', xp: 500, coins: 100 },
    { id: 'w_weigh7', title: 'Pese-se em 7 dias', desc: 'Acompanhe sua tendência diária', type: 'weighdays', target: 7, period: 'weekly', xp: 420, coins: 90 },
    { id: 's_streak30', title: '30 dias de ofensiva', desc: 'Missão especial', type: 'streak', target: 30, period: 'special', xp: 800, coins: 160 }
  ];
  const LEVELS = [0, 200, 500, 900, 1400, 2000, 2700, 3500, 4400, 5400, 6500, 7700, 9000, 10500, 12500];

  const MOCK_USERS = [
    { user_id: 'u_joao', name: 'João Pereira', avatar: '🦁', level: 32, xp: 14500, streak: 89, best_streak: 120, workouts: 210, photos: 24 },
    { user_id: 'u_marina', name: 'Marina Costa', avatar: '🐯', level: 28, xp: 12100, streak: 64, best_streak: 70, workouts: 180, photos: 30 },
    { user_id: 'u_rafael', name: 'Rafael Lima', avatar: '🐉', level: 24, xp: 9800, streak: 120, best_streak: 120, workouts: 160, photos: 18 },
    { user_id: 'u_bia', name: 'Bia Souza', avatar: '🦅', level: 21, xp: 8300, streak: 41, best_streak: 55, workouts: 140, photos: 22 },
    { user_id: 'u_lucas', name: 'Lucas Alves', avatar: '🐺', level: 18, xp: 6700, streak: 30, best_streak: 44, workouts: 120, photos: 12 },
    { user_id: 'u_carla', name: 'Carla Dias', avatar: '🦊', level: 15, xp: 5200, streak: 22, best_streak: 30, workouts: 95, photos: 9 },
    { user_id: 'u_diego', name: 'Diego Rocha', avatar: '🐻', level: 12, xp: 3900, streak: 15, best_streak: 20, workouts: 70, photos: 6 },
    { user_id: 'u_helena', name: 'Helena Melo', avatar: '🦄', level: 9, xp: 2600, streak: 9, best_streak: 14, workouts: 48, photos: 4 }
  ];
  const MOCK_RANKING = MOCK_USERS.map(u => ({ name: u.name.split(' ')[0], avatar: u.avatar, level: u.level, xp: u.xp, streak: u.streak, workouts: u.workouts }));

  function blank() {
    const o = { auth: {}, public_profiles: [], _remoteLoaded: {} };
    COLLECTIONS.forEach(c => o[c] = []);
    return o;
  }
  function normalize(s) {
    s = s || blank();
    if (!s.auth) s.auth = {};
    COLLECTIONS.forEach(c => { if (!Array.isArray(s[c])) s[c] = []; });
    if (!Array.isArray(s.public_profiles)) s.public_profiles = [];
    if (!s._remoteLoaded) s._remoteLoaded = {};
    return s;
  }
  function load() {
    try { return normalize(JSON.parse(localStorage.getItem(KEY)) || blank()); }
    catch (e) { return blank(); }
  }
  function save() { if (!useSB) localStorage.setItem(KEY, JSON.stringify(state)); }
  let state = load();
  if (useSB) state = blank();
  let sbUserId = null;

  const uid = () => (crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 3 | 8);
    return v.toString(16);
  }));
  const todayStr = (d = new Date()) => {
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  };
  const now = () => new Date().toISOString();
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const isDataUrl = (v) => typeof v === 'string' && v.startsWith('data:');
  const mockUser = (id) => MOCK_USERS.find(u => u.user_id === id) || null;
  function handleBase(name) {
    return String(name || 'atleta')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '')
      .slice(0, 16) || 'atleta';
  }
  function makeHandle(name) {
    return `${handleBase(name)}#${String(Math.floor(1000 + Math.random() * 9000))}`;
  }
  function isUniqueError(error) {
    return error && (error.code === '23505' || /duplicate key|unique/i.test(error.message || ''));
  }

  function translateErr(msg) {
    msg = msg || '';
    if (/already registered|already exists|User already/i.test(msg)) return 'Este email já está cadastrado.';
    if (/Invalid login credentials/i.test(msg)) return 'Email ou senha incorretos.';
    if (/Password should be at least/i.test(msg)) return 'Senha muito curta (mínimo 6 caracteres).';
    if (/Email not confirmed/i.test(msg)) return 'Confirme seu email antes de entrar (ou desative a confirmação no Supabase).';
    if (/row-level security/i.test(msg)) return 'Permissão negada pelo RLS. Confira as policies do Supabase.';
    return msg;
  }
  function handleErr(error) {
    if (error) {
      console.warn('Strivon Supabase:', error.message);
      throw new Error(translateErr(error.message));
    }
  }
  function profileFromUser(user, extra = {}) {
    const meta = user && user.user_metadata ? user.user_metadata : {};
    const email = extra.email || (user && user.email) || '';
    return {
      id: uid(), user_id: user ? user.id : extra.user_id, name: extra.name || meta.name || email.split('@')[0],
      phone: extra.phone || meta.phone || '', email, avatar_url: '', handle: extra.handle || makeHandle(extra.name || meta.name || email.split('@')[0]), goal: '',
      current_weight: null, target_weight: null, height: null, age: null, gender: '',
      training_frequency: null, level: 1, xp: 0, coins: 0, streak_days: 0,
      best_streak: 0, onboarded: false, theme: 'light', profile_public: true,
      show_streak: true, show_xp: true, show_progress_photos: true,
      allow_friend_requests: true, is_admin: false, privacy: {}, created_at: now()
    };
  }
  function normalizeProfile(p) {
    if (!p) return p;
    p.privacy = {
      public: p.profile_public !== false,
      showStreak: p.show_streak !== false,
      showXp: p.show_xp !== false,
      showPhotos: p.show_progress_photos !== false,
      allowRequests: p.allow_friend_requests !== false
    };
    return p;
  }
  function profilePatch(patch) {
    const out = { ...patch };
    if (out.privacy) {
      out.profile_public = out.privacy.public !== false;
      out.show_streak = out.privacy.showStreak !== false;
      out.show_xp = out.privacy.showXp !== false;
      out.show_progress_photos = out.privacy.showPhotos !== false;
      out.allow_friend_requests = out.privacy.allowRequests !== false;
      delete out.privacy;
    }
    return out;
  }
  function planToDb(plan) {
    return {
      raw_text: plan.raw_text || null,
      extracted_data: plan,
      daily_kcal: plan.kcal ?? plan.daily_kcal ?? null,
      daily_protein: plan.protein ?? plan.daily_protein ?? null,
      daily_carbs: plan.carbs ?? plan.daily_carbs ?? null,
      daily_fat: plan.fat ?? plan.daily_fat ?? null,
      plan_file_url: plan.plan_file_url || null,
      plan_file_type: plan.plan_file_type || null,
      uploaded_at: plan.uploaded_at || null,
      updated_at: now()
    };
  }
  function planFromDb(row) {
    const data = row.extracted_data || {};
    return {
      id: row.id, user_id: row.user_id, ...data,
      kcal: row.daily_kcal, protein: row.daily_protein, carbs: row.daily_carbs, fat: row.daily_fat,
      raw_text: row.raw_text, plan_file_url: row.plan_file_url,
      plan_file_type: row.plan_file_type, uploaded_at: row.uploaded_at, updated_at: row.updated_at
    };
  }
  const DEFAULT_NOTIF = {
    notifications_enabled: false, permission: 'default',
    workout_enabled: true, workout_time: '18:00',
    meals_enabled: true, meal_times: ['08:00', '12:30', '20:00'],
    weight_enabled: true, weight_time: '07:30',
    streak_enabled: true, protein_enabled: true,
    missions_enabled: true, rewards_enabled: true
  };
  function notifFromDb(row) {
    if (!row) return null;
    return {
      notifications_enabled: row.notifications_enabled,
      workout_enabled: row.workout_enabled,
      workout_time: row.workout_time,
      meals_enabled: row.meals_enabled,
      meal_times: Array.isArray(row.meal_times) ? row.meal_times : DEFAULT_NOTIF.meal_times,
      weight_enabled: row.weight_enabled,
      weight_time: row.weight_time,
      streak_enabled: row.streak_enabled,
      protein_enabled: row.protein_enabled,
      missions_enabled: row.missions_enabled,
      rewards_enabled: row.rewards_enabled,
      permission: row.permission || 'default'
    };
  }
  function notifToDb(settings, userId) {
    const s = Object.assign({}, DEFAULT_NOTIF, settings || {});
    return {
      user_id: userId,
      notifications_enabled: !!s.notifications_enabled,
      workout_enabled: s.workout_enabled !== false,
      workout_time: s.workout_time || DEFAULT_NOTIF.workout_time,
      meals_enabled: s.meals_enabled !== false,
      meal_times: s.meal_times || DEFAULT_NOTIF.meal_times,
      weight_enabled: s.weight_enabled !== false,
      weight_time: s.weight_time || DEFAULT_NOTIF.weight_time,
      streak_enabled: s.streak_enabled !== false,
      protein_enabled: s.protein_enabled !== false,
      missions_enabled: s.missions_enabled !== false,
      rewards_enabled: s.rewards_enabled !== false,
      permission: s.permission || 'default',
      updated_at: now()
    };
  }
  function publicFromRow(row) {
    if (!row) return null;
    return {
      user_id: row.user_id, name: row.name || 'Atleta', avatar: row.avatar_url || '',
      avatar_url: row.avatar_url || '', handle: row.handle || '', emoji: '🏅', level: row.level || 1,
      xp: row.xp, streak: row.streak_days, streak_days: row.streak_days,
      best_streak: row.best_streak, self: row.user_id === DB.currentUserId()
    };
  }
  function cacheOne(collection, row, key = 'id') {
    const i = state[collection].findIndex(x => x[key] === row[key]);
    if (i >= 0) state[collection][i] = row;
    else state[collection].push(row);
  }
  function removeOne(collection, id) {
    state[collection] = state[collection].filter(x => x.id !== id);
  }
  async function assignProfileHandle(row) {
    if (!useSB || !row || row.handle) return normalizeProfile(row);
    for (let i = 0; i < 10; i++) {
      const handle = makeHandle(row.name || row.email || 'atleta');
      const { data, error } = await sb.from('users_profile').update({ handle }).eq('user_id', row.user_id).select().single();
      if (!error) return normalizeProfile(data);
      if (!isUniqueError(error)) handleErr(error);
    }
    throw new Error('Não foi possível gerar seu #identificador.');
  }
  async function insertProfileWithHandle(row) {
    for (let i = 0; i < 10; i++) {
      row.handle = makeHandle(row.name || row.email || 'atleta');
      const { data, error } = await sb.from('users_profile').insert(profilePatch(row)).select().single();
      if (!error) return normalizeProfile(data);
      if (!isUniqueError(error)) handleErr(error);
    }
    throw new Error('Não foi possível gerar seu #identificador.');
  }
  async function tableSelect(name, query) {
    const { data, error } = await query(sb.from(name).select('*'));
    handleErr(error);
    return data || [];
  }
  async function ensureProfileRow(extra = {}) {
    if (!useSB || !sbUserId) return null;
    let p = DB.getProfile();
    if (p) return p;
    const { data: found, error: foundError } = await sb.from('users_profile').select('*').eq('user_id', sbUserId).maybeSingle();
    if (foundError) handleErr(foundError);
    if (found) {
      p = await assignProfileHandle(found);
      cacheOne('users_profile', p, 'user_id');
      return p;
    }
    const { data: userData, error: userError } = await sb.auth.getUser();
    if (userError) handleErr(userError);
    const row = profileFromUser(userData.user, extra);
    p = await insertProfileWithHandle(row);
    cacheOne('users_profile', p, 'user_id');
    return p;
  }
  async function hydrate() {
    if (!useSB || !sbUserId) return;
    state = blank();
    const ownTables = ['users_profile', 'daily_checkins', 'meals', 'meal_items', 'workouts', 'progress_photos', 'nutrition_plan', 'user_achievements', 'user_missions', 'friends', 'friend_requests', 'challenge_progress', 'notification_settings', 'reports', 'user_inventory', 'daily_rewards', 'user_wallet_transactions', 'xp_transactions', 'streak_protection', 'workout_plans', 'workout_plan_days', 'workout_exercises', 'workout_sessions', 'workout_session_exercises', 'workout_sets', 'exercise_progress'];
    await Promise.all(ownTables.map(async (t) => {
      state[t] = await tableSelect(t, q => q);
    }));
    state.post_likes = await tableSelect('post_likes', q => q.eq('user_id', sbUserId));
    state.users_profile = state.users_profile.map(normalizeProfile);
    state.nutrition_plan = state.nutrition_plan.map(planFromDb);
    state.notification_settings = state.notification_settings.map(notifFromDb).filter(Boolean);
    await prepareProgressPhotos();
    if (state.notification_settings[0]) localStorage.setItem('strivon:notif:v1', JSON.stringify(state.notification_settings[0]));
    await Promise.all([fetchFeed(true), fetchGroups(true), fetchPublicProfiles(true)]);
    let p = DB.getProfile();
    if (!p) p = await ensureProfileRow();
    else if (!p.handle) {
      p = await assignProfileHandle(p);
      cacheOne('users_profile', p, 'user_id');
    }
    if (window.WK && WK.hydrateRemote && DB.getWorkoutState) WK.hydrateRemote(DB.getWorkoutState());
  }
  async function fetchPublicProfiles(force) {
    if (!useSB || (!force && state._remoteLoaded.profiles)) return false;
    const { data, error } = await sb.from('profiles_public').select('*').order('level', { ascending: false }).limit(200);
    if (error) { console.warn('profiles_public:', error.message); return false; }
    state.public_profiles = (data || []).map(publicFromRow);
    state._remoteLoaded.profiles = true;
    return true;
  }
  async function fetchFeed(force) {
    if (!useSB || (!force && state._remoteLoaded.feed)) return false;
    const { data: posts, error } = await sb.from('posts').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) { console.warn('feed:', error.message); return false; }
    state.posts = posts || [];
    const ids = state.posts.map(p => p.id);
    if (ids.length) {
      const [{ data: comments }, { data: likes }] = await Promise.all([
        sb.from('post_comments').select('*').in('post_id', ids),
        sb.from('post_likes').select('*').in('post_id', ids)
      ]);
      state.post_comments = comments || [];
      const ownLikes = (likes || []).filter(l => l.user_id === sbUserId);
      const currentOwn = state.post_likes.filter(l => l.user_id === sbUserId && !ids.includes(l.post_id));
      state.post_likes = currentOwn.concat(ownLikes);
    }
    state._remoteLoaded.feed = true;
    return true;
  }
  function friendIds() {
    const me = DB.currentUserId();
    return state.friends.filter(f => f.user_id === me && f.status === 'accepted').map(f => f.friend_user_id);
  }
  function myGroupIds() {
    const me = DB.currentUserId();
    return state.group_members.filter(m => m.user_id === me).map(m => m.group_id);
  }
  async function fetchGroups(force) {
    if (!useSB || (!force && state._remoteLoaded.groups)) return false;
    const [{ data: groups }, { data: members }, { data: challenges }, { data: progress }] = await Promise.all([
      sb.from('groups_public').select('*').order('created_at', { ascending: false }).limit(100),
      sb.from('group_members').select('*'),
      sb.from('group_challenges').select('*').order('created_at', { ascending: false }).limit(200),
      sb.from('challenge_progress').select('*')
    ]);
    state.groups = groups || [];
    state.group_members = members || [];
    state.group_challenges = challenges || [];
    state.challenge_progress = progress || [];
    state._remoteLoaded.groups = true;
    return true;
  }
  function refreshSoon() {
    if (window.App && App.refresh) setTimeout(() => App.refresh(), 0);
  }
  function kick(loader) {
    if (!useSB) return;
    // Só re-renderiza se o loader realmente carregou algo novo (evita loop de refresh/flicker)
    loader().then((changed) => { if (changed) refreshSoon(); }).catch(e => console.warn('Strivon async load:', e.message));
  }
  function commit() { save(); }
  function localOnlySeed() {
    if (useSB || state._socialSeeded) return;
    DB.ensureSocial();
  }

  async function dataUrlToBlob(dataUrl) {
    const res = await fetch(dataUrl);
    return res.blob();
  }
  async function urlToBlob(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Não consegui ler a imagem.');
    return res.blob();
  }
  async function upload(bucket, path, fileOrDataUrl) {
    if (!useSB || !fileOrDataUrl) return fileOrDataUrl || '';
    let file = fileOrDataUrl;
    if (isDataUrl(fileOrDataUrl)) file = await dataUrlToBlob(fileOrDataUrl);
    else if (typeof fileOrDataUrl === 'string' && /^https?:\/\//i.test(fileOrDataUrl)) file = await urlToBlob(fileOrDataUrl);
    const type = file.type || 'image/jpeg';
    if (!/^image\/(jpeg|jpg|png|webp)$/.test(type)) throw new Error('Use uma imagem JPG, PNG ou WebP.');
    if (file.size > 5 * 1024 * 1024) throw new Error('A imagem precisa ter no máximo 5MB.');
    const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
    path = path.replace(/\.[^.]+$/, '') + '.' + ext;
    const { error } = await sb.storage.from(bucket).upload(path, file, { upsert: true, contentType: type });
    handleErr(error);
    return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }
  async function uploadPrivateFile(bucket, path, file) {
    if (!useSB || !file) return '';
    const type = file.type || 'application/octet-stream';
    const ok = /^(application\/pdf|image\/jpeg|image\/jpg|image\/png|image\/webp)$/.test(type);
    if (!ok) throw new Error('Use PDF, JPG, PNG ou WebP.');
    if (file.size > 5 * 1024 * 1024) throw new Error('O arquivo precisa ter no máximo 5MB.');
    const ext = type === 'application/pdf' ? 'pdf' : type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
    path = path.replace(/\.[^.]+$/, '') + '.' + ext;
    const { error } = await sb.storage.from(bucket).upload(path, file, { upsert: true, contentType: type });
    handleErr(error);
    return path;
  }
  async function signedPrivateFile(bucket, pathOrUrl, expiresIn = 60 * 60 * 24 * 7) {
    if (!useSB || !pathOrUrl) return pathOrUrl || '';
    let path = pathOrUrl;
    const privateMarker = `/storage/v1/object/sign/${bucket}/`;
    const objectMarker = `/storage/v1/object/${bucket}/`;
    const publicMarker = `/storage/v1/object/public/${bucket}/`;
    if (path.includes(privateMarker)) path = path.split(privateMarker)[1].split('?')[0];
    if (path.includes(objectMarker)) path = path.split(objectMarker)[1].split('?')[0];
    if (path.includes(publicMarker)) path = path.split(publicMarker)[1].split('?')[0];
    if (/^https?:\/\//i.test(path)) return path;
    const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, expiresIn);
    if (error) { console.warn('signed url:', error.message); return pathOrUrl; }
    return data && data.signedUrl ? data.signedUrl : pathOrUrl;
  }
  async function prepareProgressPhotos() {
    if (!useSB) return;
    await Promise.all(state.progress_photos.map(async (p) => {
      if (!p || !p.photo_url) return;
      p._photo_path = p.photo_url;
      p.photo_url = await signedPrivateFile('progress-photos', p.photo_url);
    }));
  }
  async function removeStoragePath(bucket, pathOrUrl) {
    if (!useSB || !pathOrUrl) return;
    let path = pathOrUrl;
    const marker = `/storage/v1/object/public/${bucket}/`;
    if (path.includes(marker)) path = path.split(marker)[1];
    try { await sb.storage.from(bucket).remove([path]); } catch (e) {}
  }
  async function removeStoragePrefix(bucket, prefix) {
    if (!useSB || !prefix) return;
    try {
      const { data, error } = await sb.storage.from(bucket).list(prefix, { limit: 1000 });
      if (error || !data || !data.length) return;
      const files = data.filter(x => x && x.name && x.id).map(x => `${prefix}/${x.name}`);
      if (files.length) await sb.storage.from(bucket).remove(files);
    } catch (e) {}
  }
  const WORKOUT_STATE_MAP = {
    plans: 'workout_plans',
    days: 'workout_plan_days',
    exercises: 'workout_exercises',
    sessions: 'workout_sessions',
    sessionEx: 'workout_session_exercises',
    sets: 'workout_sets',
    progress: 'exercise_progress'
  };
  const WORKOUT_COLUMNS = {
    workout_plans: ['id', 'user_id', 'title', 'goal', 'level', 'days_per_week', 'mode', 'source', 'raw_file_url', 'ai_extracted', 'active', 'created_at', 'updated_at'],
    workout_plan_days: ['id', 'user_id', 'workout_plan_id', 'day_index', 'title', 'focus', 'suggested_weekday', 'mode', 'created_at'],
    workout_exercises: ['id', 'user_id', 'workout_plan_day_id', 'exercise_name', 'muscle_group', 'sets', 'reps', 'rest_seconds', 'notes', 'order_index', 'exercise_key', 'gif_url', 'instructions', 'created_at'],
    workout_sessions: ['id', 'user_id', 'workout_plan_day_id', 'date', 'title', 'mode', 'started_at', 'finished_at', 'duration_minutes', 'completed', 'total_volume', 'xp_earned', 'coins_earned', 'notes', 'created_at'],
    workout_session_exercises: ['id', 'user_id', 'workout_session_id', 'workout_exercise_id', 'exercise_name', 'muscle_group', 'completed', 'order_index', 'created_at'],
    workout_sets: ['id', 'user_id', 'workout_session_exercise_id', 'set_number', 'reps', 'weight', 'perceived_effort', 'completed', 'created_at'],
    exercise_progress: ['id', 'user_id', 'exercise_name', 'date', 'best_weight', 'best_reps', 'total_volume', 'estimated_1rm', 'workout_session_id', 'created_at']
  };
  function pickRow(row, cols) {
    const out = {};
    cols.forEach(k => { if (row && row[k] !== undefined) out[k] = row[k]; });
    return out;
  }
  function withUser(row) {
    return Object.assign({}, row || {}, { user_id: (row && row.user_id) || DB.currentUserId() });
  }
  function cacheWorkout(table, row) {
    if (!row) return null;
    cacheOne(table, row);
    commit();
    return row;
  }
  async function upsertWorkout(table, row) {
    const clean = pickRow(withUser(row), WORKOUT_COLUMNS[table]);
    cacheWorkout(table, clean);
    if (useSB) {
      const { data, error } = await sb.from(table).upsert(clean, { onConflict: 'id' }).select().single();
      handleErr(error);
      return cacheWorkout(table, data);
    }
    return clean;
  }

  const DB = {
    ACHIEVEMENTS, MISSIONS, LEVELS, MOCK_USERS, MOCK_RANKING,
    uid, today: todayStr,
    isSupabase() { return useSB; },
    currentUserId() { return useSB ? sbUserId : localStorage.getItem(SESSION); },
    getCurrentUser() { return this.currentUserId(); },
    onAuthStateChange(cb) {
      if (useSB) return sb.auth.onAuthStateChange(async (event, session) => {
        sbUserId = session && session.user ? session.user.id : null;
        if (sbUserId) await hydrate(); else state = blank();
        cb && cb(event, session);
      });
      cb && cb('LOCAL', this.currentUserId());
      return { data: { subscription: { unsubscribe() {} } } };
    },
    async init() {
      if (!useSB) return !!(localStorage.getItem(SESSION) && this.getProfile());
      const { data, error } = await sb.auth.getSession();
      handleErr(error);
      if (!data.session) return false;
      sbUserId = data.session.user.id;
      await hydrate();
      return !!this.getProfile();
    },
    async signUp(arg) {
      const { name, phone, password } = arg;
      const email = (arg.email || '').trim().toLowerCase();
      if (useSB) {
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name, phone } } });
        if (error) throw new Error(translateErr(error.message));
        if (!data.user) throw new Error('Não foi possível criar a conta.');
        // Com "Confirm email" desligado, já vem sessão. Se não vier, tenta logar
        // direto (funciona quando a confirmação está desativada).
        if (!data.session) {
          const r = await sb.auth.signInWithPassword({ email, password });
          if (r.error || !r.data || !r.data.session) {
            throw new Error('Conta criada! Confirme seu email para entrar (ou desative "Confirm email" no Supabase).');
          }
          sbUserId = r.data.user.id;
        } else {
          sbUserId = data.user.id;
        }
        await hydrate();
        // Garante que o perfil exista (caso o trigger não tenha rodado)
        if (!this.getProfile()) await ensureProfileRow({ name, phone, email });
        return this.getProfile();
      }
      if (state.auth[email]) throw new Error('Este email já está cadastrado.');
      const userId = uid();
      state.auth[email] = { password, userId };
      const profile = profileFromUser({ id: userId, email, user_metadata: { name, phone } });
      state.users_profile.push(profile);
      localStorage.setItem(SESSION, userId);
      commit();
      return profile;
    },
    async signIn(arg) {
      const email = (arg.email || '').trim().toLowerCase();
      const password = arg.password;
      if (useSB) {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw new Error(translateErr(error.message));
        sbUserId = data.user.id;
        await hydrate();
        return this.getProfile();
      }
      const a = state.auth[email];
      if (!a || a.password !== password) throw new Error('Email ou senha incorretos.');
      localStorage.setItem(SESSION, a.userId);
      return this.getProfile();
    },
    async signOut() {
      if (useSB) {
        sbUserId = null;
        state = blank();
        await sb.auth.signOut();
      } else localStorage.removeItem(SESSION);
    },
    async deleteAccount() {
      const me = this.currentUserId();
      if (!me) throw new Error('Entre na conta para excluir.');
      if (useSB) {
        const buckets = ['avatars', 'meal-photos', 'workout-photos', 'progress-photos', 'post-photos', 'nutrition-plans', 'workout-plans'];
        await Promise.all(buckets.map(b => removeStoragePrefix(b, me)));
        const { error } = await sb.rpc('delete_my_account');
        handleErr(error);
        try { await sb.auth.signOut(); } catch (e) {}
        sbUserId = null;
        state = blank();
      } else {
        Object.keys(state.auth || {}).forEach(email => { if (state.auth[email] && state.auth[email].userId === me) delete state.auth[email]; });
        COLLECTIONS.forEach(c => { state[c] = state[c].filter(r => r.user_id !== me && r.owner_user_id !== me && r.from_user_id !== me && r.to_user_id !== me && r.friend_user_id !== me); });
        localStorage.removeItem(SESSION);
        commit();
      }
      ['strivon:wk:v1', 'strivon:economy:v1', 'strivon:onb:' + me].forEach(k => localStorage.removeItem(k));
      return true;
    },
    async resetPassword(email) {
      email = (email || '').trim().toLowerCase();
      if (!email) throw new Error('Informe seu email.');
      if (!useSB) { UI.toast('No modo local, crie uma nova conta para testes.'); return true; }
      const { error } = await sb.auth.resetPasswordForEmail(email);
      handleErr(error);
      return true;
    },

    getProfile() {
      const id = this.currentUserId();
      return normalizeProfile(state.users_profile.find(p => p.user_id === id) || null);
    },
    async updateProfile(patch) {
      const p = this.getProfile();
      if (!p) return null;
      const nextPatch = { ...patch };
      if (nextPatch.xp != null) nextPatch.xp = Math.max(0, Math.round(+nextPatch.xp || 0));
      if (nextPatch.coins != null) nextPatch.coins = Math.max(0, Math.round(+nextPatch.coins || 0));
      if (useSB && nextPatch.avatar_url && isDataUrl(nextPatch.avatar_url)) nextPatch.avatar_url = await this.uploadAvatar(nextPatch.avatar_url);
      Object.assign(p, nextPatch);
      normalizeProfile(p);
      commit();
      if (useSB) {
        const { data, error } = await sb.from('users_profile').update(profilePatch(nextPatch)).eq('user_id', sbUserId).select().single();
        handleErr(error);
        cacheOne('users_profile', normalizeProfile(data), 'user_id');
      }
      return this.getProfile();
    },
    async getUsers() {
      if (useSB) { await fetchPublicProfiles(false); return state.public_profiles; }
      const me = this.getProfile();
      const self = me ? [{ user_id: me.user_id, name: me.name, emoji: '🏅', level: me.level, xp: me.xp, streak: me.streak_days, self: true }] : [];
      return [...self, ...MOCK_USERS];
    },
    async searchUsers(query) {
      query = (query || '').trim().toLowerCase();
      if (useSB) {
        const q = sb.from('profiles_public').select('*').neq('user_id', sbUserId).limit(20);
        const { data, error } = query.includes('#')
          ? await q.ilike('handle', query)
          : await q.or(`name.ilike.%${query}%,handle.ilike.%${query}%`);
        handleErr(error);
        const rows = (data || []).map(publicFromRow);
        rows.forEach(r => cacheOne('public_profiles', r, 'user_id'));
        return rows;
      }
      const all = MOCK_USERS;
      return query ? all.filter(u => u.name.toLowerCase().includes(query)) : all;
    },
    async findUserByHandle(handle) {
      handle = (handle || '').trim().toLowerCase();
      if (!handle) return null;
      if (useSB) {
        const { data, error } = await sb.from('profiles_public').select('*').ilike('handle', handle).neq('user_id', sbUserId).maybeSingle();
        handleErr(error);
        const row = publicFromRow(data);
        if (row) cacheOne('public_profiles', row, 'user_id');
        return row;
      }
      const users = await this.getUsers();
      return users.find(u => (u.handle || '').toLowerCase() === handle) || null;
    },
    async loadPublicProfile(userId) {
      if (!userId) return null;
      if (useSB) {
        const { data, error } = await sb.from('profiles_public').select('*').eq('user_id', userId).maybeSingle();
        handleErr(error);
        const row = publicFromRow(data);
        if (row) cacheOne('public_profiles', row, 'user_id');
        return row;
      }
      return this.getPublicProfile(userId);
    },
    getPublicProfile(userId) {
      const me = this.getProfile();
      if (me && userId === me.user_id) {
        const pv = me.privacy || {};
        return {
          user_id: me.user_id, name: me.name, emoji: '🏅', avatar: me.avatar_url || '', handle: me.handle || '',
          level: me.level, xp: pv.showXp === false ? null : me.xp,
          streak: pv.showStreak === false ? null : me.streak_days, best_streak: me.best_streak,
          workouts: this.countWorkouts(), photos: this.countPhotos(),
          achievements: this.unlockedAchievements(), self: true
        };
      }
      if (useSB) {
        let pp = state.public_profiles.find(u => u.user_id === userId);
        if (!pp) kick(() => fetchPublicProfiles(true));
        pp = pp || { user_id: userId, name: 'Carregando...', level: 1, xp: null, streak: null, best_streak: null, avatar: '', emoji: '🏅' };
        return { ...pp, workouts: 0, photos: 0, achievements: [], self: false };
      }
      const u = mockUser(userId);
      if (!u) return null;
      return { user_id: u.user_id, name: u.name, emoji: u.avatar, avatar: '', level: u.level, xp: u.xp, streak: u.streak, best_streak: u.best_streak, workouts: u.workouts, photos: u.photos, achievements: ['first_workout', 'streak_7', 'first_photo', 'first_weigh'], self: false };
    },
    userInfo(userId) {
      const me = this.getProfile();
      if (me && userId === me.user_id) return { user_id: me.user_id, name: me.name, avatar: me.avatar_url || '', handle: me.handle || '', emoji: '🏅', level: me.level, xp: me.xp, streak: me.streak_days, self: true };
      if (useSB) {
        const u = state.public_profiles.find(x => x.user_id === userId);
        if (u) return { ...u, streak: u.streak ?? u.streak_days, self: false };
        kick(() => fetchPublicProfiles(true));
      }
      const u = mockUser(userId);
      if (u) return { user_id: u.user_id, name: u.name, avatar: '', emoji: u.avatar, level: u.level, xp: u.xp, streak: u.streak, self: false };
      return { user_id: userId, name: 'Atleta', avatar: '', emoji: '🏃', level: 1, xp: 0, streak: 0, self: false };
    },

    getCheckin(date = todayStr()) {
      const id = this.currentUserId();
      return state.daily_checkins.find(c => c.user_id === id && c.date === date) || null;
    },
    ensureCheckin(date = todayStr()) {
      const id = this.currentUserId();
      let c = this.getCheckin(date);
      if (!c) {
        c = { id: uid(), user_id: id, date, body_weight: null, body_weight_note: '', body_weight_source: 'diet_tab', went_to_gym: false, completed_diet: false, uploaded_progress_photo: false, total_kcal: 0, total_protein: 0, total_carbs: 0, total_fat: 0, created_at: now(), updated_at: now() };
        state.daily_checkins.push(c);
        commit();
        if (useSB) sb.from('daily_checkins').upsert(c, { onConflict: 'user_id,date' }).then(({ error }) => error && console.warn(error.message));
      }
      return c;
    },
    async updateCheckin(date, patch) {
      const c = this.ensureCheckin(date);
      Object.assign(c, patch, { updated_at: now() });
      commit();
      if (useSB) {
        const { data, error } = await sb.from('daily_checkins').upsert(c, { onConflict: 'user_id,date' }).select().single();
        handleErr(error);
        cacheOne('daily_checkins', data, 'id');
      }
      return c;
    },
    allCheckins() {
      const id = this.currentUserId();
      return state.daily_checkins.filter(c => c.user_id === id).sort((a, b) => a.date.localeCompare(b.date));
    },

    getWeightByDate(date = todayStr()) {
      const c = this.getCheckin(date);
      return c && c.body_weight != null ? { id: c.id, user_id: c.user_id, date: c.date, weight: +c.body_weight, note: c.body_weight_note || '', source: c.body_weight_source || 'diet_tab', created_at: c.created_at, updated_at: c.updated_at } : null;
    },
    getTodayWeight() { return this.getWeightByDate(todayStr()); },
    getPreviousWeight(date = todayStr()) {
      const logs = this.getWeightLogs('all').filter(w => w.date < date).sort((a, b) => b.date.localeCompare(a.date));
      return logs[0] || null;
    },
    getWeightLogs(range = 'all') {
      let logs = this.allCheckins()
        .filter(c => c.body_weight != null)
        .map(c => ({ id: c.id, user_id: c.user_id, date: c.date, weight: +c.body_weight, note: c.body_weight_note || '', source: c.body_weight_source || 'diet_tab', created_at: c.created_at, updated_at: c.updated_at }))
        .sort((a, b) => a.date.localeCompare(b.date));
      if (range !== 'all') {
        const days = parseInt(range, 10);
        if (days > 0) {
          const start = new Date(todayStr() + 'T12:00');
          start.setDate(start.getDate() - days + 1);
          const startStr = todayStr(start);
          logs = logs.filter(w => w.date >= startStr);
        }
      }
      return logs;
    },
    getWeightStats(range = '30') {
      const logs = this.getWeightLogs(range);
      if (!logs.length) return { logs, first: null, last: null, diff: null, max: null, min: null, avg: null };
      const first = logs[0], last = logs[logs.length - 1];
      const weights = logs.map(w => w.weight);
      return {
        logs, first, last,
        diff: +(last.weight - first.weight).toFixed(1),
        max: Math.max.apply(null, weights),
        min: Math.min.apply(null, weights),
        avg: +(weights.reduce((a, b) => a + b, 0) / weights.length).toFixed(1)
      };
    },
    getWeightComparison(date = todayStr()) {
      const cur = this.getWeightByDate(date);
      const prev = this.getPreviousWeight(date);
      if (!cur) return { todayWeight: null, previousWeight: prev ? prev.weight : null, difference: null, direction: 'none', percentageChange: null, current: null, previous: prev };
      if (!prev) return { todayWeight: cur.weight, previousWeight: null, difference: null, direction: 'none', percentageChange: null, current: cur, previous: null };
      const difference = +(cur.weight - prev.weight).toFixed(1);
      const direction = Math.abs(difference) < 0.05 ? 'same' : (difference > 0 ? 'up' : 'down');
      const percentageChange = prev.weight ? +((difference / prev.weight) * 100).toFixed(2) : null;
      return { todayWeight: cur.weight, previousWeight: prev.weight, difference, direction, percentageChange, current: cur, previous: prev };
    },
    getWeightTrend() {
      const last7 = this.getWeightLogs('7');
      const last30 = this.getWeightLogs('30');
      const avg = (arr) => arr.length ? +(arr.reduce((a, b) => a + b.weight, 0) / arr.length).toFixed(1) : null;
      const diff = (arr) => arr.length >= 2 ? +(arr[arr.length - 1].weight - arr[0].weight).toFixed(1) : null;
      return { today: this.getTodayWeight(), previous: this.getPreviousWeight(todayStr()), avg7: avg(last7), trend30: diff(last30), logs7: last7, logs30: last30 };
    },
    async saveDailyWeight({ date = todayStr(), weight, note = '', source = 'diet_tab' }) {
      const w = Number(String(weight).replace(',', '.'));
      if (!Number.isFinite(w) || w < 25 || w > 350) throw new Error('Informe um peso entre 25 e 350 kg.');
      const before = this.getWeightByDate(date);
      const c = await this.updateCheckin(date, { body_weight: Math.round(w * 10) / 10, body_weight_note: note || '', body_weight_source: source || 'diet_tab' });
      const latest = this.getWeightLogs('all').slice(-1)[0];
      if (date === todayStr() || (latest && latest.date <= date)) await this.updateProfile({ current_weight: Math.round(w * 10) / 10 });
      return { row: this.getWeightByDate(date), created: !before, checkin: c };
    },
    async deleteWeightLog(id) {
      const c = state.daily_checkins.find(x => x.id === id && x.user_id === this.currentUserId());
      if (!c) return false;
      await this.updateCheckin(c.date, { body_weight: null, body_weight_note: '', body_weight_source: 'diet_tab' });
      return true;
    },

    getMeals(date = todayStr()) {
      const id = this.currentUserId();
      return state.meals.filter(m => m.user_id === id && m.date === date);
    },
    getMealItems(mealId) { return state.meal_items.filter(i => i.meal_id === mealId); },
    async addMeal({ date = todayStr(), meal_type, meal_name, photo_url = '', items = [] }) {
      const id = this.currentUserId();
      const meal = { id: uid(), user_id: id, date, meal_type, meal_name, photo_url: '', total_kcal: 0, total_protein: 0, total_carbs: 0, total_fat: 0, completed: true, created_at: now() };
      items.forEach(it => {
        meal.total_kcal += +it.kcal || 0; meal.total_protein += +it.protein || 0;
        meal.total_carbs += +it.carbs || 0; meal.total_fat += +it.fat || 0;
      });
      ['total_kcal', 'total_protein', 'total_carbs', 'total_fat'].forEach(k => meal[k] = Math.round(meal[k] * 10) / 10);
      state.meals.push(meal);
      const rows = items.map(it => ({ id: uid(), meal_id: meal.id, user_id: id, ...it, created_at: now() }));
      state.meal_items.push(...rows);
      commit();
      if (useSB) {
        const { data, error } = await sb.from('meals').insert(meal).select().single();
        handleErr(error);
        Object.assign(meal, data);
        if (rows.length) handleErr((await sb.from('meal_items').insert(rows)).error);
        if (photo_url) {
          meal.photo_url = await this.uploadMealPhoto(photo_url, meal.id);
          handleErr((await sb.from('meals').update({ photo_url: meal.photo_url }).eq('id', meal.id)).error);
        }
      } else meal.photo_url = photo_url;
      await this.recalcCheckin(date);
      return meal;
    },
    async deleteMeal(mealId) {
      const m = state.meals.find(x => x.id === mealId);
      removeOne('meals', mealId);
      state.meal_items = state.meal_items.filter(i => i.meal_id !== mealId);
      commit();
      if (useSB) handleErr((await sb.from('meals').delete().eq('id', mealId)).error);
      if (m) await this.recalcCheckin(m.date);
    },
    async recalcCheckin(date) {
      const meals = this.getMeals(date);
      const t = meals.reduce((a, m) => ({ k: a.k + (+m.total_kcal || 0), p: a.p + (+m.total_protein || 0), c: a.c + (+m.total_carbs || 0), f: a.f + (+m.total_fat || 0) }), { k: 0, p: 0, c: 0, f: 0 });
      return this.updateCheckin(date, { total_kcal: Math.round(t.k), total_protein: Math.round(t.p), total_carbs: Math.round(t.c), total_fat: Math.round(t.f), completed_diet: meals.length >= 3 });
    },
    countMeals() { const id = this.currentUserId(); return state.meals.filter(m => m.user_id === id).length; },

    getWorkouts(date) {
      const id = this.currentUserId();
      let arr = state.workouts.filter(w => w.user_id === id);
      if (date) arr = arr.filter(w => w.date === date);
      return arr.sort((a, b) => b.date.localeCompare(a.date));
    },
    async addWorkout({ date = todayStr(), workout_name, duration_minutes, notes = '', photo_url = '' }) {
      const id = this.currentUserId();
      const w = { id: uid(), user_id: id, date, workout_name, duration_minutes, completed: true, photo_url: '', notes, created_at: now() };
      state.workouts.push(w);
      commit();
      if (useSB) {
        handleErr((await sb.from('workouts').insert(w)).error);
        if (photo_url) {
          w.photo_url = await this.uploadWorkoutPhoto(photo_url, w.id);
          handleErr((await sb.from('workouts').update({ photo_url: w.photo_url }).eq('id', w.id)).error);
        }
      } else w.photo_url = photo_url;
      await this.updateCheckin(date, { went_to_gym: true });
      return w;
    },
    async deleteWorkout(workoutId) {
      const w = state.workouts.find(x => x.id === workoutId);
      removeOne('workouts', workoutId);
      commit();
      if (useSB) handleErr((await sb.from('workouts').delete().eq('id', workoutId)).error);
      return w;
    },
    countWorkouts() { const id = this.currentUserId(); return state.workouts.filter(w => w.user_id === id).length; },

    getPhotos() {
      const id = this.currentUserId();
      return state.progress_photos.filter(p => p.user_id === id).sort((a, b) => a.date.localeCompare(b.date));
    },
    async addPhoto({ date = todayStr(), photo_url, note = '', weight = null, visibility = 'private', shared_post_id = null }) {
      const id = this.currentUserId();
      const p = { id: uid(), user_id: id, date, photo_url: '', note, weight, visibility: visibility || 'private', shared_post_id: shared_post_id || null, created_at: now() };
      state.progress_photos.push(p);
      commit();
      if (useSB) {
        handleErr((await sb.from('progress_photos').insert(p)).error);
        if (photo_url) {
          p._photo_path = await this.uploadProgressPhoto(photo_url, p.id);
          p.photo_url = await signedPrivateFile('progress-photos', p._photo_path);
          handleErr((await sb.from('progress_photos').update({ photo_url: p._photo_path }).eq('id', p.id)).error);
        }
      } else p.photo_url = photo_url;
      await this.updateCheckin(date, { uploaded_progress_photo: true, ...(weight ? { body_weight: weight } : {}) });
      return p;
    },
    addProgressPhoto(args) { return this.addPhoto(args); },
    async updatePhoto(photoId, patch) {
      const p = state.progress_photos.find(x => x.id === photoId); if (!p) return null;
      const clean = { ...patch };
      if (useSB && clean.photo_url && (isDataUrl(clean.photo_url) || /^https?:\/\//i.test(clean.photo_url))) {
        clean.photo_url = await this.uploadProgressPhoto(clean.photo_url, photoId);
      }
      Object.assign(p, clean);
      if (useSB && clean.photo_url) {
        p._photo_path = clean.photo_url;
        p.photo_url = await signedPrivateFile('progress-photos', clean.photo_url);
      }
      commit();
      if (useSB) handleErr((await sb.from('progress_photos').update(clean).eq('id', photoId)).error);
      return p;
    },
    async deletePhoto(photoId) {
      const idx = state.progress_photos.findIndex(x => x.id === photoId); if (idx < 0) return false;
      const [p] = state.progress_photos.splice(idx, 1); commit();
      if (useSB) {
        if (p && (p._photo_path || p.photo_url)) await removeStoragePath('progress-photos', p._photo_path || p.photo_url);
        handleErr((await sb.from('progress_photos').delete().eq('id', photoId)).error);
      }
      return true;
    },
    countPhotos() { return this.getPhotos().length; },

    getPlan() {
      const id = this.currentUserId();
      return state.nutrition_plan.find(p => p.user_id === id) || null;
    },
    getNutritionPlan() { return this.getPlan(); },
    async savePlan(plan) {
      const id = this.currentUserId();
      let p = this.getPlan();
      const file = plan.file || plan.plan_file || null;
      const cleanPlan = { ...plan };
      delete cleanPlan.file;
      delete cleanPlan.plan_file;
      if (p) Object.assign(p, cleanPlan);
      else { p = { id: uid(), user_id: id, ...cleanPlan }; state.nutrition_plan.push(p); }
      commit();
      if (useSB) {
        if (file) {
          if (p.plan_file_url) await removeStoragePath('nutrition-plans', p.plan_file_url);
          p.plan_file_url = await uploadPrivateFile('nutrition-plans', `${id}/${p.id}`, file);
          p.plan_file_type = file.type || '';
          p.uploaded_at = now();
        }
        const row = { id: p.id, user_id: id, ...planToDb(p) };
        const { data, error } = await sb.from('nutrition_plan').upsert(row).select().single();
        handleErr(error);
        cacheOne('nutrition_plan', planFromDb(data));
      }
      return p;
    },
    saveNutritionPlan(plan) { return this.savePlan(plan); },
    async deletePlan() {
      const id = this.currentUserId();
      const p = this.getPlan();
      state.nutrition_plan = state.nutrition_plan.filter(p => p.user_id !== id);
      commit();
      if (useSB) {
        if (p && p.plan_file_url) await removeStoragePath('nutrition-plans', p.plan_file_url);
        try { await sb.from('nutrition_plan').delete().eq('user_id', id); } catch (e) {}
      }
      return true;
    },

    unlockedAchievements() {
      const id = this.currentUserId();
      return state.user_achievements.filter(a => a.user_id === id).map(a => a.achievement_code || a.achievement_id);
    },
    async unlock(achievement_id) {
      const id = this.currentUserId();
      if (this.unlockedAchievements().includes(achievement_id)) return null;
      const row = { id: uid(), user_id: id, achievement_code: achievement_id, unlocked_at: now() };
      state.user_achievements.push(row);
      commit();
      if (useSB) handleErr((await sb.from('user_achievements').insert(row)).error);
      return ACHIEVEMENTS.find(a => a.id === achievement_id);
    },
    getMissionState(mission_id) {
      const id = this.currentUserId();
      return state.user_missions.find(m => m.user_id === id && (m.mission_code === mission_id || m.mission_id === mission_id));
    },
    async setMissionState(mission_id, patch) {
      const id = this.currentUserId();
      let m = this.getMissionState(mission_id);
      if (!m) { m = { id: uid(), user_id: id, mission_code: mission_id, progress: 0, completed: false, completed_at: null }; state.user_missions.push(m); }
      Object.assign(m, patch);
      commit();
      if (useSB) handleErr((await sb.from('user_missions').upsert(m).select()).error);
      return m;
    },

    isFriend(userId) {
      const me = this.currentUserId();
      return state.friends.some(f => f.user_id === me && f.friend_user_id === userId && f.status === 'accepted');
    },
    getFriends() {
      const me = this.currentUserId();
      return state.friends.filter(f => f.user_id === me && f.status === 'accepted').map(f => this.userInfo(f.friend_user_id));
    },
    hasPendingTo(userId) {
      const me = this.currentUserId();
      return state.friend_requests.some(r => r.from_user_id === me && r.to_user_id === userId && r.status === 'pending');
    },
    async sendFriendRequest(toUserId) {
      const me = this.currentUserId();
      if (this.isFriend(toUserId) || this.hasPendingTo(toUserId) || me === toUserId) return { ok: false };
      if (useSB) {
        const row = { id: uid(), from_user_id: me, to_user_id: toUserId, status: 'pending', created_at: now() };
        state.friend_requests.push(row);
        handleErr((await sb.from('friend_requests').insert(row)).error);
        return { ok: true, accepted: false };
      }
      state.friends.push({ id: uid(), user_id: me, friend_user_id: toUserId, status: 'accepted', created_at: now() });
      commit();
      return { ok: true, accepted: true };
    },
    async addFriendDirect(friendUserId) {
      const me = this.currentUserId();
      if (!friendUserId || me === friendUserId || this.isFriend(friendUserId)) return { ok: false };
      const a = { id: uid(), user_id: me, friend_user_id: friendUserId, status: 'accepted', created_at: now() };
      const b = { id: uid(), user_id: friendUserId, friend_user_id: me, status: 'accepted', created_at: now() };
      state.friends.push(a, b);
      commit();
      if (useSB) {
        const { error } = await sb.rpc('add_friend', { target_user_id: friendUserId });
        if (error) {
          state.friends = state.friends.filter(f => f.id !== a.id && f.id !== b.id);
          handleErr(error);
        }
      }
      return { ok: true, accepted: true };
    },
    getFriendRequests() {
      localOnlySeed();
      const me = this.currentUserId();
      return state.friend_requests.filter(r => r.to_user_id === me && r.status === 'pending').map(r => ({ ...r, from: this.userInfo(r.from_user_id) }));
    },
    async acceptFriendRequest(requestId) {
      const me = this.currentUserId();
      const r = state.friend_requests.find(x => x.id === requestId);
      if (!r) return false;
      r.status = 'accepted';
      const a = { id: uid(), user_id: me, friend_user_id: r.from_user_id, status: 'accepted', created_at: now() };
      const b = { id: uid(), user_id: r.from_user_id, friend_user_id: me, status: 'accepted', created_at: now() };
      state.friends.push(a, b);
      commit();
      if (useSB) {
        handleErr((await sb.from('friend_requests').update({ status: 'accepted' }).eq('id', requestId)).error);
        handleErr((await sb.from('friends').insert([a, b])).error);
      }
      return true;
    },
    async rejectFriendRequest(requestId) {
      const r = state.friend_requests.find(x => x.id === requestId);
      if (r) r.status = 'rejected';
      commit();
      if (useSB) handleErr((await sb.from('friend_requests').update({ status: 'rejected' }).eq('id', requestId)).error);
      return true;
    },
    async removeFriend(friendUserId) {
      const me = this.currentUserId();
      state.friends = state.friends.filter(f => !((f.user_id === me && f.friend_user_id === friendUserId) || (f.user_id === friendUserId && f.friend_user_id === me)));
      commit();
      if (useSB) handleErr((await sb.from('friends').delete().or(`and(user_id.eq.${me},friend_user_id.eq.${friendUserId}),and(user_id.eq.${friendUserId},friend_user_id.eq.${me})`)).error);
      return true;
    },

    async createPost({ type = 'manual', text = '', photo_url = '', related_id = null, visibility = 'public', group_id = null }) {
      const me = this.currentUserId();
      if (visibility === 'group' && !group_id) visibility = 'public';
      const post = {
        id: uid(), user_id: me, type, text, photo_url: '',
        related_id: related_id && /^[0-9a-f-]{36}$/i.test(related_id) ? related_id : null,
        date: todayStr(), likes_count: 0, comments_count: 0,
        visibility, group_id: visibility === 'group' ? group_id : null,
        created_at: now()
      };
      state.posts.unshift(post);
      commit();
      if (useSB) {
        handleErr((await sb.from('posts').insert(post)).error);
        if (photo_url) {
          post.photo_url = await this.uploadPostPhoto(photo_url, post.id);
          handleErr((await sb.from('posts').update({ photo_url: post.photo_url }).eq('id', post.id)).error);
        }
      } else post.photo_url = photo_url;
      if (post.visibility === 'group' && post.group_id) await this.touchGroupActivity(post.group_id);
      return post;
    },
    getFeed(filter = 'public') {
      localOnlySeed();
      if (useSB) kick(() => fetchFeed(false));
      let list = [...state.posts].filter(p => !p.hidden);
      if (filter === 'friends') {
        const ids = friendIds();
        list = list.filter(p => p.visibility === 'friends' || ids.includes(p.user_id));
      } else if (filter === 'group') {
        const gids = myGroupIds();
        list = list.filter(p => p.visibility === 'group' && p.group_id && gids.includes(p.group_id));
      } else {
        list = list.filter(p => !p.visibility || p.visibility === 'public');
      }
      return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    },
    getGroupFeed(groupId) {
      localOnlySeed();
      if (useSB) kick(() => fetchFeed(false));
      return state.posts.filter(p => !p.hidden && p.visibility === 'group' && p.group_id === groupId)
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    },
    getUserPosts(userId) {
      localOnlySeed();
      if (useSB) kick(() => fetchFeed(false));
      return state.posts.filter(p => p.user_id === userId).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    },
    getPost(postId) { return state.posts.find(p => p.id === postId) || null; },
    hasLiked(postId) {
      const me = this.currentUserId();
      return state.post_likes.some(l => l.post_id === postId && l.user_id === me);
    },
    async likePost(postId) {
      const me = this.currentUserId();
      if (this.hasLiked(postId)) return false;
      const row = { id: uid(), post_id: postId, user_id: me, created_at: now() };
      state.post_likes.push(row);
      const p = state.posts.find(x => x.id === postId); if (p) p.likes_count = (p.likes_count || 0) + 1;
      commit();
      if (useSB) {
        handleErr((await sb.from('post_likes').insert(row)).error);
      }
      return true;
    },
    async unlikePost(postId) {
      const me = this.currentUserId();
      state.post_likes = state.post_likes.filter(l => !(l.post_id === postId && l.user_id === me));
      const p = state.posts.find(x => x.id === postId); if (p) p.likes_count = Math.max(0, (p.likes_count || 1) - 1);
      commit();
      if (useSB) {
        handleErr((await sb.from('post_likes').delete().eq('post_id', postId).eq('user_id', me)).error);
      }
      return true;
    },
    getComments(postId) {
      return state.post_comments.filter(c => c.post_id === postId).sort((a, b) => (a.created_at || '').localeCompare(b.created_at || '')).map(c => ({ ...c, author: this.userInfo(c.user_id) }));
    },
    async addComment(postId, text) {
      const me = this.currentUserId();
      const c = { id: uid(), post_id: postId, user_id: me, text, created_at: now() };
      state.post_comments.push(c);
      const p = state.posts.find(x => x.id === postId); if (p) p.comments_count = (p.comments_count || 0) + 1;
      commit();
      if (useSB) {
        handleErr((await sb.from('post_comments').insert(c)).error);
      }
      return c;
    },

    async createGroup({ name, description = '', photo_url = '', privacy = 'open', join_password = '' }) {
      const me = this.currentUserId();
      privacy = privacy === 'closed' ? 'closed' : 'open';
      const g = { id: uid(), name, description, owner_user_id: me, photo_url: '', privacy, handle: makeHandle(name), group_streak_days: 0, best_group_streak: 0, last_group_activity_date: null, created_at: now() };
      const member = { id: uid(), group_id: g.id, user_id: me, role: 'owner', joined_at: now() };
      state.groups.unshift(g);
      state.group_members.push(member);
      if (!useSB) MOCK_USERS.slice(0, 3).forEach(u => state.group_members.push({ id: uid(), group_id: g.id, user_id: u.user_id, role: 'member', joined_at: now() }));
      commit();
      if (useSB) {
        let inserted = null;
        for (let i = 0; i < 10; i++) {
          g.handle = makeHandle(name);
          const dbRow = { ...g, join_password: privacy === 'closed' ? join_password : null };
          const { data, error } = await sb.from('groups')
            .insert(dbRow)
            .select('id,name,description,owner_user_id,photo_url,privacy,handle,group_streak_days,best_group_streak,last_group_activity_date,created_at')
            .single();
          if (!error) { inserted = data; break; }
          if (!isUniqueError(error)) handleErr(error);
        }
        if (!inserted) throw new Error('Não foi possível gerar o # do grupo.');
        Object.assign(g, inserted);
        handleErr((await sb.from('group_members').insert(member)).error);
        if (photo_url) {
          g.photo_url = await this.uploadGroupPhoto(photo_url, g.id);
          handleErr((await sb.from('groups').update({ photo_url: g.photo_url }).eq('id', g.id)).error);
        }
      } else g.photo_url = photo_url;
      return g;
    },
    getGroups() {
      localOnlySeed();
      if (useSB) kick(() => fetchGroups(false));
      return state.groups.map(g => ({ ...g, members: this.getGroupMembers(g.id).length, joined: this.inGroup(g.id) }));
    },
    getMyGroups() {
      const gids = myGroupIds();
      return this.getGroups().filter(g => gids.includes(g.id));
    },
    getGroup(groupId) {
      const g = state.groups.find(x => x.id === groupId);
      if (!g) return null;
      return { ...g, owner: this.userInfo(g.owner_user_id), members: this.getGroupMembers(groupId), joined: this.inGroup(groupId) };
    },
    getGroupMembers(groupId) {
      return state.group_members.filter(m => m.group_id === groupId).map(m => ({ ...this.userInfo(m.user_id), role: m.role }));
    },
    inGroup(groupId) {
      const me = this.currentUserId();
      return state.group_members.some(m => m.group_id === groupId && m.user_id === me);
    },
    async joinGroup(groupId, password = '') {
      const me = this.currentUserId();
      if (this.inGroup(groupId)) return false;
      const row = { id: uid(), group_id: groupId, user_id: me, role: 'member', joined_at: now() };
      state.group_members.push(row);
      commit();
      if (useSB) {
        const { data, error } = await sb.rpc('join_group', { target_group_id: groupId, join_code: password || null });
        if (error) {
          state.group_members = state.group_members.filter(m => m.id !== row.id);
          handleErr(error);
        }
        if (data) cacheOne('group_members', data);
      }
      return true;
    },
    async loadGroup(groupId) {
      if (!useSB) return this.getGroup(groupId);
      const { data, error } = await sb.from('groups_public').select('*').eq('id', groupId).maybeSingle();
      handleErr(error);
      if (data) cacheOne('groups', data);
      await fetchGroups(true);
      return this.getGroup(groupId);
    },
    async touchGroupActivity(groupId) {
      const g = state.groups.find(x => x.id === groupId);
      const today = todayStr();
      if (g) {
        if (g.last_group_activity_date !== today) {
          const yesterday = todayStr(new Date(Date.now() - 86400000));
          const next = g.last_group_activity_date === yesterday ? (g.group_streak_days || 0) + 1 : 1;
          g.group_streak_days = next;
          g.best_group_streak = Math.max(g.best_group_streak || 0, next);
          g.last_group_activity_date = today;
        }
        commit();
      }
      if (useSB) {
        const { data, error } = await sb.rpc('touch_group_activity', { target_group_id: groupId });
        handleErr(error);
        if (data) cacheOne('groups', data);
      }
      return this.getGroup(groupId);
    },
    async leaveGroup(groupId) {
      const me = this.currentUserId();
      state.group_members = state.group_members.filter(m => !(m.group_id === groupId && m.user_id === me));
      commit();
      if (useSB) handleErr((await sb.from('group_members').delete().eq('group_id', groupId).eq('user_id', me)).error);
      return true;
    },
    async createGroupChallenge({ group_id, title, description = '', type, target, xp_reward = 200, coins_reward = 50, days = 7 }) {
      const start = new Date(), end = new Date(); end.setDate(end.getDate() + days);
      const c = { id: uid(), group_id, title, description, type, target, start_date: todayStr(start), end_date: todayStr(end), xp_reward, coins_reward, created_at: now() };
      state.group_challenges.unshift(c);
      commit();
      if (useSB) handleErr((await sb.from('group_challenges').insert(c)).error);
      return c;
    },
    getGroupChallenges(groupId) {
      return state.group_challenges.filter(c => c.group_id === groupId).map(c => {
        const progress = this.challengeProgressValue(c);
        return { ...c, progress: Math.min(progress, c.target), completed: progress >= c.target };
      });
    },
    challengeProgressValue(c) {
      const inRange = (d) => d >= c.start_date && d <= c.end_date;
      const checkins = this.allCheckins().filter(x => inRange(x.date));
      switch (c.type) {
        case 'workouts': return checkins.filter(x => x.went_to_gym).length;
        case 'streak': { const p = this.getProfile(); return p ? p.streak_days : 0; }
        case 'meals': return state.meals.filter(m => m.user_id === this.currentUserId() && inRange(m.date)).length;
        case 'weight_checkins': return checkins.filter(x => x.body_weight != null).length;
        case 'progress_photos': return this.getPhotos().filter(p => inRange(p.date)).length;
        default: return 0;
      }
    },
    async updateChallengeProgress(challengeId) {
      const c = state.group_challenges.find(x => x.id === challengeId);
      if (!c) return null;
      const me = this.currentUserId();
      const val = this.challengeProgressValue(c);
      let cp = state.challenge_progress.find(x => x.challenge_id === challengeId && x.user_id === me);
      if (!cp) { cp = { id: uid(), challenge_id: challengeId, user_id: me, progress: 0, completed: false, completed_at: null }; state.challenge_progress.push(cp); }
      cp.progress = val;
      const justDone = !cp.completed && val >= c.target;
      if (justDone) { cp.completed = true; cp.completed_at = now(); }
      commit();
      if (useSB) handleErr((await sb.from('challenge_progress').upsert(cp, { onConflict: 'challenge_id,user_id' })).error);
      return { progress: val, justDone, challenge: c };
    },

    async uploadAvatar(file) { return upload('avatars', `${this.currentUserId()}/avatar.jpg`, file); },
    async uploadMealPhoto(file, mealId) { return upload('meal-photos', `${this.currentUserId()}/${mealId}.jpg`, file); },
    async uploadWorkoutPhoto(file, workoutId) { return upload('workout-photos', `${this.currentUserId()}/${workoutId}.jpg`, file); },
    async uploadProgressPhoto(file, photoId) { return uploadPrivateFile('progress-photos', `${this.currentUserId()}/${photoId}`, file); },
    async uploadPostPhoto(file, postId) { return upload('post-photos', `${this.currentUserId()}/${postId}.jpg`, file); },
    async uploadGroupPhoto(file, groupId) { return upload('group-photos', `${groupId}/cover.jpg`, file); },
    async uploadNutritionPlan(file, planId) { return uploadPrivateFile('nutrition-plans', `${this.currentUserId()}/${planId}`, file); },
    async uploadWorkoutPlanFile(file, planId) { return uploadPrivateFile('workout-plans', `${this.currentUserId()}/${planId}`, file); },

    getWorkoutState() {
      if (!useSB) return null;
      const me = this.currentUserId();
      if (!me) return null;
      const out = { plans: [], days: [], exercises: [], sessions: [], sessionEx: [], sets: [], progress: [], activeSessionId: null };
      Object.keys(WORKOUT_STATE_MAP).forEach(key => {
        const table = WORKOUT_STATE_MAP[key];
        out[key] = state[table].filter(r => r.user_id === me).map(clone);
      });
      const today = todayStr();
      const active = out.sessions
        .filter(s => !s.completed && s.date === today)
        .sort((a, b) => (b.started_at || b.created_at || '').localeCompare(a.started_at || a.created_at || ''))[0];
      out.activeSessionId = active ? active.id : null;
      return out;
    },
    async saveWorkoutPlan(plan) {
      const me = this.currentUserId();
      const row = withUser(plan);
      if (row.active !== false) {
        state.workout_plans.forEach(p => { if (p.user_id === me && p.id !== row.id) p.active = false; });
        if (useSB) handleErr((await sb.from('workout_plans').update({ active: false, updated_at: now() }).eq('user_id', me).neq('id', row.id)).error);
      }
      row.updated_at = row.updated_at || now();
      return upsertWorkout('workout_plans', row);
    },
    async setActiveWorkoutPlan({ id }) {
      const me = this.currentUserId();
      state.workout_plans.forEach(p => { if (p.user_id === me) p.active = (p.id === id); });
      commit();
      if (useSB) {
        handleErr((await sb.from('workout_plans').update({ active: false, updated_at: now() }).eq('user_id', me)).error);
        const { data, error } = await sb.from('workout_plans').update({ active: true, updated_at: now() }).eq('id', id).select().single();
        handleErr(error);
        cacheOne('workout_plans', data);
      }
      return true;
    },
    async deleteWorkoutPlan({ id }) {
      const plan = state.workout_plans.find(p => p.id === id);
      const dayIds = state.workout_plan_days.filter(d => d.workout_plan_id === id).map(d => d.id);
      const exIds = state.workout_exercises.filter(e => dayIds.includes(e.workout_plan_day_id)).map(e => e.id);
      state.workout_exercises = state.workout_exercises.filter(e => !exIds.includes(e.id));
      state.workout_plan_days = state.workout_plan_days.filter(d => d.workout_plan_id !== id);
      state.workout_plans = state.workout_plans.filter(p => p.id !== id);
      commit();
      if (useSB) {
        if (plan && plan.raw_file_url) await removeStoragePath('workout-plans', plan.raw_file_url);
        handleErr((await sb.from('workout_plans').delete().eq('id', id)).error);
      }
      return true;
    },
    saveWorkoutDay(day) { return upsertWorkout('workout_plan_days', day); },
    async deleteWorkoutDay({ id }) {
      const exIds = state.workout_exercises.filter(e => e.workout_plan_day_id === id).map(e => e.id);
      state.workout_exercises = state.workout_exercises.filter(e => !exIds.includes(e.id));
      state.workout_plan_days = state.workout_plan_days.filter(d => d.id !== id);
      commit();
      if (useSB) handleErr((await sb.from('workout_plan_days').delete().eq('id', id)).error);
      return true;
    },
    saveWorkoutExercise(ex) { return upsertWorkout('workout_exercises', ex); },
    async deleteWorkoutExercise({ id }) {
      removeOne('workout_exercises', id);
      commit();
      if (useSB) handleErr((await sb.from('workout_exercises').delete().eq('id', id)).error);
      return true;
    },
    saveWorkoutSession(session) { return upsertWorkout('workout_sessions', session); },
    async deleteWorkoutSession({ id }) {
      const sxIds = state.workout_session_exercises.filter(x => x.workout_session_id === id).map(x => x.id);
      state.workout_sets = state.workout_sets.filter(s => !sxIds.includes(s.workout_session_exercise_id));
      state.workout_session_exercises = state.workout_session_exercises.filter(x => x.workout_session_id !== id);
      state.workout_sessions = state.workout_sessions.filter(s => s.id !== id);
      commit();
      if (useSB) handleErr((await sb.from('workout_sessions').delete().eq('id', id)).error);
      return true;
    },
    saveWorkoutSessionExercise(sx) { return upsertWorkout('workout_session_exercises', sx); },
    saveWorkoutSet(set) { return upsertWorkout('workout_sets', set); },
    async saveExerciseProgress(row) {
      const clean = withUser(row);
      state.exercise_progress = state.exercise_progress.filter(p => !(p.user_id === clean.user_id && p.exercise_name === clean.exercise_name && p.date === clean.date));
      state.exercise_progress.push(pickRow(clean, WORKOUT_COLUMNS.exercise_progress));
      commit();
      if (useSB) {
        await sb.from('exercise_progress').delete().eq('user_id', clean.user_id).eq('exercise_name', clean.exercise_name).eq('date', clean.date);
        const { data, error } = await sb.from('exercise_progress').insert(pickRow(clean, WORKOUT_COLUMNS.exercise_progress)).select().single();
        handleErr(error);
        cacheOne('exercise_progress', data);
        return data;
      }
      return clean;
    },
    async reportMissingExercise({ exercise_name, exercise_key, muscle_group }) {
      if (!useSB || !exercise_name) return null;
      const key = exercise_key || (window.EXLIB && EXLIB.normalizeExerciseName ? EXLIB.normalizeExerciseName(exercise_name).replace(/\s+/g, '_') : String(exercise_name).toLowerCase().replace(/[^a-z0-9]+/g, '_'));
      const { error } = await sb.rpc('report_missing_exercise', { p_exercise_name: exercise_name, p_exercise_key: key, p_muscle_group: muscle_group || 'Outros' });
      if (error) console.warn('report_missing_exercise:', error.message);
      return !error;
    },

    getNotificationSettings() {
      const local = (() => { try { return JSON.parse(localStorage.getItem('strivon:notif:v1') || '{}'); } catch (e) { return {}; } })();
      const remote = state.notification_settings[0] || {};
      return Object.assign({}, DEFAULT_NOTIF, local, remote);
    },
    async saveNotificationSettings(settings) {
      const merged = Object.assign({}, this.getNotificationSettings(), settings || {});
      localStorage.setItem('strivon:notif:v1', JSON.stringify(merged));
      state.notification_settings = [merged];
      commit();
      if (useSB && this.currentUserId()) {
        const { data, error } = await sb.from('notification_settings')
          .upsert(notifToDb(merged, this.currentUserId()), { onConflict: 'user_id' })
          .select().single();
        handleErr(error);
        state.notification_settings = [notifFromDb(data)];
      }
      return this.getNotificationSettings();
    },
    async logAI(type, inputSummary, output) {
      const row = {
        id: uid(),
        user_id: this.currentUserId(),
        type: type || 'ai',
        input_summary: String(inputSummary || '').slice(0, 500),
        output: output || {},
        created_at: now()
      };
      if (!row.user_id) return null;
      commit();
      if (useSB) {
        const { data, error } = await sb.from('ai_logs').insert(row).select().single();
        handleErr(error);
        return data;
      }
      const arr = JSON.parse(localStorage.getItem('strivon:ai_logs') || '[]');
      arr.unshift(row);
      localStorage.setItem('strivon:ai_logs', JSON.stringify(arr.slice(0, 100)));
      return row;
    },
    getInventoryRows() {
      const me = this.currentUserId();
      return state.user_inventory.filter(i => i.user_id === me).map(clone);
    },
    getEconomyState() {
      const me = this.currentUserId();
      const today = todayStr();
      const txFields = (t, kind) => ({
        id: t.id, kind, type: kind === 'xp' ? (t.amount < 0 ? 'remove' : 'earn') : t.type,
        amount: t.amount, reason: t.reason, metadata: t.metadata, created_at: t.created_at,
        action_type: t.action_type || (t.metadata && (t.metadata.action_type || t.metadata.actionType)) || null,
        action_id: t.action_id || (t.metadata && t.metadata.action_id) || null,
        reversible: !!t.reversible, reversed: !!t.reversed,
        reversed_at: t.reversed_at || null, reversal_reason: t.reversal_reason || null
      });
      const txns = state.xp_transactions.filter(t => t.user_id === me).map(t => txFields(t, 'xp'))
        .concat(state.user_wallet_transactions.filter(t => t.user_id === me).map(t => txFields(t, 'coins')))
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      const daily = state.daily_rewards.find(r => r.user_id === me && r.date === today);
      const coinsToday = state.user_wallet_transactions
        .filter(t => t.user_id === me && (t.created_at || '').slice(0, 10) === today && (t.amount || 0) > 0 && !['bonus', 'chest'].includes(t.type))
        .reduce((n, t) => n + (+t.amount || 0), 0);
      return {
        txns,
        inventory: this.getInventoryRows(),
        daily: { date: today, claimed: !!daily },
        coinsDay: { date: today, total: coinsToday }
      };
    },
    async logEconomy({ kind, type, amount, reason, metadata, action_type, action_id, reversible, reversed, reversed_at, reversal_reason }) {
      const me = this.currentUserId();
      if (!me) return null;
      amount = Math.round(+amount || 0);
      const table = kind === 'xp' ? 'xp_transactions' : 'user_wallet_transactions';
      const meta = metadata || null;
      action_type = action_type || (meta && (meta.action_type || meta.actionType)) || null;
      action_id = action_id || (meta && meta.action_id) || null;
      if (action_id) {
        const existing = state[table].find(t => t.user_id === me && t.action_type === action_type && t.action_id === action_id && !t.reversed);
        if (existing) return existing;
      }
      const row = kind === 'xp'
        ? { id: uid(), user_id: me, amount, reason: reason || '', metadata: meta, action_type, action_id, reversible: !!reversible, reversed: !!reversed, reversed_at: reversed_at || null, reversal_reason: reversal_reason || null, created_at: now() }
        : { id: uid(), user_id: me, type: type || 'earn', amount, reason: reason || '', metadata: meta, action_type, action_id, reversible: !!reversible, reversed: !!reversed, reversed_at: reversed_at || null, reversal_reason: reversal_reason || null, created_at: now() };
      state[table].unshift(row);
      commit();
      if (useSB) {
        const q = sb.from(table).insert(row);
        const { data, error } = table === 'xp_transactions' && action_id
          ? await q.select().single()
          : await q.select().single();
        if (error && isUniqueError(error)) return state[table].find(t => t.user_id === me && t.action_type === action_type && t.action_id === action_id && !t.reversed) || null;
        handleErr(error);
        cacheOne(table, data);
        return data;
      }
      return row;
    },
    async reverseEconomy({ id, action_type, action_id, reason }) {
      const me = this.currentUserId();
      if (!me) return false;
      let table = 'xp_transactions';
      let tx = state.xp_transactions.find(t => t.user_id === me && !t.reversed && (id ? t.id === id : (t.action_type === action_type && t.action_id === action_id)));
      if (!tx) {
        table = 'user_wallet_transactions';
        tx = state.user_wallet_transactions.find(t => t.user_id === me && !t.reversed && (id ? t.id === id : (t.action_type === action_type && t.action_id === action_id)));
      }
      if (!tx) return false;
      tx.reversed = true;
      tx.reversed_at = now();
      tx.reversal_reason = reason || 'Ação revertida';
      const neg = {
        id: uid(), user_id: me, ...(table === 'user_wallet_transactions' ? { type: 'refund' } : {}), amount: -Math.max(0, +tx.amount || 0),
        reason: reason || tx.reversal_reason, metadata: { reversal_of: tx.id, action_type: tx.action_type, action_id: tx.action_id },
        action_type: tx.action_type, action_id: tx.action_id ? `${tx.action_id}:reversal:${tx.id}` : null,
        reversible: false, reversed: false, reversed_at: null, reversal_reason: null, created_at: now()
      };
      state[table].unshift(neg);
      commit();
      if (useSB) {
        handleErr((await sb.from(table).update({ reversed: true, reversed_at: tx.reversed_at, reversal_reason: tx.reversal_reason }).eq('id', tx.id)).error);
        handleErr((await sb.from(table).insert(neg)).error);
      }
      return true;
    },
    async addInventoryItem({ item_type, item_key, metadata }) {
      const me = this.currentUserId();
      if (!me || !item_type || !item_key) return null;
      let row = state.user_inventory.find(i => i.user_id === me && i.item_type === item_type && i.item_key === item_key);
      const stackable = ['streak_freeze', 'streak_restore', 'booster'].includes(item_type);
      if (row && stackable) row.quantity = (row.quantity || 1) + 1;
      else if (!row) {
        row = { id: uid(), user_id: me, item_type, item_key, quantity: 1, active: false, metadata: metadata || null, created_at: now() };
        state.user_inventory.push(row);
      } else {
        return row;
      }
      commit();
      if (useSB) {
        if (stackable) {
          const { data: existing, error: readError } = await sb.from('user_inventory').select('*').eq('user_id', me).eq('item_type', item_type).eq('item_key', item_key).maybeSingle();
          handleErr(readError);
          if (existing) {
            const { data, error } = await sb.from('user_inventory').update({ quantity: (existing.quantity || 1) + 1, metadata: metadata || existing.metadata }).eq('id', existing.id).select().single();
            handleErr(error);
            cacheOne('user_inventory', data);
            return data;
          }
        }
        const { data, error } = await sb.from('user_inventory').insert(row).select().single();
        handleErr(error);
        cacheOne('user_inventory', data);
        return data;
      }
      return row;
    },
    async setInventoryActive(id, active = true, item = null) {
      const me = this.currentUserId();
      const row = state.user_inventory.find(i => i.id === id && i.user_id === me)
        || (item && state.user_inventory.find(i => i.user_id === me && i.item_type === item.item_type && i.item_key === item.item_key));
      if (!row) return null;
      if (active && ['profile_frame', 'badge', 'title', 'theme'].includes(row.item_type)) {
        state.user_inventory.forEach(i => { if (i.user_id === me && i.item_type === row.item_type) i.active = false; });
      }
      row.active = !!active;
      commit();
      if (useSB) {
        if (active && ['profile_frame', 'badge', 'title', 'theme'].includes(row.item_type)) {
          await sb.from('user_inventory').update({ active: false }).eq('user_id', me).eq('item_type', row.item_type);
        }
        const { data, error } = await sb.from('user_inventory').update({ active: row.active }).eq('id', id).select().single();
        handleErr(error);
        cacheOne('user_inventory', data);
        return data;
      }
      return row;
    },
    async consumeInventoryItem(id, item = null) {
      const me = this.currentUserId();
      const row = state.user_inventory.find(i => i.id === id && i.user_id === me)
        || (item && state.user_inventory.find(i => i.user_id === me && i.item_type === item.item_type && i.item_key === item.item_key));
      if (!row) return false;
      row.quantity = Math.max(0, (row.quantity || 1) - 1);
      if (row.quantity === 0) removeOne('user_inventory', id);
      commit();
      if (useSB) {
        const { error } = row.quantity === 0
          ? await sb.from('user_inventory').delete().eq('id', id)
          : await sb.from('user_inventory').update({ quantity: row.quantity }).eq('id', id);
        handleErr(error);
      }
      return true;
    },
    async claimDailyRewardRemote(date, reward) {
      const me = this.currentUserId();
      if (!me) return { ok: false, error: 'Entre para abrir o presente.' };
      const row = {
        id: uid(), user_id: me, date: date || todayStr(), claimed: true,
        xp_reward: reward && reward.xp || 0,
        coins_reward: reward && reward.coins || 0,
        chest_reward: reward && reward.chest || null,
        created_at: now()
      };
      if (state.daily_rewards.some(r => r.user_id === me && r.date === row.date)) return { ok: false, error: 'Você já abriu o presente de hoje.' };
      state.daily_rewards.push(row);
      commit();
      if (useSB) {
        const { data, error } = await sb.from('daily_rewards').insert(row).select().single();
        if (error) {
          state.daily_rewards = state.daily_rewards.filter(r => r.id !== row.id);
          if (isUniqueError(error)) return { ok: false, error: 'Você já abriu o presente de hoje.' };
          handleErr(error);
        }
        cacheOne('daily_rewards', data);
      }
      return { ok: true };
    },
    async restoreStreak(type) {
      const p = this.getProfile();
      if (!p) throw new Error('Entre para recuperar a ofensiva.');
      const hours = type === 'premium' ? 72 : 24;
      const previous = Math.max(p.best_streak || 0, p.streak_days || 0);
      if (!previous) throw new Error('Não há ofensiva anterior para recuperar.');
      const last = p.updated_at || p.created_at || now();
      const ageHours = (Date.now() - new Date(last).getTime()) / 3600000;
      if (ageHours > hours) throw new Error('A janela de recuperação expirou.');
      const next = Math.max(p.streak_days || 0, previous);
      await this.updateProfile({ streak_days: next, best_streak: Math.max(p.best_streak || 0, next) });
      const row = { id: uid(), user_id: p.user_id, protection_type: 'restore', quantity: 0, updated_at: now() };
      state.streak_protection = state.streak_protection.filter(r => !(r.user_id === p.user_id && r.protection_type === 'restore'));
      state.streak_protection.push(row);
      commit();
      if (useSB) handleErr((await sb.from('streak_protection').upsert(row, { onConflict: 'user_id,protection_type' })).error);
      return { ok: true, streak_days: next };
    },
    async createReport({ target_type, target_id, reason }) {
      const row = { id: uid(), reporter_user_id: this.currentUserId(), target_type, target_id, reason, status: 'pending', created_at: now() };
      state.reports.unshift(row);
      commit();
      if (useSB) handleErr((await sb.from('reports').insert(row)).error);
      else {
        const arr = JSON.parse(localStorage.getItem('strivon:reports') || '[]');
        arr.push(row);
        localStorage.setItem('strivon:reports', JSON.stringify(arr));
      }
      return row;
    },
    async hidePost(postId) {
      const p = state.posts.find(x => x.id === postId);
      const hidden = !(p && p.hidden);
      if (p) p.hidden = hidden;
      commit();
      if (useSB) handleErr((await sb.from('posts').update({ hidden }).eq('id', postId)).error);
      return hidden;
    },
    async adminCounts() {
      if (!useSB) {
        const st = state;
        const reports = JSON.parse(localStorage.getItem('strivon:reports') || '[]');
        return { users: st.users_profile.length, posts: st.posts.length, workouts: st.workouts.length, meals: st.meals.length, groups: st.groups.length, reports: reports.length };
      }
      const count = async (table) => {
        const { count, error } = await sb.from(table).select('*', { count: 'exact', head: true });
        handleErr(error);
        return count || 0;
      };
      const [users, posts, workouts, meals, groups, reports] = await Promise.all(['users_profile', 'posts', 'workouts', 'meals', 'groups', 'reports'].map(count));
      return { users, posts, workouts, meals, groups, reports };
    },
    async adminReports() {
      if (!useSB) return JSON.parse(localStorage.getItem('strivon:reports') || '[]').slice(-20).reverse();
      const { data, error } = await sb.from('reports').select('*').order('created_at', { ascending: false }).limit(20);
      handleErr(error);
      state.reports = data || [];
      return state.reports;
    },

    ensureSocial() {
      if (useSB || state._socialSeeded) return;
      const ts = (h) => new Date(Date.now() - h * 3600000).toISOString();
      const d = (h) => todayStr(new Date(Date.now() - h * 3600000));
      const seedPosts = [
        { user_id: 'u_joao', type: 'workout', text: 'Treino de perna concluído, sem desculpas 🦵🔥', photo_url: '', likes_count: 14, comments_count: 2, created_at: ts(2), date: d(2) },
        { user_id: 'u_marina', type: 'progress', text: 'Mais uma semana de evolução 📸 bora!', photo_url: '', likes_count: 31, comments_count: 5, created_at: ts(6), date: d(6) },
        { user_id: 'u_rafael', type: 'streak', text: '120 dias de ofensiva 🔥 Quem mantém?', photo_url: '', likes_count: 58, comments_count: 9, created_at: ts(20), date: d(20) }
      ].map(p => ({ id: uid(), related_id: null, ...p }));
      state.posts.push(...seedPosts);
      state.post_comments.push({ id: uid(), post_id: seedPosts[0].id, user_id: 'u_marina', text: 'Monstro! 💪', created_at: ts(1.5) });
      state.friend_requests.push({ id: uid(), from_user_id: 'u_joao', to_user_id: this.currentUserId(), status: 'pending', created_at: ts(3) });
      const g = { id: uid(), name: 'Foco Total 💪', description: 'Comunidade que treina junto e não falha.', owner_user_id: 'u_joao', photo_url: '', created_at: ts(200) };
      state.groups.push(g);
      ['u_joao', 'u_marina', 'u_rafael', 'u_lucas'].forEach((u, i) => state.group_members.push({ id: uid(), group_id: g.id, user_id: u, role: i === 0 ? 'owner' : 'member', joined_at: ts(180) }));
      state.group_challenges.push({ id: uid(), group_id: g.id, title: 'Treine 4x esta semana', description: 'Bata 4 treinos em 7 dias', type: 'workouts', target: 4, start_date: d(120), end_date: todayStr(new Date(Date.now() + 48 * 3600000)), xp_reward: 300, coins_reward: 60, created_at: ts(120) });
      state._socialSeeded = true;
      commit();
    },
    _state: () => state,
    _reset() { state = blank(); commit(); localStorage.removeItem(SESSION); }
  };

  window.DB = DB;
})();

