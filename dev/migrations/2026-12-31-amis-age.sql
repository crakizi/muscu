-- ============================================================================
-- AMIS : l'âge (questions O6 réglées le 31/12/2026). Amis s'ouvre dès 16 ans, ou à l'âge du pays s'il est plus haut.
-- PAS INSTALLÉ : à installer seulement avec l'accord du propriétaire du projet, après 2026-12-31-amis-copies.sql, juste avant 2026-12-31-amis-acces.sql (le dernier).
-- À relancer aussi après tout autre fichier d'Amis relancé (il remet le contrôle de l'âge dans les portes recréées). Relançable.
-- La même chose est à la fin de ../schema.sql. Testé : ../testamis_sql.mjs (partie « âge »).
--
-- Ce qui est gardé, et seulement ça (fr_priv.ages) :
--   · 16 ans ou plus (ou l'âge du pays) au moment de la réponse : une ligne sans date (« ok_from » vide). Ni la date de naissance, ni l'âge, ni le pays.
--   · plus jeune : le jour où Amis s'ouvrira (« ok_from »), le 1er du mois après l'anniversaire, pour l'ouvrir tout seul ce jour-là.
--     Arrondi au mois : il ne redonne pas la date de naissance.
-- La date de naissance sert au calcul puis n'est gardée nulle part (ni ici, ni dans l'app). Le pays sert à choisir l'âge, il n'est pas gardé.
-- ============================================================================

-- l'âge par pays : 16 par défaut ; une ligne seulement pour un pays qui demande plus (ou à surveiller). Facile à changer :
--   insert into fr_priv.age_pays values ('XX', 18, 'source') on conflict (pays) do update set age = excluded.age, source = excluded.source;
create table if not exists fr_priv.age_pays (
  pays text primary key check (pays ~ '^[A-Z]{2}$'),
  age integer not null check (age between 16 and 21),
  source text not null default ''
);
alter table fr_priv.age_pays enable row level security;
revoke all on fr_priv.age_pays from public, anon, authenticated;
-- relevé du 31/12/2026 : aucun pays connu n'impose plus de 16 ans pour un réseau entre amis (voir .private/securite/age-par-pays-2026-12-31.md).
-- Les lignes ci-dessous valent 16 et disent seulement d'où vient le chiffre ; à mettre à jour si une loi change.
insert into fr_priv.age_pays (pays, age, source) values
  ('AU', 16, 'Online Safety Amendment (Social Media Minimum Age) Act 2024, en vigueur le 10/12/2025'),
  ('MY', 16, 'Online Safety Act 2025, codes de la MCMC, 01/06/2026'),
  ('ID', 16, 'PP 17/2025 (PP Tunas), 28/03/2026 : 16-17 ans avec accord d''un parent pour les services à haut risque, à vérifier'),
  ('BR', 16, 'Lei 15.211/2025 (ECA Digital), art. 24 : compte des moins de 16 ans lié à un responsable')
on conflict (pays) do nothing;

create or replace function fr_priv.age_min(p_pays text) returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(16, coalesce((select a.age from fr_priv.age_pays a where a.pays = upper(left(coalesce(p_pays, ''), 2))), 16));
$$;
revoke all on function fr_priv.age_min(text) from public, anon, authenticated;

create table if not exists fr_priv.ages (
  user_id uuid primary key references auth.users on delete cascade,
  ok_from date -- vide : l'âge est atteint ; sinon : le jour où Amis s'ouvre
);
alter table fr_priv.ages enable row level security;
revoke all on fr_priv.ages from public, anon, authenticated;

create or replace function fr_priv.age_ok(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from fr_priv.ages a where a.user_id = u and (a.ok_from is null or a.ok_from <= current_date));
$$;
revoke all on function fr_priv.age_ok(uuid) from public, anon, authenticated;

-- la porte : chaque fonction d'Amis commence par elle (voir plus bas) ; le tableau de bord (pas de compte) passe
create or replace function fr_priv.age_gate() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not fr_priv.age_ok(auth.uid()) then raise exception 'amis_age'; end if;
end $$;
revoke all on function fr_priv.age_gate() from public, anon;
grant execute on function fr_priv.age_gate() to authenticated;

-- donner sa date de naissance : renvoie l'âge calculé, l'âge demandé, et le jour d'ouverture si c'est trop tôt.
-- Corriger une erreur : la redonner (5 fois par jour au plus). Rien d'autre n'est gardé.
create or replace function fr_priv.fr_age_set(p_birth date, p_pays text) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); m integer; a integer; f date;
begin
  if me is null then raise exception 'impossible'; end if;
  if p_birth is null or p_birth > current_date or p_birth < date '1900-01-01' then raise exception 'date impossible'; end if;
  perform fr_priv.compter('age', 5);
  m := fr_priv.age_min(p_pays);
  a := extract(year from age(current_date, p_birth))::integer;
  -- trop jeune : Amis s'ouvre le 1er du mois qui suit l'anniversaire. Arrondi exprès : le jour gardé ne redonne pas la date de naissance.
  f := case when a >= m then null else (date_trunc('month', p_birth + make_interval(years => m)) + interval '1 month')::date end;
  insert into fr_priv.ages (user_id, ok_from) values (me, f) on conflict (user_id) do update set ok_from = excluded.ok_from;
  return json_build_object('ok', f is null, 'age', a, 'min', m, 'from', f);
end $$;
revoke all on function fr_priv.fr_age_set(date, text) from public, anon;
grant execute on function fr_priv.fr_age_set(date, text) to authenticated;
create or replace function public.fr_age_set(p_birth date, p_pays text) returns json
language sql security invoker set search_path = '' as $$ select fr_priv.fr_age_set(p_birth, p_pays); $$;
revoke all on function public.fr_age_set(date, text) from public, anon;
grant execute on function public.fr_age_set(date, text) to authenticated;

-- où j'en suis (sans rien révéler de plus que ce que j'ai donné) : { set, ok, from, min }
create or replace function fr_priv.fr_age_state(p_pays text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('set', a.user_id is not null, 'ok', fr_priv.age_ok(auth.uid()), 'from', a.ok_from, 'min', fr_priv.age_min(p_pays))
  from (select 1) x left join fr_priv.ages a on a.user_id = auth.uid();
$$;
revoke all on function fr_priv.fr_age_state(text) from public, anon;
grant execute on function fr_priv.fr_age_state(text) to authenticated;
create or replace function public.fr_age_state(p_pays text) returns json
language sql stable security invoker set search_path = '' as $$ select fr_priv.fr_age_state(p_pays); $$;
revoke all on function public.fr_age_state(text) from public, anon;
grant execute on function public.fr_age_state(text) to authenticated;

-- écrire directement dans les tables d'Amis (sans passer par une fonction) : même contrôle. Les fonctions du serveur, elles, sont contrôlées à leur porte.
create or replace function fr_priv.age_trg() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if current_user = 'authenticated' then perform fr_priv.age_gate(); end if;
  return new;
end $$;
revoke all on function fr_priv.age_trg() from public, anon;
grant execute on function fr_priv.age_trg() to authenticated;
do $$ declare t text; begin
  foreach t in array array['fr_profiles', 'fr_shares', 'fr_reactions', 'fr_comment_reactions', 'fr_comments', 'fr_push_subs'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_age', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function fr_priv.age_trg()', t || '_age', t);
  end loop;
end $$;

-- chaque porte d'Amis (fonctions public.fr_…) commence par le contrôle de l'âge, sauf : donner son âge, savoir où on en est, quitter Amis,
-- et « suis-je dans la liste d'accès ? » (fichier 2026-12-31-amis-acces.sql).
-- Relancer ce fichier après un autre fichier d'Amis remet le contrôle dans les portes que celui-ci a recréées.
do $$ declare r record; d text; i integer; j integer; begin
  for r in select p.oid, l.lanname from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
           where n.nspname = 'public' and p.proname like 'fr\_%' and p.proname not in ('fr_age_set', 'fr_age_state', 'fr_leave', 'fr_acces_state') loop
    d := pg_get_functiondef(r.oid);
    if position('fr_priv.age_gate()' in d) > 0 then continue; end if;
    i := position('$function$' in d); if i = 0 then raise exception 'porte sans corps lisible : %', r.oid::regprocedure; end if;
    if r.lanname = 'sql' then
      d := left(d, i + 9) || ' select fr_priv.age_gate();' || substr(d, i + 10);
    elsif r.lanname = 'plpgsql' then
      j := regexp_instr(d, '\mbegin\M', i + 10, 1, 0, 'i'); -- le premier mot « begin » du corps
      if j = 0 then raise exception 'porte sans begin : %', r.oid::regprocedure; end if;
      d := left(d, j + 4) || ' perform fr_priv.age_gate();' || substr(d, j + 5);
    else raise exception 'porte d''un langage inconnu : %', r.oid::regprocedure;
    end if;
    execute d;
  end loop;
end $$;
