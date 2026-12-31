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
