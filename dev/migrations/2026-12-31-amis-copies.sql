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
