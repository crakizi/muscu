-- « Supprimer mon compte » (24/12/2026). Installé sur Supabase le 25/12/2026 avec l'accord de Vuthy (migration supprimer_mon_compte). Relançable, avec son accord.
-- Le contrôle des photos (« photos à effacer d'abord ») est installé depuis le 25/12/2026 aussi (migration supprimer_mon_compte_photos, accord de Vuthy).
-- 31/12/2026 : la fonction passe d'abord par « quitter Amis » (fr_priv.fr_leave) si Amis est installé. Pas encore installé : la migration
-- 2026-12-31-amis-securite.sql remet la même fonction ; ce fichier et elle doivent rester identiques.
-- Tant que ce script n'est pas installé, l'app dit « Pas encore disponible » et n'efface rien.
-- L'app appelle supprimer_mon_compte(false) pour savoir si la fonction existe (rien n'est effacé), puis (true) après le mot de passe.
-- Effacer la ligne de auth.users efface aussi public.docs (« on delete cascade », voir schema.sql). Une future table (amis, partages)
-- devra avoir la même règle, sinon la suppression sera refusée.
-- Le jour où l'app proposera « Se connecter avec Apple / Google » ou un second facteur, élargir le contrôle du mot de passe ci-dessous : aujourd'hui
-- seule la connexion par mot de passe existe, et sans mot de passe récent la suppression est refusée.
-- Ordre à garder quand d'autres services s'ajouteront : 1) retirer l'accès donné par Apple (« Se connecter avec Apple »), 2) effacer chez les
-- prestataires (abonnement, e-mails), 3) effacer les fichiers (photos), 4) effacer le compte (ici), 5) déconnecter l'appareil.
begin;
create schema if not exists private; -- jamais exposé par l'API : la fonction aux pleins pouvoirs n'est pas appelable directement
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
-- la porte appelée par l'app : elle n'a aucun pouvoir à elle seule
create or replace function public.supprimer_mon_compte(confirmer boolean default false)
returns boolean language sql security invoker set search_path = '' as $$ select private.supprimer_mon_compte(confirmer) $$;
revoke all on function public.supprimer_mon_compte(boolean) from public, anon, authenticated;
grant execute on function public.supprimer_mon_compte(boolean) to authenticated;
commit;
