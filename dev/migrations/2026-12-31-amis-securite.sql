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
-- même liste des sortes que amis-copies.sql : relancer ce fichier après lui garde l'anti-répétition de « a fait » et « a cuisiné »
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
