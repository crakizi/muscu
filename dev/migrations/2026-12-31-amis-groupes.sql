-- ============================================================================
-- AMIS, lot E du rangement (lot 4 du cahier « Profil et communauté ») : les groupes (31/12/2026).
-- PAS INSTALLÉ : à installer seulement avec l'accord de Vuthy, après 2026-12-30-amis-communaute.sql. Relançable.
-- La même chose est à la fin de ../schema.sql. Testé sur un Postgres jetable : ../testamis_sql.mjs (partie « lot E »)
-- et ../testcommunaute.py (l'app contre le faux serveur).
--   · Un groupe : un nom, une couleur, des amis invités (ils disent oui ou non). Un code de 6 lettres (et le lien qui le porte)
--     marche 7 jours ; un responsable peut le changer. Avant d'entrer, on voit le nom, qui invite et combien ils sont.
--   · Responsable (« admin ») : invite, retire, nomme un autre responsable, change le nom et la couleur, arrête un défi, supprime.
--     Quitter : on garde ses séances ; le dernier responsable choisit qui prend la suite ; le dernier membre emporte le groupe.
--   · Ce que le groupe voit de moi : mes séances par jour (fr_days, un nombre), si je viens au rendez-vous, mes phrases.
--     Jamais le poids, les calories, les photos.
--   · Se retrouver : jour, heure, séance, lieu écrit à la main (jamais de position), chaque semaine si on veut ;
--     réponses Je viens / Peut-être / Non. Un seul rendez-vous à venir par groupe.
--   · Défis du groupe : ensemble (N séances à plusieurs), chacun 3 fois par semaine, noter ses repas 5 jours, le plus de séances.
--     Chacun dit s'il est partant ; celui qui ne répond pas n'est pas compté. Une séance par jour au plus (fr_days).
--   · Phrases toutes prêtes (pas de texte libre) : un numéro de 1 à 6, chacun la lit dans sa langue.
--   · Notifications : couper un groupe jusqu'à une date (ou toujours), sans que le groupe le sache.
-- Aucun droit direct sur les tables : tout passe par les fonctions (fr_priv, security definer, search_path vide).
-- ============================================================================

create table if not exists public.fr_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  color smallint not null default 0 check (color between 0 and 7),
  created_by uuid references auth.users on delete set null,
  code text unique,
  code_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.fr_gmembers (
  group_id uuid not null references public.fr_groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('admin', 'member', 'invited')),
  invited_by uuid references auth.users on delete set null,
  mute_until timestamptz,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists fr_gmembers_user_idx on public.fr_gmembers (user_id);
create table if not exists public.fr_gmeets (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.fr_groups on delete cascade,
  day date not null,
  at time not null,
  session text check (session is null or char_length(session) <= 60),
  place text check (place is null or char_length(place) <= 60),
  weekly boolean not null default false,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists fr_gmeets_group_idx on public.fr_gmeets (group_id, day);
create table if not exists public.fr_grsvp (
  meet_id uuid not null references public.fr_gmeets on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  answer text not null check (answer in ('yes', 'maybe', 'no')),
  day date not null default current_date, -- le jour du rendez-vous auquel on répond (chaque semaine : une réponse par semaine)
  primary key (meet_id, user_id)
);
alter table public.fr_grsvp add column if not exists day date not null default current_date;
create table if not exists public.fr_gsays (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.fr_groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  k smallint not null check (k between 1 and 6),
  created_at timestamptz not null default now()
);
create index if not exists fr_gsays_group_idx on public.fr_gsays (group_id, created_at desc);
create table if not exists public.fr_gdefis (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.fr_groups on delete cascade,
  kind text not null check (kind in ('ensemble', 'chacun3', 'repas5', 'plus')),
  target smallint not null check (target between 1 and 200),
  days smallint not null check (days between 7 and 31),
  starts date not null,
  status text not null default 'active' check (status in ('active', 'stopped')),
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists fr_gdefis_group_idx on public.fr_gdefis (group_id, created_at desc);
create table if not exists public.fr_gdefi_in (
  defi_id uuid not null references public.fr_gdefis on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  ok boolean not null,
  primary key (defi_id, user_id)
);
do $$ declare t text; begin
  foreach t in array array['fr_groups', 'fr_gmembers', 'fr_gmeets', 'fr_grsvp', 'fr_gsays', 'fr_gdefis', 'fr_gdefi_in'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
-- aucune règle d'accès (RLS sans politique = rien de lisible ni d'écrivable directement) : tout passe par les fonctions

-- notifications de groupe (kind + group_id) ; coupées par le réglage « n_group » ou par groupe (mute_until)
alter table public.fr_notifs add column if not exists group_id uuid references public.fr_groups on delete cascade;
-- une seule liste des sortes, la même dans chaque fichier (relancer un fichier plus ancien ne refuse pas les sortes ajoutées après)
alter table public.fr_notifs drop constraint if exists fr_notifs_kind_check;
alter table public.fr_notifs add constraint fr_notifs_kind_check check (kind in ('request', 'accept', 'reaction', 'comment', 'reply', 'nudge', 'defi', 'defi_ok',
  'g_inv', 'g_meet', 'g_defi', 'g_say', 'meal', 'did', 'cooked'));

create or replace function fr_priv.gin(g uuid, u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fr_gmembers m where m.group_id = g and m.user_id = u and m.role in ('admin', 'member'));
$$;
create or replace function fr_priv.gadmin(g uuid, u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fr_gmembers m where m.group_id = g and m.user_id = u and m.role = 'admin');
$$;
-- rendez-vous de chaque semaine : la prochaine date à partir d'aujourd'hui
create or replace function fr_priv.gnext(d date, w boolean, td date) returns date
language sql immutable set search_path = '' as $$
  select case when d >= td or not w then d else d + (7 * ceil((td - d) / 7.0))::integer end;
$$;
-- prévenir les membres (sauf moi, ceux qui ont coupé ce groupe, ceux qui ont coupé les groupes, et en cas de blocage)
create or replace function fr_priv.gnotify(g uuid, k text, only_user uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  insert into public.fr_notifs (user_id, kind, actor, group_id)
  select m.user_id, k, me, g from public.fr_gmembers m
  where m.group_id = g and m.user_id <> me and (only_user is null or m.user_id = only_user)
    and (m.role in ('admin', 'member') or (k = 'g_inv' and m.role = 'invited'))
    and (m.mute_until is null or m.mute_until < now()) and not fr_priv.blocked(m.user_id, me)
    and coalesce((select p.prefs ->> 'n_group' from public.fr_profiles p where p.user_id = m.user_id), 'true') <> 'false';
end $$;

-- créer : un nom, une couleur, des amis à cocher (ils reçoivent une invitation) ; 10 par jour, 20 groupes au plus
create or replace function fr_priv.fr_group_new(p_name text, p_color integer, p_friends uuid[] default '{}') returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g uuid; f uuid;
begin
  if me is null or not exists (select 1 from public.fr_profiles where user_id = me) then raise exception 'crée d''abord ton profil Amis'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 40 or coalesce(p_color, 0) not between 0 and 7 then raise exception 'groupe refusé'; end if;
  if coalesce(array_length(p_friends, 1), 0) > 30 then raise exception 'groupe refusé'; end if;
  if (select count(*) from public.fr_gmembers where user_id = me and role in ('admin', 'member')) >= 20 then raise exception 'trop de groupes'; end if;
  perform fr_priv.compter('groupe', 10);
  insert into public.fr_groups (name, color, created_by) values (btrim(p_name), coalesce(p_color, 0), me) returning id into g;
  insert into public.fr_gmembers (group_id, user_id, role) values (g, me, 'admin');
  foreach f in array coalesce(p_friends, '{}') loop
    if fr_priv.friends(me, f) then insert into public.fr_gmembers (group_id, user_id, role, invited_by) values (g, f, 'invited', me) on conflict do nothing; end if;
  end loop;
  perform fr_priv.gnotify(g, 'g_inv');
  return g;
end $$;

-- inviter d'autres amis (responsable)
create or replace function fr_priv.fr_group_invite(p_group uuid, p_friends uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); f uuid;
begin
  if not fr_priv.gadmin(p_group, me) then raise exception 'introuvable'; end if;
  if coalesce(array_length(p_friends, 1), 0) > 30 or (select count(*) from public.fr_gmembers where group_id = p_group) + coalesce(array_length(p_friends, 1), 0) > 50 then raise exception 'groupe complet'; end if;
  foreach f in array coalesce(p_friends, '{}') loop
    if fr_priv.friends(me, f) and not exists (select 1 from public.fr_gmembers where group_id = p_group and user_id = f) then
      insert into public.fr_gmembers (group_id, user_id, role, invited_by) values (p_group, f, 'invited', me);
      perform fr_priv.gnotify(p_group, 'g_inv', f);
    end if;
  end loop;
end $$;

-- répondre à une invitation : oui (on entre) ou non (rien n'est dit)
create or replace function fr_priv.fr_group_answer(p_group uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.fr_gmembers where group_id = p_group and user_id = me and role = 'invited') then raise exception 'introuvable'; end if;
  if p_ok then
    if (select count(*) from public.fr_gmembers where user_id = me and role in ('admin', 'member')) >= 20 then raise exception 'trop de groupes'; end if;
    update public.fr_gmembers set role = 'member', joined_at = now() where group_id = p_group and user_id = me;
  else delete from public.fr_gmembers where group_id = p_group and user_id = me; end if;
end $$;

-- le code du groupe (6 lettres, 7 jours) : le même tant qu'il marche ; p_new = un nouveau (l'ancien ne marche plus)
create or replace function fr_priv.fr_group_code(p_group uuid, p_new boolean default false) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.fr_groups; c text;
begin
  if not fr_priv.gadmin(p_group, me) then raise exception 'introuvable'; end if;
  select * into g from public.fr_groups where id = p_group;
  if not coalesce(p_new, false) and g.code is not null and g.code_until > now() then return json_build_object('code', g.code, 'until', g.code_until); end if;
  perform fr_priv.compter('code_groupe', 10);
  for i in 1..5 loop
    c := fr_priv.code6();
    begin update public.fr_groups set code = c, code_until = now() + interval '7 days' where id = p_group;
      return json_build_object('code', c, 'until', now() + interval '7 days');
    exception when unique_violation then null; end;
  end loop;
  raise exception 'réessaie';
end $$;

-- avant d'entrer : le nom, qui invite, combien ils sont (code inconnu ou périmé : null) ; 30 essais par jour
create or replace function fr_priv.fr_group_peek(p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')); g public.fr_groups;
begin
  if me is null then raise exception 'connexion requise'; end if;
  perform fr_priv.compter('code', 30);
  select * into g from public.fr_groups where code = c and code_until > now();
  if g.id is null or exists (select 1 from public.fr_gmembers m where m.group_id = g.id and m.role = 'admin' and exists (select 1 from public.fr_blocks k where (k.blocker = m.user_id and k.blocked = me) or (k.blocker = me and k.blocked = m.user_id))) then return null; end if;
  return json_build_object('id', g.id, 'name', g.name, 'color', g.color,
    'by', (select coalesce(p.name, p.pseudo) from public.fr_profiles p where p.user_id = g.created_by and not fr_priv.blocked(me, p.user_id)),
    'n', (select count(*) from public.fr_gmembers m where m.group_id = g.id and m.role in ('admin', 'member')),
    'in', fr_priv.gin(g.id, me));
end $$;

-- entrer avec le code ; 50 personnes au plus
create or replace function fr_priv.fr_group_join(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')); g public.fr_groups;
begin
  if me is null or not exists (select 1 from public.fr_profiles where user_id = me) then raise exception 'crée d''abord ton profil Amis'; end if;
  perform fr_priv.compter('code', 30);
  select * into g from public.fr_groups where code = c and code_until > now();
  if g.id is null or exists (select 1 from public.fr_gmembers m where m.group_id = g.id and m.role = 'admin' and exists (select 1 from public.fr_blocks k where (k.blocker = m.user_id and k.blocked = me) or (k.blocker = me and k.blocked = m.user_id))) then return null; end if; -- une erreur annulerait le compteur des 30 essais
  if fr_priv.gin(g.id, me) then return g.id; end if;
  if (select count(*) from public.fr_gmembers where group_id = g.id) >= 50 then raise exception 'groupe complet'; end if;
  if (select count(*) from public.fr_gmembers where user_id = me and role in ('admin', 'member')) >= 20 then raise exception 'trop de groupes'; end if;
  insert into public.fr_gmembers (group_id, user_id, role) values (g.id, me, 'member')
    on conflict (group_id, user_id) do update set role = 'member', joined_at = now();
  return g.id;
end $$;

-- mes groupes (et les invitations reçues)
create or replace function fr_priv.fr_groups_mine() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', g.id, 'name', g.name, 'color', g.color, 'role', m.role, 'mute_until', m.mute_until,
    'by', (select coalesce(p.name, p.pseudo) from public.fr_profiles p where p.user_id = coalesce(m.invited_by, g.created_by) and not fr_priv.blocked(auth.uid(), p.user_id)),
    'n', (select count(*) from public.fr_gmembers x where x.group_id = g.id and x.role in ('admin', 'member')))
    order by (m.role = 'invited') desc, g.created_at desc), '[]'::json)
  from public.fr_gmembers m join public.fr_groups g on g.id = m.group_id where m.user_id = auth.uid();
$$;

-- un groupe : membres, rendez-vous à venir et réponses, défi en cours et avancée, 20 dernières phrases, séances de la semaine
create or replace function fr_priv.fr_group_get(p_group uuid, p_today date default null) returns json
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); td date := case when p_today between current_date - 1 and current_date + 1 then p_today else current_date end;
  adm boolean := fr_priv.gadmin(p_group, me); mt public.fr_gmeets; d public.fr_gdefis; mon date := td - (extract(isodow from td)::integer - 1);
begin
  if not fr_priv.gin(p_group, me) then raise exception 'introuvable'; end if;
  select * into mt from public.fr_gmeets where group_id = p_group and (day >= td or weekly) order by fr_priv.gnext(day, weekly, td), at limit 1;
  select * into d from public.fr_gdefis where group_id = p_group and status = 'active' and starts + days > td - 3 order by created_at desc limit 1;
  return json_build_object(
    'id', p_group, 'role', case when adm then 'admin' else 'member' end,
    'group', (select json_build_object('name', g.name, 'color', g.color, 'by', (select coalesce(p.name, p.pseudo) from public.fr_profiles p where p.user_id = g.created_by and not fr_priv.blocked(me, p.user_id))) from public.fr_groups g where g.id = p_group),
    'mute_until', (select m.mute_until from public.fr_gmembers m where m.group_id = p_group and m.user_id = me),
    'members', (select coalesce(json_agg(json_build_object('user_id', m.user_id, 'pseudo', p.pseudo, 'name', p.name, 'role', m.role, 'me', m.user_id = me,
        'week', case when m.role <> 'invited' then (select coalesce(sum(least(x.seances, 1)), 0) from public.fr_days x where x.user_id = m.user_id and x.day between mon and td) end)
        order by (m.role = 'invited'), m.joined_at), '[]'::json)
      from public.fr_gmembers m join public.fr_profiles p on p.user_id = m.user_id
      where m.group_id = p_group and (m.role <> 'invited' or adm) and not fr_priv.blocked(me, m.user_id)),
    'meet', case when mt.id is null then null else json_build_object('id', mt.id, 'day', fr_priv.gnext(mt.day, mt.weekly, td), 'at', to_char(mt.at, 'HH24:MI'), 'session', case when not fr_priv.blocked(me, mt.created_by) then mt.session end, 'place', case when not fr_priv.blocked(me, mt.created_by) then mt.place end, 'weekly', mt.weekly,
      'answers', (select coalesce(json_agg(json_build_object('user_id', r.user_id, 'answer', r.answer)), '[]'::json) from public.fr_grsvp r where r.meet_id = mt.id and r.day = fr_priv.gnext(mt.day, mt.weekly, td) and fr_priv.gin(p_group, r.user_id) and not fr_priv.blocked(me, r.user_id))) end,
    'defi', case when d.id is null then null else json_build_object('id', d.id, 'kind', d.kind, 'target', d.target, 'days', d.days, 'starts', d.starts,
      'people', (select coalesce(json_agg(json_build_object('user_id', i.user_id, 'ok', i.ok,
          'n', case when not i.ok then 0 when d.kind = 'repas5' then (select count(*) from public.fr_days x where x.user_id = i.user_id and x.noted and x.day >= d.starts and x.day < d.starts + d.days and x.day <= td)
            else (select coalesce(sum(least(x.seances, 1)), 0) from public.fr_days x where x.user_id = i.user_id and x.day >= d.starts and x.day < d.starts + d.days and x.day <= td) end)), '[]'::json)
        from public.fr_gdefi_in i where i.defi_id = d.id and fr_priv.gin(p_group, i.user_id) and not fr_priv.blocked(me, i.user_id))) end,
    'says', (select coalesce(json_agg(json_build_object('user_id', case when fr_priv.gin(p_group, s.user_id) then s.user_id end, 'k', s.k, 'at', s.created_at) order by s.created_at desc), '[]'::json) -- ancien membre : sans son identifiant
      from (select * from public.fr_gsays s where s.group_id = p_group and not fr_priv.blocked(me, s.user_id) order by s.created_at desc limit 20) s));
end $$;

-- quitter : le dernier responsable choisit qui prend la suite (p_next) ; le dernier membre emporte le groupe
create or replace function fr_priv.fr_group_leave(p_group uuid, p_next uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not fr_priv.gin(p_group, me) then raise exception 'introuvable'; end if;
  if not exists (select 1 from public.fr_gmembers where group_id = p_group and user_id <> me and role in ('admin', 'member')) then
    delete from public.fr_groups where id = p_group; return;
  end if;
  if fr_priv.gadmin(p_group, me) and not exists (select 1 from public.fr_gmembers where group_id = p_group and user_id <> me and role = 'admin') then
    if p_next is null or not fr_priv.gin(p_group, p_next) or p_next = me then raise exception 'choisis qui prend la suite'; end if;
    update public.fr_gmembers set role = 'admin' where group_id = p_group and user_id = p_next;
  end if;
  delete from public.fr_gmembers where group_id = p_group and user_id = me;
  delete from public.fr_gdefi_in i using public.fr_gdefis d where d.id = i.defi_id and d.group_id = p_group and i.user_id = me;
end $$;

-- responsable : retirer (pas prévenu), nommer responsable, annuler une invitation ; le créateur du groupe ne peut pas être retiré (il peut partir seul)
create or replace function fr_priv.fr_group_kick(p_group uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not fr_priv.gadmin(p_group, auth.uid()) or p_user = auth.uid() then raise exception 'introuvable'; end if;
  if exists (select 1 from public.fr_groups g where g.id = p_group and g.created_by = p_user) then raise exception 'le créateur ne peut pas être retiré'; end if;
  delete from public.fr_gmembers where group_id = p_group and user_id = p_user;
  delete from public.fr_gdefi_in i using public.fr_gdefis d where d.id = i.defi_id and d.group_id = p_group and i.user_id = p_user;
  update public.fr_groups set code_until = now() where id = p_group; -- l'ancien code ne fait plus rentrer personne
end $$;
create or replace function fr_priv.fr_group_admin(p_group uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not fr_priv.gadmin(p_group, auth.uid()) or not fr_priv.gin(p_group, p_user) then raise exception 'introuvable'; end if;
  update public.fr_gmembers set role = 'admin' where group_id = p_group and user_id = p_user;
end $$;
-- nom et couleur (responsable)
create or replace function fr_priv.fr_group_edit(p_group uuid, p_name text, p_color integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not fr_priv.gadmin(p_group, auth.uid()) then raise exception 'introuvable'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 40 or coalesce(p_color, 0) not between 0 and 7 then raise exception 'groupe refusé'; end if;
  update public.fr_groups set name = btrim(p_name), color = coalesce(p_color, 0) where id = p_group;
end $$;
-- supprimer pour tout le monde (responsable) ; aucune séance n'est effacée (elles sont dans les comptes de chacun)
create or replace function fr_priv.fr_group_delete(p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not fr_priv.gadmin(p_group, auth.uid()) then raise exception 'introuvable'; end if;
  delete from public.fr_groups where id = p_group;
end $$;
-- couper les notifications de ce groupe : jusqu'à p_until (null = les remettre ; 'infinity' = toujours) ; le groupe ne le sait pas
create or replace function fr_priv.fr_group_mute(p_group uuid, p_until timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not fr_priv.gin(p_group, auth.uid()) then raise exception 'introuvable'; end if;
  update public.fr_gmembers set mute_until = p_until where group_id = p_group and user_id = auth.uid();
end $$;

-- se retrouver : un seul rendez-vous à venir (le nouveau remplace l'ancien) ; jamais de position, un lieu écrit à la main
create or replace function fr_priv.fr_group_meet(p_group uuid, p_day date, p_at time, p_session text, p_place text, p_weekly boolean default false) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); i uuid;
begin
  if not fr_priv.gin(p_group, me) then raise exception 'introuvable'; end if;
  if p_day is null or p_at is null or p_day < current_date - 1 or p_day > current_date + 60
    or char_length(coalesce(p_session, '')) > 60 or char_length(coalesce(p_place, '')) > 60 then raise exception 'rendez-vous refusé'; end if;
  perform fr_priv.compter('rendez_vous', 20);
  delete from public.fr_gmeets where group_id = p_group and (day >= current_date - 1 or weekly);
  insert into public.fr_gmeets (group_id, day, at, session, place, weekly, created_by)
    values (p_group, p_day, p_at, nullif(btrim(coalesce(p_session, '')), ''), nullif(btrim(coalesce(p_place, '')), ''), coalesce(p_weekly, false), me) returning id into i;
  insert into public.fr_grsvp (meet_id, user_id, answer, day) values (i, me, 'yes', p_day);
  perform fr_priv.gnotify(p_group, 'g_meet');
  return i;
end $$;
create or replace function fr_priv.fr_group_rsvp(p_meet uuid, p_answer text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.fr_gmeets;
begin
  select * into m from public.fr_gmeets where id = p_meet;
  if m.id is null or not fr_priv.gin(m.group_id, auth.uid()) or p_answer not in ('yes', 'maybe', 'no') then raise exception 'introuvable'; end if;
  insert into public.fr_grsvp (meet_id, user_id, answer, day) values (p_meet, auth.uid(), p_answer, fr_priv.gnext(m.day, m.weekly, current_date))
    on conflict (meet_id, user_id) do update set answer = excluded.answer, day = excluded.day;
end $$;

-- phrases toutes prêtes : 1 J'arrive · 2 10 min de retard · 3 Je suis là · 4 Bravo ! · 5 Bon courage ! · 6 On remet ça ? ; 100 par jour
create or replace function fr_priv.fr_group_say(p_group uuid, p_k integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not fr_priv.gin(p_group, auth.uid()) or p_k not between 1 and 6 then raise exception 'introuvable'; end if;
  perform fr_priv.compter('phrase', 100);
  insert into public.fr_gsays (group_id, user_id, k) values (p_group, auth.uid(), p_k);
  perform fr_priv.gnotify(p_group, 'g_say');
end $$;

-- défi du groupe : un seul en cours ; celui qui le propose est partant ; les autres disent oui ou non
create or replace function fr_priv.fr_group_defi_new(p_group uuid, p_kind text, p_target integer, p_days integer, p_starts date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); i uuid;
begin
  if not fr_priv.gin(p_group, me) then raise exception 'introuvable'; end if;
  if p_kind not in ('ensemble', 'chacun3', 'repas5', 'plus') or p_target not between 1 and 200 or p_days not between 7 and 31
    or p_starts is null or p_starts < current_date - 1 or p_starts > current_date + 31 then raise exception 'défi refusé'; end if;
  if exists (select 1 from public.fr_gdefis where group_id = p_group and status = 'active' and starts + days > current_date) then raise exception 'un défi est déjà en cours'; end if;
  perform fr_priv.compter('defi', 20);
  insert into public.fr_gdefis (group_id, kind, target, days, starts, created_by) values (p_group, p_kind, p_target, p_days, p_starts, me) returning id into i;
  insert into public.fr_gdefi_in (defi_id, user_id, ok) values (i, me, true);
  perform fr_priv.gnotify(p_group, 'g_defi');
  return i;
end $$;
-- partant ou non (sortir d'un défi ne fait pas quitter le groupe)
create or replace function fr_priv.fr_group_defi_in(p_defi uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  select group_id into g from public.fr_gdefis where id = p_defi and status = 'active';
  if g is null or not fr_priv.gin(g, auth.uid()) then raise exception 'introuvable'; end if;
  insert into public.fr_gdefi_in (defi_id, user_id, ok) values (p_defi, auth.uid(), coalesce(p_ok, false))
    on conflict (defi_id, user_id) do update set ok = excluded.ok;
end $$;
-- arrêter pour tout le monde : responsable seulement
create or replace function fr_priv.fr_group_defi_stop(p_defi uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  select group_id into g from public.fr_gdefis where id = p_defi and status = 'active';
  if g is null or not fr_priv.gadmin(g, auth.uid()) then raise exception 'introuvable'; end if;
  update public.fr_gdefis set status = 'stopped' where id = p_defi;
end $$;

-- portes publiques (invoker) : appellent les fonctions ci-dessus
create or replace function public.fr_group_new(p_name text, p_color integer, p_friends uuid[] default '{}') returns uuid language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_new(p_name, p_color, p_friends); $$;
create or replace function public.fr_group_invite(p_group uuid, p_friends uuid[]) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_invite(p_group, p_friends); $$;
create or replace function public.fr_group_answer(p_group uuid, p_ok boolean) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_answer(p_group, p_ok); $$;
create or replace function public.fr_group_code(p_group uuid, p_new boolean default false) returns json language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_code(p_group, p_new); $$;
create or replace function public.fr_group_peek(p_code text) returns json language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_peek(p_code); $$;
create or replace function public.fr_group_join(p_code text) returns uuid language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_join(p_code); $$;
create or replace function public.fr_groups_mine() returns json language sql stable security invoker set search_path = '' as $$ select fr_priv.fr_groups_mine(); $$;
create or replace function public.fr_group_get(p_group uuid, p_today date default null) returns json language sql stable security invoker set search_path = '' as $$ select fr_priv.fr_group_get(p_group, p_today); $$;
create or replace function public.fr_group_leave(p_group uuid, p_next uuid default null) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_leave(p_group, p_next); $$;
create or replace function public.fr_group_kick(p_group uuid, p_user uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_kick(p_group, p_user); $$;
create or replace function public.fr_group_admin(p_group uuid, p_user uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_admin(p_group, p_user); $$;
create or replace function public.fr_group_edit(p_group uuid, p_name text, p_color integer) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_edit(p_group, p_name, p_color); $$;
create or replace function public.fr_group_delete(p_group uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_delete(p_group); $$;
create or replace function public.fr_group_mute(p_group uuid, p_until timestamptz) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_mute(p_group, p_until); $$;
create or replace function public.fr_group_meet(p_group uuid, p_day date, p_at time, p_session text, p_place text, p_weekly boolean default false) returns uuid language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_meet(p_group, p_day, p_at, p_session, p_place, p_weekly); $$;
create or replace function public.fr_group_rsvp(p_meet uuid, p_answer text) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_rsvp(p_meet, p_answer); $$;
create or replace function public.fr_group_say(p_group uuid, p_k integer) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_say(p_group, p_k); $$;
create or replace function public.fr_group_defi_new(p_group uuid, p_kind text, p_target integer, p_days integer, p_starts date) returns uuid language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_defi_new(p_group, p_kind, p_target, p_days, p_starts); $$;
create or replace function public.fr_group_defi_in(p_defi uuid, p_ok boolean) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_defi_in(p_defi, p_ok); $$;
create or replace function public.fr_group_defi_stop(p_defi uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_group_defi_stop(p_defi); $$;

-- droits : comptes connectés seulement ; les petites fonctions internes (gin, gadmin, gnotify) restent fermées
do $$ declare f text; begin
  foreach f in array array['fr_group_new(text, integer, uuid[])', 'fr_group_invite(uuid, uuid[])', 'fr_group_answer(uuid, boolean)', 'fr_group_code(uuid, boolean)',
    'fr_group_peek(text)', 'fr_group_join(text)', 'fr_groups_mine()', 'fr_group_get(uuid, date)', 'fr_group_leave(uuid, uuid)', 'fr_group_kick(uuid, uuid)',
    'fr_group_admin(uuid, uuid)', 'fr_group_edit(uuid, text, integer)', 'fr_group_delete(uuid)', 'fr_group_mute(uuid, timestamptz)',
    'fr_group_meet(uuid, date, time, text, text, boolean)', 'fr_group_rsvp(uuid, text)', 'fr_group_say(uuid, integer)',
    'fr_group_defi_new(uuid, text, integer, integer, date)', 'fr_group_defi_in(uuid, boolean)', 'fr_group_defi_stop(uuid)'] loop
    execute format('revoke all on function fr_priv.%s from public, anon', f);
    execute format('grant execute on function fr_priv.%s to authenticated', f);
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke all on function fr_priv.gin(uuid, uuid), fr_priv.gadmin(uuid, uuid), fr_priv.gnotify(uuid, text, uuid), fr_priv.gnext(date, boolean, date) from public, anon, authenticated;
