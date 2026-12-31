-- ============================================================================
-- AMIS : l'essai avec une liste de comptes (accord du propriétaire du projet, 31/12/2026). Amis s'ouvre seulement aux comptes de la liste.
-- PAS INSTALLÉ : à installer seulement avec l'accord du propriétaire du projet, TOUT À LA FIN, après 2026-12-31-amis-age.sql.
-- À relancer aussi après tout autre fichier d'Amis relancé (il remet le contrôle dans les portes recréées). Relançable.
-- La même chose est à la fin de ../schema.sql. Testé : ../testamis_sql.mjs (partie « liste d'accès »).
--
-- La liste (fr_priv.acces) : l'identifiant du compte, la date d'ajout, une note courte. Personne ne la lit ni ne l'écrit depuis l'app :
-- seule l'équipe, dans l'éditeur SQL du serveur. Liste vide = Amis fermé pour tout le monde.
-- Hors liste, tout est refusé : chaque porte public.fr_… (sauf « quitter Amis » et « suis-je dans la liste ? »), chaque écriture directe
-- dans les tables d'Amis, chaque lecture directe de ces tables, et les photos d'Amis (lire, envoyer, remplacer ; effacer les siennes reste
-- possible, pour pouvoir supprimer son compte).
--
-- Ajouter quelqu'un (équipe seulement, éditeur SQL) :  select fr_priv.acces_ajouter('adresse@du.compte', 'note');
--   ou par identifiant de compte :                     select fr_priv.acces_ajouter('00000000-0000-0000-0000-000000000000', 'note');
-- Retirer :                                             select fr_priv.acces_retirer('adresse@du.compte');
-- Voir la liste :                                       select a.user_id, a.added_at, a.note from fr_priv.acces a order by a.added_at;
-- ============================================================================

create table if not exists fr_priv.acces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now(),
  note text not null default '' check (length(note) <= 80)
);
alter table fr_priv.acces enable row level security;
revoke all on fr_priv.acces from public, anon, authenticated;

-- le compte connecté est-il dans la liste ? (jamais pour un autre compte : on ne peut pas savoir si quelqu'un d'autre y est)
create or replace function fr_priv.acces_moi() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (select 1 from fr_priv.acces a where a.user_id = auth.uid());
$$;
revoke all on function fr_priv.acces_moi() from public, anon;
grant execute on function fr_priv.acces_moi() to authenticated;

create or replace function fr_priv.acces_gate() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not fr_priv.acces_moi() then raise exception 'amis_ferme'; end if;
end $$;
revoke all on function fr_priv.acces_gate() from public, anon;
grant execute on function fr_priv.acces_gate() to authenticated;

-- la seule porte de plus : « Amis est-il ouvert pour moi ? » (oui / non, rien d'autre)
create or replace function public.fr_acces_state() returns json
language sql stable security invoker set search_path = '' as $$ select json_build_object('ok', fr_priv.acces_moi()); $$;
revoke all on function public.fr_acces_state() from public, anon;
grant execute on function public.fr_acces_state() to authenticated;

-- la liste et l'âge ensemble : ce que demandent les règles des tables et des photos (la porte, elle, contrôle les deux à la suite)
create or replace function fr_priv.acces_age_moi() returns boolean
language sql stable security definer set search_path = '' as $$
  select fr_priv.acces_moi() and fr_priv.age_ok(auth.uid());
$$;
revoke all on function fr_priv.acces_age_moi() from public, anon;
grant execute on function fr_priv.acces_age_moi() to authenticated;

-- un compte retiré de la liste, ou sans l'âge (pas donné, trop jeune, corrigé en mineur), est caché à tout le monde, comme un blocage :
-- recherche, suggestions, demandes, amis, fil, groupes, défis, repas. Rien n'est effacé : remis dans la liste, il réapparaît.
create or replace function fr_priv.masque(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select u is not null and (not exists (select 1 from fr_priv.acces a where a.user_id = u) or not fr_priv.age_ok(u));
$$;
revoke all on function fr_priv.masque(uuid) from public, anon, authenticated;
-- fr_priv.blocked (base du 25/12) : le même blocage, plus les comptes cachés. À garder dans ce fichier, qui passe en dernier.
create or replace function fr_priv.blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fr_blocks k where (k.blocker = a and k.blocked = b) or (k.blocker = b and k.blocked = a))
    or fr_priv.masque(a) or fr_priv.masque(b);
$$;

-- équipe seulement : ajouter ou retirer un compte, par adresse e-mail ou par identifiant de compte
create or replace function fr_priv.acces_qui(p_qui text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare u uuid; q text := btrim(coalesce(p_qui, ''));
begin
  if q ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then select x.id into u from auth.users x where x.id = q::uuid;
  elsif position('@' in q) > 1 then select x.id into u from auth.users x where lower(x.email) = lower(q);
  end if;
  if u is null then raise exception 'compte introuvable'; end if;
  return u;
end $$;
revoke all on function fr_priv.acces_qui(text) from public, anon, authenticated;
create or replace function fr_priv.acces_ajouter(p_qui text, p_note text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := fr_priv.acces_qui(p_qui);
begin
  insert into fr_priv.acces (user_id, note) values (u, left(coalesce(p_note, ''), 80)) on conflict (user_id) do update set note = excluded.note;
  return u;
end $$;
revoke all on function fr_priv.acces_ajouter(text, text) from public, anon, authenticated;
create or replace function fr_priv.acces_retirer(p_qui text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := fr_priv.acces_qui(p_qui);
begin
  delete from fr_priv.acces a where a.user_id = u;
  return found;
end $$;
revoke all on function fr_priv.acces_retirer(text) from public, anon, authenticated;

-- écritures directes dans les tables d'Amis : refusées hors liste (les portes, qui écrivent avec les droits du serveur, ne sont pas visées)
create or replace function fr_priv.acces_trg() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if current_user = 'authenticated' then perform fr_priv.acces_gate(); end if;
  return new;
end $$;
revoke all on function fr_priv.acces_trg() from public, anon;
grant execute on function fr_priv.acces_trg() to authenticated;

-- toutes les tables public.fr_… : une règle « restrictive » (elle s'ajoute aux autres, ne peut qu'enlever) et le déclencheur
do $$ declare t text; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'fr\_%' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "fr acces" on public.%I', t);
    execute format('create policy "fr acces" on public.%I as restrictive for all to authenticated using ((select fr_priv.acces_age_moi())) with check ((select fr_priv.acces_age_moi()))', t);
    execute format('drop trigger if exists %I on public.%I', t || '_acces', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function fr_priv.acces_trg()', t || '_acces', t);
  end loop;
end $$;

-- photos d'Amis : lire, envoyer, remplacer seulement dans la liste ; effacer les siennes reste possible (suppression du compte)
drop policy if exists "fr photos acces lecture" on storage.objects;
create policy "fr photos acces lecture" on storage.objects as restrictive for select to authenticated using (bucket_id <> 'fr-photos' or (select fr_priv.acces_age_moi())
  or (storage.foldername(name))[1] = (select auth.uid())::text); -- ses propres photos restent visibles pour soi : sans ça, on ne pourrait pas les effacer
drop policy if exists "fr photos acces envoi" on storage.objects;
create policy "fr photos acces envoi" on storage.objects as restrictive for insert to authenticated with check (bucket_id <> 'fr-photos' or (select fr_priv.acces_age_moi()));
drop policy if exists "fr photos acces remplacer" on storage.objects;
create policy "fr photos acces remplacer" on storage.objects as restrictive for update to authenticated using (bucket_id <> 'fr-photos' or (select fr_priv.acces_age_moi())) with check (bucket_id <> 'fr-photos' or (select fr_priv.acces_age_moi()));

-- chaque porte d'Amis (fonctions public.fr_…) commence par le contrôle de la liste, sauf : quitter Amis, savoir si on est dans la liste.
-- Il passe avant le contrôle de l'âge. Relancer ce fichier après un autre fichier d'Amis remet le contrôle dans les portes recréées.
do $$ declare r record; d text; i integer; j integer; begin
  for r in select p.oid, l.lanname from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
           where n.nspname = 'public' and p.proname like 'fr\_%' and p.proname not in ('fr_acces_state', 'fr_leave') loop
    d := pg_get_functiondef(r.oid);
    if position('fr_priv.acces_gate()' in d) > 0 then continue; end if;
    i := position('$function$' in d); if i = 0 then raise exception 'porte sans corps lisible : %', r.oid::regprocedure; end if;
    if r.lanname = 'sql' then
      d := left(d, i + 9) || ' select fr_priv.acces_gate();' || substr(d, i + 10);
    elsif r.lanname = 'plpgsql' then
      j := regexp_instr(d, '\mbegin\M', i + 10, 1, 0, 'i'); -- le premier mot « begin » du corps
      if j = 0 then raise exception 'porte sans begin : %', r.oid::regprocedure; end if;
      d := left(d, j + 4) || ' perform fr_priv.acces_gate();' || substr(d, j + 5);
    else raise exception 'porte d''un langage inconnu : %', r.oid::regprocedure;
    end if;
    execute d;
  end loop;
end $$;
