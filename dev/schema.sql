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


-- ============================================================================
-- AMIS (lot 2, 05/12/2026) — installé sur Supabase le 25/12/2026 avec l'accord de Vuthy (migration amis_base). Relançable, avec son accord.
-- Remplace la partie AMIS du lot 1 (22/11, jamais exécutée) : mêmes tables, des colonnes et des tables en plus.
-- Ne modifie pas la table docs : les données personnelles restent visibles par leur seul propriétaire.
-- Prérequis : Authentication → Sign In / Providers → Email → « Allow new users to sign up » activé.
-- Règles :
--   · un ami ne lit une publication que si l'amitié est acceptée ; « Moi seul » n'est jamais envoyé au serveur ;
--   · bloquer = plus rien de visible dans les deux sens (publications, réactions, commentaires, relances) ;
--   · personne ne peut lister tous les comptes : recherche par pseudo (3 caractères minimum, 10 résultats au plus),
--     amis d'amis, contacts (seulement si les deux personnes ont activé l'option, numéros hachés sur l'appareil) ;
--   · jamais sur le serveur : poids, mensurations, photos du corps, calories du jour, pas, santé, notes perso.
-- Toutes les fonctions aux pleins pouvoirs (« security definer ») sont dans le schéma fr_priv, pas exposé par l'API (règle 8
-- de docs/securite.md). Dans public il n'y a que des portes « invoker », réservées aux comptes connectés : elles ont les
-- droits de la personne et appellent la vraie fonction, qui vérifie auth.uid().
-- Limites par compte (règle 10) : fr_priv.compter (par jour), fr_priv.limite_partages et fr_priv.photo_ok (au total).
-- ============================================================================

-- ---------- Tables ----------
create table if not exists public.fr_profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  pseudo text not null,
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  is_public boolean not null default false, -- lot 1 ; plus utilisé (pas de profil public pour l'instant)
  updated_at timestamptz not null default now()
);
alter table public.fr_profiles add column if not exists name text;
alter table public.fr_profiles add column if not exists city text;
alter table public.fr_profiles add column if not exists prefs jsonb not null default '{}'::jsonb;
alter table public.fr_profiles alter column code set default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
alter table public.fr_profiles drop constraint if exists fr_profiles_pseudo_check;
alter table public.fr_profiles drop constraint if exists fr_pseudo_ok;
alter table public.fr_profiles add constraint fr_pseudo_ok check (pseudo ~ '^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$') not valid;
alter table public.fr_profiles drop constraint if exists fr_name_ok;
alter table public.fr_profiles add constraint fr_name_ok check (name is null or char_length(btrim(name)) between 1 and 40) not valid;
alter table public.fr_profiles drop constraint if exists fr_city_ok;
alter table public.fr_profiles add constraint fr_city_ok check (city is null or char_length(city) <= 40) not valid;
alter table public.fr_profiles drop constraint if exists fr_prefs_ok;
alter table public.fr_profiles add constraint fr_prefs_ok check (jsonb_typeof(prefs) = 'object' and octet_length(prefs::text) < 2000) not valid;
create unique index if not exists fr_profiles_pseudo_idx on public.fr_profiles (lower(pseudo));

create table if not exists public.fr_links (
  requester uuid not null references auth.users on delete cascade,
  target uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, target),
  check (requester <> target)
);
create index if not exists fr_links_target_idx on public.fr_links (target, requester);
-- une seule demande par paire (A→B et B→A envoyées au même instant : la 2e est refusée par l'index, fr_priv.ask accepte alors la 1re)
create unique index if not exists fr_links_pair_idx on public.fr_links (least(requester, target), greatest(requester, target));

create table if not exists public.fr_blocks (
  blocker uuid not null references auth.users on delete cascade,
  blocked uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists fr_blocks_blocked_idx on public.fr_blocks (blocked, blocker);

-- Publications : copie figée (séance, record, programme, recette, repas, diète). L'id vient de l'appareil (file d'attente
-- hors ligne : un envoi répété ne crée pas de doublon).
create table if not exists public.fr_shares (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  section text not null check (section in ('food', 'sport')),
  kind text not null,
  ref text,
  title text not null check (char_length(title) <= 120),
  summary text check (char_length(summary) <= 200),
  payload jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.fr_shares add column if not exists updated_at timestamptz;
alter table public.fr_shares add column if not exists photo text;
-- vraie taille du texte (pas la taille compressée sur le disque) ; octets : place prise, sert à la limite par compte
alter table public.fr_shares drop constraint if exists fr_shares_payload_check;
alter table public.fr_shares drop constraint if exists fr_shares_taille;
alter table public.fr_shares add constraint fr_shares_taille check (octet_length(payload::text) < 200000 and (ref is null or char_length(ref) <= 300)) not valid;
alter table public.fr_shares add column if not exists octets integer generated always as (octet_length(payload::text)) stored;
alter table public.fr_shares drop constraint if exists fr_shares_kind_check;
alter table public.fr_shares add constraint fr_shares_kind_check check (kind in ('workout', 'record', 'program', 'recipe', 'meal', 'diet'));
alter table public.fr_shares drop constraint if exists fr_shares_photo_ok;
alter table public.fr_shares add constraint fr_shares_photo_ok check (photo is null or (photo ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$' and split_part(photo, '/', 1) = owner::text));
create index if not exists fr_shares_owner_idx on public.fr_shares (owner, created_at desc);
create index if not exists fr_shares_photo_idx on public.fr_shares (photo) where photo is not null;

-- Réactions : une par personne et par publication (modifiable).
create table if not exists public.fr_reactions (
  share_id uuid not null references public.fr_shares on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  emoji text not null check (emoji = any (array['🔥','💪','👏','😮','😂','❤️','🙌','🏆','🤯','👀','💯','😅','🥵','🫡','🤝','👍'])),
  created_at timestamptz not null default now(),
  primary key (share_id, user_id)
);

-- Commentaires et réponses (un seul niveau de réponse).
create table if not exists public.fr_comments (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.fr_shares on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  parent_id uuid references public.fr_comments on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists fr_comments_share_idx on public.fr_comments (share_id, created_at);
create index if not exists fr_comments_user_idx on public.fr_comments (user_id);

-- Réactions sur un commentaire (une par personne et par commentaire).
create table if not exists public.fr_comment_reactions (
  comment_id uuid not null references public.fr_comments on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  emoji text not null check (emoji = any (array['🔥','💪','👏','😮','😂','❤️','🙌','🏆','🤯','👀','💯','😅','🥵','🫡','🤝','👍'])),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

-- Relances (« Flemme ») : une par ami et par jour au maximum.
create table if not exists public.fr_nudges (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null default auth.uid() references auth.users on delete cascade,
  to_user uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  seen boolean not null default false,
  created_at timestamptz not null default now(),
  unique (from_user, to_user, day),
  check (from_user <> to_user)
);
create index if not exists fr_nudges_to_idx on public.fr_nudges (to_user, created_at desc);

-- Signalements (lus seulement depuis le tableau de bord Supabase).
create table if not exists public.fr_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid() references auth.users on delete cascade,
  target_user uuid references auth.users on delete set null,
  share_id uuid references public.fr_shares on delete set null,
  comment_id uuid references public.fr_comments on delete set null,
  reason text check (char_length(reason) <= 300),
  created_at timestamptz not null default now()
);

-- Contacts : empreintes (SHA-256) calculées sur l'appareil, jamais de numéro en clair, jamais lues par un autre compte.
create table if not exists public.fr_phones (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  h text not null check (h ~ '^[0-9a-f]{64}$')
);
create index if not exists fr_phones_h_idx on public.fr_phones (h);
create table if not exists public.fr_contacts (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  h text not null check (h ~ '^[0-9a-f]{64}$'),
  primary key (user_id, h)
);
create index if not exists fr_contacts_h_idx on public.fr_contacts (h);

-- Notifications dans l'app (pastille) ; remplies par le serveur, jamais par l'app.
create table if not exists public.fr_notifs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('request', 'accept', 'reaction', 'comment', 'reply', 'nudge')),
  actor uuid references auth.users on delete cascade,
  share_id uuid references public.fr_shares on delete cascade,
  comment_id uuid references public.fr_comments on delete cascade,
  emoji text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists fr_notifs_user_idx on public.fr_notifs (user_id, created_at desc);

-- Notifications web (plus tard, voir supabase/functions/fr-push) : abonnements du navigateur.
create table if not exists public.fr_push_subs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text not null check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now(),
  primary key (user_id, endpoint)
);

-- ---------- Fonctions d'aide (schéma non exposé) ----------
create schema if not exists fr_priv;
revoke all on schema fr_priv from public, anon;
grant usage on schema fr_priv to authenticated;

-- ---------- Limites par compte ----------
-- Combien de fois aujourd'hui (une ligne par compte et par sorte d'action, remise à 1 chaque jour) ; invisible de l'extérieur.
create table if not exists fr_priv.compteurs (
  user_id uuid not null references auth.users on delete cascade,
  k text not null,
  jour date not null default current_date,
  n integer not null default 0,
  primary key (user_id, k)
);
alter table fr_priv.compteurs enable row level security; -- aucune règle : seule la fonction ci-dessous y touche
revoke all on fr_priv.compteurs from public, anon, authenticated;
create or replace function fr_priv.compter(p_k text, p_max integer) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); x integer;
begin
  if me is null then return; end if; -- tableau de bord Supabase
  insert into fr_priv.compteurs as c (user_id, k, jour, n) values (me, p_k, current_date, 1)
    on conflict (user_id, k) do update set n = case when c.jour = current_date then c.n + 1 else 1 end, jour = current_date returning c.n into x;
  if x > p_max then raise exception 'limite du jour atteinte : réessaie demain'; end if;
end $$;
-- compte chaque ajout (un renvoi du même id ne compte pas : le déclencheur est « after insert ») ; arguments : sorte, maximum par jour
create or replace function fr_priv.limite_jour() returns trigger
language plpgsql security definer set search_path = '' as $$ begin perform fr_priv.compter(tg_argv[0], tg_argv[1]::integer); return null; end $$;
drop trigger if exists fr_reactions_limite on public.fr_reactions;
create trigger fr_reactions_limite after insert on public.fr_reactions for each row execute function fr_priv.limite_jour('reaction', '300');
drop trigger if exists fr_comments_limite on public.fr_comments;
create trigger fr_comments_limite after insert on public.fr_comments for each row execute function fr_priv.limite_jour('commentaire', '200');
drop trigger if exists fr_comment_reactions_limite on public.fr_comment_reactions;
create trigger fr_comment_reactions_limite after insert on public.fr_comment_reactions for each row execute function fr_priv.limite_jour('reaction_com', '300');
drop trigger if exists fr_reports_limite on public.fr_reports;
create trigger fr_reports_limite after insert on public.fr_reports for each row execute function fr_priv.limite_jour('signalement', '20');
drop trigger if exists fr_links_limite on public.fr_links;
create trigger fr_links_limite after insert on public.fr_links for each row execute function fr_priv.limite_jour('demande', '50');
drop trigger if exists fr_push_limite on public.fr_push_subs;
create trigger fr_push_limite after insert on public.fr_push_subs for each row execute function fr_priv.limite_jour('appareil', '10');
-- publications : par jour, et au total (nombre et place prise) ; une modification qui n'alourdit pas passe toujours
create or replace function fr_priv.limite_partages() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c bigint; o bigint;
begin
  if tg_op = 'INSERT' then perform fr_priv.compter('publication', 200);
  elsif new.octets <= old.octets then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended('fr_shares:' || new.owner::text, 0)); -- deux envois en même temps : l'un attend l'autre
  select count(*), coalesce(sum(s.octets), 0) into c, o from public.fr_shares s where s.owner = new.owner;
  if c > 5000 or o > 20971520 then raise exception 'espace Amis plein : supprime d''anciennes publications'; end if;
  return null;
end $$;
drop trigger if exists fr_shares_limite on public.fr_shares;
create trigger fr_shares_limite after insert or update on public.fr_shares for each row execute function fr_priv.limite_partages();
-- photo envoyée : mon dossier, le bon nom, 300 photos au plus (remplacer une photo déjà là reste possible)
create or replace function fr_priv.photo_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and p_name ~ ('^' || auth.uid()::text || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$')
    and (exists (select 1 from storage.objects o where o.bucket_id = 'fr-photos' and o.name = p_name)
      or (select count(*) from storage.objects o where o.bucket_id = 'fr-photos' and o.name like auth.uid()::text || '/%') < 300);
$$;

create or replace function fr_priv.blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fr_blocks k where (k.blocker = a and k.blocked = b) or (k.blocker = b and k.blocked = a));
$$;
-- amitié acceptée, et personne n'a bloqué l'autre
create or replace function fr_priv.friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select a is not null and b is not null and exists (select 1 from public.fr_links l where l.status = 'accepted'
    and ((l.requester = a and l.target = b) or (l.requester = b and l.target = a))) and not fr_priv.blocked(a, b);
$$;
-- ce que le compte connecté peut voir de « o » : tout si c'est lui, ses publications si ami
create or replace function fr_priv.can_see(o uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select o = auth.uid() or fr_priv.friends(auth.uid(), o);
$$;
-- un lien (demande ou amitié) existe entre le compte connecté et « o », sans blocage
create or replace function fr_priv.linked(o uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fr_links l where (l.requester = auth.uid() and l.target = o) or (l.requester = o and l.target = auth.uid()))
    and not fr_priv.blocked(auth.uid(), o);
$$;
-- la ville de « o » : seulement la sienne et celle d'un ami accepté (une demande envoyée ne suffit pas)
create or replace function fr_priv.ville(o uuid) returns text
language sql stable security definer set search_path = '' as $$
  select p.city from public.fr_profiles p where p.user_id = o and fr_priv.can_see(o);
$$;
-- nombre d'amis en commun
create or replace function fr_priv.mutual(a uuid, b uuid) returns integer
language sql stable security definer set search_path = '' as $$
  with fa as (select case when l.requester = a then l.target else l.requester end f from public.fr_links l where l.status = 'accepted' and (l.requester = a or l.target = a)),
       fb as (select case when l.requester = b then l.target else l.requester end f from public.fr_links l where l.status = 'accepted' and (l.requester = b or l.target = b))
  select count(*)::int from fa join fb using (f) where f <> a and f <> b and not fr_priv.blocked(a, f) and not fr_priv.blocked(b, f);
$$;
-- statut du lien vu par « me » : friends, sent, received, none
create or replace function fr_priv.status(me uuid, o uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select case when l.status = 'accepted' then 'friends' when l.requester = me then 'sent' else 'received' end
    from public.fr_links l where (l.requester = me and l.target = o) or (l.requester = o and l.target = me) limit 1), 'none');
$$;
-- une notification, sauf si le destinataire l'a coupée dans ses réglages ou si l'un a bloqué l'autre
create or replace function fr_priv.notify(rcpt uuid, k text, who uuid, sid uuid, cid uuid, e text) returns void
language plpgsql security definer set search_path = '' as $$
declare pk text := case k when 'request' then 'n_req' when 'accept' then 'n_req' when 'reaction' then 'n_react' when 'nudge' then 'n_nudge' else 'n_com' end;
begin
  if rcpt is null or rcpt = who or fr_priv.blocked(rcpt, who) then return; end if;
  if coalesce((select p.prefs ->> pk from public.fr_profiles p where p.user_id = rcpt), 'true') = 'false' then return; end if;
  insert into public.fr_notifs (user_id, kind, actor, share_id, comment_id, emoji) values (rcpt, k, who, sid, cid, e);
end $$;

-- Une date dans le futur resterait en tête du fil de tous : jamais après maintenant, même en écrivant directement dans la table.
create or replace function fr_priv.not_future() returns trigger
language plpgsql set search_path = '' as $$ begin new.created_at := least(coalesce(new.created_at, now()), now()); return new; end $$;
drop trigger if exists fr_shares_not_future on public.fr_shares;
create trigger fr_shares_not_future before insert or update on public.fr_shares for each row execute function fr_priv.not_future();
drop trigger if exists fr_reactions_not_future on public.fr_reactions;
create trigger fr_reactions_not_future before insert or update on public.fr_reactions for each row execute function fr_priv.not_future();
drop trigger if exists fr_comment_reactions_not_future on public.fr_comment_reactions;
create trigger fr_comment_reactions_not_future before insert or update on public.fr_comment_reactions for each row execute function fr_priv.not_future();

-- ---------- Notifications remplies par le serveur ----------
create or replace function fr_priv.on_link() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.status = 'pending' then perform fr_priv.notify(new.target, 'request', new.requester, null, null, null);
  elsif new.status = 'accepted' and (tg_op = 'INSERT' or old.status = 'pending') then perform fr_priv.notify(new.requester, 'accept', new.target, null, null, null);
  end if;
  return null;
end $$;
drop trigger if exists fr_link_notif on public.fr_links;
create trigger fr_link_notif after insert or update on public.fr_links for each row execute function fr_priv.on_link();

create or replace function fr_priv.on_react() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform fr_priv.notify((select s.owner from public.fr_shares s where s.id = new.share_id), 'reaction', new.user_id, new.share_id, null, new.emoji);
  return null;
end $$;
drop trigger if exists fr_react_notif on public.fr_reactions;
create trigger fr_react_notif after insert on public.fr_reactions for each row execute function fr_priv.on_react();

create or replace function fr_priv.on_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o uuid := (select s.owner from public.fr_shares s where s.id = new.share_id);
        pa uuid := (select c.user_id from public.fr_comments c where c.id = new.parent_id);
begin
  perform fr_priv.notify(o, 'comment', new.user_id, new.share_id, new.id, null);
  if pa is not null and pa <> o then perform fr_priv.notify(pa, 'reply', new.user_id, new.share_id, new.id, null); end if;
  return null;
end $$;
drop trigger if exists fr_comment_notif on public.fr_comments;
create trigger fr_comment_notif after insert on public.fr_comments for each row execute function fr_priv.on_comment();

-- une réponse reste sur la même publication que le commentaire auquel elle répond, et ne répond pas à une réponse
create or replace function fr_priv.check_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.parent_id is not null and not exists (select 1 from public.fr_comments c where c.id = new.parent_id and c.share_id = new.share_id and c.parent_id is null) then
    raise exception 'réponse impossible';
  end if;
  return new;
end $$;
drop trigger if exists fr_comment_check on public.fr_comments;
create trigger fr_comment_check before insert on public.fr_comments for each row execute function fr_priv.check_comment();

create or replace function fr_priv.on_nudge() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform fr_priv.notify(new.to_user, 'nudge', new.from_user, null, null, null);
  return null;
end $$;
drop trigger if exists fr_nudge_notif on public.fr_nudges;
create trigger fr_nudge_notif after insert on public.fr_nudges for each row execute function fr_priv.on_nudge();

-- ---------- Règles de confidentialité (RLS) ----------
alter table public.fr_profiles enable row level security;
alter table public.fr_links enable row level security;
alter table public.fr_blocks enable row level security;
alter table public.fr_shares enable row level security;
alter table public.fr_reactions enable row level security;
alter table public.fr_comments enable row level security;
alter table public.fr_comment_reactions enable row level security;
alter table public.fr_nudges enable row level security;
alter table public.fr_reports enable row level security;
alter table public.fr_phones enable row level security;
alter table public.fr_contacts enable row level security;
alter table public.fr_notifs enable row level security;
alter table public.fr_push_subs enable row level security;

-- profils : le sien, et ceux avec qui il y a une demande ou une amitié (sans blocage)
drop policy if exists "fr profils lecture" on public.fr_profiles;
create policy "fr profils lecture" on public.fr_profiles for select to authenticated using (user_id = (select auth.uid()) or fr_priv.linked(user_id));
drop policy if exists "fr profils le sien" on public.fr_profiles;
drop policy if exists "fr profils creer" on public.fr_profiles;
create policy "fr profils creer" on public.fr_profiles for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "fr profils modifier" on public.fr_profiles;
create policy "fr profils modifier" on public.fr_profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "fr profils retirer" on public.fr_profiles;
create policy "fr profils retirer" on public.fr_profiles for delete to authenticated using (user_id = (select auth.uid()));

-- liens : seulement les siens ; on les crée et on les accepte par les fonctions fr_add, fr_request, fr_answer
drop policy if exists "fr liens lecture" on public.fr_links;
create policy "fr liens lecture" on public.fr_links for select to authenticated using (requester = (select auth.uid()) or target = (select auth.uid()));
drop policy if exists "fr liens retirer" on public.fr_links;
create policy "fr liens retirer" on public.fr_links for delete to authenticated using (requester = (select auth.uid()) or target = (select auth.uid()));

drop policy if exists "fr blocages les miens" on public.fr_blocks;
create policy "fr blocages les miens" on public.fr_blocks for select to authenticated using (blocker = (select auth.uid()));
drop policy if exists "fr blocages retirer" on public.fr_blocks;
create policy "fr blocages retirer" on public.fr_blocks for delete to authenticated using (blocker = (select auth.uid()));

-- publications : les miennes, et celles de mes amis
drop policy if exists "fr partages lecture" on public.fr_shares;
create policy "fr partages lecture" on public.fr_shares for select to authenticated using (fr_priv.can_see(owner));
drop policy if exists "fr partages les miens" on public.fr_shares;
drop policy if exists "fr partages creer" on public.fr_shares;
create policy "fr partages creer" on public.fr_shares for insert to authenticated with check (owner = (select auth.uid()));
drop policy if exists "fr partages modifier" on public.fr_shares;
create policy "fr partages modifier" on public.fr_shares for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "fr partages retirer" on public.fr_shares;
create policy "fr partages retirer" on public.fr_shares for delete to authenticated using (owner = (select auth.uid()));

-- réactions : sur une publication que je peux voir (pas la mienne), sans les comptes bloqués
drop policy if exists "fr reactions lecture" on public.fr_reactions;
create policy "fr reactions lecture" on public.fr_reactions for select to authenticated using (
  exists (select 1 from public.fr_shares s where s.id = share_id) and not fr_priv.blocked((select auth.uid()), user_id));
drop policy if exists "fr reactions donner" on public.fr_reactions;
create policy "fr reactions donner" on public.fr_reactions for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.fr_shares s where s.id = share_id and s.owner <> (select auth.uid())));
drop policy if exists "fr reactions changer" on public.fr_reactions;
create policy "fr reactions changer" on public.fr_reactions for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.fr_shares s where s.id = share_id and s.owner <> (select auth.uid())));
drop policy if exists "fr reactions retirer" on public.fr_reactions;
create policy "fr reactions retirer" on public.fr_reactions for delete to authenticated using (user_id = (select auth.uid()));

-- commentaires : sur une publication que je peux voir ; je retire les miens et ceux sous mes publications
drop policy if exists "fr commentaires lecture" on public.fr_comments;
create policy "fr commentaires lecture" on public.fr_comments for select to authenticated using (
  exists (select 1 from public.fr_shares s where s.id = share_id) and not fr_priv.blocked((select auth.uid()), user_id));
drop policy if exists "fr commentaires ecrire" on public.fr_comments;
create policy "fr commentaires ecrire" on public.fr_comments for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.fr_shares s where s.id = share_id));
drop policy if exists "fr commentaires retirer" on public.fr_comments;
create policy "fr commentaires retirer" on public.fr_comments for delete to authenticated using (
  user_id = (select auth.uid()) or exists (select 1 from public.fr_shares s where s.id = share_id and s.owner = (select auth.uid())));

drop policy if exists "fr reactions commentaires lecture" on public.fr_comment_reactions;
create policy "fr reactions commentaires lecture" on public.fr_comment_reactions for select to authenticated using (
  exists (select 1 from public.fr_comments c where c.id = comment_id) and not fr_priv.blocked((select auth.uid()), user_id));
drop policy if exists "fr reactions commentaires donner" on public.fr_comment_reactions;
create policy "fr reactions commentaires donner" on public.fr_comment_reactions for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.fr_comments c where c.id = comment_id and c.user_id <> (select auth.uid())));
drop policy if exists "fr reactions commentaires changer" on public.fr_comment_reactions;
create policy "fr reactions commentaires changer" on public.fr_comment_reactions for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.fr_comments c where c.id = comment_id and c.user_id <> (select auth.uid())));
drop policy if exists "fr reactions commentaires retirer" on public.fr_comment_reactions;
create policy "fr reactions commentaires retirer" on public.fr_comment_reactions for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "fr relances lecture" on public.fr_nudges;
create policy "fr relances lecture" on public.fr_nudges for select to authenticated using (from_user = (select auth.uid()) or to_user = (select auth.uid()));
drop policy if exists "fr relances vues" on public.fr_nudges;
create policy "fr relances vues" on public.fr_nudges for update to authenticated using (to_user = (select auth.uid())) with check (to_user = (select auth.uid()));

drop policy if exists "fr signalements" on public.fr_reports;
create policy "fr signalements" on public.fr_reports for insert to authenticated with check (reporter = (select auth.uid()));
drop policy if exists "fr signalements les miens" on public.fr_reports;
create policy "fr signalements les miens" on public.fr_reports for select to authenticated using (reporter = (select auth.uid()));

drop policy if exists "fr telephone le mien" on public.fr_phones;
create policy "fr telephone le mien" on public.fr_phones for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "fr contacts les miens" on public.fr_contacts;
create policy "fr contacts les miens" on public.fr_contacts for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "fr notifs les miennes" on public.fr_notifs;
create policy "fr notifs les miennes" on public.fr_notifs for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "fr notifs lues" on public.fr_notifs;
create policy "fr notifs lues" on public.fr_notifs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "fr notifs retirer" on public.fr_notifs;
create policy "fr notifs retirer" on public.fr_notifs for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "fr abonnements les miens" on public.fr_push_subs;
create policy "fr abonnements les miens" on public.fr_push_subs for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Droits : rien pour les visiteurs non connectés ; le code d'invitation et les réglages ne se lisent que par fr_me.
revoke all on public.fr_profiles, public.fr_links, public.fr_blocks, public.fr_shares, public.fr_reactions, public.fr_comments, public.fr_comment_reactions,
  public.fr_nudges, public.fr_reports, public.fr_phones, public.fr_contacts, public.fr_notifs, public.fr_push_subs from anon, authenticated;
grant select (user_id, pseudo, name, updated_at) on public.fr_profiles to authenticated;
grant insert (pseudo, name, city, prefs), update (pseudo, name, city, prefs, updated_at), delete on public.fr_profiles to authenticated;
grant select, delete on public.fr_links, public.fr_blocks to authenticated;
grant select, insert, update, delete on public.fr_shares to authenticated;
grant select, insert, delete on public.fr_reactions, public.fr_comment_reactions to authenticated;
grant update (emoji, created_at) on public.fr_reactions, public.fr_comment_reactions to authenticated;
grant select, delete on public.fr_comments to authenticated;
grant insert (id, share_id, parent_id, body) on public.fr_comments to authenticated;
grant select on public.fr_nudges to authenticated;
grant update (seen) on public.fr_nudges to authenticated;
grant select on public.fr_reports to authenticated;
grant insert (target_user, share_id, comment_id, reason) on public.fr_reports to authenticated;
grant select on public.fr_phones, public.fr_contacts to authenticated;
grant select, delete on public.fr_notifs to authenticated;
grant update (read) on public.fr_notifs to authenticated;
grant select, insert, delete on public.fr_push_subs to authenticated;

-- ---------- Fonctions appelées par l'app ----------
-- Mon profil Amis (avec mon code d'invitation et mes réglages).
create or replace function fr_priv.fr_me() returns json
language sql stable security definer set search_path = '' as $$
  select row_to_json(p) from (select user_id, pseudo, name, city, code, prefs from public.fr_profiles where user_id = auth.uid()) p;
$$;
create or replace function public.fr_me() returns json language sql stable security invoker set search_path = '' as $$ select fr_priv.fr_me(); $$;

-- Le pseudo est-il libre ? (vérifié aussi par l'index unique à l'enregistrement)
create or replace function fr_priv.fr_pseudo_free(p_pseudo text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform fr_priv.compter('pseudo', 300);
  return lower(btrim(p_pseudo)) ~ '^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$'
    and not exists (select 1 from public.fr_profiles p where lower(p.pseudo) = lower(btrim(p_pseudo)) and p.user_id <> auth.uid());
end $$;
create or replace function public.fr_pseudo_free(p_pseudo text) returns boolean language sql security invoker set search_path = '' as $$ select fr_priv.fr_pseudo_free(p_pseudo); $$;

-- Demande d'ami vers un compte (commun à fr_add et fr_request). Si l'autre m'avait déjà demandé : amitié acceptée.
create or replace function fr_priv.ask(t uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); st text; ps text;
begin
  if me is null then raise exception 'connexion requise'; end if;
  if not exists (select 1 from public.fr_profiles where user_id = me) then raise exception 'crée d''abord ton profil Amis'; end if;
  select pseudo into ps from public.fr_profiles where user_id = t;
  if ps is null or fr_priv.blocked(me, t) then raise exception 'introuvable'; end if;
  if t = me then raise exception 'c''est toi'; end if;
  if exists (select 1 from public.fr_links where requester = t and target = me) then
    update public.fr_links set status = 'accepted' where requester = t and target = me and status = 'pending';
    st := 'accepted';
  else
    insert into public.fr_links (requester, target) values (me, t) on conflict do nothing;
    select status into st from public.fr_links where requester = me and target = t;
    if st is null then -- demande de l'autre arrivée au même instant : on l'accepte
      update public.fr_links set status = 'accepted' where requester = t and target = me; st := 'accepted';
    end if;
  end if;
  return json_build_object('user_id', t, 'pseudo', ps, 'status', st);
end $$;
-- par code d'invitation (lien ou QR code)
create or replace function fr_priv.fr_add(p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  select user_id into t from public.fr_profiles where code = upper(btrim(p_code));
  if t is null or fr_priv.blocked(auth.uid(), t) then raise exception 'code introuvable'; end if; -- même réponse si la personne m'a bloqué
  return fr_priv.ask(t);
end $$;
create or replace function public.fr_add(p_code text) returns json language sql security invoker set search_path = '' as $$ select fr_priv.fr_add(p_code); $$;
-- depuis la recherche ou les suggestions
create or replace function fr_priv.fr_request(p_user uuid) returns json
language sql security definer set search_path = '' as $$ select fr_priv.ask(p_user); $$;
create or replace function public.fr_request(p_user uuid) returns json language sql security invoker set search_path = '' as $$ select fr_priv.fr_request(p_user); $$;

-- Répondre à une demande reçue.
create or replace function fr_priv.fr_answer(p_from uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_ok then update public.fr_links set status = 'accepted' where requester = p_from and target = auth.uid() and status = 'pending';
  else delete from public.fr_links where requester = p_from and target = auth.uid() and status = 'pending'; end if;
end $$;
create or replace function public.fr_answer(p_from uuid, p_ok boolean) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_answer(p_from, p_ok); $$;

-- Recherche par pseudo ou par nom (3 caractères minimum, 10 résultats au plus) : jamais la liste de tous les comptes.
create or replace function fr_priv.fr_search(p_q text)
returns table (user_id uuid, pseudo text, name text, city text, mutual integer, status text)
language plpgsql security definer set search_path = '' as $$
declare q text := lower(btrim(ltrim(btrim(coalesce(p_q, '')), '@'))); me uuid := auth.uid();
begin
  if me is null or char_length(q) < 3 then return; end if;
  perform fr_priv.compter('recherche', 500); -- sinon un compte pourrait relever tous les pseudos
  return query
    select p.user_id, p.pseudo, p.name, fr_priv.ville(p.user_id), fr_priv.mutual(me, p.user_id), fr_priv.status(me, p.user_id)
    from public.fr_profiles p
    where p.user_id <> me and not fr_priv.blocked(me, p.user_id)
      and (left(lower(p.pseudo), char_length(q)) = q or left(lower(coalesce(p.name, '')), char_length(q)) = q)
    order by (lower(p.pseudo) = q) desc, fr_priv.mutual(me, p.user_id) desc, p.pseudo
    limit 10;
end $$;
create or replace function public.fr_search(p_q text)
returns table (user_id uuid, pseudo text, name text, city text, mutual integer, status text) language sql security invoker set search_path = '' as $$ select * from fr_priv.fr_search(p_q); $$;

-- Suggestions : amis de mes amis (avec le nombre d'amis en commun), puis contacts (si les deux ont activé l'option).
create or replace function fr_priv.fr_suggest()
returns table (user_id uuid, pseudo text, name text, city text, mutual integer, why text)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return; end if;
  return query
  with mine as (select case when l.requester = me then l.target else l.requester end f from public.fr_links l where l.status = 'accepted' and (l.requester = me or l.target = me)),
  fof as (select case when l.requester = m.f then l.target else l.requester end u from mine m join public.fr_links l on l.status = 'accepted' and (l.requester = m.f or l.target = m.f)
          where not fr_priv.blocked(me, m.f)),
  -- contact : j'ai son numéro ET il a le mien (un numéro déclaré n'est pas vérifié : la réciprocité empêche de deviner les numéros des autres)
  contact as (select ph.user_id u from public.fr_phones ph join public.fr_contacts c on c.h = ph.h and c.user_id = me
              join public.fr_phones mp on mp.user_id = me join public.fr_contacts c2 on c2.user_id = ph.user_id and c2.h = mp.h),
  cand as (select u, 'friends' w from fof union select u, 'contact' from contact)
  select p.user_id, p.pseudo, p.name, null::text, fr_priv.mutual(me, p.user_id), min(c.w) -- pas encore ami : pas de ville
  from cand c join public.fr_profiles p on p.user_id = c.u
  where c.u <> me and not fr_priv.blocked(me, c.u)
    and not exists (select 1 from public.fr_links l where (l.requester = me and l.target = c.u) or (l.requester = c.u and l.target = me))
  group by p.user_id, p.pseudo, p.name
  order by min(c.w) = 'contact' desc, fr_priv.mutual(me, p.user_id) desc, p.pseudo
  limit 15;
end $$;
create or replace function public.fr_suggest()
returns table (user_id uuid, pseudo text, name text, city text, mutual integer, why text) language sql stable security invoker set search_path = '' as $$ select * from fr_priv.fr_suggest(); $$;

-- Mes amis et mes demandes (envoyées, reçues), avec les amis en commun et la dernière séance publiée.
create or replace function public.fr_friends()
returns table (user_id uuid, pseudo text, name text, city text, status text, mutual integer, last_active timestamptz, since timestamptz)
language sql stable security invoker set search_path = '' as $$
  select p.user_id, p.pseudo, p.name, fr_priv.ville(p.user_id),
    case when l.status = 'accepted' then 'friends' when l.requester = auth.uid() then 'sent' else 'received' end,
    fr_priv.mutual(auth.uid(), p.user_id),
    (select max(s.created_at) from public.fr_shares s where s.owner = p.user_id and s.kind in ('workout', 'record')),
    l.created_at
  from public.fr_links l join public.fr_profiles p on p.user_id = case when l.requester = auth.uid() then l.target else l.requester end
  where l.requester = auth.uid() or l.target = auth.uid();
$$;

-- Le fil : mes publications et celles de mes amis (règles de lecture appliquées), avec réactions et nombre de commentaires.
drop function if exists public.fr_feed(timestamptz, integer, uuid); -- recréée plus bas avec « photos » (lot D du rangement) : ce fichier reste relançable
create or replace function public.fr_feed(p_before timestamptz default null, p_limit integer default 30, p_owner uuid default null)
returns table (id uuid, owner uuid, pseudo text, name text, kind text, section text, ref text, title text, summary text, payload jsonb, photo text,
  created_at timestamptz, updated_at timestamptz, reactions jsonb, my_reaction text, comments integer)
language sql stable security invoker set search_path = '' as $$
  select s.id, s.owner, p.pseudo, p.name, s.kind, s.section, s.ref, s.title, s.summary, s.payload, s.photo, s.created_at, s.updated_at,
    coalesce((select jsonb_object_agg(x.emoji, x.n) from (select r.emoji, count(*) n from public.fr_reactions r where r.share_id = s.id group by r.emoji) x), '{}'::jsonb),
    (select r.emoji from public.fr_reactions r where r.share_id = s.id and r.user_id = auth.uid()),
    (select count(*)::int from public.fr_comments c where c.share_id = s.id)
  from public.fr_shares s left join public.fr_profiles p on p.user_id = s.owner
  where (p_owner is null or s.owner = p_owner) and (p_before is null or s.created_at < p_before)
  order by s.created_at desc
  limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;

-- Les commentaires d'une publication (avec le nom des auteurs, même s'ils ne sont pas mes amis).
create or replace function fr_priv.fr_thread(p_share uuid)
returns table (id uuid, parent_id uuid, user_id uuid, pseudo text, name text, body text, created_at timestamptz, mine boolean, can_delete boolean, reactions jsonb, my_reaction text)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); o uuid;
begin
  select s.owner into o from public.fr_shares s where s.id = p_share;
  if me is null or o is null or not fr_priv.can_see(o) then raise exception 'introuvable'; end if;
  return query
    select c.id, c.parent_id, c.user_id, p.pseudo, p.name, c.body, c.created_at, c.user_id = me, (c.user_id = me or o = me),
      coalesce((select jsonb_object_agg(x.emoji, x.n) from (select r.emoji, count(*) n from public.fr_comment_reactions r where r.comment_id = c.id and not fr_priv.blocked(me, r.user_id) group by r.emoji) x), '{}'::jsonb),
      (select r.emoji from public.fr_comment_reactions r where r.comment_id = c.id and r.user_id = me)
    from public.fr_comments c left join public.fr_profiles p on p.user_id = c.user_id
    where c.share_id = p_share and not fr_priv.blocked(me, c.user_id)
    order by c.created_at;
end $$;
create or replace function public.fr_thread(p_share uuid)
returns table (id uuid, parent_id uuid, user_id uuid, pseudo text, name text, body text, created_at timestamptz, mine boolean, can_delete boolean, reactions jsonb, my_reaction text) language sql stable security invoker set search_path = '' as $$ select * from fr_priv.fr_thread(p_share); $$;

-- Relancer un ami (« Flemme ») : ami, pas de séance publiée depuis 2 jours, une fois par jour, s'il ne les a pas coupées.
create or replace function fr_priv.fr_nudge(p_to uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not fr_priv.friends(me, p_to) then raise exception 'introuvable'; end if;
  if coalesce((select p.prefs ->> 'nudge' from public.fr_profiles p where p.user_id = p_to), 'true') = 'false' then raise exception 'relances coupées'; end if;
  if exists (select 1 from public.fr_shares s where s.owner = p_to and s.kind in ('workout', 'record') and s.created_at > now() - interval '2 days') then
    raise exception 'déjà entraîné récemment'; end if;
  insert into public.fr_nudges (from_user, to_user) values (me, p_to);
exception when unique_violation then raise exception 'déjà relancé aujourd''hui';
end $$;
create or replace function public.fr_nudge(p_to uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_nudge(p_to); $$;

-- Mes notifications (avec le nom de la personne et le titre de la publication).
drop function if exists public.fr_inbox(integer); drop function if exists fr_priv.fr_inbox(integer); -- recréées plus bas avec le groupe (sécurité, 31/12) : ce fichier reste relançable
create or replace function fr_priv.fr_inbox(p_limit integer default 50)
returns table (id uuid, kind text, actor uuid, pseudo text, name text, share_id uuid, title text, comment_id uuid, emoji text, read boolean, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select n.id, n.kind, n.actor, p.pseudo, p.name, n.share_id, s.title, n.comment_id, n.emoji, n.read, n.created_at
  from public.fr_notifs n left join public.fr_profiles p on p.user_id = n.actor left join public.fr_shares s on s.id = n.share_id
  where n.user_id = auth.uid() and not fr_priv.blocked(auth.uid(), n.actor)
  order by n.created_at desc limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;
create or replace function public.fr_inbox(p_limit integer default 50)
returns table (id uuid, kind text, actor uuid, pseudo text, name text, share_id uuid, title text, comment_id uuid, emoji text, read boolean, created_at timestamptz) language sql stable security invoker set search_path = '' as $$ select * from fr_priv.fr_inbox(p_limit); $$;
create or replace function fr_priv.fr_read() returns void
language sql security definer set search_path = '' as $$
  update public.fr_notifs set read = true where user_id = auth.uid() and not read;
  update public.fr_nudges set seen = true where to_user = auth.uid() and not seen;
$$;
create or replace function public.fr_read() returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_read(); $$;

-- Bloquer : plus rien de visible dans les deux sens (amitié, demandes, réactions, commentaires, relances retirés).
create or replace function fr_priv.fr_block(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or p_user is null or p_user = me then raise exception 'impossible'; end if;
  insert into public.fr_blocks (blocker, blocked) values (me, p_user) on conflict do nothing;
  delete from public.fr_links where (requester = me and target = p_user) or (requester = p_user and target = me);
  delete from public.fr_reactions r using public.fr_shares s where r.share_id = s.id and ((r.user_id = me and s.owner = p_user) or (r.user_id = p_user and s.owner = me));
  delete from public.fr_comments c using public.fr_shares s where c.share_id = s.id and ((c.user_id = me and s.owner = p_user) or (c.user_id = p_user and s.owner = me));
  delete from public.fr_nudges where (from_user = me and to_user = p_user) or (from_user = p_user and to_user = me);
  delete from public.fr_notifs where (user_id = me and actor = p_user) or (user_id = p_user and actor = me);
end $$;
create or replace function public.fr_block(p_user uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_block(p_user); $$;
create or replace function fr_priv.fr_unblock(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.fr_blocks where blocker = auth.uid() and blocked = p_user;
$$;
create or replace function public.fr_unblock(p_user uuid) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_unblock(p_user); $$;
create or replace function fr_priv.fr_blocked()
returns table (user_id uuid, pseudo text, name text)
language sql stable security definer set search_path = '' as $$
  select k.blocked, p.pseudo, p.name from public.fr_blocks k left join public.fr_profiles p on p.user_id = k.blocked
  where k.blocker = auth.uid() order by k.created_at desc;
$$;
create or replace function public.fr_blocked()
returns table (user_id uuid, pseudo text, name text) language sql stable security invoker set search_path = '' as $$ select * from fr_priv.fr_blocked(); $$;

-- Contacts : mon numéro et ceux de mon répertoire, déjà hachés sur l'appareil (SHA-256). Remplace tout à chaque fois.
create or replace function fr_priv.fr_contacts_set(p_me text, p_hashes text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); n integer;
begin
  if me is null then raise exception 'connexion requise'; end if;
  if coalesce(array_length(p_hashes, 1), 0) > 5000 then raise exception 'trop de contacts'; end if;
  if not exists (select 1 from public.fr_profiles p where p.user_id = me) then raise exception 'crée d''abord ton profil Amis'; end if;
  perform fr_priv.compter('contacts', 5); -- sinon on pourrait tester des milliers de numéros (compteur gardé même si on refait son profil)
  delete from public.fr_phones where user_id = me;
  delete from public.fr_contacts where user_id = me;
  if p_me is not null then insert into public.fr_phones (user_id, h) values (me, lower(p_me)); end if;
  insert into public.fr_contacts (user_id, h) select distinct me, lower(x) from unnest(coalesce(p_hashes, '{}')) x on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
create or replace function public.fr_contacts_set(p_me text, p_hashes text[]) returns integer language sql security invoker set search_path = '' as $$ select fr_priv.fr_contacts_set(p_me, p_hashes); $$;
create or replace function fr_priv.fr_contacts_off() returns void
language sql security definer set search_path = '' as $$
  delete from public.fr_phones where user_id = auth.uid();
  delete from public.fr_contacts where user_id = auth.uid();
$$;
create or replace function public.fr_contacts_off() returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_contacts_off(); $$;

-- Désactiver Amis : retire mon profil et tout ce que j'ai envoyé (les photos sont retirées par l'app avant).
create or replace function fr_priv.fr_leave() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return; end if;
  delete from public.fr_comment_reactions where user_id = me;
  delete from public.fr_reactions where user_id = me;
  delete from public.fr_comments where user_id = me;
  delete from public.fr_shares where owner = me;
  delete from public.fr_links where requester = me or target = me;
  delete from public.fr_nudges where from_user = me or to_user = me;
  delete from public.fr_notifs where user_id = me or actor = me;
  delete from public.fr_phones where user_id = me;
  delete from public.fr_contacts where user_id = me;
  delete from public.fr_push_subs where user_id = me;
  delete from public.fr_profiles where user_id = me;
end $$;
create or replace function public.fr_leave() returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_leave(); $$;

-- Écritures de l'app : fonctions « invoker » (elles s'exécutent avec les droits du compte connecté, les règles RLS s'appliquent).
-- Profil : créer ou modifier (pseudo en minuscules, vérifié par la contrainte et l'index unique).
create or replace function public.fr_save_profile(p_pseudo text, p_name text, p_city text) returns json
language plpgsql security invoker set search_path = '' as $$
begin
  update public.fr_profiles set pseudo = lower(btrim(p_pseudo)), name = nullif(btrim(p_name), ''), city = nullif(btrim(p_city), ''), updated_at = now() where user_id = auth.uid();
  if not found then insert into public.fr_profiles (pseudo, name, city) values (lower(btrim(p_pseudo)), nullif(btrim(p_name), ''), nullif(btrim(p_city), '')); end if;
  return public.fr_me();
end $$;
create or replace function public.fr_set_prefs(p_prefs jsonb) returns void
language sql security invoker set search_path = '' as $$
  update public.fr_profiles set prefs = coalesce(p_prefs, '{}'::jsonb), updated_at = now() where user_id = auth.uid();
$$;
-- Publier (ou renvoyer depuis la file d'attente : même id = mise à jour, jamais de doublon) et retirer une publication.
create or replace function public.fr_publish(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.fr_shares (id, section, kind, ref, title, summary, payload, photo, created_at, updated_at)
  values ((p ->> 'id')::uuid, p ->> 'section', p ->> 'kind', p ->> 'ref', p ->> 'title', p ->> 'summary', coalesce(p -> 'payload', '{}'::jsonb), p ->> 'photo',
    least(coalesce((p ->> 'created_at')::timestamptz, now()), now()), now())
  on conflict (id) do update set section = excluded.section, kind = excluded.kind, ref = excluded.ref, title = excluded.title, summary = excluded.summary,
    payload = excluded.payload, photo = excluded.photo, updated_at = now();
end $$;
create or replace function public.fr_unpublish(p_id uuid) returns void
language sql security invoker set search_path = '' as $$ delete from public.fr_shares where id = p_id; $$;
-- Réagir (null = retirer ma réaction), sur une publication ou sur un commentaire.
create or replace function public.fr_react(p_share uuid, p_emoji text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if p_emoji is null then delete from public.fr_reactions where share_id = p_share and user_id = auth.uid();
  else insert into public.fr_reactions (share_id, emoji) values (p_share, p_emoji) on conflict (share_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
end $$;
create or replace function public.fr_comment_react(p_comment uuid, p_emoji text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if p_emoji is null then delete from public.fr_comment_reactions where comment_id = p_comment and user_id = auth.uid();
  else insert into public.fr_comment_reactions (comment_id, emoji) values (p_comment, p_emoji) on conflict (comment_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
end $$;
-- Commenter (l'id vient de l'appareil : un renvoi ne crée pas de doublon) et retirer un commentaire.
create or replace function public.fr_comment(p_id uuid, p_share uuid, p_parent uuid, p_body text) returns void
language sql security invoker set search_path = '' as $$
  insert into public.fr_comments (id, share_id, parent_id, body) values (p_id, p_share, p_parent, btrim(p_body)) on conflict (id) do nothing;
$$;
create or replace function public.fr_uncomment(p_id uuid) returns void
language sql security invoker set search_path = '' as $$ delete from public.fr_comments where id = p_id; $$;
-- Retirer un ami (ou annuler une demande envoyée).
create or replace function public.fr_unfriend(p_user uuid) returns void
language sql security invoker set search_path = '' as $$
  delete from public.fr_links where (requester = auth.uid() and target = p_user) or (requester = p_user and target = auth.uid());
$$;
-- Signaler un compte, une publication ou un commentaire.
create or replace function public.fr_report(p_user uuid, p_share uuid, p_comment uuid, p_reason text) returns void
language sql security invoker set search_path = '' as $$
  insert into public.fr_reports (target_user, share_id, comment_id, reason) values (p_user, p_share, p_comment, left(p_reason, 300));
$$;

-- Lot 1 : anciennes fonctions d'aide exposées, remplacées par fr_priv (sans effet si le lot 1 n'a jamais été exécuté).
drop function if exists public.fr_can_see(uuid);
drop function if exists public.fr_is_friend(uuid, uuid);

-- fr_priv : fermé par défaut ; ouvert seulement à ce que les règles et les portes « invoker » appellent avec les droits de la personne
-- (les autres : friends, status, notify, ask, compter et les déclencheurs ne servent qu'entre fonctions)
revoke all on all functions in schema fr_priv from public, anon, authenticated;
grant execute on function fr_priv.blocked(uuid, uuid), fr_priv.can_see(uuid), fr_priv.linked(uuid), fr_priv.mutual(uuid, uuid), fr_priv.ville(uuid), fr_priv.photo_ok(text),
  fr_priv.fr_me(), fr_priv.fr_pseudo_free(text), fr_priv.fr_add(text), fr_priv.fr_request(uuid), fr_priv.fr_answer(uuid, boolean), fr_priv.fr_search(text),
  fr_priv.fr_suggest(), fr_priv.fr_thread(uuid), fr_priv.fr_nudge(uuid), fr_priv.fr_inbox(integer), fr_priv.fr_read(), fr_priv.fr_block(uuid),
  fr_priv.fr_unblock(uuid), fr_priv.fr_blocked(), fr_priv.fr_contacts_set(text, text[]), fr_priv.fr_contacts_off(), fr_priv.fr_leave() to authenticated;
revoke all on function public.fr_me(), public.fr_pseudo_free(text), public.fr_add(text), public.fr_request(uuid), public.fr_answer(uuid, boolean),
  public.fr_search(text), public.fr_suggest(), public.fr_friends(), public.fr_feed(timestamptz, integer, uuid), public.fr_thread(uuid), public.fr_nudge(uuid),
  public.fr_inbox(integer), public.fr_read(), public.fr_block(uuid), public.fr_unblock(uuid), public.fr_blocked(), public.fr_contacts_set(text, text[]),
  public.fr_contacts_off(), public.fr_leave(), public.fr_save_profile(text, text, text), public.fr_set_prefs(jsonb), public.fr_publish(jsonb), public.fr_unpublish(uuid),
  public.fr_react(uuid, text), public.fr_comment_react(uuid, text), public.fr_comment(uuid, uuid, uuid, text), public.fr_uncomment(uuid), public.fr_unfriend(uuid),
  public.fr_report(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.fr_me(), public.fr_pseudo_free(text), public.fr_add(text), public.fr_request(uuid), public.fr_answer(uuid, boolean),
  public.fr_search(text), public.fr_suggest(), public.fr_friends(), public.fr_feed(timestamptz, integer, uuid), public.fr_thread(uuid), public.fr_nudge(uuid),
  public.fr_inbox(integer), public.fr_read(), public.fr_block(uuid), public.fr_unblock(uuid), public.fr_blocked(), public.fr_contacts_set(text, text[]),
  public.fr_contacts_off(), public.fr_leave(), public.fr_save_profile(text, text, text), public.fr_set_prefs(jsonb), public.fr_publish(jsonb), public.fr_unpublish(uuid),
  public.fr_react(uuid, text), public.fr_comment_react(uuid, text), public.fr_comment(uuid, uuid, uuid, text), public.fr_uncomment(uuid), public.fr_unfriend(uuid),
  public.fr_report(uuid, uuid, uuid, text) to authenticated;

-- ---------- Photos des séances (Supabase Storage, dossier privé) ----------
-- Chaque photo est rangée dans <mon id>/<id de la publication>.jpg (JPEG compressé sur l'appareil, 1 Mo au plus).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fr-photos', 'fr-photos', false, 1048576, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "fr photos lecture" on storage.objects;
-- moi : tout mon dossier ; un ami : seulement une photo qu'une publication qu'il peut voir utilise encore
-- (publication passée en « Moi seul », supprimée, ou Amis désactivé : la photo n'est plus lisible, même si le fichier reste)
create policy "fr photos lecture" on storage.objects for select to authenticated using (
  bucket_id = 'fr-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.fr_shares s where s.photo = storage.objects.name and fr_priv.can_see(s.owner))));
drop policy if exists "fr photos envoyer" on storage.objects;
create policy "fr photos envoyer" on storage.objects for insert to authenticated with check (
  bucket_id = 'fr-photos' and fr_priv.photo_ok(name));
drop policy if exists "fr photos remplacer" on storage.objects;
create policy "fr photos remplacer" on storage.objects for update to authenticated using (
  bucket_id = 'fr-photos' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (
  bucket_id = 'fr-photos' and fr_priv.photo_ok(name));
drop policy if exists "fr photos retirer" on storage.objects;
create policy "fr photos retirer" on storage.objects for delete to authenticated using (
  bucket_id = 'fr-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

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
  -- current_date + 1 : le serveur compte en UTC, l'appareil en heure locale (le 1er du mois y arrive plus tôt en Europe et en Asie)
  if p_from < current_date - 31 or p_from > current_date + 1 then raise exception 'période refusée'; end if;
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

-- ===== lot E du rangement : les groupes (31/12/2026), même texte que migrations/2026-12-31-amis-groupes.sql =====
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

-- ============================================================================
-- AMIS, lot D du rangement : « On a mangé pareil » (31/12/2026, maquettes 13 à 15 du 3e tour).
-- PAS INSTALLÉ : à installer seulement avec l'accord du propriétaire du projet, après 2026-12-31-amis-groupes.sql. Relançable.
-- La même chose est à la fin de ../schema.sql. Testé sur un Postgres jetable : ../testamis_sql.mjs (partie « repas »)
-- et ../testcommunaute.py (l'app contre le faux serveur).
--   · J'ai mangé un plat avec des amis : je l'envoie à 1 à 5 amis, avec la quantité de chacun. Chacun dit oui (le plat
--     va dans SON journal, sur son téléphone) ou non. Rien d'autre ne part : le nom du plat, ses valeurs pour 100 g,
--     la quantité, le jour et le moment du repas.
--   · Celui qui envoie ne sait pas si l'autre a dit non. Après un « non », un nouvel envoi à la même personne ne lui
--     arrive pas pendant 7 jours. Une seule notification par personne et par 24 h ; l'invitation reste 3 jours.
--   · Seulement entre amis, jamais avec un compte bloqué ; 20 envois par jour.
-- ============================================================================
create table if not exists public.fr_meals (
  id uuid not null,                                   -- vient du téléphone : un renvoi ne crée pas de doublon
  from_u uuid not null references auth.users on delete cascade,
  to_u uuid not null references auth.users on delete cascade,
  day date not null,
  meal smallint not null check (meal between 0 and 4), -- 0 petit-déj, 1 déjeuner, 2 collation, 3 dîner, 4 sans repas
  dish jsonb not null,                                -- { name, per100: { kcal, p, c, f } } contrôlé par fr_priv.fr_meal_send
  g numeric not null check (g between 1 and 3000),
  status text not null default 'wait' check (status in ('wait', 'yes', 'no')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  primary key (id, to_u)
);
create index if not exists fr_meals_to_idx on public.fr_meals (to_u, status, created_at desc);
create index if not exists fr_meals_from_idx on public.fr_meals (from_u, to_u, answered_at);
alter table public.fr_meals enable row level security;
revoke all on public.fr_meals from public, anon, authenticated;

-- une seule liste des sortes, la même dans chaque fichier (relancer un fichier plus ancien ne refuse pas les sortes ajoutées après)
alter table public.fr_notifs drop constraint if exists fr_notifs_kind_check;
alter table public.fr_notifs add constraint fr_notifs_kind_check check (kind in ('request', 'accept', 'reaction', 'comment', 'reply', 'nudge', 'defi', 'defi_ok',
  'g_inv', 'g_meet', 'g_defi', 'g_say', 'meal', 'did', 'cooked'));

-- envoyer : p_to = [{ "u": <ami>, "g": <grammes> }, …] (1 à 5)
create or replace function fr_priv.fr_meal_send(p_id uuid, p_day date, p_meal integer, p_dish jsonb, p_to jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); x jsonb; u uuid; g numeric; nm text; d jsonb; n numeric; k text;
begin
  if me is null or p_id is null then raise exception 'introuvable'; end if;
  if p_day is null or p_day not between current_date - 2 and current_date + 1 or p_meal is null or p_meal not between 0 and 4 then raise exception 'repas refusé'; end if;
  if jsonb_typeof(p_to) <> 'array' or jsonb_array_length(p_to) not between 1 and 5 then raise exception 'repas refusé'; end if;
  nm := btrim(coalesce(p_dish ->> 'name', ''));
  if length(nm) not between 1 and 80 or jsonb_typeof(p_dish -> 'per100') <> 'object' then raise exception 'repas refusé'; end if;
  d := jsonb_build_object('name', nm, 'per100', '{}'::jsonb);
  foreach k in array array['kcal', 'p', 'c', 'f'] loop
    begin n := (p_dish -> 'per100' ->> k)::numeric; exception when others then raise exception 'repas refusé'; end;
    if n is null or n < 0 or n > (case k when 'kcal' then 900 else 100 end) then raise exception 'repas refusé'; end if;
    d := jsonb_set(d, array['per100', k], to_jsonb(round(n, 1)));
  end loop;
  perform fr_priv.compter('repas', 20);
  for x in select * from jsonb_array_elements(p_to) loop
    begin u := (x ->> 'u')::uuid; g := (x ->> 'g')::numeric; exception when others then raise exception 'repas refusé'; end;
    if u is null or u = me or not fr_priv.friends(me, u) then raise exception 'introuvable'; end if;
    if g is null or g not between 1 and 3000 then raise exception 'repas refusé'; end if;
    -- après un « non » de cette personne, rien ne lui arrive pendant 7 jours (sans le dire : un refus ne se devine pas)
    if exists (select 1 from public.fr_meals m where m.from_u = me and m.to_u = u and m.status = 'no' and m.answered_at > now() - interval '7 days') then continue; end if;
    insert into public.fr_meals (id, from_u, to_u, day, meal, dish, g) values (p_id, me, u, p_day, p_meal, d, round(g)) on conflict (id, to_u) do nothing;
    if found and not exists (select 1 from public.fr_notifs t where t.user_id = u and t.actor = me and t.kind = 'meal' and t.created_at > now() - interval '24 hours') then
      perform fr_priv.notify(u, 'meal', me, null, null, null);
    end if;
  end loop;
end $$;

-- mes invitations en attente (3 jours), sans les comptes bloqués ni les anciens amis
create or replace function fr_priv.fr_meal_inbox() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', m.id, 'from', m.from_u, 'day', m.day, 'meal', m.meal, 'dish', m.dish, 'g', m.g,
      'created_at', m.created_at) order by m.created_at desc), '[]'::json)
  from public.fr_meals m
  where m.to_u = auth.uid() and m.status = 'wait' and m.created_at > now() - interval '3 days' and fr_priv.friends(m.to_u, m.from_u);
$$;

-- répondre : oui (je le note dans mon journal, sur mon téléphone) ou non ; celui qui a envoyé n'est pas prévenu
create or replace function fr_priv.fr_meal_answer(p_id uuid, p_from uuid, p_yes boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'introuvable'; end if;
  update public.fr_meals set status = case when p_yes then 'yes' else 'no' end, answered_at = now()
    where id = p_id and from_u = p_from and to_u = me and status = 'wait';
  if not found then raise exception 'introuvable'; end if;
  update public.fr_notifs set read = true where user_id = me and actor = p_from and kind = 'meal';
end $$;

create or replace function public.fr_meal_send(p_id uuid, p_day date, p_meal integer, p_dish jsonb, p_to jsonb) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_meal_send(p_id, p_day, p_meal, p_dish, p_to); $$;
create or replace function public.fr_meal_inbox() returns json language sql stable security invoker set search_path = '' as $$ select fr_priv.fr_meal_inbox(); $$;
create or replace function public.fr_meal_answer(p_id uuid, p_from uuid, p_yes boolean) returns void language sql security invoker set search_path = '' as $$ select fr_priv.fr_meal_answer(p_id, p_from, p_yes); $$;
do $$ declare f text; begin
  foreach f in array array['fr_meal_send(uuid, date, integer, jsonb, jsonb)', 'fr_meal_inbox()', 'fr_meal_answer(uuid, uuid, boolean)'] loop
    execute format('revoke all on function fr_priv.%s from public, anon', f);
    execute format('grant execute on function fr_priv.%s to authenticated', f);
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ============================================================================
-- AMIS, lot D du rangement : des identifiants proposés quand le sien est déjà pris (31/12/2026, maquettes 19 à 21 du 3e tour).
-- PAS INSTALLÉ : à installer seulement avec l'accord du propriétaire du projet, après 2026-12-31-amis-repas.sql. Relançable.
-- La même chose est à la fin de ../schema.sql. Testé : ../testamis_sql.mjs (partie « identifiants ») et ../testcommunaute.py.
--   · « @karim » est pris : le serveur propose jusqu'à 3 identifiants libres faits à partir du même début (@karim.lift,
--     @karim_squat…). Il ne dit rien d'autre ; même compteur que « est-il libre ? » (300 par jour).
-- ============================================================================
create or replace function fr_priv.fr_pseudo_ideas(p_pseudo text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare b text; c text; out text[] := '{}';
begin
  if auth.uid() is null then raise exception 'introuvable'; end if;
  perform fr_priv.compter('pseudo', 300);
  b := left(regexp_replace(regexp_replace(lower(btrim(coalesce(p_pseudo, ''))), '[^a-z0-9._]', '', 'g'), '^[._]+|[._]+$', '', 'g'), 13);
  b := regexp_replace(b, '[._]+$', '');
  if length(b) < 2 then return '[]'::json; end if;
  foreach c in array array[b || '.lift', b || '_squat', b || '.fit', b || '_run', b || '.gym', b || '_' || (10 + floor(random() * 89))::int, b || (100 + floor(random() * 899))::int] loop
    exit when cardinality(out) >= 3;
    if c ~ '^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$' and not fr_priv.pseudo_reserve(c) and not exists (select 1 from public.fr_profiles p where lower(p.pseudo) = c) then out := out || c; end if;
  end loop;
  return (select coalesce(json_agg(json_build_object('p', x)), '[]'::json) from unnest(out) x);
end $$;
create or replace function public.fr_pseudo_ideas(p_pseudo text) returns json language sql volatile security invoker set search_path = '' as $$ select fr_priv.fr_pseudo_ideas(p_pseudo); $$;
revoke all on function fr_priv.fr_pseudo_ideas(text) from public, anon;
grant execute on function fr_priv.fr_pseudo_ideas(text) to authenticated;
revoke all on function public.fr_pseudo_ideas(text) from public, anon;
grant execute on function public.fr_pseudo_ideas(text) to authenticated;

-- ============================================================================
-- AMIS : corrections de sécurité et de vie privée avant toute ouverture (31/12/2026).
-- PAS INSTALLÉ : à installer seulement avec l'accord du propriétaire du projet, après 2026-12-31-amis-identifiants.sql. Relançable.
-- La même chose est à la fin de ../schema.sql. Testé : ../testamis_sql.mjs (partie « sécurité »).
-- ============================================================================

-- « Désactiver Amis » retire tout ce que la personne a mis dans Amis : aussi ses jours, ses défis, ses repas envoyés ou reçus,
-- et sa place dans les groupes (un groupe dont elle était la seule responsable passe au membre le plus ancien ; un groupe
-- où il ne reste personne disparaît).
-- « compte caché » (hors liste ou sans l'âge) : la vraie fonction est dans 2026-12-31-amis-acces.sql, installé après.
-- Ici, seulement si elle n'existe pas encore (relancer ce fichier ne l'écrase pas) : personne n'est caché.
do $$ begin
  if to_regprocedure('fr_priv.masque(uuid)') is null then
    execute 'create function fr_priv.masque(u uuid) returns boolean language sql stable security definer set search_path = '''' as $f$ select false; $f$';
    execute 'revoke all on function fr_priv.masque(uuid) from public, anon, authenticated';
  end if;
end $$;

create or replace function fr_priv.fr_leave() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g uuid;
begin
  if me is null then return; end if;
  for g in select m.group_id from public.fr_gmembers m where m.user_id = me loop
    if not exists (select 1 from public.fr_gmembers m where m.group_id = g and m.user_id <> me and m.role in ('admin', 'member')) then
      delete from public.fr_groups where id = g;
    elsif not exists (select 1 from public.fr_gmembers m where m.group_id = g and m.user_id <> me and m.role = 'admin') then
      update public.fr_gmembers set role = 'admin' where group_id = g and user_id = (select m.user_id from public.fr_gmembers m
        where m.group_id = g and m.user_id <> me and m.role = 'member' order by fr_priv.masque(m.user_id), m.joined_at, m.user_id limit 1);
    end if;
  end loop;
  delete from public.fr_gmembers where user_id = me;
  delete from public.fr_gmeets where created_by = me; -- le lieu et la séance écrits à la main partent avec la personne
  update public.fr_groups set created_by = null where created_by = me;
  update public.fr_gdefis set created_by = null where created_by = me;
  update public.fr_gmembers set invited_by = null where invited_by = me;
  delete from public.fr_gdefi_in where user_id = me;
  delete from public.fr_grsvp where user_id = me;
  delete from public.fr_gsays where user_id = me;
  delete from public.fr_meals where from_u = me or to_u = me;
  delete from public.fr_defis where a = me or b = me;
  delete from public.fr_days where user_id = me;
  delete from public.fr_comment_reactions where user_id = me;
  delete from public.fr_reactions where user_id = me;
  delete from public.fr_comments where user_id = me;
  delete from public.fr_shares where owner = me;
  delete from public.fr_links where requester = me or target = me;
  delete from public.fr_nudges where from_user = me or to_user = me;
  delete from public.fr_notifs where user_id = me or actor = me;
  delete from public.fr_phones where user_id = me;
  delete from public.fr_contacts where user_id = me;
  delete from public.fr_push_subs where user_id = me;
  delete from public.fr_profiles where user_id = me;
  delete from fr_priv.notif_vu where user_id = me or actor = me;
  delete from fr_priv.refus where user_id = me or actor = me;
end $$;
revoke all on function fr_priv.fr_leave() from public, anon;
grant execute on function fr_priv.fr_leave() to authenticated;

-- éteindre « Participer au classement et aux défis » efface tout de suite mes jours chez les autres (sauf si je suis dans un groupe :
-- le groupe voit toujours mes séances par jour, comme dit à l'entrée) et arrête mes défis à deux
create or replace function fr_priv.board_off() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(old.prefs ->> 'board', '') = 'true' and coalesce(new.prefs ->> 'board', '') <> 'true'
    and not exists (select 1 from public.fr_gmembers m where m.user_id = new.user_id and m.role in ('admin', 'member')) then
    delete from public.fr_days where user_id = new.user_id;
  end if;
  if coalesce(old.prefs ->> 'board', '') = 'true' and coalesce(new.prefs ->> 'board', '') <> 'true' then
    update public.fr_defis set status = 'cancelled' where status in ('pending', 'active', 'declined') and new.user_id in (a, b);
  end if;
  return new;
end $$;
revoke all on function fr_priv.board_off() from public, anon, authenticated;
drop trigger if exists fr_board_off on public.fr_profiles;
create trigger fr_board_off after update of prefs on public.fr_profiles for each row execute function fr_priv.board_off();

-- supprimer son compte : passe d'abord par « quitter Amis » (même texte que dev/supprimer-compte.sql, à relancer avec lui)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
create or replace function private.supprimer_mon_compte(confirmer boolean)
returns boolean
language plpgsql
security definer          -- une personne n'a pas le droit de toucher à auth.users : la fonction le fait pour elle, et seulement sur son compte
set search_path = ''
as $$
declare moi uuid := auth.uid();
begin
  if moi is null then raise exception 'non connecté' using errcode = '28000'; end if;
  if confirmer is not true then return false; end if;
  -- mot de passe tapé il y a moins de 10 minutes : un téléphone déverrouillé ou un jeton volé ne suffit pas
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as a
    where a ->> 'method' = 'password' and (a ->> 'timestamp')::bigint > extract(epoch from now()) - 600
  ) then raise exception 'mot de passe à redonner' using errcode = '28000'; end if;
  -- photos d'Amis : l'app les efface avant ; effacer le compte les laisserait sur le serveur sans propriétaire
  if exists (select 1 from storage.objects o where o.bucket_id = 'fr-photos' and o.name like moi::text || '/%') then raise exception 'photos à effacer d''abord' using errcode = '55000'; end if;
  -- Amis : comme « Désactiver Amis » d'abord (un groupe passe au membre le plus ancien, un groupe vide est effacé, traces effacées)
  if to_regprocedure('fr_priv.fr_leave()') is not null then execute 'select fr_priv.fr_leave()'; end if;
  delete from auth.users where id = moi;
  return true;
end
$$;
revoke all on function private.supprimer_mon_compte(boolean) from public, anon, authenticated;
grant execute on function private.supprimer_mon_compte(boolean) to authenticated;

-- signaler : une copie de ce qui est signalé est gardée au moment du signalement (le contenu peut être supprimé ensuite,
-- ou effacé par un blocage). La copie n'est lue par aucun compte, seulement par l'équipe, dans le tableau du serveur.
alter table public.fr_reports add column if not exists evidence jsonb;
alter table public.fr_reports add column if not exists target_name text;
revoke insert on public.fr_reports from authenticated;
revoke select on public.fr_reports from authenticated;
grant select (id, reporter, target_user, share_id, comment_id, reason, created_at) on public.fr_reports to authenticated;
-- effacement automatique des copies de signalement (durées à valider) : 6 mois après l'examen (reviewed_at, rempli par l'équipe),
-- 12 mois au plus après le signalement. Sans extension ni tâche planifiée : lancé au plus une fois par jour, par un signalement
-- ou par une notification (il y en a chaque jour dès qu'Amis sert). On vide la copie et le pseudo gardé ; la ligne reste.
alter table public.fr_reports add column if not exists reviewed_at timestamptz;
create table if not exists fr_priv.purges (k text primary key, at timestamptz not null);
alter table fr_priv.purges enable row level security;
revoke all on fr_priv.purges from public, anon, authenticated;
create or replace function fr_priv.purge_signalements(p_force boolean default false) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer := 0;
begin
  if not p_force and exists (select 1 from fr_priv.purges x where x.k = 'signalements' and x.at > now() - interval '1 day') then return 0; end if;
  insert into fr_priv.purges (k, at) values ('signalements', now()) on conflict (k) do update set at = excluded.at;
  update public.fr_reports r set evidence = null, target_name = null
   where (r.evidence is not null or r.target_name is not null)
     and ((r.reviewed_at is not null and r.reviewed_at < now() - interval '6 months') or r.created_at < now() - interval '12 months');
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function fr_priv.purge_signalements(boolean) from public, anon, authenticated;
create or replace function fr_priv.fr_report(p_user uuid, p_share uuid, p_comment uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); u uuid := p_user; sh uuid := p_share; ev jsonb := '{}'::jsonb; o uuid; c public.fr_comments%rowtype; s public.fr_shares%rowtype;
begin
  if me is null then raise exception 'impossible'; end if;
  perform fr_priv.purge_signalements();
  if p_comment is not null then
    select * into c from public.fr_comments x where x.id = p_comment;
    select x.owner into o from public.fr_shares x where x.id = c.share_id;
    if c.id is null or o is null or not fr_priv.can_see(o) then raise exception 'introuvable'; end if;
    u := c.user_id; sh := c.share_id;
    ev := jsonb_build_object('comment', jsonb_build_object('body', c.body, 'at', c.created_at, 'share', c.share_id));
  elsif p_share is not null then
    select * into s from public.fr_shares x where x.id = p_share;
    if s.id is null or not fr_priv.can_see(s.owner) then raise exception 'introuvable'; end if;
    u := s.owner;
    ev := jsonb_build_object('share', jsonb_build_object('kind', s.kind, 'title', s.title, 'summary', s.summary, 'payload', s.payload,
      'photo', s.photo, 'photos', to_jsonb(s.photos), 'at', s.created_at));
  elsif p_user is null and coalesce(p_reason, '') !~ '^groupe ' then raise exception 'impossible';
  end if;
  if u = me then raise exception 'impossible'; end if;
  if u is not null and not exists (select 1 from public.fr_profiles p where p.user_id = u) then raise exception 'introuvable'; end if;
  -- déjà signalé par moi : rien de plus (pas de copie en double)
  if (p_comment is not null and exists (select 1 from public.fr_reports r where r.reporter = me and r.comment_id = p_comment))
    or (p_comment is null and p_share is not null and exists (select 1 from public.fr_reports r where r.reporter = me and r.share_id = p_share and r.comment_id is null)) then return; end if;
  -- copie de 20 Ko au plus : au-delà, le contenu détaillé n'est pas gardé
  if octet_length(ev::text) > 20000 then ev := jsonb_set(ev, '{share,payload}', jsonb_build_object('_cut', true, 'octets', octet_length(ev::text))); end if;
  insert into public.fr_reports (reporter, target_user, share_id, comment_id, reason, evidence, target_name)
    values (me, u, sh, p_comment, left(p_reason, 300), ev,
      (select left(coalesce(p.pseudo, '') || ' · ' || coalesce(p.name, ''), 80) from public.fr_profiles p where p.user_id = u));
end $$;
revoke all on function fr_priv.fr_report(uuid, uuid, uuid, text) from public, anon;
grant execute on function fr_priv.fr_report(uuid, uuid, uuid, text) to authenticated;
create or replace function public.fr_report(p_user uuid, p_share uuid, p_comment uuid, p_reason text) returns void
language sql security invoker set search_path = '' as $$ select fr_priv.fr_report(p_user, p_share, p_comment, p_reason); $$;
revoke all on function public.fr_report(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.fr_report(uuid, uuid, uuid, text) to authenticated;

-- notifications : une seule par personne et par sujet en 24 h (demande, réaction, relance, défi), même si on annule et recommence ;
-- après un refus, une nouvelle demande de la même personne n'envoie plus de notification pendant 30 jours (elle reste dans la liste)
create table if not exists fr_priv.notif_vu (
  user_id uuid not null references auth.users on delete cascade, kind text not null, actor uuid not null references auth.users on delete cascade, sujet uuid not null, at timestamptz not null default now(),
  primary key (user_id, kind, actor, sujet)
);
create table if not exists fr_priv.refus (
  user_id uuid not null references auth.users on delete cascade, actor uuid not null references auth.users on delete cascade, at timestamptz not null default now(),
  primary key (user_id, actor)
);
alter table fr_priv.notif_vu enable row level security;
alter table fr_priv.refus enable row level security;
revoke all on fr_priv.notif_vu, fr_priv.refus from public, anon, authenticated;
create or replace function fr_priv.notif_une() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s uuid := coalesce(new.share_id, new.comment_id, '00000000-0000-0000-0000-000000000000'::uuid);
begin
  perform fr_priv.purge_signalements();
  if new.actor is null or new.kind not in ('request', 'accept', 'reaction', 'nudge', 'defi', 'defi_ok', 'did', 'cooked') then return new; end if;
  if new.kind = 'request' and exists (select 1 from fr_priv.refus r where r.user_id = new.user_id and r.actor = new.actor and r.at > now() - interval '30 days') then return null; end if;
  if exists (select 1 from fr_priv.notif_vu v where v.user_id = new.user_id and v.kind = new.kind and v.actor = new.actor and v.sujet = s and v.at > now() - interval '24 hours') then return null; end if;
  insert into fr_priv.notif_vu (user_id, kind, actor, sujet, at) values (new.user_id, new.kind, new.actor, s, now())
    on conflict (user_id, kind, actor, sujet) do update set at = excluded.at;
  delete from fr_priv.notif_vu v where v.user_id = new.user_id and v.at < now() - interval '2 days';
  return new;
end $$;
revoke all on function fr_priv.notif_une() from public, anon, authenticated;
drop trigger if exists fr_notifs_une on public.fr_notifs;
create trigger fr_notifs_une before insert on public.fr_notifs for each row execute function fr_priv.notif_une();
create or replace function fr_priv.note_refus() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'pending' and auth.uid() = old.target then
    insert into fr_priv.refus (user_id, actor, at) values (old.target, old.requester, now()) on conflict (user_id, actor) do update set at = excluded.at;
  end if;
  return null;
end $$;
revoke all on function fr_priv.note_refus() from public, anon, authenticated;
drop trigger if exists fr_links_refus on public.fr_links;
create trigger fr_links_refus after delete on public.fr_links for each row execute function fr_priv.note_refus();

-- photos : une place limitée par compte (50 Mo et 200 photos au plus), et une photo de 500 Ko au plus
-- (l'app compresse chaque photo à environ 450 Ko au plus avant l'envoi ; remplacer une photo déjà là reste possible)
update storage.buckets set file_size_limit = 512000 where id = 'fr-photos';
create or replace function fr_priv.photo_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and p_name ~ ('^' || auth.uid()::text || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}(-[23])?\.jpg$')
    and (exists (select 1 from storage.objects o where o.bucket_id = 'fr-photos' and o.name = p_name)
      or (select count(*) < 200 and coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 512000)), 0) < 52428800
          from storage.objects o where o.bucket_id = 'fr-photos' and o.name like auth.uid()::text || '/%'));
$$;
revoke all on function fr_priv.photo_ok(text) from public, anon;
grant execute on function fr_priv.photo_ok(text) to authenticated;

-- empreinte du fil : l'app ne recharge amis, fil et notifications que si quelque chose a changé (au lieu de tout, chaque minute)
create or replace function fr_priv.fr_stamp() returns text
language sql stable security definer set search_path = '' as $$
  with f as (
    select auth.uid() id
    union select case when l.requester = auth.uid() then l.target else l.requester end from public.fr_links l
      where l.status = 'accepted' and auth.uid() in (l.requester, l.target)
        and not fr_priv.blocked(l.requester, l.target)),
  sh as (select s.id, s.updated_at from public.fr_shares s join f on s.owner = f.id)
  select md5(concat_ws('|',
    (select count(*) || ':' || coalesce(max(sh.updated_at)::text, '') from sh),
    (select count(*) || ':' || coalesce(max(r.created_at)::text, '') from public.fr_reactions r join sh on sh.id = r.share_id),
    (select count(*) || ':' || coalesce(max(c.created_at)::text, '') from public.fr_comments c join sh on sh.id = c.share_id),
    (select count(*) || ':' || count(*) filter (where n.read) || ':' || coalesce(max(n.created_at)::text, '') from public.fr_notifs n where n.user_id = auth.uid()),
    (select count(*) || ':' || count(*) filter (where l.status = 'accepted') from public.fr_links l where l.requester = auth.uid() or l.target = auth.uid()),
    (select count(*) from public.fr_blocks k where k.blocker = auth.uid()), -- mes blocages seulement : être bloqué par un inconnu ne se devine pas
    (select p.updated_at::text from public.fr_profiles p where p.user_id = auth.uid())));
$$;
revoke all on function fr_priv.fr_stamp() from public, anon;
grant execute on function fr_priv.fr_stamp() to authenticated;
create or replace function public.fr_stamp() returns text language sql stable security invoker set search_path = '' as $$ select fr_priv.fr_stamp(); $$;
revoke all on function public.fr_stamp() from public, anon;
grant execute on function public.fr_stamp() to authenticated;

-- pseudos réservés (relecture sécurité) : personne ne peut se faire passer pour l'équipe (« admin », « support »…)
create or replace function fr_priv.pseudo_reserve(p text) returns boolean
language sql immutable set search_path = '' as $$
  select l ~ r or translate(l, '013457', 'oieast') ~ r
  from (select lower(coalesce(p, '')) l, '^(admin|administrat[a-z]*|support|staff|modo|moderat[a-z]*|officiel|official|equipe|team|root|system|systeme|securite|security|service|muscu|app)([._0-9].*)?$' r) x;
$$;
revoke all on function fr_priv.pseudo_reserve(text) from public, anon;
grant execute on function fr_priv.pseudo_reserve(text) to authenticated;
create or replace function fr_priv.pseudo_garde() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (tg_op = 'INSERT' or new.pseudo is distinct from old.pseudo) and fr_priv.pseudo_reserve(new.pseudo) then raise exception 'pseudo réservé'; end if;
  return new;
end $$;
revoke all on function fr_priv.pseudo_garde() from public, anon, authenticated;
drop trigger if exists fr_pseudo_garde on public.fr_profiles;
create trigger fr_pseudo_garde before insert or update of pseudo on public.fr_profiles for each row execute function fr_priv.pseudo_garde();

-- « est-il libre ? » répond non pour un pseudo réservé (fr_priv.pseudo_reserve : 2026-12-31-amis-identifiants.sql, installé avant)
create or replace function fr_priv.fr_pseudo_free(p_pseudo text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform fr_priv.compter('pseudo', 300);
  return lower(btrim(p_pseudo)) ~ '^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$' and not fr_priv.pseudo_reserve(btrim(p_pseudo))
    and not exists (select 1 from public.fr_profiles p where lower(p.pseudo) = lower(btrim(p_pseudo)) and p.user_id <> auth.uid());
end $$;

-- mes commentaires restent lisibles par moi, donc effaçables, même chez quelqu'un qui n'est plus mon ami
drop policy if exists "fr commentaires les miens" on public.fr_comments;
create policy "fr commentaires les miens" on public.fr_comments for select to authenticated using (user_id = (select auth.uid()));

-- mes notifications : le titre d'une publication seulement tant que je peux la voir (plus d'ami : plus de titre) ;
-- pour un groupe, son nom et son identifiant seulement si j'y suis encore (membre ou invité)
drop function if exists public.fr_inbox(integer);
drop function if exists fr_priv.fr_inbox(integer);
create function fr_priv.fr_inbox(p_limit integer default 50)
returns table (id uuid, kind text, actor uuid, pseudo text, name text, share_id uuid, title text, comment_id uuid, emoji text, read boolean, created_at timestamptz, group_id uuid, group_name text)
language sql stable security definer set search_path = '' as $$
  select n.id, n.kind, n.actor, p.pseudo, p.name, case when v.ok then n.share_id end, case when v.ok then s.title end, n.comment_id, n.emoji, n.read, n.created_at,
    case when gm.ok then n.group_id end, case when gm.ok then g.name end
  from public.fr_notifs n left join public.fr_profiles p on p.user_id = n.actor left join public.fr_shares s on s.id = n.share_id
    left join public.fr_groups g on g.id = n.group_id
    cross join lateral (select s.id is not null and fr_priv.can_see(s.owner) ok) v
    cross join lateral (select g.id is not null and exists (select 1 from public.fr_gmembers m where m.group_id = g.id and m.user_id = auth.uid()) ok) gm
  where n.user_id = auth.uid() and not fr_priv.blocked(auth.uid(), n.actor)
  order by n.created_at desc limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;
revoke all on function fr_priv.fr_inbox(integer) from public, anon;
grant execute on function fr_priv.fr_inbox(integer) to authenticated;
create function public.fr_inbox(p_limit integer default 50)
returns table (id uuid, kind text, actor uuid, pseudo text, name text, share_id uuid, title text, comment_id uuid, emoji text, read boolean, created_at timestamptz, group_id uuid, group_name text)
language sql stable security invoker set search_path = '' as $$ select * from fr_priv.fr_inbox(p_limit); $$;
revoke all on function public.fr_inbox(integer) from public, anon;
grant execute on function public.fr_inbox(integer) to authenticated;

-- recherche : seulement par l'identifiant (décision du 3e tour, redite le 31/12) ; plus par le prénom, et le prénom n'est plus renvoyé
create or replace function fr_priv.fr_search(p_q text)
returns table (user_id uuid, pseudo text, name text, city text, mutual integer, status text)
language plpgsql security definer set search_path = '' as $$
declare q text := lower(btrim(ltrim(btrim(coalesce(p_q, '')), '@'))); me uuid := auth.uid();
begin
  if me is null or char_length(q) < 3 then return; end if;
  perform fr_priv.compter('recherche', 500); -- sinon un compte pourrait relever tous les pseudos
  return query
    select p.user_id, p.pseudo, null::text, fr_priv.ville(p.user_id), fr_priv.mutual(me, p.user_id), fr_priv.status(me, p.user_id)
    from public.fr_profiles p
    where p.user_id <> me and not fr_priv.blocked(me, p.user_id) and left(lower(p.pseudo), char_length(q)) = q
    order by (lower(p.pseudo) = q) desc, fr_priv.mutual(me, p.user_id) desc, p.pseudo
    limit 10;
end $$;

-- ============================================================================
-- AMIS : « savoir qu'on t'a copié » (idée 25 du 3e tour, 31/12/2026).
-- PAS INSTALLÉ : à installer seulement avec l'accord du propriétaire du projet, après 2026-12-31-amis-securite.sql. Relançable.
-- La même chose est à la fin de ../schema.sql. Testé : ../testamis_sql.mjs (partie « copies »).
-- ============================================================================

-- deux nouvelles notifications : un ami a fait ma séance, a cuisiné ma recette (pas au moment de la copie : seulement quand c'est fait)
-- une seule liste des sortes, la même dans chaque fichier (relancer un fichier plus ancien ne refuse pas les sortes ajoutées après)
alter table public.fr_notifs drop constraint if exists fr_notifs_kind_check;
alter table public.fr_notifs add constraint fr_notifs_kind_check check (kind in ('request', 'accept', 'reaction', 'comment', 'reply', 'nudge', 'defi', 'defi_ok',
  'g_inv', 'g_meet', 'g_defi', 'g_say', 'meal', 'did', 'cooked'));

-- une seule notification par personne, par sujet et par sorte en 24 h (« a fait », « a cuisiné » compris)
create or replace function fr_priv.notif_une() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s uuid := coalesce(new.share_id, new.comment_id, '00000000-0000-0000-0000-000000000000'::uuid);
begin
  perform fr_priv.purge_signalements();
  if new.actor is null or new.kind not in ('request', 'accept', 'reaction', 'nudge', 'defi', 'defi_ok', 'did', 'cooked') then return new; end if;
  if new.kind = 'request' and exists (select 1 from fr_priv.refus r where r.user_id = new.user_id and r.actor = new.actor and r.at > now() - interval '30 days') then return null; end if;
  if exists (select 1 from fr_priv.notif_vu v where v.user_id = new.user_id and v.kind = new.kind and v.actor = new.actor and v.sujet = s and v.at > now() - interval '24 hours') then return null; end if;
  insert into fr_priv.notif_vu (user_id, kind, actor, sujet, at) values (new.user_id, new.kind, new.actor, s, now())
    on conflict (user_id, kind, actor, sujet) do update set at = excluded.at;
  delete from fr_priv.notif_vu v where v.user_id = new.user_id and v.at < now() - interval '2 days';
  return new;
end $$;
revoke all on function fr_priv.notif_une() from public, anon, authenticated;

-- prévenir l'auteur que j'ai fait sa séance ou cuisiné sa recette : seulement pour une publication que je vois (donc d'un ami), pas la mienne, de la bonne sorte ;
-- 60 par jour au plus ; l'auteur peut couper ces notifications avec « Commentaires et autres » (n_com)
create or replace function fr_priv.fr_copied(p_share uuid, p_what text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); s public.fr_shares;
begin
  if me is null then raise exception 'connexion requise'; end if;
  if p_what not in ('did', 'cooked') then raise exception 'impossible'; end if;
  select * into s from public.fr_shares x where x.id = p_share;
  if s.id is null or s.owner = me or not fr_priv.can_see(s.owner) then raise exception 'introuvable'; end if;
  if (p_what = 'did' and s.kind not in ('workout', 'program')) or (p_what = 'cooked' and s.kind <> 'recipe') then raise exception 'impossible'; end if;
  perform fr_priv.compter('copie', 60);
  perform fr_priv.notify(s.owner, p_what, me, s.id, null, null);
end $$;
revoke all on function fr_priv.fr_copied(uuid, text) from public, anon;
grant execute on function fr_priv.fr_copied(uuid, text) to authenticated;
create or replace function public.fr_copied(p_share uuid, p_what text) returns void
language sql security invoker set search_path = '' as $$ select fr_priv.fr_copied(p_share, p_what); $$;
revoke all on function public.fr_copied(uuid, text) from public, anon;
grant execute on function public.fr_copied(uuid, text) to authenticated;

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
