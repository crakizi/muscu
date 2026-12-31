-- ============================================================================
-- AMIS : corrections de sécurité et de vie privée avant toute ouverture (31/12/2026).
-- PAS INSTALLÉ : à installer seulement avec l'accord du propriétaire du projet, après 2026-12-31-amis-identifiants.sql. Relançable.
-- La même chose est à la fin de ../schema.sql. Testé : ../testamis_sql.mjs (partie « sécurité »).
-- ============================================================================

-- « Désactiver Amis » retire tout ce que la personne a mis dans Amis : aussi ses jours, ses défis, ses repas envoyés ou reçus,
-- et sa place dans les groupes (un groupe dont elle était la seule responsable passe au membre le plus ancien ; un groupe
-- où il ne reste personne disparaît).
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
        where m.group_id = g and m.user_id <> me and m.role = 'member' order by m.joined_at, m.user_id limit 1);
    end if;
  end loop;
  delete from public.fr_gmembers where user_id = me;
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
end $$;
revoke all on function fr_priv.fr_leave() from public, anon;
grant execute on function fr_priv.fr_leave() to authenticated;

-- éteindre « Participer au classement et aux défis » efface tout de suite mes jours chez les autres (sauf si je suis dans un groupe :
-- le groupe voit toujours mes séances par jour, comme dit à l'entrée)
create or replace function fr_priv.board_off() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(old.prefs ->> 'board', '') = 'true' and coalesce(new.prefs ->> 'board', '') <> 'true'
    and not exists (select 1 from public.fr_gmembers m where m.user_id = new.user_id and m.role in ('admin', 'member')) then
    delete from public.fr_days where user_id = new.user_id;
  end if;
  return new;
end $$;
revoke all on function fr_priv.board_off() from public, anon, authenticated;
drop trigger if exists fr_board_off on public.fr_profiles;
create trigger fr_board_off after update of prefs on public.fr_profiles for each row execute function fr_priv.board_off();
