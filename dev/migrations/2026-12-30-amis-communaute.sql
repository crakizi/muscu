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
declare me uuid := auth.uid(); x jsonb; d date; n integer;
begin
  if me is null then raise exception 'connexion requise'; end if;
  if jsonb_typeof(p_days) <> 'array' or jsonb_array_length(p_days) > 15 then raise exception 'trop de jours'; end if;
  perform fr_priv.compter('jours', 300);
  for x in select * from jsonb_array_elements(p_days) loop
    d := (x ->> 'day')::date; n := coalesce((x ->> 'seances')::integer, 0);
    if d < current_date - 15 or d > current_date + 1 then continue; end if;
    insert into public.fr_days (user_id, day, seances, noted) values (me, d, least(greatest(n, 0), 10), coalesce((x ->> 'noted')::boolean, false))
      on conflict (user_id, day) do update set seances = excluded.seances, noted = excluded.noted, updated_at = now();
  end loop;
end $$;
create or replace function public.fr_day_set(p_days jsonb) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_day_set(p_days); $$;

-- le classement de la semaine (lundi donné par l'appli, cette semaine ou la précédente) : moi et mes amis, totaux seulement
create or replace function fr_priv.fr_board(p_monday date)
returns table (user_id uuid, pseudo text, name text, seances integer, jours integer, me boolean)
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'connexion requise'; end if;
  if extract(isodow from p_monday) <> 1 or p_monday < current_date - 14 or p_monday > current_date + 1 then raise exception 'semaine refusée'; end if;
  return query
    select p.user_id, p.pseudo, p.name,
      coalesce((select sum(d.seances) from public.fr_days d where d.user_id = p.user_id and d.day between p_monday and p_monday + 6), 0)::integer,
      coalesce((select count(*) from public.fr_days d where d.user_id = p.user_id and d.noted and d.day between p_monday and p_monday + 6), 0)::integer,
      p.user_id = u
    from public.fr_profiles p where p.user_id = u or fr_priv.friends(u, p.user_id);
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
  return query select x.id,
      coalesce((select sum(d.seances) from public.fr_days d where d.user_id = x.id and d.day between p_from and current_date + 1), 0)::integer,
      coalesce((select count(*) from public.fr_days d where d.user_id = x.id and d.noted and d.day between p_from and current_date + 1), 0)::integer
    from (values (u), (p_user)) x(id);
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
alter table public.fr_notifs drop constraint if exists fr_notifs_kind_check;
alter table public.fr_notifs add constraint fr_notifs_kind_check check (kind in ('request', 'accept', 'reaction', 'comment', 'reply', 'nudge', 'defi', 'defi_ok'));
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
  if p_ok then update public.fr_defis set status = 'active', starts = case when p_day between current_date - 1 and current_date + 1 then p_day else current_date end where id = p_id; perform fr_priv.notify(d.a, 'defi_ok', me, null, null, null);
  else update public.fr_defis set status = 'declined' where id = p_id; end if;
end $$;
create or replace function public.fr_defi_answer(p_id uuid, p_ok boolean, p_day date default null) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_defi_answer(p_id, p_ok, p_day); $$;

-- arrêter un défi (en attente ou en cours), par l'un ou l'autre
create or replace function fr_priv.fr_defi_stop(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.fr_defis set status = 'cancelled' where id = p_id and auth.uid() in (a, b) and status in ('pending', 'active');
  if not found then raise exception 'introuvable'; end if;
end $$;
create or replace function public.fr_defi_stop(p_id uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_defi_stop(p_id); $$;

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
      case when l.starts is null then 0 when l.kind = 'seances'
        then coalesce((select sum(x.seances) from public.fr_days x where x.user_id = u and x.day >= l.starts and x.day < l.starts + l.days), 0)
        else coalesce((select count(*) from public.fr_days x where x.user_id = u and x.noted and x.day >= l.starts and x.day < l.starts + l.days), 0) end::integer,
      case when l.starts is null then 0 when l.kind = 'seances'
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
