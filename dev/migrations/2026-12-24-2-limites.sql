-- 2 · Limites par compte (24/12/2026). Après le fichier 1. Relançable. Ne supprime rien. À appliquer seulement avec l'accord de Vuthy.
-- 1 Mo par document, 20 000 documents, 25 Mo par compte. L'app elle-même garde moins de 5 à 10 Mo sur un appareil : un vrai compte est loin
-- de ces chiffres. Au-delà : refus avec le code 413, l'app garde le document sur l'appareil et le dit. Ce qui rétrécit passe toujours.
begin;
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
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before insert or update on public.docs for each row execute function public.docs_touch();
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
commit;
