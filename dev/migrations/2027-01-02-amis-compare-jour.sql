-- ============================================================================
-- Amis : comparer avec un ami dès minuit le 1er du mois, à l'heure de l'appareil (02/01/2027)
-- La page d'un ami demande « depuis le 1er du mois » à l'heure de l'appareil, le serveur compte les jours en UTC.
-- Entre minuit et 1 h en France (2 h l'été, plus longtemps en Asie), le 1er du mois était encore « demain » pour le serveur :
-- la comparaison était refusée. On accepte maintenant jusqu'à demain, comme fr_board. Rien d'autre ne change.
-- Se relance sans risque. Droits gardés (create or replace). La porte publique.fr_compare n'est pas touchée (ses contrôles restent).
-- ============================================================================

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
