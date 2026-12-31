-- ============================================================================
-- AMIS, lot D du rangement : des identifiants proposés quand le sien est déjà pris (31/12/2026, maquettes 19 à 21 du 3e tour).
-- PAS INSTALLÉ : à installer seulement avec l'accord du propriétaire du projet, après 2026-12-31-amis-repas.sql. Relançable.
-- La même chose est à la fin de ../schema.sql. Testé : ../testamis_sql.mjs (partie « identifiants ») et ../testcommunaute.py.
--   · « @karim » est pris : le serveur propose jusqu'à 3 identifiants libres faits à partir du même début (@karim.lift,
--     @karim_squat…). Il ne dit rien d'autre ; même compteur que « est-il libre ? » (300 par jour).
--   · Pseudos réservés (« admin », « support »…) : refusés à l'enregistrement, jamais proposés.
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
