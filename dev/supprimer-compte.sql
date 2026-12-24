-- « Supprimer mon compte » (24/12/2026). À coller UNE FOIS dans Supabase › SQL Editor, avec l'accord de Vuthy. Jamais exécuté par un agent.
-- Tant que ce script n'est pas installé, l'app dit « Pas encore disponible » et n'efface rien.
-- L'app appelle supprimer_mon_compte(false) pour savoir si la fonction existe (rien n'est effacé), puis (true) après le mot de passe.
-- Effacer la ligne de auth.users efface aussi public.docs (« on delete cascade », voir schema.sql). Une future table (amis, partages)
-- devra avoir la même règle, sinon la suppression sera refusée.
create or replace function public.supprimer_mon_compte(confirmer boolean default false)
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
  delete from auth.users where id = moi;
  return true;
end
$$;
revoke all on function public.supprimer_mon_compte(boolean) from public, anon;
grant execute on function public.supprimer_mon_compte(boolean) to authenticated;
