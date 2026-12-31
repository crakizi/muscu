-- ============================================================================
-- AMIS, lot 3 : la communauté (30/12/2026). PAS INSTALLÉ : à installer seulement avec l'accord de Vuthy, après la partie AMIS
-- de ../schema.sql (installée le 25/12 d'après la branche Amis). Relançable. La même chose est à la fin de ../schema.sql.
-- Testé sur un Postgres jetable : ../testamis_sql.mjs (partie « lot 3 ») et ../testcommunaute.py (l'app contre le faux serveur).
--   1. Code d'invitation de 6 lettres faciles à recopier ; les anciens codes de 8 caractères restent valables.
--      Essais de code limités à 30 par jour (un code inconnu ne lève plus d'erreur, pour que l'essai soit bien compté).
--   2. fr_days : par jour, le nombre de séances et « repas notés oui/non » de chacun. Les amis n'en voient jamais le détail :
--      seulement le total de la semaine (classement) et le total pendant un défi qu'ils font ensemble.
--   3. fr_defis : un défi à deux (séances ou jours notés), 7 jours par défaut, à accepter ; un refus n'est jamais annoncé.
-- ============================================================================

-- ---------- 1. Code d'invitation : 6 lettres sans I ni O ----------
create or replace function fr_priv.code6() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + (get_byte(x.b, i) % 24), 1), '' order by i)
  from (select uuid_send(gen_random_uuid()) b) x, generate_series(0, 5) i;
$$;
revoke all on function fr_priv.code6() from public, anon;
grant execute on function fr_priv.code6() to authenticated; -- valeur par défaut de la colonne, calculée avec les droits de la personne
alter table public.fr_profiles alter column code set default fr_priv.code6();

-- un nouveau code (l'ancien ne marche plus) ; 5 fois par jour au plus
create or replace function fr_priv.fr_code_new() returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c text;
begin
  if me is null or not exists (select 1 from public.fr_profiles where user_id = me) then raise exception 'crée d''abord ton profil Amis'; end if;
  perform fr_priv.compter('nouveau_code', 5);
  for i in 1..5 loop
    c := fr_priv.code6();
    begin update public.fr_profiles set code = c where user_id = me; return c;
    exception when unique_violation then null; end;
  end loop;
  raise exception 'réessaie';
end $$;
create or replace function public.fr_code_new() returns text language sql security invoker set search_path = '' as $$ select fr_priv.fr_code_new(); $$;

-- ajouter par code : espaces, tirets et minuscules acceptés ; 30 essais par jour ; code inconnu = {"status": "none"}
create or replace function fr_priv.fr_add(p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare t uuid; c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  perform fr_priv.compter('code', 30);
  if char_length(c) between 6 and 8 then select user_id into t from public.fr_profiles where code = c; end if;
  if t is null or t = auth.uid() or fr_priv.blocked(auth.uid(), t) then return json_build_object('status', 'none'); end if; -- même réponse si la personne m'a bloqué
  return fr_priv.ask(t);
end $$;

-- ---------- 2. Les jours de chacun (nombres seulement) ----------
create table if not exists public.fr_days (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  seances smallint not null default 0 check (seances between 0 and 10),
  noted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.fr_days enable row level security;
revoke all on public.fr_days from anon, authenticated;
drop policy if exists "fr jours lire" on public.fr_days;
create policy "fr jours lire" on public.fr_days for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "fr jours ajouter" on public.fr_days;
create policy "fr jours ajouter" on public.fr_days for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "fr jours modifier" on public.fr_days;
create policy "fr jours modifier" on public.fr_days for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "fr jours effacer" on public.fr_days;
create policy "fr jours effacer" on public.fr_days for delete to authenticated using ((select auth.uid()) = user_id);
grant select, delete on public.fr_days to authenticated; -- l'écriture passe par fr_day_set (dates bornées)

-- mes 15 derniers jours au plus : [{"day": "2026-12-30", "seances": 1, "noted": true}, …] ; jamais plus de 2 jours d'avance
create or replace function fr_priv.fr_day_set(p_days jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); x jsonb; d date; n integer; mn integer;
begin
  if me is null then raise exception 'connexion requise'; end if;
  -- rien ne part sans le choix « Participer au classement et aux défis » (éteint au départ), ou sans être dans un groupe
  if coalesce((select p.prefs ->> 'board' from public.fr_profiles p where p.user_id = me), '') <> 'true'
    and not exists (select 1 from public.fr_gmembers m where m.user_id = me and m.role in ('admin', 'member')) then raise exception 'classement coupé'; end if;
  if jsonb_typeof(p_days) <> 'array' or jsonb_array_length(p_days) > 15 then raise exception 'trop de jours'; end if;
  perform fr_priv.compter('jours', 300);
  for x in select * from jsonb_array_elements(p_days) loop
    d := (x ->> 'day')::date; n := coalesce((x ->> 'seances')::integer, 0);
    -- une séance compte à partir de 10 minutes : l'app envoie aussi le total des minutes, et 6 séances par jour au plus
    mn := least(greatest(coalesce((x ->> 'min')::integer, 0), 0), 1440); n := least(n, mn / 10, 6);
    if d < current_date - 15 or d > current_date + 1 then continue; end if;
    insert into public.fr_days (user_id, day, seances, noted) values (me, d, least(greatest(n, 0), 10), coalesce((x ->> 'noted')::boolean, false))
      on conflict (user_id, day) do update set seances = excluded.seances, noted = excluded.noted, updated_at = now();
  end loop;
end $$;
create or replace function public.fr_day_set(p_days jsonb) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_day_set(p_days); $$;

-- « Participer au classement et aux défis » allumé
create or replace function fr_priv.board_on(o uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.prefs ->> 'board' from public.fr_profiles p where p.user_id = o), '') = 'true';
$$;
revoke all on function fr_priv.board_on(uuid) from public, anon, authenticated;

-- le classement de la semaine (lundi donné par l'appli, cette semaine ou la précédente) : moi et mes amis, totaux seulement
-- (seulement pour qui participe lui-même : on ne voit pas les autres sans se montrer)
create or replace function fr_priv.fr_board(p_monday date)
returns table (user_id uuid, pseudo text, name text, seances integer, jours integer, me boolean)
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'connexion requise'; end if;
  if extract(isodow from p_monday) <> 1 or p_monday < current_date - 14 or p_monday > current_date + 1 then raise exception 'semaine refusée'; end if;
  if not fr_priv.board_on(u) then return; end if;
  return query
    select p.user_id, p.pseudo, p.name,
      coalesce((select sum(d.seances) from public.fr_days d where d.user_id = p.user_id and d.day between p_monday and p_monday + 6), 0)::integer,
      coalesce((select count(*) from public.fr_days d where d.user_id = p.user_id and d.noted and d.day between p_monday and p_monday + 6), 0)::integer,
      p.user_id = u
    from public.fr_profiles p where (p.user_id = u or fr_priv.friends(u, p.user_id)) and p.prefs ->> 'board' = 'true';
end $$;
create or replace function public.fr_board(p_monday date)
returns table (user_id uuid, pseudo text, name text, seances integer, jours integer, me boolean) language sql stable security invoker set search_path = '' as $$ select * from fr_priv.fr_board(p_monday); $$;

-- moi et un ami, depuis une date (31 jours au plus) : pour la page d'un ami
create or replace function fr_priv.fr_compare(p_user uuid, p_from date)
returns table (user_id uuid, seances integer, jours integer)
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or not fr_priv.friends(u, p_user) then raise exception 'introuvable'; end if;
  if p_from < current_date - 31 or p_from > current_date then raise exception 'période refusée'; end if;
  -- seulement depuis le 1er du mois ou un lundi : jamais de détail jour par jour
  if extract(day from p_from) <> 1 and extract(isodow from p_from) <> 1 then raise exception 'période refusée'; end if;
  if not fr_priv.board_on(u) then return; end if;
  return query select x.id,
      coalesce((select sum(d.seances) from public.fr_days d where d.user_id = x.id and d.day between p_from and current_date + 1), 0)::integer,
      coalesce((select count(*) from public.fr_days d where d.user_id = x.id and d.noted and d.day between p_from and current_date + 1), 0)::integer
    from (values (u), (p_user)) x(id) where exists (select 1 from public.fr_profiles p where p.user_id = x.id and p.prefs ->> 'board' = 'true');
end $$;
create or replace function public.fr_compare(p_user uuid, p_from date)
returns table (user_id uuid, seances integer, jours integer) language sql stable security invoker set search_path = '' as $$ select * from fr_priv.fr_compare(p_user, p_from); $$;

-- ---------- 3. Les défis à deux ----------
create table if not exists public.fr_defis (
  id uuid primary key default gen_random_uuid(),
  a uuid not null default auth.uid() references auth.users on delete cascade, -- celui qui lance
  b uuid not null references auth.users on delete cascade,                    -- celui qui accepte
  kind text not null check (kind in ('seances', 'jours')),
  target smallint not null check (target between 2 and 40),
  days smallint not null default 7 check (days between 3 and 31),
  starts date,
  status text not null default 'pending' check (status in ('pending', 'active', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  check (a <> b)
);
create index if not exists fr_defis_a_idx on public.fr_defis (a, created_at desc);
create index if not exists fr_defis_b_idx on public.fr_defis (b, created_at desc);
alter table public.fr_defis enable row level security;
revoke all on public.fr_defis from anon, authenticated;
drop policy if exists "fr defis lire" on public.fr_defis;
create policy "fr defis lire" on public.fr_defis for select to authenticated using ((select auth.uid()) in (a, b));
drop policy if exists "fr defis ajouter" on public.fr_defis;
create policy "fr defis ajouter" on public.fr_defis for insert to authenticated with check (false); -- seulement par fr_defi_new
drop policy if exists "fr defis modifier" on public.fr_defis;
create policy "fr defis modifier" on public.fr_defis for update to authenticated using (false) with check (false);
drop policy if exists "fr defis effacer" on public.fr_defis;
create policy "fr defis effacer" on public.fr_defis for delete to authenticated using (false);
-- aucun droit direct : tout passe par les fonctions ci-dessous

-- notifications « défi » et « défi accepté »
-- une seule liste des sortes, la même dans chaque fichier (relancer un fichier plus ancien ne refuse pas les sortes ajoutées après)
alter table public.fr_notifs drop constraint if exists fr_notifs_kind_check;
alter table public.fr_notifs add constraint fr_notifs_kind_check check (kind in ('request', 'accept', 'reaction', 'comment', 'reply', 'nudge', 'defi', 'defi_ok',
  'g_inv', 'g_meet', 'g_defi', 'g_say', 'meal', 'did', 'cooked'));
create or replace function fr_priv.notify(rcpt uuid, k text, who uuid, sid uuid, cid uuid, e text) returns void
language plpgsql security definer set search_path = '' as $$
declare pk text := case k when 'request' then 'n_req' when 'accept' then 'n_req' when 'reaction' then 'n_react' when 'nudge' then 'n_nudge'
  when 'defi' then 'n_defi' when 'defi_ok' then 'n_defi' else 'n_com' end;
begin
  if rcpt is null or rcpt = who or fr_priv.blocked(rcpt, who) then return; end if;
  if coalesce((select p.prefs ->> pk from public.fr_profiles p where p.user_id = rcpt), 'true') = 'false' then return; end if;
  insert into public.fr_notifs (user_id, kind, actor, share_id, comment_id, emoji) values (rcpt, k, who, sid, cid, e);
end $$;

-- lancer un défi à un ami : 10 défis en cours au plus, 20 lancés par jour
create or replace function fr_priv.fr_defi_new(p_to uuid, p_kind text, p_target integer, p_days integer default 7) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); i uuid;
begin
  if me is null or not fr_priv.friends(me, p_to) then raise exception 'introuvable'; end if;
  if p_kind not in ('seances', 'jours') or p_target not between 2 and 40 or coalesce(p_days, 7) not between 3 and 31 then raise exception 'défi refusé'; end if;
  if p_kind = 'jours' and p_target > coalesce(p_days, 7) * 2 then raise exception 'défi refusé'; end if;
  if coalesce((select p.prefs ->> 'board' from public.fr_profiles p where p.user_id = me), '') <> 'true' then raise exception 'active d''abord le classement et les défis'; end if;
  if (select count(*) from public.fr_defis d where me in (d.a, d.b) and (d.status = 'pending' and d.created_at > now() - interval '7 days'
      or d.status = 'active' and d.starts + d.days > current_date)) >= 10 then raise exception 'trop de défis en cours'; end if;
  perform fr_priv.compter('defi', 20);
  insert into public.fr_defis (a, b, kind, target, days) values (me, p_to, p_kind, p_target, coalesce(p_days, 7)) returning id into i;
  perform fr_priv.notify(p_to, 'defi', me, null, null, null);
  return i;
end $$;
create or replace function public.fr_defi_new(p_to uuid, p_kind text, p_target integer, p_days integer default 7) returns uuid
language sql security invoker set search_path = '' as $$ select fr_priv.fr_defi_new(p_to, p_kind, p_target, p_days); $$;

-- accepter (le défi commence aujourd'hui) ou refuser (rien n'est dit à l'autre)
-- « Qui peut voir » (rangement du 31/12, lot D) : trois valeurs dans l'app, moi · mes amis · tout le monde.
-- « moi » ne part jamais sur le serveur (la publication reste dans le téléphone) ; « mes amis » est la seule valeur acceptée ici ;
-- « tout le monde » est prévue mais refusée par le serveur tant que Vuthy n'a pas décidé de l'ouvrir (avec la sécurité : signaler, bloquer, filtres).
alter table public.fr_shares add column if not exists vis text not null default 'friends';
alter table public.fr_shares drop constraint if exists fr_shares_vis_ok;
alter table public.fr_shares add constraint fr_shares_vis_ok check (vis = 'friends');

-- Trois photos au plus par publication (rangement du 31/12, lot D) : <mon id>/<publication>.jpg, puis -2.jpg et -3.jpg.
-- « photo » reste la première (anciennes versions de l'app) ; « photos » les donne toutes. Une photo n'est lisible que par moi
-- et par ceux qui peuvent voir la publication qui l'utilise (règle « fr photos lecture » plus bas). Les photos sont redessinées
-- sur le téléphone avant l'envoi : aucune position ni autre information cachée du fichier d'origine ne part.
alter table public.fr_shares add column if not exists photos text[];
create or replace function fr_priv.photos_ok(p text[], o uuid, i uuid, first text) returns boolean
language sql immutable set search_path = '' as $$
  select p is null or (cardinality(p) between 1 and 3 and p[1] = first
    and (select count(distinct x) = cardinality(p) and bool_and(x in (o::text || '/' || i::text || '.jpg', o::text || '/' || i::text || '-2.jpg', o::text || '/' || i::text || '-3.jpg')) from unnest(p) x));
$$;
grant execute on function fr_priv.photos_ok(text[], uuid, uuid, text) to authenticated;
alter table public.fr_shares drop constraint if exists fr_shares_photos_ok;
alter table public.fr_shares add constraint fr_shares_photos_ok check (fr_priv.photos_ok(photos, owner, id, photo));
-- envoyer une photo : id.jpg, et maintenant id-2.jpg et id-3.jpg (3 photos au plus par publication) ; même plafond de 300 par compte
create or replace function fr_priv.photo_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and p_name ~ ('^' || auth.uid()::text || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}(-[23])?\.jpg$')
    and (exists (select 1 from storage.objects o where o.bucket_id = 'fr-photos' and o.name = p_name)
      or (select count(*) from storage.objects o where o.bucket_id = 'fr-photos' and o.name like auth.uid()::text || '/%') < 300);
$$;
revoke all on function fr_priv.photo_ok(text) from public, anon;
grant execute on function fr_priv.photo_ok(text) to authenticated;
-- publier : les photos (une liste) ; « qui peut voir » autre que « mes amis » est refusé
create or replace function public.fr_publish(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare ph text[] := case when jsonb_typeof(p -> 'photos') = 'array' and jsonb_array_length(p -> 'photos') > 0 then array(select jsonb_array_elements_text(p -> 'photos')) end;
begin
  if coalesce(p ->> 'vis', 'friends') <> 'friends' then raise exception 'visibilité refusée'; end if;
  insert into public.fr_shares (id, section, kind, ref, title, summary, payload, photo, photos, created_at, updated_at)
  values ((p ->> 'id')::uuid, p ->> 'section', p ->> 'kind', p ->> 'ref', p ->> 'title', p ->> 'summary', coalesce(p -> 'payload', '{}'::jsonb), coalesce(ph[1], p ->> 'photo'), ph,
    least(coalesce((p ->> 'created_at')::timestamptz, now()), now()), now())
  on conflict (id) do update set section = excluded.section, kind = excluded.kind, ref = excluded.ref, title = excluded.title, summary = excluded.summary,
    payload = excluded.payload, photo = excluded.photo, photos = excluded.photos, updated_at = now();
end $$;
-- le fil donne aussi « photos » (le type de retour change : la fonction est recréée, avec les mêmes droits)
drop function if exists public.fr_feed(timestamptz, integer, uuid);
create function public.fr_feed(p_before timestamptz default null, p_limit integer default 30, p_owner uuid default null)
returns table (id uuid, owner uuid, pseudo text, name text, kind text, section text, ref text, title text, summary text, payload jsonb, photo text,
  created_at timestamptz, updated_at timestamptz, reactions jsonb, my_reaction text, comments integer, photos text[])
language sql stable security invoker set search_path = '' as $$
  select s.id, s.owner, p.pseudo, p.name, s.kind, s.section, s.ref, s.title, s.summary,
    case when p_owner is null and s.owner <> auth.uid() and octet_length(s.payload::text) > 15000 then '{"_cut": true}'::jsonb else s.payload end, -- fil : sans les très gros contenus (lus à l'ouverture)
    s.photo, s.created_at, s.updated_at,
    coalesce((select jsonb_object_agg(x.emoji, x.n) from (select r.emoji, count(*) n from public.fr_reactions r where r.share_id = s.id group by r.emoji) x), '{}'::jsonb),
    (select r.emoji from public.fr_reactions r where r.share_id = s.id and r.user_id = auth.uid()),
    (select count(*)::int from public.fr_comments c where c.share_id = s.id),
    s.photos
  from public.fr_shares s left join public.fr_profiles p on p.user_id = s.owner
  where (p_owner is null or s.owner = p_owner) and (p_before is null or s.created_at < p_before)
  order by s.created_at desc
  limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;
revoke all on function public.fr_feed(timestamptz, integer, uuid) from public, anon;
grant execute on function public.fr_feed(timestamptz, integer, uuid) to authenticated;
drop policy if exists "fr photos lecture" on storage.objects;
create policy "fr photos lecture" on storage.objects for select to authenticated using (
  bucket_id = 'fr-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.fr_shares s where (s.photo = storage.objects.name or storage.objects.name = any(s.photos)) and fr_priv.can_see(s.owner))));
create index if not exists fr_shares_photos_idx on public.fr_shares using gin (photos) where photos is not null;

-- p_day : le jour de la personne qui accepte (son heure locale). Entre minuit et 1 h en France, le serveur (heure UTC) est encore la veille :
-- sans ce jour, le défi commençait la veille et l'app affichait « encore 6 jours » au lieu de 7. Borné à la veille, aujourd'hui ou demain.
drop function if exists public.fr_defi_answer(uuid, boolean);
drop function if exists fr_priv.fr_defi_answer(uuid, boolean);
create or replace function fr_priv.fr_defi_answer(p_id uuid, p_ok boolean, p_day date default null) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); d public.fr_defis;
begin
  select * into d from public.fr_defis where id = p_id and b = me and status = 'pending' and created_at > now() - interval '7 days';
  if d.id is null or not fr_priv.friends(d.a, d.b) then raise exception 'introuvable'; end if;
  if p_ok and coalesce((select p.prefs ->> 'board' from public.fr_profiles p where p.user_id = me), '') <> 'true' then raise exception 'active d''abord le classement et les défis'; end if;
  if p_ok then update public.fr_defis set status = 'active', starts = case when p_day between current_date - 1 and current_date + 1 then p_day else current_date end where id = p_id; perform fr_priv.notify(d.a, 'defi_ok', me, null, null, null);
  else update public.fr_defis set status = 'declined' where id = p_id; end if;
end $$;
create or replace function public.fr_defi_answer(p_id uuid, p_ok boolean, p_day date default null) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_defi_answer(p_id, p_ok, p_day); $$;

-- arrêter un défi (en attente ou en cours), par l'un ou l'autre
create or replace function fr_priv.fr_defi_stop(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.fr_defis set status = 'cancelled' where id = p_id and auth.uid() in (a, b)
    and (status in ('pending', 'active') or (status = 'declined' and a = auth.uid())); -- refusé : celui qui l'a lancé le voit « en attente » et peut l'annuler (le refus ne se devine pas)
  if not found then raise exception 'introuvable'; end if;
end $$;
create or replace function public.fr_defi_stop(p_id uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_defi_stop(p_id); $$;
-- plus amis (retrait, blocage, départ) : leurs défis s'arrêtent tout de suite (ils ne comptent plus et ne reviennent pas)
create or replace function fr_priv.defis_fin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'accepted' then
    update public.fr_defis set status = 'cancelled' where status in ('pending', 'active', 'declined')
      and ((a = old.requester and b = old.target) or (a = old.target and b = old.requester));
  end if;
  return null;
end $$;
revoke all on function fr_priv.defis_fin() from public, anon, authenticated;
drop trigger if exists fr_links_defis on public.fr_links;
create trigger fr_links_defis after delete on public.fr_links for each row execute function fr_priv.defis_fin();

-- mes défis : en attente (7 jours), en cours, finis depuis 3 jours au plus ; avec l'avancée de chacun
-- un défi refusé reste « en attente » pour celui qui l'a lancé, puis disparaît (le refus n'est jamais annoncé)
create or replace function fr_priv.fr_defis()
returns table (id uuid, other uuid, pseudo text, name text, kind text, target integer, days integer, starts date, status text, mine boolean, my_n integer, his_n integer)
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'connexion requise'; end if;
  return query
    with l as (
      select d.*, case when d.a = u then d.b else d.a end o,
        case when d.status = 'declined' and d.a = u then 'pending'
             when d.status = 'active' and d.starts + d.days <= current_date then 'done' else d.status end st
      from public.fr_defis d where u in (d.a, d.b))
    select l.id, l.o, p.pseudo, p.name, l.kind, l.target::integer, l.days::integer, l.starts, l.st, l.a = u,
      case when l.starts is null or not fr_priv.board_on(u) or not fr_priv.board_on(l.o) then 0 when l.kind = 'seances'
        then coalesce((select sum(x.seances) from public.fr_days x where x.user_id = u and x.day >= l.starts and x.day < l.starts + l.days), 0)
        else coalesce((select count(*) from public.fr_days x where x.user_id = u and x.noted and x.day >= l.starts and x.day < l.starts + l.days), 0) end::integer,
      case when l.starts is null or not fr_priv.board_on(u) or not fr_priv.board_on(l.o) then 0 when l.kind = 'seances'
        then coalesce((select sum(x.seances) from public.fr_days x where x.user_id = l.o and x.day >= l.starts and x.day < l.starts + l.days), 0)
        else coalesce((select count(*) from public.fr_days x where x.user_id = l.o and x.noted and x.day >= l.starts and x.day < l.starts + l.days), 0) end::integer
    from l join public.fr_profiles p on p.user_id = l.o
    where fr_priv.friends(u, l.o)
      and ((l.st = 'pending' and l.created_at > now() - interval '7 days' and (l.status = 'pending' or l.a = u))
        or l.st = 'active' or (l.st = 'done' and l.starts + l.days > current_date - 3))
    order by (l.st = 'active') desc, l.created_at desc;
end $$;
create or replace function public.fr_defis()
returns table (id uuid, other uuid, pseudo text, name text, kind text, target integer, days integer, starts date, status text, mine boolean, my_n integer, his_n integer)
language sql stable security invoker set search_path = '' as $$ select * from fr_priv.fr_defis(); $$;

-- ---------- droits des nouvelles fonctions : comptes connectés seulement ----------
revoke all on function fr_priv.fr_code_new(), fr_priv.fr_day_set(jsonb), fr_priv.fr_board(date), fr_priv.fr_compare(uuid, date),
  fr_priv.fr_defi_new(uuid, text, integer, integer), fr_priv.fr_defi_answer(uuid, boolean, date), fr_priv.fr_defi_stop(uuid), fr_priv.fr_defis() from public, anon;
grant execute on function fr_priv.fr_code_new(), fr_priv.fr_day_set(jsonb), fr_priv.fr_board(date), fr_priv.fr_compare(uuid, date),
  fr_priv.fr_defi_new(uuid, text, integer, integer), fr_priv.fr_defi_answer(uuid, boolean, date), fr_priv.fr_defi_stop(uuid), fr_priv.fr_defis() to authenticated;
revoke all on function public.fr_code_new(), public.fr_day_set(jsonb), public.fr_board(date), public.fr_compare(uuid, date),
  public.fr_defi_new(uuid, text, integer, integer), public.fr_defi_answer(uuid, boolean, date), public.fr_defi_stop(uuid), public.fr_defis() from public, anon;
grant execute on function public.fr_code_new(), public.fr_day_set(jsonb), public.fr_board(date), public.fr_compare(uuid, date),
  public.fr_defi_new(uuid, text, integer, integer), public.fr_defi_answer(uuid, boolean, date), public.fr_defi_stop(uuid), public.fr_defis() to authenticated;
-- notify et code6 : déjà fermées (fr_priv) ; notify ne sert qu'entre fonctions
revoke all on function fr_priv.notify(uuid, text, uuid, uuid, uuid, text) from public, anon, authenticated;
