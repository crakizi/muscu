-- 3 · Connexion à Spotify (24/12/2026). Relançable. À appliquer seulement avec l'accord de Vuthy.
-- Cette connexion n'est pas en service (aucun identifiant Spotify dans l'app) : son dépôt est fermé. La table et la fonction restent, vides,
-- sans aucun droit. Pour la rouvrir un jour, voir docs/securite.md (dépôt réservé à une personne connectée, code à usage unique).
begin;
do $$ begin
  if to_regclass('public.spotify_link') is not null then
    alter table public.spotify_link enable row level security;
    drop policy if exists "depot anonyme" on public.spotify_link;
    revoke all on public.spotify_link from public, anon, authenticated;
  end if;
  if to_regprocedure('public.take_spotify_link(text)') is not null then
    revoke all on function public.take_spotify_link(text) from public, anon, authenticated;
    alter function public.take_spotify_link(text) security invoker;
  end if;
end $$;
commit;
