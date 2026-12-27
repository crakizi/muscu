-- État complet voulu de la base (24/12/2026), avec les corrections de dev/migrations : pour une base neuve, ce fichier puis
-- supprimer-compte.sql. La base en service se corrige avec dev/migrations, un fichier à la fois. Relançable, ne supprime aucune donnée.
begin;
create table if not exists public.docs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  data jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  server_ts timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists docs_sync_idx on public.docs (user_id, server_ts);
drop trigger if exists docs_touch on public.docs;

-- ---------- droits et règles ----------
-- la table : rien pour un visiteur ; pour une personne connectée, les 4 droits utiles (plus de TRUNCATE, TRIGGER, REFERENCES)
revoke all on public.docs from public, anon, authenticated;
grant select, insert, update, delete on public.docs to authenticated;
alter table public.docs enable row level security;
-- une règle par action ; (select auth.uid()) est calculé une fois par requête au lieu d'une fois par ligne
drop policy if exists "chacun ses donnees" on public.docs;
drop policy if exists "docs lire" on public.docs;
drop policy if exists "docs ajouter" on public.docs;
drop policy if exists "docs modifier" on public.docs;
drop policy if exists "docs effacer" on public.docs;
create policy "docs lire" on public.docs for select to authenticated using ((select auth.uid()) = user_id);
create policy "docs ajouter" on public.docs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "docs modifier" on public.docs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "docs effacer" on public.docs for delete to authenticated using ((select auth.uid()) = user_id);
-- la fonction de l'horodatage : chemin de recherche vide (avertissement « search_path » de Supabase), pas appelable de l'extérieur
do $$ begin if to_regprocedure('public.docs_touch()') is null then create function public.docs_touch() returns trigger language plpgsql set search_path = '' as 'begin return new; end'; end if; end $$; -- le vrai contenu est plus bas (limites)
revoke all on function public.docs_touch() from public, anon, authenticated;
-- les futures tables et fonctions naissent fermées : on ouvre ensuite ce qu'il faut, à la main
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;
create trigger docs_touch before insert or update on public.docs for each row execute function public.docs_touch();

-- ---------- limites par compte (1 Mo par document, 20 000 documents, 25 Mo) ----------
create schema if not exists private; -- jamais exposé par l'API
revoke all on schema private from public, anon;

-- un document : nom court, contenu de 1 Mo au plus
create or replace function public.docs_touch() returns trigger language plpgsql set search_path = '' as $$
declare o bigint := octet_length(new.id) + coalesce(octet_length(new.data::text), 0);
begin
  if char_length(new.id) > 200 then raise exception 'nom de document trop long' using errcode = 'PT413'; end if;
  if octet_length(new.data::text) > 1048576 then raise exception 'document trop gros' using errcode = 'PT413'; end if;
  -- une seule demande n'écrit pas plus de 64 Mo : une réécriture géante s'arrête en route (un envoi normal compte double : ajout, puis changement)
  if current_user = 'authenticated' then
    o := o + coalesce(nullif(current_setting('docs.ecrit', true), ''), '0')::bigint;
    if o > 67108864 then raise exception 'compte plein' using errcode = 'PT413'; end if;
    perform set_config('docs.ecrit', o::text, true);
  end if;
  new.server_ts = pg_catalog.clock_timestamp(); return new;
end $$;
revoke all on function public.docs_touch() from public, anon, authenticated;

-- le compteur d'un compte : tenu à jour par la base, invisible de l'extérieur
create table if not exists private.docs_usage (
  user_id uuid primary key references auth.users on delete cascade,
  n bigint not null default 0,
  octets bigint not null default 0
);
alter table private.docs_usage enable row level security; -- aucune règle : personne ne lit ni n'écrit, sauf la fonction ci-dessous
revoke all on private.docs_usage from public, anon, authenticated;

create or replace function private.docs_compte() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if tg_op = 'DELETE' then -- pas d'ajout ici : à la suppression d'un compte, sa ligne de compteur part aussi
    update private.docs_usage u set n = greatest(0, u.n - d.n), octets = greatest(0, u.octets - d.o)
      from (select user_id, count(*) n, coalesce(sum(octet_length(id) + coalesce(octet_length(data::text), 0)), 0) o from avant group by user_id) d where u.user_id = d.user_id;
    return null;
  end if;
  if tg_op = 'INSERT' then
    for r in select user_id, count(*)::bigint n, coalesce(sum(octet_length(id) + coalesce(octet_length(data::text), 0)), 0)::bigint o from apres group by user_id order by user_id loop
      insert into private.docs_usage as u (user_id, n, octets) values (r.user_id, r.n, r.o) on conflict (user_id) do update set n = u.n + excluded.n, octets = u.octets + excluded.octets;
      if r.n > 0 and exists (select 1 from private.docs_usage u where u.user_id = r.user_id and (u.n > 20000 or (u.octets > 26214400 and r.o > 0))) then raise exception 'compte plein' using errcode = 'PT413'; end if;
    end loop;
  else
    for r in select coalesce(a.user_id, b.user_id) user_id, coalesce(a.n, 0) - coalesce(b.n, 0) n, coalesce(a.o, 0) - coalesce(b.o, 0) o
      from (select user_id, count(*)::bigint n, coalesce(sum(octet_length(id) + coalesce(octet_length(data::text), 0)), 0)::bigint o from apres group by user_id) a
      full join (select user_id, count(*)::bigint n, coalesce(sum(octet_length(id) + coalesce(octet_length(data::text), 0)), 0)::bigint o from avant group by user_id) b on a.user_id = b.user_id order by 1 loop
      insert into private.docs_usage as u (user_id, n, octets) values (r.user_id, greatest(0, r.n), greatest(0, r.o)) on conflict (user_id) do update set n = greatest(0, u.n + r.n), octets = greatest(0, u.octets + r.o);
      if r.o > 0 and exists (select 1 from private.docs_usage u where u.user_id = r.user_id and u.octets > 26214400) then raise exception 'compte plein' using errcode = 'PT413'; end if;
    end loop;
  end if;
  return null;
end $$;
revoke all on function private.docs_compte() from public, anon, authenticated;
drop trigger if exists docs_compte_i on public.docs;
drop trigger if exists docs_compte_u on public.docs;
drop trigger if exists docs_compte_d on public.docs;
create trigger docs_compte_i after insert on public.docs referencing new table as apres for each statement execute function private.docs_compte();
create trigger docs_compte_u after update on public.docs referencing old table as avant new table as apres for each statement execute function private.docs_compte();
create trigger docs_compte_d after delete on public.docs referencing old table as avant for each statement execute function private.docs_compte();
-- ce qui existe déjà est compté (un compte devenu vide repart de zéro)
update private.docs_usage set n = 0, octets = 0;
insert into private.docs_usage (user_id, n, octets) select user_id, count(*), coalesce(sum(octet_length(id) + coalesce(octet_length(data::text), 0)), 0) from public.docs group by user_id
  on conflict (user_id) do update set n = excluded.n, octets = excluded.octets;

-- ---------- connexion à Spotify : installée le 22/11, pas en service, FERMÉE ----------
-- « payload » contient les jetons Spotify d'une personne (accès et renouvellement), déposés par la page de retour de Safari et repris une seule
-- fois par l'app, effacés au bout de 10 minutes. La table et la fonction sont décrites ici telles qu'installées, puis tous les droits retirés.
create table if not exists public.spotify_link (id text primary key, payload jsonb not null, created_at timestamptz not null default now());
create or replace function public.take_spotify_link(link_id text) returns jsonb language plpgsql set search_path = public as $$
declare p jsonb;
begin
  delete from spotify_link where created_at < now() - interval '10 minutes';
  delete from spotify_link where id = link_id returning payload into p;
  return p;
end $$;
do $$ begin
  if to_regclass('public.spotify_link') is not null then
    alter table public.spotify_link enable row level security;
    drop policy if exists "depot anonyme" on public.spotify_link;
    revoke all on public.spotify_link from public, anon, authenticated;
  end if;
  if to_regprocedure('public.take_spotify_link(text)') is not null then
    revoke all on function public.take_spotify_link(text) from public, anon, authenticated;
    alter function public.take_spotify_link(text) security invoker;
  end if;
end $$;
commit;
