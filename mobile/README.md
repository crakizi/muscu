# App iPhone (Expo) — migration de l'app web

Décision du 27/11/2026 (voir `docs/decisions.md`, `docs/feuille-de-route.md`). L'app web (`dev/`, en ligne sur
https://crakizi.github.io/muscu) reste la référence et n'est pas modifiée tant que cette app ne fait pas tout.

- **SDK Expo 58**, Expo Router (`src/app` = routes seulement), TypeScript. Node.js sur le Mac : `~/Applications/node`.
- **Étape 1 (faite)** : `src/app/index.tsx` affiche l'app web complète dans une vue web (`src/components/web-app.tsx`,
  version navigateur : `web-app.web.tsx`). Elle garde sa propre connexion (Profil → Compte).
- **Étape 2 (faite)** : écran Séance natif (`src/app/seance.tsx`, `src/screens/seance/`), ouvert quand on touche « Séance » dans l'app. Minuteur `src/data/rest.ts` (vibration, notification).
- **Étape 3 (faite)** : Nutrition native (`src/app/nutrition.tsx`, `ajout.tsx`, `scanner.tsx`, `src/screens/nutrition/`, `src/data/nutrition.ts`). Les fenêtres (`ajout` en modal, `scanner` plein écran) se déclarent dans `src/app/_layout.tsx`.
- **Navigation** (27/11) : `src/app/index.tsx` = la vue web + par-dessus (sauf la barre d'onglets du web) l'onglet natif correspondant (`useShell` : Aujourd'hui → Nutrition, Séance → Séance). Pas de page séparée. Les fenêtres (`ajout`, `scanner`) restent des routes.
- **Fiche exercice (29/11)** : `src/app/exercice.tsx` (feuille `formSheet` déclarée dans `_layout.tsx`), `src/screens/exercice/`, `src/components/body-viewer.tsx` (visionneuse 3D `assets/viewer/viewer.html` + `body2.bin`, à régénérer avec `cd dev && python3 build.py --viewer` puis copier `dev/dist-viewer/*` dans `mobile/assets/viewer/` quand `scene3d.js`, `body3d.js`, `anim.js` ou `viewer.js` changent ; `metro.config.js` déclare l'extension `bin`).
- **Pont** `src/data/bridge.ts` : pendant la migration, l'app web (dans la vue web) reste le moteur ; les écrans natifs lisent un résumé (`__mb.vm()`) et envoient des actions (`__mb.act()`). Abonnements via `useSyncExternalStore` (obligatoire avec le React Compiler : il garde sinon d'anciennes valeurs de modules).
- **Prêt pour les écrans natifs** :
  - `src/theme.ts` : design system (mêmes couleurs que `dev/src/theme.css` : Deep Ocean, Warm Earth, Black Cherry, Slate Blue, commun neutre ; style C ; formes Liftin').
  - `src/data/store.ts` : données et synchro Supabase **identiques au web** (table `docs`, mêmes documents, mêmes clés `muscu_v1` / `muscu_meta` / `muscu_sess`) → toutes les données de Vuthy sont retrouvées.
  - `src/data/config.ts` : URL et clé publique Supabase (clé « anon », publique par conception, protégée par RLS).
- **Attention connexion** : ne pas donner la session de l'app native à la vue web (les deux renouvelleraient le même jeton
  et Supabase révoquerait la session). Quand un écran passe en natif, il utilise `Store` ; la vue web garde sa session.

## Sur l'iPhone de Vuthy (Expo Go)
- Expo exige un **compte Expo** (gratuit) connecté dans Expo Go sur l'iPhone **et** sur le Mac (`npx expo login --browser`, connexion par une page web ; fait le 27/11, compte Google de Vuthy). Le simulateur n'en a pas besoin.
- Mac et iPhone sur le même Wi-Fi ; `npx expo start` dans un onglet du terminal (QR code), Vuthy scanne avec l'appareil photo.
- Dans l'app, la partie web demande sa propre connexion (Profil → Compte) pour retrouver les données.
- L'app ne marche que tant que le Mac fait tourner le serveur ; version autonome = étape 9 (build Xcode).

## Lancer (Coordination)
```
export PATH="$HOME/Applications/node/bin:$PATH"; cd mobile
npx expo start            # puis « i » pour le simulateur, ou QR code avec Expo Go sur l'iPhone (même Wi-Fi)
npx tsc --noEmit && npx expo lint
node --test src/data/*.test.ts   # tests des calculs (séance fantôme…)
```

## Prochaines étapes
2. Séance en natif · 3. Nutrition · 4. Accueil + onglets · 5. Cuisine · 6. Progrès · 7. Coach/Profil · 8. 3D (reste web) · 9. Apple Santé, Live Activity, widgets (build Xcode).
