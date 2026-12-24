-- 1 · Droits (24/12/2026). Relançable. Ne touche à aucune donnée. À appliquer seulement avec l'accord de Vuthy.
begin;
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
create or replace function public.docs_touch() returns trigger language plpgsql set search_path = '' as $$ begin new.server_ts = pg_catalog.clock_timestamp(); return new; end $$;
revoke all on function public.docs_touch() from public, anon, authenticated;
-- les futures tables et fonctions naissent fermées : on ouvre ensuite ce qu'il faut, à la main
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;
commit;
